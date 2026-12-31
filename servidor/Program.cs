using System.Threading.RateLimiting;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);
var conexao = Conexao(builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Defina ConnectionStrings__DefaultConnection."));
var origens = (builder.Configuration["Cors:Origens"] ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
var limite = builder.Configuration.GetValue("LimitePorMinuto", 120);

builder.WebHost.ConfigureKestrel(k => k.Limits.MaxRequestBodySize = 4096);
builder.Services.AddSingleton(NpgsqlDataSource.Create(conexao));
builder.Services.AddSingleton<Banco>();
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(origens).WithMethods("GET", "POST").WithHeaders("Content-Type")
    .SetPreflightMaxAge(TimeSpan.FromHours(1))));
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("ip", http => RateLimitPartition.GetFixedWindowLimiter(Ip(http),
        _ => new FixedWindowRateLimiterOptions { Window = TimeSpan.FromMinutes(1), PermitLimit = limite, QueueLimit = 0 }));
});

var app = builder.Build();
await app.Services.GetRequiredService<Banco>().CriarTabelas();
app.UseCors();
app.UseRateLimiter();

// live: só o processo. A outra confere também o banco.
app.MapGet("/health/live", () => "ok");
app.MapGet("/health", async (Banco banco, CancellationToken ct) => await banco.Responde(ct) ? Results.Ok("ok") : Results.StatusCode(503));

var api = app.MapGroup("/ranking/{cenario}").RequireRateLimiting("ip")
    .AddEndpointFilter(async (c, segue) => Regras.Cenarios.Contains((string)c.HttpContext.GetRouteValue("cenario")!)
        ? await segue(c) : Erro(404, "Cenário desconhecido."));

api.MapGet("", (string cenario, Banco banco) => banco.Top(cenario));

// O jogo avisa quando a corrida começa: é o relógio do servidor que diz quanto ela durou.
api.MapPost("/partidas", async (string cenario, Banco banco) => new { partida = await banco.Comecar(cenario) });

api.MapPost("", async (string cenario, Envio e, Banco banco) =>
{
    var apelido = Regras.Apelido(e.Apelido);
    if (apelido is null) return Erro(400, "Use de 2 a 12 letras ou números no apelido.");
    if (e.Bicho is null || !Regras.Bichos.Contains(e.Bicho) || e.Metros is < 1 or > Regras.MaximoMetros || e.Jogador == Guid.Empty)
        return Erro(400, "Marca inválida.");
    var segundos = await banco.Terminar(e.Partida, cenario);
    if (segundos is null) return Erro(409, "Esta corrida já foi enviada ou expirou.");
    // Folga de 3 s: o aviso de início pode demorar a chegar numa conexão ruim.
    if (segundos + 3 < Regras.TempoMinimo(e.Metros)) return Erro(422, "Distância impossível para o tempo de corrida.");
    return Results.Ok(await banco.Guardar(cenario, e.Jogador, apelido, e.Bicho, e.Metros));
});

app.Run();

static IResult Erro(int codigo, string texto) => Results.Json(new { erro = texto }, statusCode: codigo);

// O Npgsql só entende Host=...;Database=...; o Coolify mostra postgres://usuario:senha@servidor:5432/banco.
static string Conexao(string texto)
{
    if (!texto.StartsWith("postgres://") && !texto.StartsWith("postgresql://")) return texto;
    var url = new Uri(texto);
    var quem = url.UserInfo.Split(':', 2);
    var c = new NpgsqlConnectionStringBuilder
    {
        Host = url.Host, Port = url.Port > 0 ? url.Port : 5432, Database = Uri.UnescapeDataString(url.AbsolutePath.TrimStart('/')),
        Username = Uri.UnescapeDataString(quem[0]), Password = quem.Length > 1 ? Uri.UnescapeDataString(quem[1]) : null
    };
    if (url.Query.Contains("sslmode=require")) c.SslMode = SslMode.Require;
    return c.ConnectionString;
}

// Mesma ordem do LegalManager: Cloudflare, depois o último item que o nosso proxy anexou.
static string Ip(HttpContext http) =>
    http.Request.Headers["CF-Connecting-IP"].FirstOrDefault()
    ?? http.Request.Headers["X-Forwarded-For"].LastOrDefault()?.Split(',')[^1].Trim()
    ?? http.Connection.RemoteIpAddress?.ToString() ?? "?";

public record Envio(Guid Partida, Guid Jogador, string? Apelido, string? Bicho, int Metros);
