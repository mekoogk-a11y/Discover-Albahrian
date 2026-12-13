import nodemailer from 'nodemailer';
import type { DispatchDeliveryStatus } from '../types/index.ts';

export interface AdminAlertPayload {
  kind: 'inbound_mail' | 'live_chat' | 'test_alert';
  senderName: string;
  senderEmail?: string;
  subject: string;
  preview: string;
  ticketRef?: string;
  channel?: string;
  priority?: string;
  language?: 'ar' | 'en';
}

export interface IntegrationsStatusSummary {
  emailConfigured: boolean;
  emailProvider: 'resend' | 'smtp' | 'none';
  adminEmailMasked: string;
  whatsappConfigured: boolean;
  whatsappNumberMasked: string;
}

export interface AlertDispatchResult {
  emailStatus: DispatchDeliveryStatus;
  whatsappStatus: DispatchDeliveryStatus;
  emailError?: string;
  whatsappError?: string;
}

const DEFAULT_ADMIN_EMAIL = 'mekoogk@gmail.com';

function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const [local, domain] = parts;
  const visible = local.slice(0, Math.min(3, local.length));
  return `${visible}***@${domain}`;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.length <= 4) return '****';
  return `${digits.slice(0, 4)}****${digits.slice(-2)}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getIntegrationsStatus(): IntegrationsStatusSummary {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;

  const emailProvider: 'resend' | 'smtp' | 'none' = resendKey
    ? 'resend'
    : smtpHost && smtpUser && smtpPass
      ? 'smtp'
      : 'none';

  const waToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const adminWa = process.env.ADMIN_WHATSAPP_NUMBER?.trim() || '';
  const whatsappConfigured = Boolean(waToken && waPhoneId && adminWa);

  return {
    emailConfigured: emailProvider !== 'none',
    emailProvider,
    adminEmailMasked: maskEmail(adminEmail),
    whatsappConfigured,
    whatsappNumberMasked: adminWa ? maskPhone(adminWa) : ''
  };
}

export async function dispatchAdminEmailAlert(
  payload: AdminAlertPayload
): Promise<{ status: DispatchDeliveryStatus; error?: string }> {
  const statusInfo = getIntegrationsStatus();
  if (!statusInfo.emailConfigured) {
    return { status: 'not_configured' };
  }

  const toEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpFrom = process.env.SMTP_FROM?.trim() || 'Discover Bahrain Alerts <noreply@discoverbahren.com>';

  const badgeLabel =
    payload.kind === 'live_chat'
      ? 'Live Chat'
      : payload.kind === 'test_alert'
        ? 'Integration Test'
        : 'Inbound Message';

  const subjectLine = `[Discover Bahrain · ${badgeLabel}] ${payload.subject}`.slice(0, 180);
  const safeSender = escapeHtml(payload.senderName);
  const safeEmail = escapeHtml(payload.senderEmail || 'Not provided');
  const safeTicket = escapeHtml(payload.ticketRef || 'N/A');
  const safeChannel = escapeHtml(payload.channel || payload.kind);
  const safePreview = escapeHtml(payload.preview).replace(/\n/g, '<br/>');

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
      <div style="background:#0B1E3D;color:#ffffff;padding:18px 22px;border-bottom:3px solid #CE1126;">
        <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#C9A227;font-weight:700;">Discover Bahrain · اكتشف البحرين</div>
        <h2 style="margin:6px 0 0;font-size:18px;">${escapeHtml(badgeLabel)}: ${escapeHtml(payload.subject)}</h2>
      </div>
      <div style="padding:20px 22px;background:#ffffff;color:#0F172A;line-height:1.6;">
        <p style="margin:0 0 12px;"><strong>Sender:</strong> ${safeSender} (${safeEmail})</p>
        <p style="margin:0 0 12px;"><strong>Channel:</strong> ${safeChannel} · <strong>Reference:</strong> ${safeTicket}</p>
        <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:14px;margin-top:12px;">
          ${safePreview}
        </div>
        <p style="margin:16px 0 0;font-size:12px;color:#64748B;">
          Note: info@discoverbahren.com is receive-only. Reply to this visitor from the Discover Bahrain Admin Inbox or Live Chat console.
        </p>
      </div>
    </div>
  `.trim();

  const text = `${badgeLabel}: ${payload.subject}\nFrom: ${payload.senderName} (${payload.senderEmail || 'N/A'})\nRef: ${payload.ticketRef || 'N/A'}\n\n${payload.preview}`;

  try {
    if (statusInfo.emailProvider === 'resend' && resendKey) {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: smtpFrom,
          to: [toEmail],
          subject: subjectLine,
          html,
          text
        }),
        signal: AbortSignal.timeout(8000)
      });

      if (!resp.ok) {
        const errBody = await resp.text().catch(() => '');
        return {
          status: 'failed',
          error: `Resend HTTP ${resp.status}: ${errBody.slice(0, 160)}`
        };
      }
      return { status: 'sent' };
    }

    const smtpHost = process.env.SMTP_HOST?.trim() || '';
    const smtpPort = Number(process.env.SMTP_PORT || 587);
    const smtpUser = process.env.SMTP_USER?.trim() || '';
    const smtpPass = process.env.SMTP_PASS?.trim() || '';

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });

    await transporter.sendMail({
      from: smtpFrom,
      to: toEmail,
      subject: subjectLine,
      text,
      html
    });

    return { status: 'sent' };
  } catch (err) {
    return {
      status: 'failed',
      error: err instanceof Error ? err.message.slice(0, 180) : 'Email delivery error'
    };
  }
}

export async function dispatchAdminWhatsappAlert(
  payload: AdminAlertPayload
): Promise<{ status: DispatchDeliveryStatus; error?: string }> {
  const token = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const recipientRaw = process.env.ADMIN_WHATSAPP_NUMBER?.trim();

  if (!token || !phoneNumberId || !recipientRaw) {
    return { status: 'not_configured' };
  }

  const recipient = recipientRaw.replace(/[^\d]/g, '');
  if (recipient.length < 8) {
    return { status: 'failed', error: 'ADMIN_WHATSAPP_NUMBER is invalid.' };
  }

  const titlePrefix =
    payload.kind === 'live_chat'
      ? '💬 محادثة مباشرة جديدة · Discover Bahrain'
      : payload.kind === 'test_alert'
        ? '✅ اختبار إشعارات واتساب · Discover Bahrain'
        : '📩 رسالة واردة جديدة · Discover Bahrain';

  const bodyText = [
    titlePrefix,
    `المرسل / From: ${payload.senderName}${payload.senderEmail ? ` (${payload.senderEmail})` : ''}`,
    `الموضوع / Subject: ${payload.subject}`,
    payload.ticketRef ? `المرجع / Ref: ${payload.ticketRef}` : '',
    `المحتوى / Message:\n${payload.preview.slice(0, 450)}`,
    '— للرد: افتح لوحة إدارة اكتشف البحرين (Admin Inbox / Live Chat)'
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'text',
        text: {
          preview_url: false,
          body: bodyText.slice(0, 1000)
        }
      }),
      signal: AbortSignal.timeout(8000)
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      return {
        status: 'failed',
        error: `Meta WhatsApp HTTP ${resp.status}: ${errText.slice(0, 160)}`
      };
    }

    return { status: 'sent' };
  } catch (err) {
    return {
      status: 'failed',
      error: err instanceof Error ? err.message.slice(0, 180) : 'WhatsApp delivery error'
    };
  }
}

export async function notifyAdminOnNewInbound(
  payload: AdminAlertPayload,
  options?: { enableEmail?: boolean; enableWhatsapp?: boolean }
): Promise<AlertDispatchResult> {
  const emailEnabled = options?.enableEmail !== false;
  const whatsappEnabled = options?.enableWhatsapp !== false;

  const [emailRes, waRes] = await Promise.all([
    emailEnabled
      ? dispatchAdminEmailAlert(payload)
      : Promise.resolve<{ status: DispatchDeliveryStatus; error?: string }>({ status: 'skipped' }),
    whatsappEnabled
      ? dispatchAdminWhatsappAlert(payload)
      : Promise.resolve<{ status: DispatchDeliveryStatus; error?: string }>({ status: 'skipped' })
  ]);

  return {
    emailStatus: emailRes.status,
    whatsappStatus: waRes.status,
    emailError: emailRes.error,
    whatsappError: waRes.error
  };
}
