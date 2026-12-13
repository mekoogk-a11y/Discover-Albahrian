import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import http from 'http';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import dns from 'dns/promises';
import net from 'net';
import Parser from 'rss-parser';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_VERIFIED_RSS_SOURCES
} from './src/data/verifiedKnowledgeSummary.ts';
import {
  GEMINI_ASSISTANT_MODEL,
  isGeminiConfigured,
  mapAssistantError,
  runBahrainAssistant
} from './src/services/geminiAssistantCore.ts';
import {
  InboundValidationError,
  MAILBOX_SPECIFICATION,
  processInboundEmailAlgorithm,
  sanitizeInboundText,
  scoreInboundSpam,
  type InboundTriageResult
} from './src/services/inboundMailCore.ts';
import {
  getIntegrationsStatus,
  notifyAdminOnNewInbound
} from './src/services/notificationDispatchers.ts';

// ---------------------------------------------------------------------------
// Configuration & Initialization
// ---------------------------------------------------------------------------
interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
let firebaseConfig: FirebaseAppletConfig = { projectId: '' };
if (fs.existsSync(configPath)) {
  try {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  } catch (err) {
    console.error('Failed to read firebase-applet-config.json:', err);
  }
}

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId || undefined });
const adminAuth = getAuth(adminApp);

const GEMINI_MODEL = GEMINI_ASSISTANT_MODEL;
const BOOTSTRAPPED_ADMIN_EMAIL = 'mekoogk@gmail.com';
const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Rate Limiting Middleware
// ---------------------------------------------------------------------------
interface RateWindow {
  count: number;
  resetAt: number;
}
const rateStore = new Map<string, RateWindow>();

function createRateLimiter(maxRequests: number, windowMs: number, prefix: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${prefix}:${ip}`;
    const now = Date.now();
    const entry = rateStore.get(key);

    if (!entry || entry.resetAt <= now) {
      rateStore.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait before trying again.',
        retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000)
      });
      return;
    }

    entry.count += 1;
    next();
  };
}

// ---------------------------------------------------------------------------
// Authentication & Admin Authorization Helpers (Zero-IAM Safe)
// ---------------------------------------------------------------------------
interface AuthenticatedRequest extends Request {
  decodedUser?: DecodedIdToken;
  rawIdToken?: string;
}

async function resolveAdminStatus(decoded: DecodedIdToken, token: string): Promise<boolean> {
  if (!decoded.email_verified) return false;
  if (decoded.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  if (firebaseConfig.projectId) {
    const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${dbId}/documents/admins/${encodeURIComponent(decoded.uid)}`;
    const checkRes = await fetch(adminDocUrl, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000)
    });
    if (checkRes.ok) return true;
  }
  return false;
}

async function verifyVerifiedUserRequest(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Bearer authorization token.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({ error: 'Empty authorization token.' });
      return;
    }
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Verified email required.' });
      return;
    }
    req.decodedUser = decoded;
    req.rawIdToken = token;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

async function verifyAdminRequest(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Bearer authorization token.' });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({ error: 'Empty authorization token.' });
      return;
    }

    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Verified email required for administrative access.' });
      return;
    }

    const isAllowed = await resolveAdminStatus(decoded, token);
    if (!isAllowed) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }

    req.decodedUser = decoded;
    req.rawIdToken = token;
    next();
  } catch (err) {
    console.error('Admin verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

interface AlertSettingsFlags {
  enableEmail: boolean;
  enableWhatsapp: boolean;
  enableLiveChat: boolean;
}

let cachedAlertFlags: { value: AlertSettingsFlags; expiresAt: number } | null = null;

async function getGlobalAlertFlags(): Promise<AlertSettingsFlags> {
  const now = Date.now();
  if (cachedAlertFlags && cachedAlertFlags.expiresAt > now) {
    return cachedAlertFlags.value;
  }

  const defaults: AlertSettingsFlags = {
    enableEmail: true,
    enableWhatsapp: true,
    enableLiveChat: true
  };

  if (!firebaseConfig.projectId) return defaults;

  try {
    const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${dbId}/documents/platform_settings/global`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (resp.ok) {
      const json = (await resp.json()) as {
        fields?: Record<string, { booleanValue?: boolean }>;
      };
      const fields = json.fields || {};
      const resolved: AlertSettingsFlags = {
        enableEmail: fields.enableAdminEmailAlerts?.booleanValue ?? true,
        enableWhatsapp: fields.enableAdminWhatsappAlerts?.booleanValue ?? true,
        enableLiveChat: fields.enableLiveChat?.booleanValue ?? true
      };
      cachedAlertFlags = { value: resolved, expiresAt: now + 15_000 };
      return resolved;
    }
  } catch {
    // fallback safely to enabled defaults
  }

  cachedAlertFlags = { value: defaults, expiresAt: now + 15_000 };
  return defaults;
}

// ---------------------------------------------------------------------------
// SSRF Protection for Verified RSS Fetching
// ---------------------------------------------------------------------------
function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
  }
  return false;
}

async function assertSafePublicHttpsUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS feed URLs are permitted.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Private or internal hostnames are blocked.');
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error('Private IP addresses are blocked.');
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
    throw new Error('Resolved address is not a public IP.');
  }
  return parsed;
}

function mapGeminiErrorResponse(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('API_KEY_INVALID') || message.includes('400')) {
    return {
      status: 400,
      error: 'Gemini API key appears invalid. Please verify it in Settings > Secrets.'
    };
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('403')) {
    return {
      status: 403,
      error: 'Gemini API key permission denied. Please check your key in Settings > Secrets.'
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      error: 'Gemini API quota reached. Please try again shortly or review your quota in Settings > Secrets.'
    };
  }
  return {
    status: 502,
    error: 'AI service temporarily unavailable. Please try again.'
  };
}

// ---------------------------------------------------------------------------
// Express App, HTTP Server & WebSocket Real-Time Hub
// ---------------------------------------------------------------------------
interface GuestLiveChatMessage {
  id: string;
  sessionId: string;
  senderName: string;
  senderRole: 'user' | 'admin';
  text: string;
  createdAtISO: string;
}

interface GuestLiveChatSessionRecord {
  id: string;
  visitorName: string;
  visitorEmail?: string;
  topic: string;
  status: 'open' | 'active' | 'closed';
  unreadByAdmin: number;
  unreadByUser: number;
  lastMessage: string;
  lastSenderRole: 'user' | 'admin';
  createdAtISO: string;
  updatedAtISO: string;
  visitorToken: string;
  messages: GuestLiveChatMessage[];
}

interface GuestMailboxThread {
  triage: InboundTriageResult;
  visitorToken: string;
  replies: {
    id: string;
    senderName: string;
    senderRole: 'admin' | 'visitor';
    body: string;
    createdAtISO: string;
  }[];
}

interface AuthedWebSocket extends WebSocket {
  uid?: string;
  isAdmin?: boolean;
  rooms: Set<string>;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const wsRooms = new Map<string, Set<AuthedWebSocket>>();

  const guestLiveChats = new Map<string, GuestLiveChatSessionRecord>();
  const guestTicketThreads = new Map<string, GuestMailboxThread>();

  function joinRoom(ws: AuthedWebSocket, room: string) {
    ws.rooms.add(room);
    let set = wsRooms.get(room);
    if (!set) {
      set = new Set<AuthedWebSocket>();
      wsRooms.set(room, set);
    }
    set.add(ws);
  }

  function leaveAllRooms(ws: AuthedWebSocket) {
    for (const room of ws.rooms) {
      const set = wsRooms.get(room);
      if (set) {
        set.delete(ws);
        if (set.size === 0) wsRooms.delete(room);
      }
    }
    ws.rooms.clear();
  }

  function broadcastToRoom(room: string, payload: Record<string, unknown>) {
    const clients = wsRooms.get(room);
    if (!clients || clients.size === 0) return;
    const serialized = JSON.stringify({ room, ...payload });
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  }

  wss.on('connection', (rawWs) => {
    const ws = rawWs as AuthedWebSocket;
    ws.rooms = new Set<string>();

    ws.send(JSON.stringify({ event: 'connected', ts: Date.now() }));

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          idToken?: string;
          room?: string;
          visitorToken?: string;
        };

        if (msg.type === 'ping') {
          ws.send(JSON.stringify({ event: 'pong', ts: Date.now() }));
          return;
        }

        if (msg.type === 'auth' && typeof msg.idToken === 'string' && msg.idToken.trim()) {
          try {
            const decoded = await adminAuth.verifyIdToken(msg.idToken.trim());
            if (decoded.email_verified) {
              ws.uid = decoded.uid;
              ws.isAdmin = await resolveAdminStatus(decoded, msg.idToken.trim());
              joinRoom(ws, `user:${decoded.uid}`);
              if (ws.isAdmin) {
                joinRoom(ws, 'admin_inbox');
              }
              ws.send(
                JSON.stringify({
                  event: 'authenticated',
                  uid: ws.uid,
                  isAdmin: Boolean(ws.isAdmin)
                })
              );
            }
          } catch {
            ws.send(JSON.stringify({ event: 'auth_error' }));
          }
          return;
        }

        if (msg.type === 'subscribe' && typeof msg.room === 'string') {
          const room = msg.room.trim();
          if (room.length > 160) return;

          if (room === 'admin_inbox') {
            if (ws.isAdmin) joinRoom(ws, room);
            return;
          }
          if (room.startsWith('user:')) {
            const targetUid = room.slice(5);
            if (ws.uid && (ws.uid === targetUid || ws.isAdmin)) {
              joinRoom(ws, room);
            }
            return;
          }
          if (room.startsWith('comments:')) {
            joinRoom(ws, room);
            return;
          }
          if (room.startsWith('live_chat:')) {
            const sessionId = room.slice('live_chat:'.length);
            const guestRec = guestLiveChats.get(sessionId);
            if (ws.isAdmin || (guestRec && msg.visitorToken && guestRec.visitorToken === msg.visitorToken)) {
              joinRoom(ws, room);
            }
            return;
          }
          if (room.startsWith('mailbox:')) {
            const ticketRef = room.slice('mailbox:'.length);
            const threadRec = guestTicketThreads.get(ticketRef);
            if (ws.isAdmin || (threadRec && msg.visitorToken && threadRec.visitorToken === msg.visitorToken)) {
              joinRoom(ws, room);
            }
          }
        }
      } catch {
        // Ignore malformed client frames cleanly
      }
    });

    ws.on('close', () => {
      leaveAllRooms(ws);
    });
  });

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health probe
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'discover-bahrain-live',
      model: GEMINI_ASSISTANT_MODEL,
      geminiConfigured: isGeminiConfigured(),
      realtimeWsPath: '/ws',
      integrations: getIntegrationsStatus(),
      projectId: firebaseConfig.projectId || null
    });
  });

  // -------------------------------------------------------------------------
  // POST /api/ai/assistant — Grounded Bilingual Tourist Assistant
  // -------------------------------------------------------------------------
  const assistantLimiter = createRateLimiter(25, 60_000, 'assistant');
  app.post('/api/ai/assistant', assistantLimiter, async (req: Request, res: Response) => {
    const lang: 'ar' | 'en' = req.body?.language === 'en' ? 'en' : 'ar';
    try {
      const result = await runBahrainAssistant(req.body ?? {});
      res.json(result);
    } catch (err) {
      console.error('AI assistant error:', err);
      const mapped = mapAssistantError(err, lang);
      res.status(mapped.status).json({
        code: mapped.code,
        error: mapped.error,
        errorAr: mapped.errorAr,
        errorEn: mapped.errorEn
      });
    }
  });

  // -------------------------------------------------------------------------
  // Receive-Only Mailbox Gateway (info@discoverbahren.com) + Live Admin Alerts
  // -------------------------------------------------------------------------
  const mailboxDedupCache = new Map<string, number>();
  const serverIntakeRingBuffer: InboundTriageResult[] = [];
  const mailboxIntakeLimiter = createRateLimiter(10, 60_000, 'mailbox_receive');

  app.get('/api/mailbox/info', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(MAILBOX_SPECIFICATION);
  });

  app.post('/api/mailbox/receive', mailboxIntakeLimiter, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const triage = processInboundEmailAlgorithm(req.body ?? {});
      const now = Date.now();
      const recentSeen = mailboxDedupCache.get(triage.dedupHash);
      if (recentSeen && now - recentSeen < 120_000) {
        res.status(409).json({
          code: 'DUPLICATE_MESSAGE',
          error: 'This identical message was already received recently by info@discoverbahren.com.',
          errorAr: 'تم استلام هذه الرسالة المماثلة مؤخراً عبر info@discoverbahren.com.'
        });
        return;
      }

      mailboxDedupCache.set(triage.dedupHash, now);
      if (mailboxDedupCache.size > 500) {
        const oldest = mailboxDedupCache.keys().next().value;
        if (oldest) mailboxDedupCache.delete(oldest);
      }

      serverIntakeRingBuffer.unshift(triage);
      if (serverIntakeRingBuffer.length > 100) {
        serverIntakeRingBuffer.length = 100;
      }

      const visitorToken = crypto.randomBytes(16).toString('hex');
      guestTicketThreads.set(triage.ticketRef, {
        triage,
        visitorToken,
        replies: []
      });
      if (guestTicketThreads.size > 200) {
        const oldestKey = guestTicketThreads.keys().next().value;
        if (oldestKey) guestTicketThreads.delete(oldestKey);
      }

      let emailAlertStatus: 'sent' | 'not_configured' | 'skipped' | 'failed' = 'skipped';
      let whatsappAlertStatus: 'sent' | 'not_configured' | 'skipped' | 'failed' = 'skipped';

      if (triage.status !== 'quarantined') {
        const flags = await getGlobalAlertFlags();
        const dispatch = await notifyAdminOnNewInbound(
          {
            kind: 'inbound_mail',
            senderName: triage.senderName,
            senderEmail: triage.senderEmail,
            subject: triage.subject,
            preview: triage.body,
            ticketRef: triage.ticketRef,
            channel: triage.channel,
            priority: triage.priority,
            language: triage.language
          },
          {
            enableEmail: flags.enableEmail,
            enableWhatsapp: flags.enableWhatsapp
          }
        );
        emailAlertStatus = dispatch.emailStatus;
        whatsappAlertStatus = dispatch.whatsappStatus;
      }

      broadcastToRoom('admin_inbox', {
        event: 'mailbox:new',
        ticketRef: triage.ticketRef,
        senderName: triage.senderName,
        subject: triage.subject,
        category: triage.category,
        priority: triage.priority,
        status: triage.status
      });

      res.json({
        accepted: true,
        mode: 'receive_only',
        triage,
        visitorToken,
        emailAlertStatus,
        whatsappAlertStatus
      });
    } catch (err) {
      if (err instanceof InboundValidationError) {
        res.status(err.status).json({
          code: err.code,
          error: err.errorEn,
          errorAr: err.errorAr,
          errorEn: err.errorEn
        });
        return;
      }
      console.error('Mailbox intake error:', err);
      res.status(500).json({
        code: 'INTAKE_ERROR',
        error: 'Unable to process inbound message.',
        errorAr: 'تعذر معالجة الرسالة الواردة حالياً.'
      });
    }
  });

  app.get('/api/mailbox/thread/:ticketRef', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const ticketRef = sanitizeInboundText(req.params.ticketRef, 40);
    const visitorToken = sanitizeInboundText(req.headers['x-visitor-token'] || req.query.visitorToken, 80);
    const thread = guestTicketThreads.get(ticketRef);
    if (!thread) {
      res.status(404).json({ error: 'Ticket thread not found.' });
      return;
    }
    if (!visitorToken || thread.visitorToken !== visitorToken) {
      res.status(403).json({ error: 'Valid visitor token required.' });
      return;
    }
    res.json({
      triage: thread.triage,
      replies: thread.replies
    });
  });

  app.post('/api/admin/mailbox/reply', verifyAdminRequest, (req: AuthenticatedRequest, res: Response) => {
    const ticketRef = sanitizeInboundText(req.body?.ticketRef, 40);
    const body = sanitizeInboundText(req.body?.body, 2000);
    const senderName = sanitizeInboundText(req.body?.senderName || req.decodedUser?.name || 'Discover Bahrain Admin', 80);

    if (!ticketRef || body.length < 1) {
      res.status(400).json({ error: 'ticketRef and non-empty reply body are required.' });
      return;
    }

    const thread = guestTicketThreads.get(ticketRef);
    if (thread) {
      const replyRecord = {
        id: `rep_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        senderName,
        senderRole: 'admin' as const,
        body,
        createdAtISO: new Date().toISOString()
      };
      thread.replies.push(replyRecord);
      broadcastToRoom(`mailbox:${ticketRef}`, {
        event: 'mailbox:reply',
        ticketRef,
        reply: replyRecord
      });
      res.json({ ok: true, reply: replyRecord });
      return;
    }

    // Even if server restarted since intake, broadcast refresh signal to any connected ticket listener
    broadcastToRoom(`mailbox:${ticketRef}`, { event: 'mailbox:refresh', ticketRef });
    res.json({ ok: true });
  });

  app.get('/api/mailbox/intake-log', verifyAdminRequest, (_req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      address: MAILBOX_SPECIFICATION.address,
      mode: MAILBOX_SPECIFICATION.mode,
      items: serverIntakeRingBuffer.map((item) => ({
        ...item,
        repliesCount: guestTicketThreads.get(item.ticketRef)?.replies.length || 0
      }))
    });
  });

  app.all('/api/mailbox/send', (_req: Request, res: Response) => {
    res.status(403).json({
      code: 'RECEIVE_ONLY_MAILBOX',
      error: 'info@discoverbahren.com is strictly receive-only. Outbound sending is permanently disabled.',
      errorAr: 'البريد info@discoverbahren.com مخصص لاستقبال الرسائل فقط ولا يدعم الإرسال الصادر.'
    });
  });

  // -------------------------------------------------------------------------
  // Real-Time Live Chat Gateway (Guest WS + Admin Dispatch + Firestore Sync Signals)
  // -------------------------------------------------------------------------
  const liveChatSessionLimiter = createRateLimiter(12, 60_000, 'live_chat_session');
  const liveChatMsgLimiter = createRateLimiter(30, 60_000, 'live_chat_message');

  function sanitizeGuestSessionForView(rec: GuestLiveChatSessionRecord) {
    return {
      id: rec.id,
      visitorName: rec.visitorName,
      visitorEmail: rec.visitorEmail,
      topic: rec.topic,
      status: rec.status,
      unreadByAdmin: rec.unreadByAdmin,
      unreadByUser: rec.unreadByUser,
      lastMessage: rec.lastMessage,
      lastSenderRole: rec.lastSenderRole,
      createdAtISO: rec.createdAtISO,
      updatedAtISO: rec.updatedAtISO
    };
  }

  app.post('/api/live-chat/session', liveChatSessionLimiter, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const flags = await getGlobalAlertFlags();
      if (!flags.enableLiveChat) {
        res.status(403).json({
          error: 'Live Chat is currently disabled by platform administrators.',
          errorAr: 'المحادثة المباشرة متوقفة مؤقتاً من إدارة المنصة.'
        });
        return;
      }

      const visitorName = sanitizeInboundText(req.body?.visitorName, 80);
      const visitorEmail = sanitizeInboundText(req.body?.visitorEmail, 160);
      const topic = sanitizeInboundText(req.body?.topic, 120) || 'General Inquiry';
      const initialMessage = sanitizeInboundText(req.body?.initialMessage, 1200);

      if (visitorName.length < 2) {
        res.status(400).json({
          error: 'Please enter your name (at least 2 characters).',
          errorAr: 'يرجى إدخال اسمك (حرفان على الأقل).'
        });
        return;
      }

      if (initialMessage) {
        const spamCheck = scoreInboundSpam(visitorEmail || 'guest@visitor.local', topic, initialMessage);
        if (spamCheck.spamScore >= 60) {
          res.status(400).json({
            code: 'SPAM_BLOCKED',
            error: 'Your message triggered anti-spam protection and could not be sent.',
            errorAr: 'تم حجب الرسالة بواسطة نظام الحماية من الرسائل المزعجة.'
          });
          return;
        }
      }

      const nowISO = new Date().toISOString();
      const sessionId = `gchat_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const visitorToken = crypto.randomBytes(24).toString('hex');

      const messages: GuestLiveChatMessage[] = [];
      if (initialMessage) {
        messages.push({
          id: `gmsg_${Date.now()}_1`,
          sessionId,
          senderName: visitorName,
          senderRole: 'user',
          text: initialMessage,
          createdAtISO: nowISO
        });
      }

      const sessionRec: GuestLiveChatSessionRecord = {
        id: sessionId,
        visitorName,
        visitorEmail: visitorEmail || undefined,
        topic,
        status: 'open',
        unreadByAdmin: initialMessage ? 1 : 0,
        unreadByUser: 0,
        lastMessage: initialMessage || topic,
        lastSenderRole: 'user',
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
        visitorToken,
        messages
      };

      guestLiveChats.set(sessionId, sessionRec);
      if (guestLiveChats.size > 200) {
        const oldestId = guestLiveChats.keys().next().value;
        if (oldestId) guestLiveChats.delete(oldestId);
      }

      const dispatch = await notifyAdminOnNewInbound(
        {
          kind: 'live_chat',
          senderName: visitorName,
          senderEmail: visitorEmail || undefined,
          subject: topic,
          preview: initialMessage || `New live chat opened: ${topic}`,
          ticketRef: sessionId,
          channel: 'live_chat_ws'
        },
        {
          enableEmail: flags.enableEmail,
          enableWhatsapp: flags.enableWhatsapp
        }
      );

      const safeView = sanitizeGuestSessionForView(sessionRec);
      broadcastToRoom('admin_inbox', {
        event: 'live_chat:new',
        session: safeView
      });

      res.json({
        session: safeView,
        visitorToken,
        messages,
        emailAlertStatus: dispatch.emailStatus,
        whatsappAlertStatus: dispatch.whatsappStatus
      });
    } catch (err) {
      console.error('Live chat session error:', err);
      res.status(500).json({ error: 'Unable to start live chat session.' });
    }
  });

  app.get('/api/live-chat/session/:sessionId', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = sanitizeInboundText(req.params.sessionId, 128);
    const rec = guestLiveChats.get(sessionId);
    if (!rec) {
      res.status(404).json({ error: 'Live chat session not found.' });
      return;
    }

    const visitorToken = sanitizeInboundText(req.headers['x-visitor-token'] || req.query.visitorToken, 120);
    let isAuthorized = Boolean(visitorToken && rec.visitorToken === visitorToken);

    if (!isAuthorized && req.headers.authorization?.startsWith('Bearer ')) {
      try {
        const token = req.headers.authorization.slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        isAuthorized = await resolveAdminStatus(decoded, token);
      } catch {
        isAuthorized = false;
      }
    }

    if (!isAuthorized) {
      res.status(403).json({ error: 'Unauthorized live chat session access.' });
      return;
    }

    res.json({
      session: sanitizeGuestSessionForView(rec),
      messages: rec.messages
    });
  });

  app.post('/api/live-chat/message', liveChatMsgLimiter, async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = sanitizeInboundText(req.body?.sessionId, 128);
    const text = sanitizeInboundText(req.body?.text, 1200);
    const visitorToken = sanitizeInboundText(req.body?.visitorToken || req.headers['x-visitor-token'], 120);

    if (!sessionId || text.length < 1) {
      res.status(400).json({ error: 'sessionId and non-empty text are required.' });
      return;
    }

    const rec = guestLiveChats.get(sessionId);
    if (!rec) {
      res.status(404).json({ error: 'Live chat session not found or expired.' });
      return;
    }

    let senderRole: 'user' | 'admin' = 'user';
    let senderName = rec.visitorName;

    if (req.headers.authorization?.startsWith('Bearer ')) {
      try {
        const token = req.headers.authorization.slice(7).trim();
        const decoded = await adminAuth.verifyIdToken(token);
        if (await resolveAdminStatus(decoded, token)) {
          senderRole = 'admin';
          senderName = sanitizeInboundText(req.body?.senderName || decoded.name || 'Discover Bahrain Admin', 80);
        }
      } catch {
        // Fallback to visitorToken verification
      }
    }

    if (senderRole === 'user') {
      if (!visitorToken || rec.visitorToken !== visitorToken) {
        res.status(403).json({ error: 'Valid visitorToken is required.' });
        return;
      }
      if (rec.status === 'closed') {
        res.status(409).json({
          error: 'This live chat session has been closed.',
          errorAr: 'تم إغلاق جلسة المحادثة المباشرة.'
        });
        return;
      }
      const spamCheck = scoreInboundSpam(rec.visitorEmail || 'guest@visitor.local', rec.topic, text);
      if (spamCheck.spamScore >= 60) {
        res.status(400).json({
          code: 'SPAM_BLOCKED',
          error: 'Message blocked by anti-spam protection.',
          errorAr: 'تم حجب الرسالة بواسطة نظام الحماية من السبام.'
        });
        return;
      }
    }

    const nowISO = new Date().toISOString();
    const msgObj: GuestLiveChatMessage = {
      id: `gmsg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      sessionId,
      senderName,
      senderRole,
      text,
      createdAtISO: nowISO
    };

    rec.messages.push(msgObj);
    if (rec.messages.length > 200) {
      rec.messages.splice(0, rec.messages.length - 200);
    }
    rec.lastMessage = text.slice(0, 500);
    rec.lastSenderRole = senderRole;
    rec.status = senderRole === 'admin' ? 'active' : rec.status === 'closed' ? 'open' : rec.status;
    rec.updatedAtISO = nowISO;
    if (senderRole === 'user') {
      rec.unreadByAdmin += 1;
    } else {
      rec.unreadByUser += 1;
      rec.unreadByAdmin = 0;
    }

    const safeView = sanitizeGuestSessionForView(rec);
    broadcastToRoom(`live_chat:${sessionId}`, {
      event: 'live_chat:message',
      sessionId,
      session: safeView,
      message: msgObj
    });
    broadcastToRoom('admin_inbox', {
      event: 'live_chat:message',
      sessionId,
      session: safeView,
      message: msgObj
    });

    res.json({ session: safeView, message: msgObj });
  });

  app.post(
    '/api/live-chat/notify-firestore',
    liveChatSessionLimiter,
    verifyVerifiedUserRequest,
    async (req: AuthenticatedRequest, res: Response) => {
      const sessionId = sanitizeInboundText(req.body?.sessionId, 128);
      const topic = sanitizeInboundText(req.body?.topic, 120) || 'Live Support';
      const preview = sanitizeInboundText(req.body?.preview, 600);
      const isNewSession = Boolean(req.body?.isNewSession);
      const senderName = sanitizeInboundText(req.body?.senderName || req.decodedUser?.name || 'Member', 80);

      if (!sessionId) {
        res.status(400).json({ error: 'sessionId is required.' });
        return;
      }

      broadcastToRoom('admin_inbox', {
        event: 'live_chat:refresh',
        sessionId
      });

      let emailAlertStatus = 'skipped';
      let whatsappAlertStatus = 'skipped';

      if (isNewSession && preview) {
        const flags = await getGlobalAlertFlags();
        const dispatch = await notifyAdminOnNewInbound(
          {
            kind: 'live_chat',
            senderName,
            senderEmail: req.decodedUser?.email,
            subject: topic,
            preview,
            ticketRef: sessionId,
            channel: 'live_chat_member'
          },
          {
            enableEmail: flags.enableEmail,
            enableWhatsapp: flags.enableWhatsapp
          }
        );
        emailAlertStatus = dispatch.emailStatus;
        whatsappAlertStatus = dispatch.whatsappStatus;
      }

      res.json({ ok: true, emailAlertStatus, whatsappAlertStatus });
    }
  );

  app.post(
    '/api/realtime/broadcast',
    createRateLimiter(45, 60_000, 'realtime_ping'),
    verifyVerifiedUserRequest,
    async (req: AuthenticatedRequest, res: Response) => {
      const targetType = sanitizeInboundText(req.body?.targetType, 32);
      const targetId = sanitizeInboundText(req.body?.targetId, 128);
      const recipientUid = sanitizeInboundText(req.body?.recipientUid, 128);

      if (targetType === 'comments' && targetId) {
        const subType = sanitizeInboundText(req.body?.commentScope, 16) || 'post';
        broadcastToRoom(`comments:${subType}:${targetId}`, {
          event: 'comment:refresh',
          targetType: subType,
          targetId
        });
      }

      if (recipientUid) {
        broadcastToRoom(`user:${recipientUid}`, {
          event: 'notification:refresh',
          recipientUid
        });
      }

      if (targetType === 'mailbox') {
        broadcastToRoom('admin_inbox', {
          event: 'mailbox:refresh',
          ticketRef: targetId
        });
      }

      res.json({ ok: true });
    }
  );

  // -------------------------------------------------------------------------
  // Admin-Only Live Chat & Notification Integrations Endpoints
  // -------------------------------------------------------------------------
  app.get('/api/admin/live-chats', verifyAdminRequest, (_req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessions = Array.from(guestLiveChats.values())
      .sort((a, b) => b.updatedAtISO.localeCompare(a.updatedAtISO))
      .map((rec) => sanitizeGuestSessionForView(rec));
    res.json({ sessions });
  });

  app.post('/api/admin/live-chats/:sessionId/status', verifyAdminRequest, (req: AuthenticatedRequest, res: Response) => {
    const sessionId = sanitizeInboundText(req.params.sessionId, 128);
    const status = req.body?.status;
    if (status !== 'open' && status !== 'active' && status !== 'closed') {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const rec = guestLiveChats.get(sessionId);
    if (!rec) {
      res.status(404).json({ error: 'Guest chat session not found.' });
      return;
    }
    rec.status = status;
    rec.updatedAtISO = new Date().toISOString();
    const safeView = sanitizeGuestSessionForView(rec);
    broadcastToRoom(`live_chat:${sessionId}`, { event: 'live_chat:status', session: safeView });
    broadcastToRoom('admin_inbox', { event: 'live_chat:status', session: safeView });
    res.json({ session: safeView });
  });

  app.get('/api/integrations/status', verifyAdminRequest, (_req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getIntegrationsStatus());
  });

  app.post(
    '/api/integrations/test',
    createRateLimiter(5, 60_000, 'integrations_test'),
    verifyAdminRequest,
    async (req: AuthenticatedRequest, res: Response) => {
      const targetChannel = req.body?.channel === 'email' || req.body?.channel === 'whatsapp' ? req.body.channel : 'both';
      const result = await notifyAdminOnNewInbound(
        {
          kind: 'test_alert',
          senderName: req.decodedUser?.name || 'Discover Bahrain Admin',
          senderEmail: req.decodedUser?.email,
          subject: 'Discover Bahrain Live Alert Integration Test',
          preview: 'This is a real server-side integration test confirming live admin notifications are operational.',
          ticketRef: `TEST-${Date.now()}`
        },
        {
          enableEmail: targetChannel === 'email' || targetChannel === 'both',
          enableWhatsapp: targetChannel === 'whatsapp' || targetChannel === 'both'
        }
      );
      res.json({
        integrations: getIntegrationsStatus(),
        result
      });
    }
  );

  // -------------------------------------------------------------------------
  // POST /api/news/sync — Admin-Only Real RSS Fetch + Gemini Summarization
  // -------------------------------------------------------------------------
  const adminSyncLimiter = createRateLimiter(8, 60_000, 'news_sync');
  app.post(
    '/api/news/sync',
    adminSyncLimiter,
    verifyAdminRequest,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({
            error: 'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.'
          });
          return;
        }

        const requestedSources = Array.isArray(req.body?.sources) && req.body.sources.length > 0
          ? req.body.sources.slice(0, 6)
          : DEFAULT_VERIFIED_RSS_SOURCES;

        const rssParser = new Parser({ timeout: 8000 });
        const rawArticles: {
          rawTitle: string;
          rawSnippet: string;
          sourceName: string;
          sourceUrl: string;
          publishedDate: string;
          hintCategory: string;
        }[] = [];
        const feedErrors: { url: string; reason: string }[] = [];

        for (const src of requestedSources) {
          if (!src || typeof src.url !== 'string') continue;
          try {
            const safeUrl = await assertSafePublicHttpsUrl(src.url);
            const resp = await fetch(safeUrl.toString(), {
              headers: { 'User-Agent': 'DiscoverBahrainLive/1.0 (+https://discover-albahrian.vercel.app)' },
              redirect: 'manual',
              signal: AbortSignal.timeout(8000)
            });
            if (!resp.ok) {
              feedErrors.push({ url: safeUrl.toString(), reason: `HTTP ${resp.status}` });
              continue;
            }
            const xml = await resp.text();
            const feed = await rssParser.parseString(xml);
            const items = (feed.items || []).slice(0, 4);
            for (const item of items) {
              if (!item.title || !item.link || !item.link.startsWith('https://')) continue;
              const pubDate = item.isoDate || item.pubDate || new Date().toISOString();
              const cleanSnippet = (item.contentSnippet || item.content || item.title)
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 400);
              rawArticles.push({
                rawTitle: item.title.trim().slice(0, 220),
                rawSnippet: cleanSnippet,
                sourceName: (src.nameEn || feed.title || 'Verified RSS').slice(0, 100),
                sourceUrl: item.link.trim().slice(0, 580),
                publishedDate: String(pubDate).slice(0, 75),
                hintCategory: src.category || 'news'
              });
            }
          } catch (feedErr) {
            feedErrors.push({
              url: String(src.url),
              reason: feedErr instanceof Error ? feedErr.message : 'Feed fetch failed'
            });
          }
        }

        if (rawArticles.length === 0) {
          res.status(200).json({
            drafts: [],
            feedErrors,
            message: 'No accessible RSS items retrieved from active sources.'
          });
          return;
        }

        const limitedBatch = rawArticles.slice(0, 8);
        const aiPrompt = `Process these verified Bahrain RSS feed items into bilingual editorial news ticker drafts.
STRICT RULES:
- Summarize and translate ONLY what is stated in each item's rawTitle and rawSnippet.
- NEVER fabricate facts, quotes, dates, organizations, or URLs.
- Preserve sourceUrl and publishedDate EXACTLY as given (copy verbatim).
- Classify each item's category strictly as one of: "news", "tourism", "offers", "events".
- Title max 180 chars; Summary max 450 chars.

INPUT ITEMS:
${JSON.stringify(limitedBatch)}`;

        const aiResp = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: aiPrompt,
          config: {
            systemInstruction:
              'You are a bilingual Arabic/English news editor for Discover Bahrain Live. Never invent facts, links, or dates.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  index: { type: Type.INTEGER },
                  titleAr: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  summaryAr: { type: Type.STRING },
                  summaryEn: { type: Type.STRING },
                  category: { type: Type.STRING }
                },
                required: ['index', 'titleAr', 'titleEn', 'summaryAr', 'summaryEn', 'category']
              }
            }
          }
        });

        const parsedList = JSON.parse((aiResp.text ?? '[]').trim()) as Array<{
          index: number;
          titleAr: string;
          titleEn: string;
          summaryAr: string;
          summaryEn: string;
          category: string;
        }>;

        const allowedCats = new Set(['news', 'tourism', 'offers', 'events']);
        const drafts = parsedList
          .map((item) => {
            const orig = limitedBatch[item.index];
            if (!orig) return null;
            const cat = allowedCats.has(item.category) ? item.category : orig.hintCategory;
            return {
              titleAr: String(item.titleAr || orig.rawTitle).slice(0, 200),
              titleEn: String(item.titleEn || orig.rawTitle).slice(0, 200),
              summaryAr: String(item.summaryAr || orig.rawSnippet).slice(0, 1200),
              summaryEn: String(item.summaryEn || orig.rawSnippet).slice(0, 1200),
              category: allowedCats.has(cat) ? cat : 'news',
              sourceName: orig.sourceName,
              sourceUrl: orig.sourceUrl,
              publishedDate: orig.publishedDate,
              status: 'pending' as const
            };
          })
          .filter(Boolean);

        res.json({ drafts, feedErrors });
      } catch (err) {
        console.error('News sync error:', err);
        const mapped = mapGeminiErrorResponse(err);
        res.status(mapped.status).json({ error: mapped.error });
      }
    }
  );

  // -------------------------------------------------------------------------
  // POST /api/news/summarize — Admin-Only Single Verified Source Summarizer
  // -------------------------------------------------------------------------
  app.post(
    '/api/news/summarize',
    adminSyncLimiter,
    verifyAdminRequest,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({
            error: 'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.'
          });
          return;
        }

        const { rawText, sourceName, sourceUrl, publishedDate } = req.body ?? {};
        if (
          typeof rawText !== 'string' ||
          rawText.trim().length < 10 ||
          typeof sourceUrl !== 'string' ||
          !sourceUrl.startsWith('https://')
        ) {
          res.status(400).json({ error: 'Valid HTTPS sourceUrl and rawText are required.' });
          return;
        }

        const aiResp = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: `Summarize, translate into both Arabic and English, and classify this verified source item without adding any unverified claims.\nSource: ${String(sourceName || '').slice(0, 100)}\nDate: ${String(publishedDate || '').slice(0, 60)}\nText: ${rawText.slice(0, 3000)}`,
          config: {
            systemInstruction:
              'Never invent facts, sources, or URLs. Output strictly valid JSON matching schema.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                titleAr: { type: Type.STRING },
                titleEn: { type: Type.STRING },
                summaryAr: { type: Type.STRING },
                summaryEn: { type: Type.STRING },
                category: { type: Type.STRING }
              },
              required: ['titleAr', 'titleEn', 'summaryAr', 'summaryEn', 'category']
            }
          }
        });

        const parsed = JSON.parse((aiResp.text ?? '{}').trim());
        const allowedCats = new Set(['news', 'tourism', 'offers', 'events']);
        res.json({
          titleAr: String(parsed.titleAr || '').slice(0, 200),
          titleEn: String(parsed.titleEn || '').slice(0, 200),
          summaryAr: String(parsed.summaryAr || '').slice(0, 1200),
          summaryEn: String(parsed.summaryEn || '').slice(0, 1200),
          category: allowedCats.has(parsed.category) ? parsed.category : 'news',
          sourceName: String(sourceName || 'Verified Source').slice(0, 120),
          sourceUrl: sourceUrl.trim().slice(0, 600),
          publishedDate: String(publishedDate || new Date().toISOString()).slice(0, 80)
        });
      } catch (err) {
        console.error('News summarize error:', err);
        const mapped = mapGeminiErrorResponse(err);
        res.status(mapped.status).json({ error: mapped.error });
      }
    }
  );

  // -------------------------------------------------------------------------
  // Vite Middleware (Dev) or Static Production Dist
  // -------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Discover Bahrain Live server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Discover Bahrain Live server:', err);
  process.exit(1);
});
