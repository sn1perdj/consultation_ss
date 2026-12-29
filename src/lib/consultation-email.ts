import crypto from 'node:crypto';
import type { EmailOutboxEntry } from '@/lib/consultation-types';

export type ConsultationEmailTemplate =
  | 'payment_confirmed'
  | 'appointment_scheduled'
  | 'appointment_rescheduled'
  | 'appointment_reminder'
  | 'report_published'
  | 'followup_received'
  | 'followup_replied'
  | 'reschedule_approved'
  | 'reschedule_declined'
  | 'booking_id_recovery'
  | 'email_verification';

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildBrandedEmailHtml(params: {
  heading: string;
  bodyLines: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const paragraphs = params.bodyLines
    .map(
      line =>
        `<p style="margin:0 0 14px;color:#392519;font-size:15px;line-height:1.65;">${escapeHtml(line)}</p>`,
    )
    .join('');

  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:24px 0 8px;">
          <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;padding:12px 26px;background:#926329;color:#FFFCF7;text-decoration:none;border-radius:999px;font-weight:500;font-size:14px;">
            ${escapeHtml(params.ctaLabel)}
          </a>
        </p>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${escapeHtml(params.heading)}</title></head>
<body style="margin:0;padding:24px;background:#FAF6EF;font-family:'DM Sans',Arial,sans-serif;color:#392519;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFCF7;border:1px solid #E5D8C4;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="padding:26px 32px;background:#F2E9DC;border-bottom:1px solid #E5D8C4;text-align:center;">
        <div style="font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#926329;font-weight:600;">Shiva Science</div>
        <div style="font-family:Georgia,serif;font-size:24px;color:#392519;margin-top:6px;">${escapeHtml(params.heading)}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        ${paragraphs}
        ${ctaBlock}
      </td>
    </tr>
    <tr>
      <td style="padding:18px 32px;background:#FAF6EF;border-top:1px solid #E5D8C4;font-size:12px;color:#68594A;text-align:center;">
        ${escapeHtml(params.footerNote || 'Dhamse Ashram, Goa, India · For privacy, sensitive consultation details are only accessible inside your verified consultation portal.')}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function dispatchConsultationEmail(params: {
  to: string;
  subject: string;
  template: ConsultationEmailTemplate;
  bookingId?: string | null;
  heading: string;
  bodyLines: string[];
  ctaLabel?: string;
  ctaUrl?: string;
}): Promise<EmailOutboxEntry> {
  const html = buildBrandedEmailHtml({
    heading: params.heading,
    bodyLines: params.bodyLines,
    ctaLabel: params.ctaLabel,
    ctaUrl: params.ctaUrl,
  });

  let status: 'sent' | 'logged' = 'logged';
  if (isEmailConfigured() && params.to) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [params.to],
          subject: params.subject,
          html,
        }),
      });
      if (response.ok) status = 'sent';
    } catch (error) {
      console.error('Consultation email delivery failed, logged locally:', error);
    }
  }

  return {
    id: `mail_${crypto.randomBytes(6).toString('hex')}`,
    to: params.to,
    subject: params.subject,
    template: params.template,
    bookingId: params.bookingId ?? null,
    status,
    previewHtml: html,
    createdAt: new Date().toISOString(),
  };
}
