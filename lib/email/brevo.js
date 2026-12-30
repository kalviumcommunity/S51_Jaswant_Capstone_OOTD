const BREVO_EMAIL_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const REQUEST_TIMEOUT_MS = 10_000;

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getBrevoConfig(env = process.env) {
  const apiKey = (env.BREVO_API_KEY || '').trim();
  const senderEmail = (env.BREVO_SENDER_EMAIL || '').trim();
  const senderName = (env.BREVO_SENDER_NAME || 'OOTD').trim() || 'OOTD';
  const appUrl = (env.APP_URL || '').trim();

  return {
    apiKey,
    senderEmail,
    senderName,
    appUrl,
    isConfigured: Boolean(apiKey && senderEmail),
  };
}

export function isBrevoConfigured(env = process.env) {
  return getBrevoConfig(env).isConfigured;
}

/**
 * Builds a canonical password-reset URL strictly from APP_URL (never untrusted Host headers).
 * Prevents Host-header poisoning / reset-link hijacking.
 */
export function buildPasswordResetUrl({ email, token, appUrl, isProduction = process.env.NODE_ENV === 'production' }) {
  const rawBase = (appUrl || (isProduction ? '' : 'http://localhost:3000')).trim();
  if (!rawBase) {
    throw new Error('APP_URL is required in production to construct password reset links.');
  }

  let parsed;
  try {
    parsed = new URL(rawBase);
  } catch {
    throw new Error('APP_URL must be a valid absolute URL.');
  }

  if (isProduction && parsed.protocol !== 'https:') {
    throw new Error('APP_URL must use https:// in production.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('APP_URL must use http:// or https://.');
  }

  const resetUrl = new URL('/reset-password', parsed.origin);
  resetUrl.searchParams.set('email', email);
  resetUrl.searchParams.set('token', token);
  return resetUrl.toString();
}

export function buildPasswordResetEmailPayload({
  senderEmail,
  senderName,
  toEmail,
  toName,
  resetUrl,
  expiryMinutes = 15,
}) {
  const safeName = escapeHtml(toName || 'there');
  const safeUrl = escapeHtml(resetUrl);

  const subject = 'Reset your OOTD password';
  const textContent = [
    `Hi ${toName || 'there'},`,
    '',
    'We received a request to reset your OOTD account password.',
    `Use this link within ${expiryMinutes} minutes to set a new password:`,
    resetUrl,
    '',
    'If you did not request a password reset, you can safely ignore this email.',
    'This link can only be used once.',
  ].join('\n');

  const htmlContent = `
<!doctype html>
<html lang="en">
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; line-height: 1.5; max-width: 560px; margin: 0 auto; padding: 24px;">
    <h2 style="margin: 0 0 12px;">Reset your OOTD password</h2>
    <p>Hi ${safeName},</p>
    <p>We received a request to reset your OOTD account password. This single-use link expires in <strong>${expiryMinutes} minutes</strong>.</p>
    <p style="margin: 24px 0;">
      <a href="${safeUrl}" style="display: inline-block; background-color: #e60023; color: #ffffff; text-decoration: none; font-weight: 600; padding: 12px 24px; border-radius: 9999px;">
        Reset Password
      </a>
    </p>
    <p style="font-size: 13px; color: #4b5563;">If the button does not work, copy and paste this link into your browser:</p>
    <p style="font-size: 12px; color: #374151; word-break: break-all;">${safeUrl}</p>
    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
    <p style="font-size: 12px; color: #6b7280;">If you did not request this reset, you can safely ignore this email. Your password will remain unchanged until you use the link above.</p>
  </body>
</html>`.trim();

  return {
    sender: { name: senderName || 'OOTD', email: senderEmail },
    to: [{ email: toEmail, name: toName || toEmail }],
    subject,
    htmlContent,
    textContent,
  };
}

/**
 * Sends a transactional password-reset email via Brevo's HTTPS API.
 * Strictly server-side; never logs API keys, reset tokens, or recipient addresses.
 */
export async function sendPasswordResetEmail({
  toEmail,
  toName,
  resetToken,
  env = process.env,
  fetchImpl = globalThis.fetch,
}) {
  if (typeof window !== 'undefined') {
    throw new Error('lib/email/brevo.js must only run on the server.');
  }

  const config = getBrevoConfig(env);
  if (!config.isConfigured) {
    return { sent: false, reason: 'not_configured' };
  }

  let resetUrl;
  try {
    resetUrl = buildPasswordResetUrl({
      email: toEmail,
      token: resetToken,
      appUrl: config.appUrl,
      isProduction: env.NODE_ENV === 'production',
    });
  } catch {
    return { sent: false, reason: 'invalid_app_url' };
  }

  const payload = buildPasswordResetEmailPayload({
    senderEmail: config.senderEmail,
    senderName: config.senderName,
    toEmail,
    toName,
    resetUrl,
    expiryMinutes: 15,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetchImpl(BREVO_EMAIL_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-key': config.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      return { sent: false, reason: `http_${res.status}` };
    }

    let messageId = '';
    try {
      const data = await res.json();
      messageId = typeof data?.messageId === 'string' ? data.messageId : '';
    } catch {
      messageId = '';
    }

    return { sent: true, messageId };
  } catch (err) {
    return {
      sent: false,
      reason: err?.name === 'AbortError' ? 'timeout' : 'network_error',
    };
  } finally {
    clearTimeout(timeout);
  }
}
