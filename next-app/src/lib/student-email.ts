import nodemailer from "nodemailer";
import type { SmtpSettings } from "@/lib/types";

type MailConfig = {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
};

let transporter: nodemailer.Transporter | null = null;
let transporterCacheKey = "";

function getMailConfig(): MailConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const portRaw = process.env.SMTP_PORT?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim();

  if (!host || !portRaw || !user || !pass || !from) {
    return null;
  }

  const port = Number(portRaw);
  if (!Number.isInteger(port) || port <= 0) return null;

  return { host, port, user, pass, from };
}

function getMailConfigFromSettings(settings?: SmtpSettings | null): MailConfig | null {
  if (!settings || !settings.enabled) return null;
  const host = settings.host.trim();
  const port = Number(settings.port.trim());
  const user = settings.user.trim();
  const pass = settings.pass.trim();
  const from = settings.from.trim();

  if (!host || !Number.isInteger(port) || port <= 0 || !user || !pass || !from) {
    return null;
  }

  return { host, port, user, pass, from };
}

function getTransporter(config: MailConfig) {
  const cacheKey = `${config.host}|${config.port}|${config.user}`;
  if (transporter && transporterCacheKey === cacheKey) return transporter;

  transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });
  transporterCacheKey = cacheKey;

  return transporter;
}

function resolveMailConfig(settings?: SmtpSettings | null) {
  return getMailConfigFromSettings(settings) || getMailConfig();
}

export async function sendStudentWelcomeEmail(input: {
  fullName: string;
  email: string;
  smtpSettings?: SmtpSettings | null;
}): Promise<boolean> {
  const config = resolveMailConfig(input.smtpSettings);
  if (!config) return false;

  const transport = getTransporter(config);
  const safeName = input.fullName.trim() || "Student";

  await transport.sendMail({
    from: config.from,
    to: input.email,
    subject: "Welcome to Dhaka English Lab",
    text: `Hi ${safeName},

Welcome to Dhaka English Lab.

Your student account has been created successfully. You can now log in to your student panel and continue your learning journey.

Student panel: ${process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000"}/student/login

Best regards,
Dhaka English Lab Team`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height:1.6; color:#1a2440;">
        <h2 style="margin:0 0 12px;">Welcome to Dhaka English Lab</h2>
        <p>Hi ${safeName},</p>
        <p>Your student account has been created successfully.</p>
        <p>
          You can now log in to your student panel and continue your learning journey.
        </p>
        <p>
          <a href="${process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000"}/student/login" style="display:inline-block;background:#1f2d57;color:#ffffff;padding:10px 16px;border-radius:8px;text-decoration:none;">
            Go to Student Panel
          </a>
        </p>
        <p style="margin-top:20px;">Best regards,<br/>Dhaka English Lab Team</p>
      </div>
    `,
  });

  return true;
}

export async function sendSmtpTestEmail(input: {
  to: string;
  smtpSettings?: SmtpSettings | null;
}) {
  const config = resolveMailConfig(input.smtpSettings);
  if (!config) {
    throw new Error("SMTP settings are incomplete. Save valid SMTP settings first.");
  }

  const to = input.to.trim().toLowerCase();
  if (!to || !to.includes("@")) {
    throw new Error("Please provide a valid test email address.");
  }

  const transport = getTransporter(config);
  await transport.sendMail({
    from: config.from,
    to,
    subject: "SMTP Test Email - Dhaka English Lab",
    text: `SMTP setup is working.\n\nThis is a test email from Dhaka English Lab admin dashboard.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height:1.6; color:#1a2440;">
        <h2 style="margin:0 0 12px;">SMTP setup is working</h2>
        <p>This is a test email from Dhaka English Lab admin dashboard.</p>
      </div>
    `,
  });
}
