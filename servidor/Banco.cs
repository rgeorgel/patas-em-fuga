using Npgsql;

public record Linha(string Apelido, string Bicho, int Metros);
public record Resultado(int Posicao, int Metros, List<Linha> Top);

public class Banco(NpgsqlDataSource fonte)
{
    public async Task CriarTabelas()
    {
        await using var c = fonte.CreateCommand("""
            create table if not exists recordes (
                cenario text not null,
                jogador uuid not null,
                apelido text not null,
                bicho   text not null,
                metros  int  not null check (metros > 0),
                quando  timestamptz not null default now(),
                primary key (cenario, jogador)
            );
            create index if not exists recordes_top on recordes (cenario, metros desc, quando);

            -- Uma linha por corrida começada; some quando a marca é enviada, ou depois de um dia.
            create table if not exists partidas (
                id      uuid primary key default gen_random_uuid(),
                cenario text not null,
                inicio  timestamptz not null default now()
            );
            create index if not exists partidas_inicio on partidas (inicio);
            """);
        await c.ExecuteNonQueryAsync();
    }

    public async Task<bool> Responde(CancellationToken ct)
    {
        try { await using var c = fonte.CreateCommand("select 1"); await c.ExecuteScalarAsync(ct); return true; }
        catch (Exception e) when (e is NpgsqlException or TimeoutException) { return false; }
    }

    public async Task<Guid> Comecar(string cenario)
    {
        await using (var velhas = fonte.CreateCommand("delete from partidas where inicio < now() - interval '1 day'"))
            await velhas.ExecuteNonQueryAsync();
        await using var c = fonte.CreateCommand("insert into partidas (cenario) values ($1) returning id");
        c.Parameters.AddWithValue(cenario);
        return (Guid)(await c.ExecuteScalarAsync())!;
    }

    /// <summary>Gasta a partida e diz há quantos segundos ela começou; null se não existe ou já foi usada.</summary>
    public async Task<double?> Terminar(Guid partida, string cenario)
    {
        await using var c = fonte.CreateCommand(
            "delete from partidas where id = $1 and cenario = $2 returning extract(epoch from now() - inicio)::float8");
        c.Parameters.AddWithValue(partida);
        c.Parameters.AddWithValue(cenario);
        return (double?)await c.ExecuteScalarAsync();
    }

    public async Task<List<Linha>> Top(string cenario)
    {
        await using var c = fonte.CreateCommand(
            "select apelido, bicho, metros from recordes where cenario = $1 order by metros desc, quando limit 10");
        c.Parameters.AddWithValue(cenario);
        await using var r = await c.ExecuteReaderAsync();
        var lista = new List<Linha>();
        while (await r.ReadAsync()) lista.Add(new(r.GetString(0), r.GetString(1), r.GetInt32(2)));
        return lista;
    }

    /// <summary>Guarda só a melhor marca de cada jogador em cada cenário.</summary>
    public async Task<Resultado> Guardar(string cenario, Guid jogador, string apelido, string bicho, int metros)
    {
        await using (var c = fonte.CreateCommand("""
            insert into recordes (cenario, jogador, apelido, bicho, metros) values ($1, $2, $3, $4, $5)
            on conflict (cenario, jogador) do update
               set apelido = excluded.apelido, bicho = excluded.bicho, metros = excluded.metros, quando = now()
             where excluded.metros > recordes.metros
            """))
        {
            c.Parameters.AddWithValue(cenario);
            c.Parameters.AddWithValue(jogador);
            c.Parameters.AddWithValue(apelido);
            c.Parameters.AddWithValue(bicho);
            c.Parameters.AddWithValue(metros);
            await c.ExecuteNonQueryAsync();
        }
        await using var p = fonte.CreateCommand("""
            select eu.metros, (select count(*)::int + 1 from recordes r where r.cenario = eu.cenario
                   and (r.metros > eu.metros or (r.metros = eu.metros and r.quando < eu.quando)))
              from recordes eu where eu.cenario = $1 and eu.jogador = $2
            """);
        p.Parameters.AddWithValue(cenario);
        p.Parameters.AddWithValue(jogador);
        int melhor, posicao;
        await using (var r = await p.ExecuteReaderAsync()) { await r.ReadAsync(); melhor = r.GetInt32(0); posicao = r.GetInt32(1); }
        return new(posicao, melhor, await Top(cenario));
    }
}
