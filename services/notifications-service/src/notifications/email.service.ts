import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter;
  private readonly fromAddress: string;
  private readonly isEnabled: boolean;

  constructor(private readonly configService: ConfigService) {
    const smtpHost = this.configService.get<string>('SMTP_HOST');
    const smtpPort = this.configService.get<number>('SMTP_PORT') || 587;
    const smtpUser = this.configService.get<string>('SMTP_USER');
    const smtpPass = this.configService.get<string>('SMTP_PASS');
    this.fromAddress =
      this.configService.get<string>('SMTP_FROM') || 'CRM System <noreply@crm.local>';

    // Email отправка включена только при наличии SMTP_HOST
    this.isEnabled = !!smtpHost;

    if (this.isEnabled) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: smtpUser && smtpPass ? { user: smtpUser, pass: smtpPass } : undefined,
      });
      this.logger.log(`EmailService initialized: ${smtpHost}:${smtpPort} (user: ${smtpUser || 'anonymous'})`);
    } else {
      // В dev-режиме создаём Ethereal/console транспорт для логирования писем
      this.logger.warn(
        'SMTP_HOST is not set. Emails will be logged to console only (dev mode). ' +
        'Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM in .env to enable real sending.',
      );
      // jsonTransport логирует письмо как JSON вместо отправки
      this.transporter = nodemailer.createTransport({ jsonTransport: true });
    }
  }

  /**
   * Отправляет email-уведомление пользователю.
   * В dev-режиме (без SMTP_HOST) письмо логируется в консоль.
   */
  async sendNotification(
    to: string,
    subject: string,
    textBody: string,
    htmlBody?: string,
  ): Promise<boolean> {
    try {
      const info = await this.transporter.sendMail({
        from: this.fromAddress,
        to,
        subject,
        text: textBody,
        html: htmlBody || this.buildHtmlTemplate(subject, textBody),
      });

      if (this.isEnabled) {
        this.logger.log(`Email sent to ${to}: subject="${subject}" messageId=${info.messageId}`);
      } else {
        // В dev-режиме jsonTransport возвращает JSON строку с содержимым письма
        this.logger.debug(
          `[DEV] Email would be sent to ${to}: subject="${subject}" | body="${textBody}"`,
        );
      }
      return true;
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}: ${error.message}`, error.stack);
      return false;
    }
  }

  /**
   * Базовый HTML-шаблон письма
   */
  private buildHtmlTemplate(title: string, body: string): string {
    return `
<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #f4f4f5; }
    .container { max-width: 600px; margin: 32px auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .header { background: #2563EB; color: white; padding: 24px 32px; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 600; }
    .content { padding: 24px 32px; color: #374151; line-height: 1.6; }
    .footer { padding: 16px 32px; background: #f9fafb; border-top: 1px solid #e5e7eb; font-size: 12px; color: #9ca3af; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Soft Collection CRM</h1>
    </div>
    <div class="content">
      <h2 style="margin-top:0; color:#111827;">${title}</h2>
      <p>${body.replace(/\n/g, '<br>')}</p>
    </div>
    <div class="footer">
      Это автоматическое уведомление от Soft Collection CRM.<br>
      Чтобы управлять уведомлениями, перейдите в Настройки → Уведомления.
    </div>
  </div>
</body>
</html>
    `.trim();
  }
}
