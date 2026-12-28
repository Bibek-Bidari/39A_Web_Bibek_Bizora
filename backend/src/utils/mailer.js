import nodemailer from "nodemailer";

let cachedTransporter = null;

async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const mode = process.env.MAIL_MODE || "console";

  if (mode === "smtp") {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    return cachedTransporter;
  }

  if (mode === "ethereal") {
    const account = await nodemailer.createTestAccount();
    console.log("[mail] Ethereal test inbox:", account.user);
    cachedTransporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
    });
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({ jsonTransport: true });
  return cachedTransporter;
}

export async function sendMail({ to, subject, text, html }) {
  const transporter = await getTransporter();
  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || "Bizora <no-reply@bizora.app>",
    to,
    subject,
    text,
    html,
  });

  if ((process.env.MAIL_MODE || "console") === "console") {
    console.log(`[mail] -> ${to} | ${subject}`);
    console.log(text);
  } else {
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) console.log(`[mail] Preview: ${preview}`);
  }
}
