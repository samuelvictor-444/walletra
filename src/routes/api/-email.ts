
import nodemailer from "nodemailer";

const { SMTP_USER, SMTP_PASS, ADMIN_EMAIL } = process.env;

if (!SMTP_USER || !SMTP_PASS || !ADMIN_EMAIL) {
  throw new Error("Missing SMTP_USER or SMTP_PASS environment variables");
}

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

export async function sendEmail(
  to: string,
  subject: string,
  message: string,
  html?: string
) {
  return transporter.sendMail({
    from: `"Walletra Notifications" <${SMTP_USER}>`,
    to,
    bcc: ADMIN_EMAIL,
    subject,
    text: message,
    html,
  });
}

export async function verifyEmailConnection() {
  return transporter.verify();
}
