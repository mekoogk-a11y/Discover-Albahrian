import type { IncomingMessage, ServerResponse } from 'http';
import { GEMINI_ASSISTANT_MODEL, isGeminiConfigured } from '../src/services/geminiAssistantCore.ts';

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
}

export default function handler(_req: IncomingMessage, res: VercelLikeResponse) {
  const payload = {
    status: 'ok',
    service: 'discover-bahrain-live',
    model: GEMINI_ASSISTANT_MODEL,
    geminiConfigured: isGeminiConfigured()
  };

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(200);
    res.json(payload);
    return;
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
