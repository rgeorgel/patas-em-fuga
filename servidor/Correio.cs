using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

/// <summary>Envia email por SMTP (Resend em produção, Mailpit aqui). Sem Smtp:Host, Email:De ou senha, fica desligado.</summary>
public class Correio(IConfiguration config, ILogger<Correio> log)
{
    private readonly string host = config["Smtp:Host"] ?? "", usuario = config["Smtp:Usuario"] ?? "", senha = config["Smtp:Senha"] ?? "", de = config["Email:De"] ?? "";
    private readonly int porta = config.GetValue("Smtp:Porta", 587);

    public bool Ligado => host != "" && de != "" && (usuario == "" || senha != "");

    /// <summary>Não lança: quem pediu já recebeu a resposta, e a falha vai para o log, sem o endereço.</summary>
    public async Task Enviar(string para, string assunto, string texto)
    {
        try
        {
            var m = new MimeMessage { Subject = assunto, Body = new TextPart("plain") { Text = texto } };
            m.From.Add(MailboxAddress.Parse(de));
            m.To.Add(new MailboxAddress(null, para));
            using var smtp = new SmtpClient { Timeout = 15_000 };
            // Com senha, só com conexão cifrada.
            await smtp.ConnectAsync(host, porta, porta == 465 ? SecureSocketOptions.SslOnConnect : usuario != "" ? SecureSocketOptions.StartTls : SecureSocketOptions.StartTlsWhenAvailable);
            if (usuario != "") await smtp.AuthenticateAsync(usuario, senha);
            await smtp.SendAsync(m);
            await smtp.DisconnectAsync(true);
            log.LogInformation("Email enviado: {Assunto}", assunto);
        }
        catch (Exception e) { log.LogError("Falha ao enviar email por {Host}:{Porta}: {Tipo}", host, porta, e.GetType().Name + (e is SmtpCommandException c ? $" {c.StatusCode}" : "")); }
    }
}
