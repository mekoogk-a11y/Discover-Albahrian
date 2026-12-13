import type { IncomingMessage, ServerResponse } from 'http';
import { MAILBOX_SPECIFICATION } from '../../src/services/inboundMailCore.ts';

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
}

export default function handler(req: IncomingMessage, res: VercelLikeResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ code: 'METHOD_NOT_ALLOWED', error: 'Use GET /api/mailbox/info.' }));
    return;
  }

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(200);
    res.json(MAILBOX_SPECIFICATION);
    return;
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(MAILBOX_SPECIFICATION));
}
