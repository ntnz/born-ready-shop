import nodemailer from "nodemailer";

const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_PORT === "465",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

type Person = { name: string; address: string };

// plain text emails only, keeps it simple.
// replyTo is so hitting reply goes to the artist (or buyer), not us
export async function sendMail(to: string, subject: string, text: string, replyTo?: Person) {
  if (!transport) {
    const rt = replyTo ? `Reply-To: ${replyTo.name} <${replyTo.address}>\n` : "";
    console.log(`--- email to ${to} ---\nSubject: ${subject}\n${rt}\n${text}\n---`);
    return;
  }
  try {
    await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text, replyTo });
  } catch (err) {
    // don't blow up the order just because email failed
    console.error("email failed", to, err);
  }
}
