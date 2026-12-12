import type { IncomingMessage, ServerResponse } from 'http';
import {
  mapAssistantError,
  runBahrainAssistant
} from '../../src/services/geminiAssistantCore.ts';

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
const MAX_REQUESTS_PER_MIN = 25;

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
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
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

  if (req.method !== 'POST') {
    sendJson(res, 405, {
      code: 'METHOD_NOT_ALLOWED',
      error: 'Method not allowed. Use POST /api/ai/assistant.'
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
  } else if (windowEntry.count >= MAX_REQUESTS_PER_MIN) {
    sendJson(res, 429, {
      code: 'QUOTA_EXCEEDED',
      error: 'Rate limit exceeded. Please wait before trying again.',
      retryAfterSeconds: Math.ceil((windowEntry.resetAt - now) / 1000)
    });
    return;
  } else {
    windowEntry.count += 1;
  }

  let body: Record<string, unknown> = {};
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, {
      code: 'INVALID_INPUT',
      error: 'Invalid JSON request payload.'
    });
    return;
  }

  const language: 'ar' | 'en' = body.language === 'en' ? 'en' : 'ar';

  try {
    const result = await runBahrainAssistant(body);
    sendJson(res, 200, result);
  } catch (err) {
    console.error('Vercel AI assistant error:', err);
    const mapped = mapAssistantError(err, language);
    sendJson(res, mapped.status, {
      code: mapped.code,
      error: mapped.error,
      errorAr: mapped.errorAr,
      errorEn: mapped.errorEn
    });
  }
}
