using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;
using Npgsql;

public record NovaConta(string? Nome, string? Email, string? Senha, Guid? Jogador);
public record Entrada(string? Quem, string? Senha);
public record Esqueci(string? Email);
public record NovaSenha(string? Email, string? Codigo, string? Senha);
public record Sessao(string Token, string Nome, string Email, Guid Jogador);
public record Uso(string? Bicho, string? Cenario, string? Usando, string? Roupa, Dictionary<string, string?>? Skins, Dictionary<string, string?>? Casa = null);
/// <param name="Ganhos">Total que este aparelho já juntou: só cresce, então repetir o envio não soma duas vezes.</param>
/// <param name="Itens">Item da loja e o preço pago por ele.</param>
/// <param name="Marcas">Recorde por "bicho:cenário".</param>
public record Progresso(Guid Aparelho, int Ganhos, Dictionary<string, int>? Itens, Dictionary<string, int>? Marcas, Uso? Uso);
/// <param name="Outros">Petiscos juntados nos outros aparelhos da conta.</param>
/// <param name="Compras">Produtos da Play Store ligados à conta.</param>
public record Estado(long Outros, Dictionary<string, int> Itens, Dictionary<string, int> Marcas, Dictionary<string, int> Enviados, Uso? Uso, string[] Compras);

/// <summary>Contas dos jogadores. Da senha fica só o hash; do token de acesso, também.</summary>
public class Contas(NpgsqlDataSource fonte, Correio correio, Compras compras, ILogger<Contas> log)
{
    private const int Voltas = 210_000; // PBKDF2 com SHA-512
    private static readonly string HashFalso = Embaralhar("ninguém");
    // Freia quem tenta adivinhar a senha de uma conta a partir de muitos endereços.
    private readonly PartitionedRateLimiter<string> tentativas = PartitionedRateLimiter.Create<string, string>(quem =>
        RateLimitPartition.GetFixedWindowLimiter(quem, _ => new() { Window = TimeSpan.FromMinutes(5), PermitLimit = 10, QueueLimit = 0 }));

    // Para ninguém encher a caixa de email dos outros.
    private readonly PartitionedRateLimiter<string> codigos = PartitionedRateLimiter.Create<string, string>(email =>
        RateLimitPartition.GetFixedWindowLimiter(email, _ => new() { Window = TimeSpan.FromHours(1), PermitLimit = 5, QueueLimit = 0 }));

    public async Task CriarTabelas()
    {
        await using var c = fonte.CreateCommand("""
            create table if not exists contas (
                id      uuid primary key default gen_random_uuid(),
                nome    text not null,
                chave   text not null constraint contas_nome unique,
                email   text not null constraint contas_email unique,
                senha   text not null,
                jogador uuid not null constraint contas_jogador unique,
                uso     jsonb,
                criada  timestamptz not null default now()
            );
            create table if not exists sessoes (
                token bytea primary key,
                conta uuid not null references contas on delete cascade,
                usada timestamptz not null default now()
            );
            create index if not exists sessoes_conta on sessoes (conta);
            -- Um código por conta para trocar a senha; vale 15 minutos e 5 tentativas.
            create table if not exists codigos (
                conta uuid primary key references contas on delete cascade,
                codigo bytea not null,
                tentativas int not null default 0,
                criado timestamptz not null default now()
            );
            create table if not exists aparelhos (
                conta uuid not null references contas on delete cascade,
                aparelho uuid not null,
                ganhos int not null,
                primary key (conta, aparelho)
            );
            create table if not exists itens (
                conta uuid not null references contas on delete cascade,
                item  text not null,
                preco int  not null,
                primary key (conta, item)
            );
            create table if not exists marcas (
                conta uuid not null references contas on delete cascade,
                chave text not null,
                metros int not null,
                primary key (conta, chave)
            );
            """);
        await c.ExecuteNonQueryAsync();
    }

    /// <summary>Cria a conta e já entra. Devolve o texto do erro quando o nome ou o email já existem.</summary>
    public async Task<(Sessao? Sessao, string? Erro)> Criar(string nome, string email, string senha, Guid? jogador)
    {
        var hash = Embaralhar(senha);
        // Quem já jogava leva suas marcas do ranking; se elas já são de outra conta, começa outro número.
        for (var numero = jogador is { } j && j != Guid.Empty ? j : Guid.NewGuid(); ; numero = Guid.NewGuid())
        {
            try
            {
                await using var c = Comando("insert into contas (nome, chave, email, senha, jogador) values ($1, $2, $3, $4, $5) returning id",
                    nome, Regras.Chave(nome), email, hash, numero);
                var id = (Guid)(await c.ExecuteScalarAsync())!;
                await using var r = Comando("update recordes set apelido = $2 where jogador = $1", numero, nome);
                await r.ExecuteNonQueryAsync();
                return (new(await Abrir(id), nome, email, numero), null);
            }
            catch (PostgresException e) when (e.SqlState == PostgresErrorCodes.UniqueViolation)
            {
                if (e.ConstraintName == "contas_nome") return (null, "Este usuário já existe. Escolha outro.");
                if (e.ConstraintName == "contas_email") return (null, "Este email já tem uma conta. Tente entrar.");
            }
        }
    }

    /// <summary>Se ainda dá para tentar a senha desta conta agora.</summary>
    public bool PodeTentar(string quem) { using var vez = tentativas.AttemptAcquire(Regras.Chave(quem)); return vez.IsAcquired; }

    public async Task<Sessao?> Entrar(string quem, string senha) =>
        await Conferir(quem, senha) is { } c ? new(await Abrir(c.Id), c.Nome, c.Email, c.Jogador) : null;

    /// <summary>Apaga a conta e tudo o que é dela, inclusive as marcas no ranking. As compras só perdem a ligação com a conta.</summary>
    public async Task<bool> Excluir(string quem, string senha)
    {
        if (await Conferir(quem, senha) is not { } conta) return false;
        await using var c = Comando("""
            with fora as (delete from contas where id = $1 returning jogador),
                 marcas_dela as (delete from recordes where jogador in (select jogador from fora))
            delete from denuncias where jogador in (select jogador from fora)
            """, conta.Id);
        await c.ExecuteNonQueryAsync();
        return true;
    }

    private async Task<(Guid Id, string Nome, string Email, Guid Jogador)?> Conferir(string quem, string senha)
    {
        await using var c = Comando("select id, nome, email, jogador, senha from contas where chave = $1 or email = $1", Regras.Chave(quem));
        Guid id = default, jogador = default; string nome = "", email = "", hash = HashFalso; var achou = false;
        await using (var r = await c.ExecuteReaderAsync())
            if (achou = await r.ReadAsync())
                (id, nome, email, jogador, hash) = (r.GetGuid(0), r.GetString(1), r.GetString(2), r.GetGuid(3), r.GetString(4));
        // Confere sempre: o tempo de resposta não conta se a conta existe.
        return Confere(senha, hash) && achou ? (id, nome, email, jogador) : null;
    }

    public bool PodePedirCodigo(string email) { using var vez = codigos.AttemptAcquire(email); return vez.IsAcquired; }

    /// <summary>Manda um código novo, se o email tem conta. Roda depois da resposta, que assim é igual nos dois casos.</summary>
    public async Task MandarCodigo(string email)
    {
        try
        {
            var codigo = RandomNumberGenerator.GetInt32(100_000_000).ToString("D8");
            await using var c = Comando("""
                insert into codigos (conta, codigo) select id, $2 from contas where email = $1
                on conflict (conta) do update set codigo = excluded.codigo, tentativas = 0, criado = now()
                returning (select nome from contas where email = $1)
                """, email, Resumo(codigo));
            if (await c.ExecuteScalarAsync() is not string nome) return;
            await correio.Enviar(email, "Código para trocar sua senha - Patas em Fuga", $"""
                Oi, {nome}!

                Seu código para trocar a senha no Patas em Fuga é:

                {codigo[..4]} {codigo[4..]}

                Ele vale por 15 minutos. Não passe este código para ninguém.
                Se você não pediu a troca, ignore este email: sua senha continua a mesma.
                """);
        }
        catch (Exception e) { log.LogError(e, "Falha ao criar o código de troca de senha"); }
    }

    /// <summary>Troca a senha, encerra todas as sessões e entra de novo; null se o código não serve.</summary>
    public async Task<Sessao?> TrocarSenha(string email, string codigo, string senha)
    {
        Guid conta; byte[] certo;
        // Cada tentativa conta antes de conferir, mesmo que venham várias ao mesmo tempo.
        await using (var c = Comando("""
            update codigos set tentativas = tentativas + 1
             where conta = (select id from contas where email = $1) and tentativas < 5 and criado > now() - interval '15 minutes'
            returning conta, codigo
            """, email))
        await using (var r = await c.ExecuteReaderAsync())
        {
            if (!await r.ReadAsync()) return null;
            (conta, certo) = (r.GetGuid(0), r.GetFieldValue<byte[]>(1));
        }
        if (!CryptographicOperations.FixedTimeEquals(certo, Resumo(codigo))) return null;
        await using (var c = Comando("""
            with usado as (delete from codigos where conta = $1 and codigo = $2 returning conta),
                 fora as (delete from sessoes where conta in (select conta from usado))
            update contas set senha = $3 where id in (select conta from usado)
            """, conta, certo, Embaralhar(senha)))
            if (await c.ExecuteNonQueryAsync() == 0) return null; // outro pedido usou o código antes
        return await Entrar(email, senha);
    }

    public async Task<Guid?> DaSessao(HttpRequest pedido)
    {
        var texto = pedido.Headers.Authorization.ToString();
        if (!texto.StartsWith("Bearer ") || texto.Length > 100) return null;
        await using var c = Comando("update sessoes set usada = now() where token = $1 and usada > now() - interval '180 days' returning conta", Resumo(texto[7..]));
        return (Guid?)await c.ExecuteScalarAsync();
    }

    public async Task Sair(HttpRequest pedido)
    {
        var texto = pedido.Headers.Authorization.ToString();
        if (!texto.StartsWith("Bearer ")) return;
        await using var c = Comando("delete from sessoes where token = $1", Resumo(texto[7..]));
        await c.ExecuteNonQueryAsync();
    }

    /// <summary>Se o apelido é o nome de uma conta que não é deste jogador.</summary>
    public async Task<bool> NomeDeOutro(string apelido, Guid jogador)
    {
        await using var c = Comando("select exists (select 1 from contas where chave = $1 and jogador <> $2)", Regras.Chave(apelido), jogador);
        return (bool)(await c.ExecuteScalarAsync())!;
    }

    /// <summary>Junta o que o aparelho mandou ao que já existia e devolve o total. Nada diminui, então a ordem dos envios não importa.</summary>
    public async Task<Estado> Juntar(Guid conta, Progresso p)
    {
        var itens = (p.Itens ?? []).OrderBy(i => i.Key, StringComparer.Ordinal).ToList();
        // Marca de cenário ou bicho que não existe mais é ignorada.
        var marcas = (p.Marcas ?? []).Where(m => m.Value is > 0 and <= Regras.MaximoMetros && Regras.MarcaConhecida(m.Key))
            .OrderBy(m => m.Key, StringComparer.Ordinal).ToList();
        await using (var con = await fonte.OpenConnectionAsync())
        await using (var tudo = new NpgsqlBatch(con)) // um lote só é uma transação só
        {
            // Os limites de linhas só existem para ninguém encher o banco.
            Juntar(tudo, """
                insert into aparelhos (conta, aparelho, ganhos) select $1, $2, $3
                 where (select count(*) from aparelhos where conta = $1 and aparelho <> $2) < 1000
                on conflict (conta, aparelho) do update set ganhos = greatest(aparelhos.ganhos, excluded.ganhos)
                """, conta, p.Aparelho, p.Ganhos);
            Juntar(tudo, """
                insert into itens (conta, item, preco) select $1, * from unnest($2::text[], $3::int[])
                 where (select count(*) from itens where conta = $1) < 300
                on conflict do nothing
                """, conta, itens.Select(i => i.Key).ToArray(), itens.Select(i => i.Value).ToArray());
            Juntar(tudo, """
                insert into marcas (conta, chave, metros) select $1, * from unnest($2::text[], $3::int[])
                on conflict (conta, chave) do update set metros = greatest(marcas.metros, excluded.metros)
                """, conta, marcas.Select(m => m.Key).ToArray(), marcas.Select(m => m.Value).ToArray());
            if (p.Uso is not null)
                Juntar(tudo, "update contas set uso = $2::jsonb where id = $1", conta, JsonSerializer.Serialize(p.Uso, JsonSerializerOptions.Web));
            await tudo.ExecuteNonQueryAsync();
        }
        await using var c = Comando("select (select coalesce(sum(ganhos), 0)::bigint from aparelhos where conta = $1 and aparelho <> $2), uso::text from contas where id = $1", conta, p.Aparelho);
        long outros; string? uso;
        await using (var r = await c.ExecuteReaderAsync()) { await r.ReadAsync(); outros = r.GetInt64(0); uso = r.IsDBNull(1) ? null : r.GetString(1); }
        return new(outros, await Mapa("select item, preco from itens where conta = $1", conta), await Mapa("select chave, metros from marcas where conta = $1", conta),
            await Mapa("select cenario, metros from recordes where jogador = (select jogador from contas where id = $1)", conta),
            uso is null ? null : JsonSerializer.Deserialize<Uso>(uso, JsonSerializerOptions.Web), await compras.DaConta(conta));
    }

    private async Task<Dictionary<string, int>> Mapa(string sql, Guid conta)
    {
        await using var c = Comando(sql, conta);
        await using var r = await c.ExecuteReaderAsync();
        var mapa = new Dictionary<string, int>();
        while (await r.ReadAsync()) mapa[r.GetString(0)] = r.GetInt32(1);
        return mapa;
    }

    private async Task<string> Abrir(Guid conta)
    {
        await using (var velhas = Comando("delete from sessoes where usada < now() - interval '180 days'")) await velhas.ExecuteNonQueryAsync();
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        await using var c = Comando("insert into sessoes (token, conta) values ($1, $2)", Resumo(token), conta);
        await c.ExecuteNonQueryAsync();
        return token;
    }

    private NpgsqlCommand Comando(string sql, params object[] valores)
    {
        var c = fonte.CreateCommand(sql);
        foreach (var v in valores) c.Parameters.AddWithValue(v);
        return c;
    }

    private static void Juntar(NpgsqlBatch lote, string sql, params object[] valores)
    {
        var c = new NpgsqlBatchCommand(sql);
        foreach (var v in valores) c.Parameters.AddWithValue(v);
        lote.BatchCommands.Add(c);
    }

    private static byte[] Resumo(string token) => SHA256.HashData(Encoding.UTF8.GetBytes(token));

    private static byte[] Derivar(string senha, byte[] sal, int voltas) => Rfc2898DeriveBytes.Pbkdf2(senha, sal, voltas, HashAlgorithmName.SHA512, 32);

    private static string Embaralhar(string senha)
    {
        var sal = RandomNumberGenerator.GetBytes(16);
        return $"{Voltas}.{Convert.ToBase64String(sal)}.{Convert.ToBase64String(Derivar(senha, sal, Voltas))}";
    }

    private static bool Confere(string senha, string guardada)
    {
        var p = guardada.Split('.');
        return CryptographicOperations.FixedTimeEquals(Derivar(senha, Convert.FromBase64String(p[1]), int.Parse(p[0])), Convert.FromBase64String(p[2]));
    }
}
