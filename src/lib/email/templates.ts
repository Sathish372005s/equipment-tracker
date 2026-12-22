import { escapeHtml } from "@/lib/utils";

interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const wrapEmailLayout = (title: string, bodyContent: string): string => {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f6f9;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
            <tr>
              <td style="background-color:#0f172a;padding:24px 32px;">
                <p style="margin:0;font-size:18px;font-weight:700;letter-spacing:0.04em;color:#ffffff;">
                  EyeROV <span style="font-weight:400;color:#94a3b8;">Equipment Tracker</span>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${bodyContent}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;">
                <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                  This is an automated security email from EyeROV Equipment Tracker. If you did not request this action, you can safely ignore this message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

export const buildOtpVerificationEmail = (
  name: string,
  otp: string,
  expiresInMinutes = 5,
): RenderedEmail => {
  const safeName = escapeHtml(name);
  const safeOtp = escapeHtml(otp);
  const subject = "Verify your email – EyeROV Equipment Tracker";

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#0f172a;">Verify your email address</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">
      Hi ${safeName}, thanks for registering with EyeROV Equipment Tracker. Use the one-time verification code below to confirm your email address.
    </p>
    <div style="margin:24px 0;padding:20px;background-color:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;text-align:center;">
      <span style="display:inline-block;font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:10px;color:#0f172a;padding-left:10px;">
        ${safeOtp}
      </span>
    </div>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#475569;">
      This code expires in <strong>${expiresInMinutes} minutes</strong> and can only be used once.
    </p>
    <p style="margin:0;font-size:14px;line-height:1.6;color:#64748b;">
      For your security, never share this verification code with anyone.
    </p>
  `;

  const text = [
    `Hi ${name},`,
    "",
    "Use the verification code below to confirm your email address for EyeROV Equipment Tracker:",
    "",
    otp,
    "",
    `This code expires in ${expiresInMinutes} minutes and can only be used once.`,
    "Never share this code with anyone.",
  ].join("\n");

  return {
    subject,
    html: wrapEmailLayout(subject, body),
    text,
  };
};

