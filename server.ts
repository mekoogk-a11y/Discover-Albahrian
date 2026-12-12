import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import dns from 'dns/promises';
import net from 'net';
import Parser from 'rss-parser';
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

    let isAllowed = decoded.email === BOOTSTRAPPED_ADMIN_EMAIL;

    // Verify dynamic /admins/{uid} membership via Firestore REST API using caller's own token (obeys firestore.rules)
    if (!isAllowed && firebaseConfig.projectId) {
      const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
      const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${dbId}/documents/admins/${encodeURIComponent(decoded.uid)}`;
      const checkRes = await fetch(adminDocUrl, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(5000)
      });
      if (checkRes.ok) {
        isAllowed = true;
      }
    }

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
// Express App & Server Bootstrap
// ---------------------------------------------------------------------------
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Discover Bahrain Live server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Discover Bahrain Live server:', err);
  process.exit(1);
});
