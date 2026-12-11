export function createEmailService(config, fetchImpl = fetch) {
  const sendEmail = async ({ toEmail, toName, subject, htmlContent, textContent }) => {
    if (!config.BREVO_API_KEY) {
      return {
        sent: false,
        skipped: true,
        reason: 'BREVO_API_KEY is not configured',
      };
    }

    const response = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': config.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: {
          name: config.EMAIL_FROM_NAME,
          email: config.EMAIL_FROM_ADDRESS,
        },
        to: [{ email: toEmail, name: toName || toEmail }],
        subject,
        htmlContent,
        textContent,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new Error(`Brevo API error (${response.status}): ${errorText}`);
    }

    const data = await response.json().catch(() => ({}));
    return {
      sent: true,
      messageId: data.messageId || null,
    };
  };

  return {
    sendEmail,
    async sendPasswordResetEmail({ toEmail, toName, resetUrl }) {
      return sendEmail({
        toEmail,
        toName,
        subject: 'Reset your SafeWay Travel Advisory password',
        htmlContent: `
          <div style="font-family: Inter, Arial, sans-serif; color: #0f172a; line-height: 1.6;">
            <h2 style="color: #0a1628;">Password Reset Request</h2>
            <p>Hello ${toName || 'Traveler'},</p>
            <p>We received a request to reset your password. This link expires in 1 hour:</p>
            <p><a href="${resetUrl}" style="display:inline-block;padding:10px 18px;background:#0d9488;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Reset Password</a></p>
            <p>If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
        textContent: `Reset your SafeWay password using this link (valid for 1 hour): ${resetUrl}`,
      });
    },
  };
}
