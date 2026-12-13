/**
 * Receive-Only Official Email & Inbound Triage Engine
 * Address: info@discoverbahren.com (Inbound-Only · Receive-Only)
 *
 * Designed specifically as a receive-only social & platform communication gateway:
 * - Zero outbound SMTP / send-from-address capability
 * - Deterministic algorithmic sanitization, language detection, intent classification,
 *   anti-spam/abuse scoring, priority triage, and deduplication fingerprinting.
 */

import type {
  InboundMailCategory,
  InboundMailChannel,
  InboundMailPriority,
  InboundMailStatus
} from '../types';

export const OFFICIAL_INBOUND_EMAIL = 'info@discoverbahren.com' as const;
export const MAILBOX_DIRECTION = 'inbound_only' as const;

export const MAILBOX_SPECIFICATION = {
  address: OFFICIAL_INBOUND_EMAIL,
  mode: 'receive_only' as const,
  direction: MAILBOX_DIRECTION,
  outboundEnabled: false,
  autoReplyEnabled: false,
  supportsMailto: true,
  supportsApiIntake: true,
  socialRoleAr: 'عنوان التواصل الاجتماعي الرسمي المخصص لاستقبال الرسائل فقط',
  socialRoleEn: 'Official Bahrain Social address dedicated strictly to receiving incoming messages',
  supportedCategories: [
    'social_community',
    'tourism',
    'business',
    'media_press',
    'support',
    'general'
  ] as InboundMailCategory[]
};

export interface InboundIntakeInput {
  senderName?: unknown;
  senderEmail?: unknown;
  subject?: unknown;
  body?: unknown;
  channel?: unknown;
  preferredCategory?: unknown;
}

export interface InboundTriageResult {
  toAddress: typeof OFFICIAL_INBOUND_EMAIL;
  direction: typeof MAILBOX_DIRECTION;
  ticketRef: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  channel: InboundMailChannel;
  category: InboundMailCategory;
  priority: InboundMailPriority;
  priorityScore: number;
  spamScore: number;
  spamFlags: string[];
  keywords: string[];
  language: 'ar' | 'en';
  dedupHash: string;
  status: Extract<InboundMailStatus, 'received' | 'quarantined'>;
  receivedAtISO: string;
}

const ALLOWED_CHANNELS = new Set<InboundMailChannel>([
  'social',
  'contact',
  'community_hub',
  'email_gateway'
]);

const ALLOWED_CATEGORIES = new Set<InboundMailCategory>([
  'social_community',
  'tourism',
  'business',
  'media_press',
  'support',
  'general'
]);

const CATEGORY_LEXICON: Record<Exclude<InboundMailCategory, 'general'>, string[]> = {
  social_community: [
    'مجتمع', 'تواصل', 'اجتماعي', 'منشور', 'منشورات', 'مجموعة', 'مجموعات', 'عضو', 'أعضاء',
    'قصة', 'قصص', 'تعليق', 'متابع', 'بلاغ', 'صداقة', 'تفاعل', 'هاشتاق', 'رسالة',
    'social', 'community', 'post', 'posts', 'group', 'member', 'members', 'story',
    'stories', 'hashtag', 'follow', 'chat', 'dm', 'profile', 'connect'
  ],
  tourism: [
    'سياحة', 'فندق', 'فنادق', 'منتجع', 'مطعم', 'مطاعم', 'مقهى', 'متحف', 'قلعة', 'شاطئ',
    'زيارة', 'سفر', 'تراث', 'مهرجان', 'فعالية', 'فعاليات', 'سوق', 'جولة', 'معلم', 'معالم',
    'tourism', 'tourist', 'hotel', 'resort', 'restaurant', 'cafe', 'museum', 'fort',
    'beach', 'visit', 'travel', 'heritage', 'festival', 'event', 'souq', 'tour', 'landmark'
  ],
  business: [
    'استثمار', 'شركة', 'شركات', 'تجارة', 'تجاري', 'إعلان', 'إعلانات', 'رعاية', 'شراكة',
    'مشروع', 'سوق', 'وظيفة', 'وظائف', 'عقار', 'عقارات', 'فرصة', 'دليل', 'تعاون', 'تمويل',
    'business', 'invest', 'investment', 'company', 'ad', 'advertise', 'sponsor', 'partnership',
    'directory', 'marketplace', 'job', 'career', 'property', 'real estate', 'startup'
  ],
  media_press: [
    'صحافة', 'إعلام', 'خبر', 'أخبار', 'تغطية', 'مقابلة', 'بيان', 'نشر', 'صحفي', 'تقرير',
    'مقال', 'مصدر', 'وكالة',
    'media', 'press', 'news', 'article', 'interview', 'coverage', 'journalist', 'editorial',
    'publication', 'press release', 'report'
  ],
  support: [
    'دعم', 'مساعدة', 'مشكلة', 'خطأ', 'تعديل', 'تحديث', 'حساب', 'تسجيل', 'أمان', 'خصوصية',
    'شكوى', 'استفسار', 'تصحيح', 'رابط', 'تقني',
    'support', 'help', 'issue', 'bug', 'error', 'account', 'login', 'security', 'privacy',
    'complaint', 'fix', 'correction', 'technical'
  ]
};

const URGENT_KEYWORDS = [
  'عاجل', 'فوراً', 'طوارئ', 'أمن', 'خصوصية', 'اختراق', 'شراكة رسمية', 'صحفي', 'إساءة',
  'urgent', 'asap', 'immediately', 'security', 'privacy', 'breach', 'official partnership',
  'press', 'abuse', 'harassment'
];

const SPAM_PATTERNS: { pattern: RegExp; weight: number; flag: string }[] = [
  { pattern: /\b(casino|jackpot|betting|roulette|lottery|viagra|cialis|crypto\s*giveaway)\b/i, weight: 40, flag: 'prohibited_solicitation' },
  { pattern: /\b(earn\s*\$?\d{3,}|double\s*your\s*money|guaranteed\s*profit|free\s*btc)\b/i, weight: 35, flag: 'financial_lure' },
  { pattern: /(bit\.ly|tinyurl\.com|t\.co\/|shorturl\.at|cutt\.ly)/i, weight: 25, flag: 'shortened_url' },
  { pattern: /(اربح الآن|ربح مضمون|قرض فوري بدون|تداول مضمون|كازينو)/i, weight: 38, flag: 'arabic_spam_lure' },
  { pattern: /(.)\1{9,}/u, weight: 20, flag: 'repetitive_characters' },
  { pattern: /[!?]{5,}/, weight: 15, flag: 'excessive_punctuation' }
];

/**
 * Strips control characters, null bytes, and potentially dangerous HTML tags while preserving Arabic/English prose.
 */
export function sanitizeInboundText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\u0000/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLen);
}

export function isValidSenderEmail(email: string): boolean {
  if (!email || email.length < 5 || email.length > 160) return false;
  if (email.toLowerCase() === OFFICIAL_INBOUND_EMAIL) return false;
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
}

/**
 * Detects dominant language ('ar' or 'en') via Unicode Arabic block ratio.
 */
export function detectInboundLanguage(text: string): 'ar' | 'en' {
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const latinChars = (text.match(/[a-zA-Z]/g) || []).length;
  return arabicChars >= latinChars ? 'ar' : 'en';
}

/**
 * Computes a portable, deterministic 32-char hexadecimal deduplication fingerprint (zero Node-only imports).
 */
export function computeDedupHash(senderEmail: string, subject: string, body: string): string {
  const normalized = `${senderEmail.toLowerCase().trim()}|${subject.toLowerCase().replace(/\s+/g, ' ').trim()}|${body
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600)}`;

  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;

  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (code << 1), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 ^ (code ^ (i * 7)), 0x27d4eb2f) >>> 0;
  }

  return [h1, h2, h3, h4].map((n) => n.toString(16).padStart(8, '0')).join('');
}

export function generateInboundTicketRef(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `BH-INB-${y}${m}${d}-${suffix}`;
}

/**
 * Algorithmic classification + keyword extraction.
 */
export function classifyInboundMessage(
  subject: string,
  body: string,
  channel: InboundMailChannel,
  preferredCategory?: InboundMailCategory
): { category: InboundMailCategory; keywords: string[] } {
  const combined = `${subject} ${body}`.toLowerCase();
  const scores: Record<Exclude<InboundMailCategory, 'general'>, number> = {
    social_community: channel === 'social' || channel === 'community_hub' ? 2 : 0,
    tourism: 0,
    business: 0,
    media_press: 0,
    support: 0
  };
  const matchedKeywords = new Set<string>();

  for (const [cat, words] of Object.entries(CATEGORY_LEXICON) as [
    Exclude<InboundMailCategory, 'general'>,
    string[]
  ][]) {
    for (const kw of words) {
      if (combined.includes(kw)) {
        scores[cat] += kw.length >= 5 ? 2 : 1;
        if (matchedKeywords.size < 6) {
          matchedKeywords.add(kw);
        }
      }
    }
  }

  let bestCat: InboundMailCategory = 'general';
  let bestScore = 0;

  for (const [cat, sc] of Object.entries(scores) as [
    Exclude<InboundMailCategory, 'general'>,
    number
  ][]) {
    if (sc > bestScore) {
      bestScore = sc;
      bestCat = cat;
    }
  }

  if (bestScore === 0 && preferredCategory && ALLOWED_CATEGORIES.has(preferredCategory)) {
    bestCat = preferredCategory;
  }

  return {
    category: bestCat,
    keywords: Array.from(matchedKeywords)
  };
}

/**
 * Algorithmic Spam, Phishing & Abuse Scorer (0–100).
 * Messages scoring >= 60 are automatically routed to `quarantined`.
 */
export function scoreInboundSpam(
  senderEmail: string,
  subject: string,
  body: string
): { spamScore: number; spamFlags: string[] } {
  const combined = `${subject}\n${body}`;
  let score = 0;
  const flags: string[] = [];

  for (const rule of SPAM_PATTERNS) {
    if (rule.pattern.test(combined)) {
      score += rule.weight;
      flags.push(rule.flag);
    }
  }

  const urls = combined.match(/https?:\/\/[^\s]+/gi) || [];
  if (urls.length >= 3) {
    score += Math.min(35, (urls.length - 2) * 12);
    flags.push('link_flood');
  }

  // Excessive uppercase in Latin strings
  const latinLetters = combined.match(/[a-zA-Z]/g) || [];
  if (latinLetters.length >= 25) {
    const upper = combined.match(/[A-Z]/g) || [];
    if (upper.length / latinLetters.length > 0.72) {
      score += 18;
      flags.push('excessive_uppercase');
    }
  }

  // Disposable/spammy pattern in local part
  if (/\d{6,}@/.test(senderEmail)) {
    score += 12;
    flags.push('numeric_sender_pattern');
  }

  // Low entropy / gibberish body check
  const uniqueChars = new Set(body.replace(/\s+/g, '').split('')).size;
  if (body.length >= 15 && uniqueChars < 5) {
    score += 30;
    flags.push('low_entropy_body');
  }

  return {
    spamScore: Math.max(0, Math.min(100, Math.round(score))),
    spamFlags: flags
  };
}

/**
 * Algorithmic Priority Triage Scorer (0–100 -> high / normal / low).
 */
export function scoreInboundPriority(input: {
  subject: string;
  body: string;
  category: InboundMailCategory;
  channel: InboundMailChannel;
  spamScore: number;
}): { priority: InboundMailPriority; priorityScore: number } {
  let score = 45;
  const combined = `${input.subject} ${input.body}`.toLowerCase();

  for (const kw of URGENT_KEYWORDS) {
    if (combined.includes(kw)) {
      score += 15;
    }
  }

  if (input.category === 'media_press' || input.category === 'support') score += 12;
  if (input.channel === 'social' || input.channel === 'community_hub') score += 8;
  if (input.body.length >= 80 && input.subject.length >= 10) score += 8;
  if (input.spamScore > 0) score -= Math.round(input.spamScore * 0.7);

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const priority: InboundMailPriority =
    clamped >= 70 ? 'high' : clamped >= 40 ? 'normal' : 'low';

  return { priority, priorityScore: clamped };
}

export class InboundValidationError extends Error {
  status: number;
  code: string;
  errorAr: string;
  errorEn: string;

  constructor(code: string, errorAr: string, errorEn: string, status = 400) {
    super(errorEn);
    this.code = code;
    this.errorAr = errorAr;
    this.errorEn = errorEn;
    this.status = status;
  }
}

/**
 * Executes the complete receive-only intake pipeline for info@discoverbahren.com.
 */
export function processInboundEmailAlgorithm(raw: InboundIntakeInput): InboundTriageResult {
  const senderName = sanitizeInboundText(raw.senderName, 100);
  const senderEmail = sanitizeInboundText(raw.senderEmail, 160).toLowerCase();
  const subject = sanitizeInboundText(raw.subject, 160);
  const body = sanitizeInboundText(raw.body, 3000);

  if (senderName.length < 2) {
    throw new InboundValidationError(
      'INVALID_SENDER_NAME',
      'يرجى إدخال الاسم الكامل (حرفان على الأقل).',
      'Please enter your name (at least 2 characters).'
    );
  }

  if (!isValidSenderEmail(senderEmail)) {
    throw new InboundValidationError(
      'INVALID_SENDER_EMAIL',
      'يرجى إدخال بريد إلكتروني صحيح لاستقبال رسالتك عبر info@discoverbahren.com.',
      'Please enter a valid sender email address so info@discoverbahren.com can receive your message.'
    );
  }

  if (subject.length < 3) {
    throw new InboundValidationError(
      'INVALID_SUBJECT',
      'يرجى كتابة عنوان واضح للرسالة (3 أحرف على الأقل).',
      'Please provide a clear subject (at least 3 characters).'
    );
  }

  if (body.length < 10) {
    throw new InboundValidationError(
      'INVALID_BODY',
      'يرجى كتابة نص الرسالة (10 أحرف على الأقل).',
      'Please enter your message (at least 10 characters).'
    );
  }

  const channel: InboundMailChannel =
    typeof raw.channel === 'string' && ALLOWED_CHANNELS.has(raw.channel as InboundMailChannel)
      ? (raw.channel as InboundMailChannel)
      : 'contact';

  const preferredCategory =
    typeof raw.preferredCategory === 'string' &&
    ALLOWED_CATEGORIES.has(raw.preferredCategory as InboundMailCategory)
      ? (raw.preferredCategory as InboundMailCategory)
      : undefined;

  const language = detectInboundLanguage(`${subject} ${body}`);
  const { category, keywords } = classifyInboundMessage(
    subject,
    body,
    channel,
    preferredCategory
  );
  const { spamScore, spamFlags } = scoreInboundSpam(senderEmail, subject, body);
  const { priority, priorityScore } = scoreInboundPriority({
    subject,
    body,
    category,
    channel,
    spamScore
  });

  const dedupHash = computeDedupHash(senderEmail, subject, body);
  const ticketRef = generateInboundTicketRef();
  const status: Extract<InboundMailStatus, 'received' | 'quarantined'> =
    spamScore >= 60 ? 'quarantined' : 'received';

  return {
    toAddress: OFFICIAL_INBOUND_EMAIL,
    direction: MAILBOX_DIRECTION,
    ticketRef,
    senderName,
    senderEmail,
    subject,
    body,
    channel,
    category,
    priority,
    priorityScore,
    spamScore,
    spamFlags,
    keywords,
    language,
    dedupHash,
    status,
    receivedAtISO: new Date().toISOString()
  };
}
