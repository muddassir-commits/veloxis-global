import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.hostinger.com',
  port: parseInt(process.env.SMTP_PORT || '465', 10),
  secure: process.env.SMTP_SECURE === 'false' ? false : true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/** Logs in to the mail server without sending anything. Used by /api/health. */
export async function verifyEmailLogin(): Promise<boolean> {
  if (!process.env.SMTP_USER) return false;
  try {
    await transporter.verify();
    return true;
  } catch (error) {
    console.error('Email login check failed:', error);
    return false;
  }
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  attachments,
  replyTo,
}: {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: { filename: string; content: Buffer; contentType?: string }[];
  replyTo?: string;
}) {
  if (!process.env.SMTP_USER) {
    console.warn('SMTP credentials not configured. Skipping email send.');
    return { success: true, mock: true };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
      attachments,
      replyTo,
    });
    console.log('Message sent: %s', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error };
  }
}
