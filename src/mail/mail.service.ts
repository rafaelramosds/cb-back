import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendPasswordReset(to: string, resetLink: string): Promise<void> {
    const apiKey = this.config.get<string>('MAILGUN_API_KEY');
    const domain = this.config.get<string>('MAILGUN_DOMAIN');
    const baseUrl = this.config.get<string>('MAILGUN_API_BASE_URL', 'https://api.mailgun.net');
    const from = this.config.get<string>('EMAIL_FROM', 'noreply@bookbox.app');

    const endpoint = `${baseUrl}/v3/${domain}/messages`;
    const credentials = Buffer.from(`api:${apiKey}`).toString('base64');

    const body = new URLSearchParams({
      from,
      to,
      subject: 'BookBox — Redefinição de senha',
      html: this.resetPasswordHtml(resetLink),
      text: `Acesse o link para redefinir sua senha: ${resetLink}\n\nO link expira em 1 hora.`,
    });

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const errText = await response.text();
      this.logger.error(`Mailgun error ${response.status}: ${errText}`);

      if (process.env.NODE_ENV !== 'production') {
        this.logger.warn(`[DEV FALLBACK] Password reset link for ${to}: ${resetLink}`);
        return;
      }

      throw new InternalServerErrorException('Falha ao enviar e-mail');
    }

    this.logger.log(`Password reset email sent to ${to}`);
  }

  private resetPasswordHtml(resetLink: string): string {
    return `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3efe8;font-family:Georgia,serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0"
        style="background:#ffffff;border-radius:12px;border:1px solid #e8e0d4;overflow:hidden">
        <tr>
          <td style="background:#1c1410;padding:24px 32px">
            <p style="margin:0;color:#f97316;font-size:22px;font-weight:bold;letter-spacing:-0.5px">
              📚 BookBox
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px">
            <h1 style="margin:0 0 12px;font-size:22px;color:#1c1410">Redefinição de senha</h1>
            <p style="margin:0 0 24px;color:#5c4f3d;font-size:15px;line-height:1.6">
              Recebemos uma solicitação para redefinir a senha da sua conta. Clique no botão abaixo para criar uma nova senha.
            </p>
            <table cellpadding="0" cellspacing="0">
              <tr>
                <td style="border-radius:8px;background:#c84b00">
                  <a href="${resetLink}"
                    style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px">
                    Redefinir minha senha
                  </a>
                </td>
              </tr>
            </table>
            <p style="margin:24px 0 0;color:#9c8c77;font-size:13px;line-height:1.6">
              Este link expira em <strong>1 hora</strong>. Se você não solicitou a redefinição, ignore este e-mail — sua senha permanece a mesma.
            </p>
            <p style="margin:16px 0 0;color:#9c8c77;font-size:12px;word-break:break-all">
              Ou copie este link: ${resetLink}
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 32px;background:#f3efe8;border-top:1px solid #e8e0d4">
            <p style="margin:0;color:#9c8c77;font-size:12px">
              BookBox by Controlbox · Este e-mail foi gerado automaticamente, não responda.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  }
}
