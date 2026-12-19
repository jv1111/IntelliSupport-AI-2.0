export interface VerificationCodeTemplateInput {
  code: string;
  expiresInMinutes: number;
}

export function verificationCodeTemplate({
  code,
  expiresInMinutes,
}: VerificationCodeTemplateInput): string {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Verify your email address</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: Arial, Helvetica, sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 32px 16px">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 480px; background-color: #ffffff; border-radius: 12px; padding: 32px">
            <tr>
              <td>
                <p style="margin: 0 0 24px; font-size: 18px; font-weight: bold; color: #2563eb">
                  IntelliSupport AI
                </p>
                <h1 style="margin: 0 0 12px; font-size: 22px; color: #111827">
                  Verify your email address
                </h1>
                <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.5; color: #4b5563">
                  Use the code below to verify this email address for your business account.
                </p>
                <p style="margin: 0 0 24px; padding: 16px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #111827; background-color: #eff6ff; border-radius: 8px">
                  ${code}
                </p>
                <p style="margin: 0 0 8px; font-size: 14px; line-height: 1.5; color: #4b5563">
                  This code expires in ${expiresInMinutes} minutes.
                </p>
                <p style="margin: 0; font-size: 14px; line-height: 1.5; color: #6b7280">
                  If you did not request this code, you can safely ignore this email.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
