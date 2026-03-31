// ═══════════════════════════════════════════════════════════════════════════
//  emailTemplates.js — Reusable email templates for ExecutiveCab
//
//  All templates follow the ExecutiveCab brand guidelines with dark theme,
//  gold accents, and professional typography.
// ═══════════════════════════════════════════════════════════════════════════

const currentYear = new Date().getFullYear();

// ─── Base wrapper for all emails ───────────────────────────────────────────
function baseTemplate({ preheader, content }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>ExecutiveCab</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  ${preheader ? `<div style="display: none; max-height: 0; overflow: hidden;">${preheader}</div>` : ''}
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #0a0a0a;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="520" style="max-width: 520px; width: 100%;">
          <!-- Logo / Brand -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <span style="font-size: 22px; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase; color: #e8e4df;">EXECUTIVE</span>
              <span style="font-size: 10px; font-weight: 300; letter-spacing: 0.5em; text-transform: uppercase; color: rgba(255,255,255,0.3); margin-left: 6px;">RIDE</span>
            </td>
          </tr>
          <!-- Card -->
          <tr>
            <td style="background: linear-gradient(180deg, #1a1a1a 0%, #141414 100%); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 48px 40px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top: 32px;">
              <p style="margin: 0; font-size: 11px; color: rgba(255,255,255,0.15); line-height: 1.6;">
                © ${currentYear} ExecutiveCab. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─── Decorative divider ────────────────────────────────────────────────────
function divider() {
  return `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
  <tr>
    <td align="center" style="padding-bottom: 32px;">
      <div style="width: 60px; height: 1px; background: linear-gradient(90deg, transparent, rgba(201,169,110,0.4), transparent);"></div>
    </td>
  </tr>
</table>`;
}

// ─── Status badge row ──────────────────────────────────────────────────────
function statusBadge(text, color) {
  return `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
  <tr>
    <td align="center" style="padding-bottom: 8px;">
      <span style="font-size: 10px; font-weight: 600; letter-spacing: 0.35em; text-transform: uppercase; color: ${color};">${text}</span>
    </td>
  </tr>
</table>`;
}

// ─── Heading row ───────────────────────────────────────────────────────────
function heading(text) {
  return `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
  <tr>
    <td align="center" style="padding-bottom: 24px;">
      <h1 style="margin: 0; font-size: 28px; font-weight: 600; color: #e8e8e8; letter-spacing: -0.01em;">${text}</h1>
    </td>
  </tr>
</table>`;
}

// ─── Body text row ─────────────────────────────────────────────────────────
function bodyText(html) {
  return `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
  <tr>
    <td align="center" style="padding-bottom: 32px;">
      <p style="margin: 0; font-size: 14px; line-height: 1.7; color: rgba(255,255,255,0.45); max-width: 380px;">
        ${html}
      </p>
    </td>
  </tr>
</table>`;
}

// ─── CTA Button row ────────────────────────────────────────────────────────
function ctaButton(url, text, variant = 'primary') {
  const styles = {
    primary: 'background: linear-gradient(135deg, #C9A96E 0%, #a8893d 100%); color: #0a0a0a; box-shadow: 0 4px 24px rgba(201,169,110,0.25);',
    danger: 'background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%); color: #ffffff; box-shadow: 0 4px 24px rgba(231,76,60,0.25);',
    secondary: 'background: rgba(255,255,255,0.1); color: #e8e8e8; border: 1px solid rgba(255,255,255,0.15);',
  };
  return `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
  <tr>
    <td align="center" style="padding-bottom: 32px;">
      <a href="${url}" target="_blank" style="display: inline-block; padding: 16px 48px; ${styles[variant] || styles.primary} font-size: 12px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; text-decoration: none; border-radius: 8px;">${text}</a>
    </td>
  </tr>
</table>`;
}

// ─── Notice row (small text) ───────────────────────────────────────────────
function notice(html, color = 'rgba(255,255,255,0.25)') {
  return `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
  <tr>
    <td align="center" style="padding-bottom: 24px;">
      <p style="margin: 0; font-size: 12px; color: ${color}; line-height: 1.6;">
        ${html}
      </p>
    </td>
  </tr>
</table>`;
}

// ─── Info box (for admin-provided reasons) ─────────────────────────────────
function infoBox(title, content, borderColor = 'rgba(255,255,255,0.1)') {
  return `
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-bottom: 32px;">
  <tr>
    <td style="background: rgba(255,255,255,0.03); border: 1px solid ${borderColor}; border-radius: 8px; padding: 20px;">
      <p style="margin: 0 0 8px 0; font-size: 10px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: rgba(255,255,255,0.35);">${title}</p>
      <p style="margin: 0; font-size: 14px; line-height: 1.7; color: rgba(255,255,255,0.65);">${content}</p>
    </td>
  </tr>
</table>`;
}

// ═══════════════════════════════════════════════════════════════════════════
//  TEMPLATE: Driver Approval
// ═══════════════════════════════════════════════════════════════════════════
function driverApproval({ driverName, activationUrl }) {
  const content = `
    ${divider()}
    ${statusBadge('ACCOUNT APPROVED', '#2ecc71')}
    ${heading('Welcome to the Fleet')}
    ${bodyText(`
      Congratulations <strong style="color: #e8e8e8;">${driverName}</strong>! Your driver application has been
      reviewed and approved by our administration team.
      Click the button below to set up your password and access your driver account.
    `)}
    ${ctaButton(activationUrl, 'Activate Account')}
    ${notice('This activation link will expire in <strong style="color: rgba(201,169,110,0.6);">7 days</strong>.')}
  `;

  return {
    subject: 'ExecutiveCab — Driver Account Approved',
    text: `Your ExecutiveCab driver account has been approved!\n\nActivate your account and set your password here:\n${activationUrl}\n\nThis link expires in 7 days.`,
    html: baseTemplate({
      preheader: 'Your driver application has been approved!',
      content,
    }),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
//  TEMPLATE: Driver Rejection
// ═══════════════════════════════════════════════════════════════════════════
function driverRejection({ driverName, reason }) {
  const reasonHtml = reason
    ? infoBox('Reason Provided by Admin', reason, 'rgba(231,76,60,0.3)')
    : '';

  const content = `
    ${divider()}
    ${statusBadge('APPLICATION NOT APPROVED', '#e74c3c')}
    ${heading('Application Update')}
    ${bodyText(`
      Dear <strong style="color: #e8e8e8;">${driverName}</strong>, we regret to inform you that your driver
      application has not been approved after review by our administration team.
    `)}
    ${reasonHtml}
    ${bodyText(`
      If you believe this decision was made in error or have questions,
      please contact our support team for assistance.
    `)}
  `;

  return {
    subject: 'ExecutiveCab — Driver Application Update',
    text: `Dear ${driverName},\n\nWe regret to inform you that your driver application has not been approved.\n\n${reason ? `Reason: ${reason}\n\n` : ''}If you have questions, please contact our support team.`,
    html: baseTemplate({
      preheader: 'Update on your driver application',
      content,
    }),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
//  TEMPLATE: Request Document Reupload
// ═══════════════════════════════════════════════════════════════════════════
function driverReuploadRequest({ driverName, reason, reuploadUrl }) {
  const reasonHtml = reason
    ? infoBox('Documents Requiring Attention', reason, 'rgba(241,196,15,0.3)')
    : '';

  const content = `
    ${divider()}
    ${statusBadge('DOCUMENTS NEED ATTENTION', '#f1c40f')}
    ${heading('Reupload Required')}
    ${bodyText(`
      Dear <strong style="color: #e8e8e8;">${driverName}</strong>, our team has reviewed your submitted
      documents and requires you to reupload some of them before we can approve your application.
    `)}
    ${reasonHtml}
    ${bodyText(`
      Please click the button below to securely access your document upload page
      and submit the updated documents.
    `)}
    ${ctaButton(reuploadUrl, 'Upload Documents')}
    ${notice('This link will expire in <strong style="color: rgba(201,169,110,0.6);">7 days</strong>. After resubmission, our team will review your documents promptly.')}
  `;

  return {
    subject: 'ExecutiveCab — Documents Need Attention',
    text: `Dear ${driverName},\n\nOur team has reviewed your submitted documents and requires you to reupload some of them.\n\n${reason ? `Reason: ${reason}\n\n` : ''}Please visit the following link to upload your documents:\n${reuploadUrl}\n\nThis link expires in 7 days.`,
    html: baseTemplate({
      preheader: 'Your driver documents need attention',
      content,
    }),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
//  TEMPLATE: Password Reset (existing, now standardized)
// ═══════════════════════════════════════════════════════════════════════════
function passwordReset({ userName, resetUrl }) {
  const content = `
    ${divider()}
    ${statusBadge('PASSWORD RESET', 'rgba(201,169,110,0.8)')}
    ${heading('Reset Your Password')}
    ${bodyText(`
      Hi <strong style="color: #e8e8e8;">${userName}</strong>, we received a request to reset
      your password. Click the button below to create a new password.
    `)}
    ${ctaButton(resetUrl, 'Reset Password')}
    ${notice('This link will expire in <strong style="color: rgba(201,169,110,0.6);">10 minutes</strong>. If you didn\'t request this, you can safely ignore this email.')}
  `;

  return {
    subject: 'ExecutiveCab — Password Reset Request',
    text: `Hi ${userName},\n\nWe received a request to reset your password. Visit the following link to create a new password:\n${resetUrl}\n\nThis link expires in 10 minutes.\n\nIf you didn't request this, you can safely ignore this email.`,
    html: baseTemplate({
      preheader: 'Reset your ExecutiveCab password',
      content,
    }),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
//  TEMPLATE: Documents Resubmitted (notify admin)
// ═══════════════════════════════════════════════════════════════════════════
function documentsResubmitted({ driverName, driverEmail, adminDashboardUrl }) {
  const content = `
    ${divider()}
    ${statusBadge('DOCUMENTS RESUBMITTED', '#3498db')}
    ${heading('New Review Required')}
    ${bodyText(`
      Driver <strong style="color: #e8e8e8;">${driverName}</strong> (${driverEmail}) has resubmitted
      their documents and is awaiting review.
    `)}
    ${ctaButton(adminDashboardUrl, 'Review Now')}
  `;

  return {
    subject: `ExecutiveCab — Documents Resubmitted: ${driverName}`,
    text: `Driver ${driverName} (${driverEmail}) has resubmitted their documents and is awaiting review.\n\nReview at: ${adminDashboardUrl}`,
    html: baseTemplate({
      preheader: `${driverName} has resubmitted documents for review`,
      content,
    }),
  };
}

module.exports = {
  driverApproval,
  driverRejection,
  driverReuploadRequest,
  passwordReset,
  documentsResubmitted,
};
