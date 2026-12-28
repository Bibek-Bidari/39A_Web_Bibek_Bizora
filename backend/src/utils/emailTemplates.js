export function resetPasswordEmail(link, minutes = 30) {
  const text =
    `We received a request to reset your Bizora password.\n\n` +
    `Open this link to choose a new one (valid for ${minutes} minutes):\n` +
    `${link}\n\n` +
    `If you did not ask for this, ignore this email; your password has not changed.`;

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
      <h2 style="margin-bottom: 8px;">Reset your Bizora password</h2>
      <p style="color: #475569; line-height: 1.5;">
        We received a request to reset the password on your account.
        This link is valid for ${minutes} minutes.
      </p>
      <p style="margin: 24px 0;">
        <a href="${link}"
           style="display: inline-block; background: #2563eb; color: #ffffff;
                  text-decoration: none; font-weight: 600; padding: 12px 20px;
                  border-radius: 8px;">
          Choose a new password
        </a>
      </p>
      <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
        Or paste this link into your browser:<br />
        <a href="${link}" style="color: #1d4ed8; word-break: break-all;">${link}</a>
      </p>
      <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
      <p style="color: #94a3b8; font-size: 12px;">
        If you did not ask to reset your password, you can ignore this email.
      </p>
    </div>`;

  return { text, html };
}
