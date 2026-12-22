import isEmpty from "lodash/isEmpty";
import trim from "lodash/trim";
import nodemailer, { type Transporter } from "nodemailer";

let cachedTransporter: Transporter | null = null;

interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

const getSmtpConfig = (): SmtpConfig => {
  const host = trim(process.env.SMTP_HOST ?? "");
  const port = Number(trim(process.env.SMTP_PORT ?? "587"));
  const user = trim(process.env.SMTP_USER ?? "");
  const pass = process.env.SMTP_PASSWORD ?? "";
  const from = trim(process.env.SMTP_FROM ?? "");

  if (
    isEmpty(host) ||
    Number.isNaN(port) ||
    isEmpty(user) ||
    isEmpty(pass) ||
    isEmpty(from)
  ) {
    throw new Error(
      "SMTP email configuration is incomplete. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and SMTP_FROM.",
    );
  }

  return { host, port, user, pass, from };
};

const getTransporter = (): { transporter: Transporter; from: string } => {
  const config = getSmtpConfig();

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });
  }

  return {
    transporter: cachedTransporter,
    from: config.from,
  };
};

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export const sendEmail = async (input: SendEmailInput): Promise<void> => {
  const { transporter, from } = getTransporter();

  await transporter.sendMail({
    from,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
};

