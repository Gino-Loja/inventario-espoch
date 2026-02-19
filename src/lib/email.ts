import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_EMAIL = process.env.RESEND_FROM ?? "no-reply@example.com";
const BASE_URL = process.env.BETTER_AUTH_BASE_URL ?? "http://localhost:3000";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: SendEmailOptions): Promise<void> {
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  } catch (error) {
    console.error("Failed to send email:", error);
    throw error;
  }
}

export function sendVerificationEmail(
  email: string,
  verificationUrl: string
): Promise<void> {
  return sendEmail({
    to: email,
    subject: "Verifica tu correo electronico",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #333; font-size: 24px; margin-bottom: 20px;">
          Verifica tu correo electronico
        </h1>
        <p style="color: #666; font-size: 16px; margin-bottom: 24px;">
          Haz clic en el siguiente enlace para verificar tu correo electronico:
        </p>
        <a href="${verificationUrl}" style="display: inline-block; background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 500;">
          Verificar correo
        </a>
        <p style="color: #999; font-size: 14px; margin-top: 24px;">
          Si no solicitaste este correo, puedes ignorarlo.
        </p>
      </div>
    `,
    text: `Verifica tu correo electronico visitando: ${verificationUrl}`,
  });
}

export function sendPasswordResetEmail(
  email: string,
  resetUrl: string
): Promise<void> {
  return sendEmail({
    to: email,
    subject: "Restablece tu contrasena",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #333; font-size: 24px; margin-bottom: 20px;">
          Restablece tu contrasena
        </h1>
        <p style="color: #666; font-size: 16px; margin-bottom: 24px;">
          Haz clic en el siguiente enlace para restablecer tu contrasena:
        </p>
        <a href="${resetUrl}" style="display: inline-block; background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 500;">
          Restablecer contrasena
        </a>
        <p style="color: #999; font-size: 14px; margin-top: 24px;">
          Este enlace expirara en 1 hora. Si no solicitaste este correo, puedes ignorarlo.
        </p>
      </div>
    `,
    text: `Restablece tu contrasena visitando: ${resetUrl}`,
  });
}
