using System.Text;
using System.Text.RegularExpressions;

/// <summary>O que o servidor aceita. Cenário ou bicho novo no jogo entra aqui também (testes/ranking.test.js confere).</summary>
public static partial class Regras
{
    public static readonly HashSet<string> Cenarios = ["rua", "sala", "telhado", "castelo", "gigante", "mar", "espaco", "viagem"];

    // Revezamento (js/revezamento.js): cada cenário tem mais um ranking, "rua-trio", e o recorde fica em "trio:rua".
    private const string Trio = "trio";
    public static bool RankingConhecido(string id) => Cenarios.Contains(id.EndsWith("-" + Trio, StringComparison.Ordinal) ? id[..^(Trio.Length + 1)] : id);
    public static readonly HashSet<string> Bichos = ["gato", "cachorro", "coelho", "papagaio", "raposa", "morsa", "tartaruga", "capivara"];

    // O que a Play Store vende. Espelha PRODUTOS em js/compras.js.
    public static readonly HashSet<string> Produtos = ["apoiador", "pacote_estelar", "pacote_terror", "pacote_guarda_roupa"];

    public const int MaximoMetros = 100_000;

    // A raposa em arrancada é o mais rápido que existe no jogo: 1,07 × 1,5.
    private const double MaisRapido = 1.61;

    /// <summary>Menor tempo possível, em segundos, para correr essa distância. Espelha "cruzeiro" em js/corrida.js.</summary>
    public static double TempoMinimo(int metros)
    {
        double segundos = 0;
        for (var d = 0; d < metros; d += 10)
        {
            var passo = Math.Min(10, metros - d);
            var v = 9.5 + (d + passo) / 75.0;
            if (v > 20) v = Math.Min(26, 20 + (v - 20) * .15);
            segundos += passo / (v * MaisRapido);
        }
        return segundos;
    }

    /// <summary>Apelido limpo (2 a 12 letras, números, espaço, _ ou -), ou null se não serve.</summary>
    public static string? Apelido(string? texto)
    {
        if (texto is null || texto.Length > 60) return null;
        try { texto = Espacos().Replace(texto.Normalize(NormalizationForm.FormC), " ").Trim(); }
        catch (ArgumentException) { return null; } // Unicode quebrado
        return Permitido().IsMatch(texto) ? texto : null;
    }

    // Em qualquer parte do apelido, e só quando é o apelido inteiro (dentro de outra palavra seriam inocentes).
    private static readonly string[] Feias = ["caralho", "porra", "buceta", "boceta", "putinh", "putari", "foder", "fodase", "cuzao", "cuzinho", "merda", "piroca", "punhet", "xoxota",
        "arrombad", "vagabund", "nazista", "hitler", "estupr", "pedofil", "porno", "fuck", "shit", "bitch", "nigger", "nigga", "faggot"];
    private static readonly HashSet<string> FeiasInteiras = ["cu", "puta", "puto", "pica", "viado", "bosta", "sexo", "anal", "penis", "vagina", "nazi", "fdp", "vsf", "vtnc", "pqp", "cunt", "sex", "porn"];

    /// <summary>Se o apelido tem palavrão, mesmo com acento, número no lugar de letra ou letra repetida. Não pega tudo: para o resto há a denúncia.</summary>
    public static bool Improprio(string apelido)
    {
        // Acentos à mão: na imagem Alpine o .NET roda sem os dados de idioma, e Normalize não os separa.
        const string de = "áàâãäéèêëíìîïóòôõöúùûüçñ013457", para = "aaaaaeeeeiiiiooooouuuucnoieast";
        var letras = new string(apelido.ToLowerInvariant().Select(c => de.IndexOf(c) is >= 0 and var i ? para[i] : c).Where(c => c is >= 'a' and <= 'z').ToArray());
        return new[] { letras, Repetidas().Replace(letras, "$1$1"), Repetidas().Replace(letras, "$1") }.Any(t => FeiasInteiras.Contains(t) || Feias.Any(t.Contains));
    }

    /// <summary>Token de compra da Play Store: letras, números e alguns sinais.</summary>
    public static bool TokenDeCompra(string? texto) => texto is not null && FormaDeToken().IsMatch(texto);

    /// <summary>Nome de usuário (3 a 12 letras, números, _ ou -, sem espaço), ou null se não serve.</summary>
    public static string? Usuario(string? texto) => Apelido(texto) is { Length: >= 3 } nome && !nome.Contains(' ') ? nome : null;

    /// <summary>Email em minúsculas, ou null se não parece um.</summary>
    public static string? Email(string? texto)
    {
        texto = texto?.Trim();
        return texto is { Length: <= 254 } && FormaDeEmail().IsMatch(texto) ? texto.ToLowerInvariant() : null;
    }

    /// <summary>Senha de 8 a 100 caracteres, com os acentos numa forma só (cada celular escreve de um jeito), ou null.</summary>
    public static string? Senha(string? texto)
    {
        if (texto is not { Length: >= 8 and <= 100 }) return null;
        try { return texto.Normalize(NormalizationForm.FormC); } catch (ArgumentException) { return null; }
    }

    /// <summary>Forma usada para comparar nomes: maiúscula e minúscula são iguais.</summary>
    public static string Chave(string texto) => texto.Trim().ToLowerInvariant();

    public static bool MarcaConhecida(string chave) => chave.Split(':') is [var bicho, var cenario] && (bicho == Trio || Bichos.Contains(bicho)) && Cenarios.Contains(cenario);

    public static bool Vale(Progresso p) => p.Aparelho != Guid.Empty && p.Ganhos is >= 0 and <= 100_000_000
        && (p.Itens is null || p.Itens.Count <= 300 && p.Itens.All(i => Codigo().IsMatch(i.Key) && i.Value is >= 0 and <= 1_000_000))
        && (p.Uso is not { } u || new[] { u.Bicho, u.Cenario, u.Usando, u.Roupa }.All(Serve)
            && new[] { u.Skins, u.Casa }.All(d => d is null || d.Count <= 50 && d.All(s => Codigo().IsMatch(s.Key) && Serve(s.Value))));

    private static bool Serve(string? codigo) => codigo is null || Codigo().IsMatch(codigo);

    [GeneratedRegex(@"\A[a-z0-9:_-]{1,40}\z")] private static partial Regex Codigo();
    [GeneratedRegex(@"\A[^\s@\p{C}]{1,64}@[^\s@\p{C}]+\.[^\s@.\p{C}]{2,}\z")] private static partial Regex FormaDeEmail();
    [GeneratedRegex(@"(.)\1+")] private static partial Regex Repetidas();
    [GeneratedRegex(@"\A[A-Za-z0-9._~-]{10,1500}\z")] private static partial Regex FormaDeToken();
    [GeneratedRegex(@"\s+")] private static partial Regex Espacos();
    [GeneratedRegex(@"\A[\p{L}\p{Nd} _-]{2,12}\z")] private static partial Regex Permitido();
}
