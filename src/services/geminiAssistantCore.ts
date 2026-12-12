import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  VERIFIED_KNOWLEDGE_ITEMS,
  VERIFIED_SITE_SECTIONS
} from '../data/verifiedKnowledgeSummary.ts';

export const GEMINI_ASSISTANT_MODEL = 'gemini-4-hydrogen';
const SERVER_TIMEOUT_MS = 25_000;

export interface AssistantHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistantLiveContext {
  directory?: unknown[];
  news?: unknown[];
  ads?: unknown[];
}

export interface AssistantRequestPayload {
  query?: unknown;
  language?: unknown;
  history?: unknown;
  liveContext?: unknown;
}

export interface GroundingSourceItem {
  title: string;
  url: string;
}

export interface AssistantSuccessResult {
  reply: string;
  suggestedSectionIds: string[];
  hasVerifiedData: boolean;
  sources: GroundingSourceItem[];
  usedSearchGrounding: boolean;
}

export type AssistantErrorCode =
  | 'INVALID_INPUT'
  | 'MISSING_API_KEY'
  | 'INVALID_API_KEY'
  | 'PERMISSION_DENIED'
  | 'QUOTA_EXCEEDED'
  | 'TIMEOUT'
  | 'MODEL_UNAVAILABLE'
  | 'UPSTREAM_ERROR';

export class AssistantServiceError extends Error {
  status: number;
  code: AssistantErrorCode;
  errorEn: string;
  errorAr: string;

  constructor(status: number, code: AssistantErrorCode, errorEn: string, errorAr: string) {
    super(errorEn);
    this.status = status;
    this.code = code;
    this.errorEn = errorEn;
    this.errorAr = errorAr;
  }
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

function createGeminiClient(): GoogleGenAI | null {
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

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new AssistantServiceError(
          504,
          'TIMEOUT',
          'The AI service took too long to respond. Please try again.',
          'استغرق الاتصال بخدمة الذكاء الاصطناعي وقتاً أطول من المعتاد. يرجى إعادة المحاولة.'
        )
      );
    }, timeoutMs);

    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export function mapAssistantError(err: unknown, language: 'ar' | 'en' = 'ar') {
  if (err instanceof AssistantServiceError) {
    return {
      status: err.status,
      code: err.code,
      error: language === 'ar' ? err.errorAr : err.errorEn,
      errorAr: err.errorAr,
      errorEn: err.errorEn
    };
  }

  const rawMsg = err instanceof Error ? err.message : String(err);
  const lower = rawMsg.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('invalid api key')) {
    return {
      status: 400,
      code: 'INVALID_API_KEY' as const,
      error:
        language === 'ar'
          ? 'مفتاح Gemini API غير صالح على الخادم. يرجى التحقق من إعدادات GEMINI_API_KEY.'
          : 'Gemini API key appears invalid. Please verify GEMINI_API_KEY in server environment variables.',
      errorAr: 'مفتاح Gemini API غير صالح على الخادم. يرجى التحقق من إعدادات GEMINI_API_KEY.',
      errorEn: 'Gemini API key appears invalid. Please verify GEMINI_API_KEY in server environment variables.'
    };
  }

  if (lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED' as const,
      error:
        language === 'ar'
          ? 'تم رفض الصلاحية لمفتاح Gemini API. يرجى مراجعة صلاحيات المفتاح في الخادم.'
          : 'Gemini API permission denied. Please verify key permissions on the server.',
      errorAr: 'تم رفض الصلاحية لمفتاح Gemini API. يرجى مراجعة صلاحيات المفتاح في الخادم.',
      errorEn: 'Gemini API permission denied. Please verify key permissions on the server.'
    };
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED' as const,
      error:
        language === 'ar'
          ? 'تم الوصول إلى الحد الأقصى المؤقت لطلبات الذكاء الاصطناعي. يرجى المحاولة بعد لحظات.'
          : 'AI service rate limit or quota reached. Please try again in a moment.',
      errorAr: 'تم الوصول إلى الحد الأقصى المؤقت لطلبات الذكاء الاصطناعي. يرجى المحاولة بعد لحظات.',
      errorEn: 'AI service rate limit or quota reached. Please try again in a moment.'
    };
  }

  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('abort')) {
    return {
      status: 504,
      code: 'TIMEOUT' as const,
      error:
        language === 'ar'
          ? 'انتهت مهلة الاتصال بالمساعد الذكي. يرجى المحاولة مجدداً.'
          : 'AI assistant request timed out. Please try again.',
      errorAr: 'انتهت مهلة الاتصال بالمساعد الذكي. يرجى المحاولة مجدداً.',
      errorEn: 'AI assistant request timed out. Please try again.'
    };
  }

  if (lower.includes('model') && (lower.includes('not found') || lower.includes('404'))) {
    return {
      status: 502,
      code: 'MODEL_UNAVAILABLE' as const,
      error:
        language === 'ar'
          ? 'نموذج الذكاء الاصطناعي المحدد غير متاح حالياً. يرجى المحاولة مجدداً لاحقاً.'
          : 'Configured Gemini model is currently unavailable. Please try again later.',
      errorAr: 'نموذج الذكاء الاصطناعي المحدد غير متاح حالياً. يرجى المحاولة مجدداً لاحقاً.',
      errorEn: 'Configured Gemini model is currently unavailable. Please try again later.'
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_ERROR' as const,
    error:
      language === 'ar'
        ? 'تعذر الاتصال بخدمة المساعد الذكي حالياً. يرجى المحاولة مجدداً.'
        : 'Unable to reach the AI assistant service right now. Please try again.',
    errorAr: 'تعذر الاتصال بخدمة المساعد الذكي حالياً. يرجى المحاولة مجدداً.',
    errorEn: 'Unable to reach the AI assistant service right now. Please try again.'
  };
}

function parseSectionsAndCleanReply(rawText: string): {
  reply: string;
  suggestedSectionIds: string[];
} {
  const validIds = new Set(VERIFIED_SITE_SECTIONS.map((s) => s.id));
  const sectionPattern = /\[\[SECTIONS:([^\]]*)\]\]/gi;
  const collected = new Set<string>();

  let match: RegExpExecArray | null;
  while ((match = sectionPattern.exec(rawText)) !== null) {
    const rawList = match[1]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const id of rawList) {
      if (validIds.has(id)) {
        collected.add(id);
      }
    }
  }

  const cleanedReply = rawText
    .replace(sectionPattern, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    reply: cleanedReply,
    suggestedSectionIds: Array.from(collected).slice(0, 3)
  };
}

function extractGroundingSources(response: unknown): GroundingSourceItem[] {
  const typed = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = typed?.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const seen = new Set<string>();
  const sources: GroundingSourceItem[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || !uri.startsWith('https://')) continue;
    if (seen.has(uri)) continue;
    seen.add(uri);
    sources.push({
      title: (chunk?.web?.title || new URL(uri).hostname).trim().slice(0, 120),
      url: uri
    });
    if (sources.length >= 4) break;
  }

  return sources;
}

export async function runBahrainAssistant(
  payload: AssistantRequestPayload
): Promise<AssistantSuccessResult> {
  const lang: 'ar' | 'en' = payload.language === 'en' ? 'en' : 'ar';
  const query = typeof payload.query === 'string' ? payload.query.trim() : '';

  if (!query || query.length > 1200) {
    throw new AssistantServiceError(
      400,
      'INVALID_INPUT',
      'Please provide a valid question between 1 and 1200 characters.',
      'يرجى كتابة سؤال واضح يتراوح طوله بين 1 و1200 حرف.'
    );
  }

  const ai = createGeminiClient();
  if (!ai) {
    throw new AssistantServiceError(
      503,
      'MISSING_API_KEY',
      'GEMINI_API_KEY is not configured on the server yet. Add it in Server/Vercel Environment Variables.',
      'مفتاح GEMINI_API_KEY غير مهيأ على الخادم حالياً. يرجى إضافته في متغيرات البيئة (Settings > Secrets أو Vercel Environment Variables).'
    );
  }

  const rawHistory = Array.isArray(payload.history) ? payload.history : [];
  const safeHistory = rawHistory
    .slice(-8)
    .filter(
      (h): h is AssistantHistoryItem =>
        Boolean(h) &&
        typeof h === 'object' &&
        ((h as AssistantHistoryItem).role === 'user' || (h as AssistantHistoryItem).role === 'assistant') &&
        typeof (h as AssistantHistoryItem).text === 'string'
    )
    .map((h) => `${h.role === 'user' ? 'Visitor' : 'Assistant'}: ${h.text.slice(0, 700)}`)
    .join('\n');

  const rawLive =
    payload.liveContext && typeof payload.liveContext === 'object'
      ? (payload.liveContext as AssistantLiveContext)
      : {};

  const safeDirectory = Array.isArray(rawLive.directory) ? rawLive.directory.slice(0, 20) : [];
  const safeNews = Array.isArray(rawLive.news) ? rawLive.news.slice(0, 12) : [];
  const safeAds = Array.isArray(rawLive.ads) ? rawLive.ads.slice(0, 8) : [];

  const todayISO = new Date().toISOString().slice(0, 10);
  const groundingBundle = {
    currentDate: todayISO,
    siteSections: VERIFIED_SITE_SECTIONS,
    verifiedData: VERIFIED_KNOWLEDGE_ITEMS,
    approvedDirectoryListings: safeDirectory,
    publishedNewsItems: safeNews,
    approvedSponsoredOffers: safeAds
  };

  const allowedSectionIds = VERIFIED_SITE_SECTIONS.map((s) => s.id).join(', ');

  const systemInstruction = `You are "Discover Bahrain Smart Assistant" (مساعد اكتشف البحرين الذكي), the official digital expert for the Kingdom of Bahrain on Discover Bahrain Live (founded by Kamal Gafar Zakaria).

LANGUAGE & TONE:
- Primary interface language is ${lang === 'ar' ? 'Arabic (العربية الفصحى السلسة والواضحة)' : 'English'}.
- Automatically reply in the language of the visitor's latest question (Arabic if they write in Arabic, English if they write in English).
- Be warm, welcoming, authoritative, and concise (around 120–260 words unless a detailed comparison is requested).
- Format cleanly with short paragraphs and simple bullet points starting with "- " so the user can scan the answer easily.

EXPERT DOMAINS YOU COVER:
1. Tourism & Historical Landmarks (Qal'at al-Bahrain, Pearling Path, Dilmun Burial Mounds, Bab Al Bahrain, Tree of Life, Al Fateh Grand Mosque, Riffa Fort).
2. Hotels & Resorts (verified hotels in Manama, Seef, Bahrain Bay, Zallaq, Adliya).
3. Restaurants & Cafes (traditional Bahraini cuisine and fine dining).
4. Events & Festivals (F1 Bahrain GP, Spring of Culture, Bahrain Food Festival, Annual Heritage Festival).
5. Traditional Souqs & Shopping Malls (Old Manama Souq, Souq Al Qaisariya, The Avenues Bahrain, City Centre Bahrain, Seef Mall, Moda Mall, Marassi Galleria).
6. Airports & Transportation (Bahrain International Airport BAH in Muharraq, King Fahd Causeway to Saudi Arabia, Bahrain Public Transport buses, licensed taxis).
7. Investment & Business in Bahrain (100% foreign ownership, 0% non-oil corporate/personal tax, Sijilat, Bahrain EDB, Tamkeen, FinTech CBB Sandbox, AWS Cloud-First, Golden Residency, logistics).
8. Bahraini Culture, Heritage & Crafts (Dilmun history, pearling heritage, Aali pottery, Bani Jamrah textiles, Bahraini Halwa & Gahwa hospitality).
9. Verified Live News & Approved Business Directory listings provided in the site context.

STRICT ACCURACY & ANTI-HALLUCINATION RULES:
- Prioritize the VERIFIED SITE DATA JSON and live approved news/directory context below.
- You may also use Google Search grounding for up-to-date official facts about Bahrain (events, official regulations, flights/airport guidance, official portals), strictly sticking to verifiable facts.
- NEVER fabricate fake hotel names, private phone numbers, room prices, ticket prices, ratings, or unverified links.
- If exact real-time pricing, booking availability, or live flight schedules are requested and not confirmed in verified search results, clearly state that real-time rates/schedules should be checked directly on the official portal or provider website.
- At the VERY END of your response, append one single line with 1 to 3 relevant section IDs from this exact allowlist (never invent new IDs):
  [[SECTIONS:id1,id2]]
  Valid IDs: ${allowedSectionIds}`;

  const prompt = `VERIFIED SITE & LIVE CONTEXT:\n${JSON.stringify(groundingBundle)}\n\nCONVERSATION HISTORY:\n${safeHistory || 'None (first message)'}\n\nVISITOR QUESTION:\n${query}`;

  const callGemini = async (withSearch: boolean) => {
    return withTimeout(
      ai.models.generateContent({
        model: GEMINI_ASSISTANT_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          ...(withSearch ? { tools: [{ googleSearch: {} }] } : {})
        }
      }),
      SERVER_TIMEOUT_MS
    );
  };

  const useSearchGrounding = process.env.ENABLE_SEARCH_GROUNDING === 'true';

  let response;
  let usedSearchGrounding = false;

  if (useSearchGrounding) {
    try {
      response = await callGemini(true);
      usedSearchGrounding = true;
    } catch (searchErr) {
      const mapped = mapAssistantError(searchErr, lang);
      if (mapped.code === 'INVALID_API_KEY' || mapped.code === 'PERMISSION_DENIED') {
        throw new AssistantServiceError(mapped.status, mapped.code, mapped.errorEn, mapped.errorAr);
      }
      // Fall back cleanly to grounded site-context mode if Google Search tool hits quota/timeout
      response = await callGemini(false);
    }
  } else {
    try {
      response = await callGemini(false);
    } catch (err) {
      const mapped = mapAssistantError(err, lang);
      if (mapped.code === 'TIMEOUT' || mapped.code === 'UPSTREAM_ERROR') {
        // Single transient retry before surfacing error
        response = await callGemini(false);
      } else {
        throw err;
      }
    }
  }

  const rawText = (response?.text ?? '').trim();
  if (!rawText) {
    throw new AssistantServiceError(
      502,
      'UPSTREAM_ERROR',
      'Empty response received from the AI service. Please try again.',
      'لم يتم استلام نص من خدمة الذكاء الاصطناعي. يرجى المحاولة مجدداً.'
    );
  }

  const { reply, suggestedSectionIds } = parseSectionsAndCleanReply(rawText);
  const sources = extractGroundingSources(response);

  return {
    reply: reply || rawText,
    suggestedSectionIds,
    hasVerifiedData: true,
    sources,
    usedSearchGrounding
  };
}
