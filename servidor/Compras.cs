using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Npgsql;

public record Compra(string? Produto, string? Token);
public enum Conferida { Vale, NaoVale, Pendente, SemResposta }

/// <summary>Compras da Play Store. Quem diz se uma compra existe é o Google, nunca o jogo.</summary>
public class Compras(NpgsqlDataSource fonte, IConfiguration config, ILogger<Compras> log)
{
    private readonly HttpClient http = new() { Timeout = TimeSpan.FromSeconds(10) };
    private readonly string pacote = Ou(config["Google:Pacote"], "ca.georgel.patas"),
        api = Ou(config["Google:Api"], "https://androidpublisher.googleapis.com"), enderecoToken = Ou(config["Google:Token"], "https://oauth2.googleapis.com/token");
    private readonly (string Email, string Chave)? conta = LerConta(config["Google:Conta"]);
    private readonly SemaphoreSlim fila = new(1, 1);
    private (string Token, DateTimeOffset Ate) acesso;

    public bool Ligada => conta is not null;

    public async Task CriarTabelas()
    {
        // Da compra fica só o resumo do token. Se a conta for excluída, a compra continua valendo para quem pagou.
        await using var c = fonte.CreateCommand("""
            create table if not exists compras (
                token   bytea primary key,
                produto text not null,
                conta   uuid references contas on delete set null,
                quando  timestamptz not null default now()
            );
            create index if not exists compras_conta on compras (conta);
            """);
        await c.ExecuteNonQueryAsync();
    }

    /// <summary>Confere no Google, confirma o recebimento e guarda. Repetir o pedido não muda nada.</summary>
    public async Task<Conferida> Conferir(string produto, string token, Guid? dono)
    {
        var url = $"{api}/androidpublisher/v3/applications/{pacote}/purchases/products/{produto}/tokens/{Uri.EscapeDataString(token)}";
        try
        {
            using var r = await Pedir(HttpMethod.Get, url);
            if (r.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.BadRequest or HttpStatusCode.Gone) return Conferida.NaoVale;
            if (!r.IsSuccessStatusCode) { log.LogError("O Google respondeu {Codigo} ao conferir uma compra", (int)r.StatusCode); return Conferida.SemResposta; }
            using var j = JsonDocument.Parse(await r.Content.ReadAsStringAsync());
            // 0 comprada, 1 cancelada, 2 pendente. O Google omite campos com valor zero.
            var estado = Numero(j, "purchaseState");
            if (estado == 2) return Conferida.Pendente;
            if (estado != 0)
            {
                await using var fora = fonte.CreateCommand("delete from compras where token = $1");
                fora.Parameters.AddWithValue(Resumo(token));
                await fora.ExecuteNonQueryAsync();
                return Conferida.NaoVale;
            }
            await using (var c = fonte.CreateCommand("""
                insert into compras (token, produto, conta) values ($1, $2, $3)
                on conflict (token) do update set conta = coalesce(compras.conta, excluded.conta)
                """))
            {
                c.Parameters.AddWithValue(Resumo(token));
                c.Parameters.AddWithValue(produto);
                c.Parameters.Add(new() { Value = (object?)dono ?? DBNull.Value, NpgsqlDbType = NpgsqlTypes.NpgsqlDbType.Uuid });
                await c.ExecuteNonQueryAsync();
            }
            // Sem esta confirmação em três dias, o Google devolve o dinheiro. O jogo tenta de novo ao abrir.
            if (Numero(j, "acknowledgementState") == 0)
            {
                using var ok = await Pedir(HttpMethod.Post, url + ":acknowledge");
                if (!ok.IsSuccessStatusCode) { log.LogError("O Google respondeu {Codigo} ao confirmar uma compra", (int)ok.StatusCode); return Conferida.SemResposta; }
            }
            return Conferida.Vale;
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or JsonException)
        {
            log.LogError("Falha ao conferir uma compra no Google: {Tipo}", e.GetType().Name);
            return Conferida.SemResposta;
        }
    }

    public async Task<string[]> DaConta(Guid conta)
    {
        await using var c = fonte.CreateCommand("select coalesce(array_agg(distinct produto order by produto), '{}') from compras where conta = $1");
        c.Parameters.AddWithValue(conta);
        return (string[])(await c.ExecuteScalarAsync())!;
    }

    private async Task<HttpResponseMessage> Pedir(HttpMethod metodo, string url)
    {
        using var p = new HttpRequestMessage(metodo, url);
        p.Headers.Authorization = new("Bearer", await Acesso());
        if (metodo == HttpMethod.Post) p.Content = new StringContent("{}", Encoding.UTF8, "application/json");
        return await http.SendAsync(p);
    }

    /// <summary>Token de acesso da conta de serviço; vale uma hora e é reaproveitado.</summary>
    private async Task<string> Acesso()
    {
        await fila.WaitAsync();
        try
        {
            var agora = DateTimeOffset.UtcNow;
            if (acesso.Ate > agora) return acesso.Token;
            var (email, chave) = conta!.Value;
            var corpo = Base64(JsonSerializer.SerializeToUtf8Bytes(new { alg = "RS256", typ = "JWT" })) + "." + Base64(JsonSerializer.SerializeToUtf8Bytes(new
            {
                iss = email, scope = "https://www.googleapis.com/auth/androidpublisher", aud = enderecoToken, iat = agora.ToUnixTimeSeconds(), exp = agora.ToUnixTimeSeconds() + 3600
            }));
            using var rsa = RSA.Create();
            rsa.ImportFromPem(chave);
            var assinado = corpo + "." + Base64(rsa.SignData(Encoding.ASCII.GetBytes(corpo), HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1));
            using var r = await http.PostAsync(enderecoToken, new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "urn:ietf:params:oauth:grant-type:jwt-bearer", ["assertion"] = assinado
            }));
            r.EnsureSuccessStatusCode();
            using var j = JsonDocument.Parse(await r.Content.ReadAsStringAsync());
            var token = j.RootElement.TryGetProperty("access_token", out var t) ? t.GetString() : null;
            if (token is null) throw new JsonException("Resposta sem access_token.");
            acesso = (token, agora.AddSeconds(Numero(j, "expires_in") - 60));
            return token;
        }
        finally { fila.Release(); }
    }

    /// <summary>O JSON da conta de serviço, direto ou em base64. Vazio: compras desligadas.</summary>
    private static (string, string)? LerConta(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto)) return null;
        try
        {
            if (!texto.TrimStart().StartsWith('{')) texto = Encoding.UTF8.GetString(Convert.FromBase64String(texto));
            using var j = JsonDocument.Parse(texto);
            return (j.RootElement.GetProperty("client_email").GetString()!, j.RootElement.GetProperty("private_key").GetString()!);
        }
        catch (Exception e) when (e is FormatException or JsonException or KeyNotFoundException)
        {
            throw new InvalidOperationException("Google__Conta não é o JSON da conta de serviço, nem ele em base64."); // sem o conteúdo, que é secreto
        }
    }

    private static int Numero(JsonDocument j, string campo) => j.RootElement.TryGetProperty(campo, out var v) && v.TryGetInt32(out var n) ? n : 0;
    private static string Ou(string? valor, string padrao) => string.IsNullOrWhiteSpace(valor) ? padrao : valor;
    private static string Base64(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    private static byte[] Resumo(string token) => SHA256.HashData(Encoding.UTF8.GetBytes(token));
}
