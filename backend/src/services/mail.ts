import { createTransport } from "nodemailer";
import { config } from "../config.js";

const transport = config.smtp
  ? createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

export async function sendMail(to: string, subject: string, text: string) {
  if (!transport) {
    console.log(`\n[почта не настроена] Письмо для ${to}: ${text}\n`);
    return;
  }
  await transport.sendMail({ from: config.smtp!.from, to, subject, text });
}
