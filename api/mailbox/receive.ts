import type { IncomingMessage, ServerResponse } from 'http';
import {
  InboundValidationError,
  MAILBOX_SPECIFICATION,
  processInboundEmailAlgorithm
} from '../../src/services/inboundMailCore.ts';

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
}

interface RateWindow {
  count: number;
  resetAt: number;
}

const rateStore = new Map<string, RateWindow>();
const dedupWindow = new Map<string, number>();
const MAX_MESSAGES_PER_MIN = 10;
const DEDUP_WINDOW_MS = 120_000;

function sendJson(res: VercelLikeResponse, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode);
    res.json(payload);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelLikeRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    totalBytes += buf.length;
    if (totalBytes > 64 * 1024) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method === 'GET') {
    sendJson(res, 200, MAILBOX_SPECIFICATION);
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, {
      code: 'METHOD_NOT_ALLOWED',
      error: 'Receive-only mailbox accepts POST /api/mailbox/receive or GET for metadata.'
    });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  const now = Date.now();
  const windowEntry = rateStore.get(ip);
  if (!windowEntry || windowEntry.resetAt <= now) {
    rateStore.set(ip, { count: 1, resetAt: now + 60_000 });
  } else if (windowEntry.count >= MAX_MESSAGES_PER_MIN) {
    sendJson(res, 429, {
      code: 'RATE_LIMIT_EXCEEDED',
      error: 'Too many inbound messages. Please wait before submitting again.',
      errorAr: 'تم إرسال عدد كبير من الرسائل. يرجى الانتظار قليلاً قبل إعادة المحاولة.',
      retryAfterSeconds: Math.ceil((windowEntry.resetAt - now) / 1000)
    });
    return;
  } else {
    windowEntry.count += 1;
  }

  let body: Record<string, unknown> = {};
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const tooLarge = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE';
    sendJson(res, tooLarge ? 413 : 400, {
      code: tooLarge ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
      error: tooLarge ? 'Message payload exceeds 64KB limit.' : 'Invalid JSON payload.'
    });
    return;
  }

  try {
    const triage = processInboundEmailAlgorithm(body);
    const seenAt = dedupWindow.get(triage.dedupHash);
    if (seenAt && now - seenAt < DEDUP_WINDOW_MS) {
      sendJson(res, 409, {
        code: 'DUPLICATE_MESSAGE',
        error: 'This identical message was already received recently by info@discoverbahren.com.',
        errorAr: 'تم استلام هذه الرسالة المماثلة مؤخراً عبر info@discoverbahren.com.'
      });
      return;
    }

    dedupWindow.set(triage.dedupHash, now);
    if (dedupWindow.size > 500) {
      const oldestKey = dedupWindow.keys().next().value;
      if (oldestKey) dedupWindow.delete(oldestKey);
    }

    sendJson(res, 200, {
      accepted: true,
      mode: 'receive_only',
      triage
    });
  } catch (err) {
    if (err instanceof InboundValidationError) {
      sendJson(res, err.status, {
        code: err.code,
        error: err.errorEn,
        errorAr: err.errorAr,
        errorEn: err.errorEn
      });
      return;
    }
    console.error('Inbound mailbox intake error:', err);
    sendJson(res, 500, {
      code: 'INTAKE_ERROR',
      error: 'Unable to process inbound message.',
      errorAr: 'تعذر معالجة الرسالة الواردة حالياً.'
    });
  }
}
