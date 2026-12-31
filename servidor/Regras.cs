using System.Text;
using System.Text.RegularExpressions;

/// <summary>O que o servidor aceita. Cenário ou bicho novo no jogo entra aqui também (testes/ranking.test.js confere).</summary>
public static partial class Regras
{
    public static readonly HashSet<string> Cenarios = ["rua", "sala", "telhado", "castelo", "gigante", "mar", "espaco"];
    public static readonly HashSet<string> Bichos = ["gato", "cachorro", "coelho", "papagaio", "raposa", "morsa", "tartaruga"];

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

    [GeneratedRegex(@"\s+")] private static partial Regex Espacos();
    [GeneratedRegex(@"\A[\p{L}\p{Nd} _-]{2,12}\z")] private static partial Regex Permitido();
}
