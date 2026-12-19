import { Injectable, InternalServerErrorException } from '@nestjs/common';

const BREVO_SEND_EMAIL_URL = 'https://api.brevo.com/v3/smtp/email';
const BREVO_REQUEST_TIMEOUT_MS = 10_000;
const DEFAULT_SENDER_NAME = 'IntelliSupport AI';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

@Injectable()
export class MailService {
  async sendEmail({ to, subject, html }: SendEmailInput): Promise<void> {
    const apiKey = process.env.BREVO_API_KEY?.trim();

    if (!apiKey) {
      throw new InternalServerErrorException('Brevo API key is not configured');
    }

    const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim();

    if (!senderEmail) {
      throw new InternalServerErrorException(
        'Brevo sender email is not configured',
      );
    }

    const senderName =
      process.env.BREVO_SENDER_NAME?.trim() || DEFAULT_SENDER_NAME;

    const response = await fetch(BREVO_SEND_EMAIL_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(BREVO_REQUEST_TIMEOUT_MS),
    }).catch((error: unknown) => {
      console.error('[Brevo] Email request failed', error);

      throw new InternalServerErrorException('Unable to send email');
    });

    if (!response.ok) {
      console.error(
        `[Brevo] Email request rejected with status ${response.status}`,
        await response.text(),
      );

      throw new InternalServerErrorException('Unable to send email');
    }
  }
}
