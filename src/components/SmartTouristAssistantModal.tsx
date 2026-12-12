import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  Compass,
  Clock,
  MapPin,
  Hotel as HotelIcon,
  Utensils,
  Send,
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  MessageSquare,
  RotateCcw,
  Copy,
  Check,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { firestoreService } from '../services/firestoreService';
import { HOTELS_DATA, RESTAURANTS_DATA } from '../data/hotelsAndRestaurantsData';
import { LANDMARKS_DATA } from '../data/bahrainData';
import { VERIFIED_SITE_SECTIONS } from '../data/verifiedKnowledgeSummary';
import {
  AdCampaign,
  DirectoryListing,
  Hotel,
  Landmark,
  NewsItem,
  Restaurant
} from '../types';
import { BahrainFlagAiIcon } from './BahrainFlagAiIcon';

interface SmartTouristAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectHotel: (hotel: Hotel) => void;
  onSelectLandmark: (landmark: Landmark) => void;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onNavigateSection?: (sectionId: string) => void;
}

type InterestType = 'heritage' | 'luxury' | 'food' | 'family' | 'sea';

interface GroundingSourceItem {
  title: string;
  url: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedSectionIds?: string[];
  sources?: GroundingSourceItem[];
  isError?: boolean;
  failedQuery?: string;
}

const REQUEST_TIMEOUT_MS = 35_000;

/**
 * Renders inline formatting (**bold** and https:// links) safely as React nodes without raw HTML injection.
 */
function renderFormattedInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|https:\/\/[^\s<>()]+)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-bold text-stone-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('https://')) {
      const cleanUrl = token.replace(/[.,;:!?)]+$/, '');
      const trailing = token.slice(cleanUrl.length);
      return (
        <React.Fragment key={idx}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#C8102E] dark:text-[#FF8A9D] underline underline-offset-2 hover:text-[#A50D25] dark:hover:text-[#FFB3BF] break-all font-medium"
          >
            {cleanUrl}
          </a>
          {trailing}
        </React.Fragment>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

/**
 * Renders multi-line structured assistant responses cleanly (headings, bullet lists, paragraphs).
 */
function FormattedReplyText({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    blocks.push(
      <ul key={keyPrefix} className="space-y-1.5 my-2 ps-4 list-disc marker:text-[#C8102E] dark:marker:text-[#FF8A9D]">
        {bulletBuffer.map((item, idx) => (
          <li key={idx} className="text-sm leading-relaxed text-stone-800 dark:text-slate-200">
            {renderFormattedInline(item)}
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets(`b-${index}`);
      return;
    }

    if (/^[-•*]\s+/.test(line)) {
      bulletBuffer.push(line.replace(/^[-•*]\s+/, ''));
      return;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      bulletBuffer.push(line.replace(/^\d+[.)]\s+/, ''));
      return;
    }

    flushBullets(`b-${index}`);

    if (/^#{1,3}\s+/.test(line)) {
      blocks.push(
        <h4 key={`h-${index}`} className="text-sm font-bold text-[#C8102E] dark:text-[#FF8A9D] mt-2.5 mb-1">
          {renderFormattedInline(line.replace(/^#{1,3}\s+/, ''))}
        </h4>
      );
      return;
    }

    blocks.push(
      <p key={`p-${index}`} className="text-sm leading-relaxed text-stone-800 dark:text-slate-200 mb-2 last:mb-0">
        {renderFormattedInline(line)}
      </p>
    );
  });

  flushBullets('b-end');

  return <div className="space-y-0.5">{blocks}</div>;
}

export const SmartTouristAssistantModal: React.FC<SmartTouristAssistantModalProps> = ({
  isOpen,
  onClose,
  onSelectHotel,
  onSelectLandmark,
  onSelectRestaurant,
  onNavigateSection
}) => {
  const { language, t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'chat' | 'itinerary'>('chat');
  const [days, setDays] = useState<number>(2);
  const [interest, setInterest] = useState<InterestType>('heritage');

  // Gemini AI Chat State
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [liveDirectory, setLiveDirectory] = useState<DirectoryListing[]>([]);
  const [liveNews, setLiveNews] = useState<NewsItem[]>([]);
  const [liveAds, setLiveAds] = useState<AdCampaign[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    Promise.all([
      firestoreService.listPublishedDirectoryListings().catch(() => [] as DirectoryListing[]),
      firestoreService.listPublishedNews().catch(() => [] as NewsItem[]),
      firestoreService.listApprovedAds().catch(() => [] as AdCampaign[])
    ]).then(([dir, news, ads]) => {
      if (!active) return;
      setLiveDirectory(dir);
      setLiveNews(news);
      setLiveAds(ads);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen, activeTab]);

  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      const timer = setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(timer);
    }
  }, [isOpen, activeTab]);

  const quickPrompts = useMemo(
    () =>
      language === 'ar'
        ? [
            'ما أفضل المعالم التاريخية ومواقع اليونسكو في البحرين؟',
            'أفضل الفنادق والمطاعم البحرينية الموصى بها في المنامة والمحرق',
            'ما أبرز المجمعات التجارية والأسواق الشعبية للتسوق في البحرين؟',
            'معلومات مطار البحرين الدولي وجسر الملك فهد والمواصلات',
            'ما مميزات الاستثمار في البحرين والتملك الأجنبي 100%؟',
            'ما أهم الفعاليات والمهرجانات السنوية في مملكة البحرين؟'
          ]
        : [
            'What are the top UNESCO heritage landmarks in Bahrain?',
            'Recommend verified luxury hotels and authentic Bahraini restaurants',
            'What are the best shopping malls and traditional souqs in Bahrain?',
            'Guide me on Bahrain International Airport (BAH), King Fahd Causeway, and transport',
            'Explain Bahrain investment advantages and 100% foreign ownership',
            'What major annual festivals and events take place in Bahrain?'
          ],
    [language]
  );

  // Day-by-Day Verified Itinerary Generator (Strictly Preserved)
  const itinerary = useMemo(() => {
    const fort = LANDMARKS_DATA.find((l) => l.id === 'bahrain-fort') || LANDMARKS_DATA[0];
    const pearling = LANDMARKS_DATA.find((l) => l.id === 'pearling-path') || LANDMARKS_DATA[1];
    const bab = LANDMARKS_DATA.find((l) => l.id === 'bab-al-bahrain') || LANDMARKS_DATA[2];
    const mounds = LANDMARKS_DATA.find((l) => l.id === 'dilmun-mounds') || LANDMARKS_DATA[3];
    const tree = LANDMARKS_DATA.find((l) => l.id === 'tree-of-life') || LANDMARKS_DATA[4];
    const riffaFort = LANDMARKS_DATA.find((l) => l.id === 'riffa-fort') || LANDMARKS_DATA[5];

    const haji = RESTAURANTS_DATA.find((r) => r.id === 'haji-cafe') || RESTAURANTS_DATA[0];
    const saffron = RESTAURANTS_DATA.find((r) => r.id === 'saffron-by-jena') || RESTAURANTS_DATA[2];
    const cut = RESTAURANTS_DATA.find((r) => r.id === 'cut-by-wolfgang-puck') || RESTAURANTS_DATA[3];
    const lilou = RESTAURANTS_DATA.find((r) => r.id === 'cafe-lilou') || RESTAURANTS_DATA[5];
    const villaMamas = RESTAURANTS_DATA.find((r) => r.id === 'villa-mamas') || RESTAURANTS_DATA[6];

    const fourSeasons = HOTELS_DATA.find((h) => h.id === 'four-seasons-bahrain-bay') || HOTELS_DATA[0];
    const ritz = HOTELS_DATA.find((h) => h.id === 'ritz-carlton-bahrain') || HOTELS_DATA[1];
    const sofitel = HOTELS_DATA.find((h) => h.id === 'sofitel-zallaq') || HOTELS_DATA[5];
    const merchant = HOTELS_DATA.find((h) => h.id === 'merchant-house') || HOTELS_DATA[3];

    const plan = [
      {
        day: 1,
        titleAr: 'اليوم الأول: عبق دلمون وسوق المنامة التاريخي',
        titleEn: 'Day 1: Dilmun Heritage & Historic Manama',
        suggestedHotel: interest === 'luxury' ? fourSeasons : merchant,
        stops: [
          {
            time: '08:30 AM',
            type: 'restaurant' as const,
            item: haji,
            noteAr: 'فطور بحريني شعبي أصيل في قلب سوق المنامة القديم منذ 1950.',
            noteEn: 'Authentic Bahraini breakfast in the heart of Old Manama Souq since 1950.'
          },
          {
            time: '10:30 AM',
            type: 'landmark' as const,
            item: bab,
            noteAr: 'جولة في بوابة باب البحرين وأسواق الذهب والتوابل والحلوى البحرينية.',
            noteEn: 'Walk through the historic 1945 archway into traditional spice and gold souqs.'
          },
          {
            time: '04:00 PM',
            type: 'landmark' as const,
            item: fort,
            noteAr: 'زيارة موقع اليونسكو قلعة البحرين ومتحف الموقع المطل على الساحل وقت الغروب.',
            noteEn: 'Explore UNESCO Qal’at al-Bahrain fort and coastal archaeological museum at sunset.'
          },
          {
            time: '08:00 PM',
            type: 'restaurant' as const,
            item: interest === 'luxury' ? cut : lilou,
            noteAr: 'عشاء فاخر بإطلالة ساحرة على خليج البحرين أو في حي العدلية 338.',
            noteEn: 'Evening dinner overlooking Bahrain Bay or in vibrant Adliya Block 338.'
          }
        ]
      },
      {
        day: 2,
        titleAr: 'اليوم الثاني: طريق اللؤلؤ بالمحرق وأصالة الضيافة',
        titleEn: 'Day 2: Muharraq Pearling Path & Island Culture',
        suggestedHotel: interest === 'sea' ? sofitel : ritz,
        stops: [
          {
            time: '09:00 AM',
            type: 'restaurant' as const,
            item: saffron,
            noteAr: 'صباح تقليدي مع القهوة العربية والشاي والريوق في سوق القيصرية بالمحرق.',
            noteEn: 'Traditional morning breakfast in historic Souq Al Qaisariya, Muharraq.'
          },
          {
            time: '10:30 AM',
            type: 'landmark' as const,
            item: pearling,
            noteAr: 'السير عبر طريق اللؤلؤ المسجل في اليونسكو بطول 3.5 كم بين بيوت الطواويش.',
            noteEn: 'Stroll the 3.5 km UNESCO Pearling Path from Bu Maher Fort to Siyadi House.'
          },
          {
            time: '04:00 PM',
            type: 'landmark' as const,
            item: mounds,
            noteAr: 'استكشاف تلال مدافن دلمون الملكية في قرية عالي وحرف الفخار اليدوي.',
            noteEn: 'Discover Royal Dilmun Burial Mounds and traditional Aali pottery kilns.'
          },
          {
            time: '07:30 PM',
            type: 'restaurant' as const,
            item: villaMamas,
            noteAr: 'تجربة المطبخ البحريني الحديث في مطعم الشيف رؤيا صالح في المرخ.',
            noteEn: 'Modern Bahraini cuisine crafted from local island harvests at Villa Mamas.'
          }
        ]
      },
      {
        day: 3,
        titleAr: 'اليوم الثالث: صحراء الصخير، القلاع وشواطئ الزلاق',
        titleEn: 'Day 3: Desert Wonders, Forts & Zallaq Coast',
        suggestedHotel: sofitel,
        stops: [
          {
            time: '09:30 AM',
            type: 'landmark' as const,
            item: riffaFort,
            noteAr: 'إطلالة بانورامية على وادي الحنينية من حصن الرفاع التاريخي.',
            noteEn: 'Historic fortress overlooking Hunainiya Valley in Riffa.'
          },
          {
            time: '02:00 PM',
            type: 'landmark' as const,
            item: tree,
            noteAr: 'زيارة شجرة الحياة الصامدة في قلب صحراء الصخير منذ أكثر من 400 عام.',
            noteEn: 'Witness the solitary 400-year-old Tree of Life in the Sakhir desert.'
          }
        ]
      }
    ];

    return plan.slice(0, days);
  }, [days, interest]);

  const sendQuestion = async (textOverride?: string, options?: { replaceErrorId?: string }) => {
    const cleanText = (textOverride ?? query).trim();
    if (!cleanText || loading) return;

    const historySnapshot = messages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    if (options?.replaceErrorId) {
      setMessages((prev) => prev.filter((m) => m.id !== options.replaceErrorId));
    } else {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: cleanText
      };
      setMessages((prev) => [...prev, userMsg]);
      setQuery('');
    }

    setLoading(true);
    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          query: cleanText,
          language,
          history: historySnapshot,
          liveContext: {
            directory: liveDirectory.slice(0, 15).map((d) => ({
              nameAr: d.nameAr,
              nameEn: d.nameEn,
              category: d.category,
              cityAr: d.cityAr,
              cityEn: d.cityEn,
              phone: d.verifiedPhone,
              website: d.websiteUrl
            })),
            news: liveNews.slice(0, 10).map((n) => ({
              titleAr: n.titleAr,
              titleEn: n.titleEn,
              category: n.category,
              sourceName: n.sourceName,
              sourceUrl: n.sourceUrl,
              publishedDate: n.publishedDate
            })),
            ads: liveAds.slice(0, 6).map((a) => ({
              businessName: a.businessName,
              titleAr: a.titleAr,
              titleEn: a.titleEn,
              placement: a.placement
            }))
          }
        })
      });

      const rawBody = await resp.text();
      let data: {
        reply?: string;
        suggestedSectionIds?: string[];
        sources?: GroundingSourceItem[];
        error?: string;
        errorAr?: string;
        errorEn?: string;
      } = {};

      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        data = {};
      }

      if (!resp.ok) {
        const localizedError =
          language === 'ar'
            ? data.errorAr || data.error || `تعذر إتمام الطلب حالياً (رمز ${resp.status}). يرجى إعادة المحاولة.`
            : data.errorEn || data.error || `Request failed (${resp.status}). Please try again.`;
        throw new Error(localizedError);
      }

      const replyText = (data.reply || '').trim();
      if (!replyText) {
        throw new Error(
          language === 'ar'
            ? 'لم يرد المساعد بمحتوى نصي. يرجى إعادة المحاولة.'
            : 'The assistant returned an empty reply. Please try again.'
        );
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        suggestedSectionIds: Array.isArray(data.suggestedSectionIds) ? data.suggestedSectionIds : [],
        sources: Array.isArray(data.sources) ? data.sources : []
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      let friendlyMsg: string;
      if (err instanceof DOMException && err.name === 'AbortError') {
        friendlyMsg =
          language === 'ar'
            ? 'انتهت مهلة الانتظار للاتصال بالمساعد الذكي. يرجى الضغط على "إعادة المحاولة".'
            : 'The request timed out while waiting for Gemini AI. Please click Retry.';
      } else if (err instanceof Error && err.message && err.message !== 'Failed to fetch') {
        friendlyMsg = err.message;
      } else {
        friendlyMsg =
          language === 'ar'
            ? 'تعذر الاتصال بخدمة المساعد الذكي حالياً. يرجى التحقق من الاتصال والضغط على "إعادة المحاولة".'
            : 'Unable to connect to the AI assistant service right now. Please click Retry to try again.';
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: friendlyMsg,
          isError: true,
          failedQuery: cleanText
        }
      ]);
    } finally {
      clearTimeout(timeoutTimer);
      setLoading(false);
    }
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 2000);
    } catch {
      // Clipboard blocked in restricted context — silently ignore
    }
  };

  const handleNewConversation = () => {
    if (loading) return;
    setMessages([]);
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-stone-950/65 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={language === 'ar' ? 'مساعد اكتشف البحرين الذكي' : 'Discover Bahrain AI'}
    >
      <div className="relative w-full max-w-4xl h-[92dvh] sm:h-[86dvh] sm:max-h-[780px] bg-white dark:bg-[#0B1D3A] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-stone-200 dark:border-slate-700">
        {/* Kingdom of Bahrain Official Red Modal Header */}
        <div className="relative bg-[#C8102E] text-white px-4 py-3.5 sm:px-6 sm:py-4 shrink-0 overflow-hidden">
          {/* Authentic 5-triangle Kingdom of Bahrain serrated hoist motif */}
          <svg
            viewBox="0 0 24 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-y-0 start-0 w-4 sm:w-5 h-full pointer-events-none rtl:-scale-x-100"
          >
            <polygon
              points="0,0 10,0 24,10 10,20 24,30 10,40 24,50 10,60 24,70 10,80 24,90 10,100 0,100"
              fill="#FFFFFF"
              fillOpacity="0.96"
            />
          </svg>

          <div className="relative flex items-center justify-between gap-3 ps-4 sm:ps-5">
            <div className="flex items-center gap-3 min-w-0">
              <BahrainFlagAiIcon size="lg" animated />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-xl font-bold text-white truncate">
                    {language === 'ar' ? 'مساعد اكتشف البحرين الذكي' : 'Discover Bahrain AI'}
                  </h2>
                  <span className="text-xs font-semibold tracking-wider uppercase text-white/95 bg-white/15 border border-white/25 px-2 py-0.5 rounded-md">
                    Gemini AI
                  </span>
                </div>
                <p className="text-xs text-white/90 truncate mt-0.5">
                  {language === 'ar'
                    ? 'خبيرك الرقمي للسياحة والتراث والفنادق والمواصلات والاستثمار في مملكة البحرين'
                    : 'Your digital expert for Bahrain tourism, heritage, hotels, transport & investment'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {activeTab === 'chat' && messages.length > 0 && (
                <button
                  onClick={handleNewConversation}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/25 transition-colors disabled:opacity-50"
                  title={language === 'ar' ? 'محادثة جديدة' : 'New Conversation'}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {language === 'ar' ? 'محادثة جديدة' : 'New Chat'}
                  </span>
                </button>
              )}
              <button
                onClick={onClose}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors"
                aria-label={t('close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Crisp White/Red Tab Bar */}
          <div className="relative flex flex-wrap items-center gap-2 mt-3 ps-2">
            <button
              onClick={() => setActiveTab('chat')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'chat'
                  ? 'bg-white text-[#C8102E] shadow-sm'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'المحادثة الذكية' : 'Smart AI Chat'}</span>
            </button>
            <button
              onClick={() => setActiveTab('itinerary')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'itinerary'
                  ? 'bg-white text-[#C8102E] shadow-sm'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'مخطط الرحلة اليومي' : 'Day-by-Day Planner'}</span>
            </button>
          </div>
        </div>

        {/* CHAT TAB */}
        {activeTab === 'chat' ? (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4 bg-white dark:bg-[#091730]">
              {messages.length === 0 ? (
                <div className="max-w-2xl mx-auto py-3 space-y-5">
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF2F4]/70 dark:bg-[#10264C] border border-[#C8102E]/15 dark:border-slate-700 text-center space-y-2.5">
                    <div className="flex justify-center">
                      <BahrainFlagAiIcon size="lg" animated />
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-white">
                      {language === 'ar'
                        ? 'أهلاً بك في مساعد اكتشف البحرين الذكي'
                        : 'Welcome to Discover Bahrain Smart Assistant'}
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-200 leading-relaxed">
                      {language === 'ar'
                        ? 'اسألني عن المعالم التاريخية ومواقع اليونسكو، الفنادق والمطاعم، المجمعات والأسواق، مطار البحرين الدولي والمواصلات، الفعاليات، الاستثمار في البحرين، أو آخر الأخبار الموثوقة.'
                        : 'Ask me about UNESCO heritage & landmarks, verified hotels & restaurants, malls & traditional souqs, Bahrain Airport & transport, events, business investment, or verified Bahrain news.'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-stone-500 dark:text-slate-300 mb-2.5">
                      {language === 'ar' ? 'أسئلة جاهزة للبدء السريع:' : 'Suggested questions to start:'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {quickPrompts.map((qp) => (
                        <button
                          key={qp}
                          onClick={() => sendQuestion(qp)}
                          disabled={loading}
                          className="text-start p-3 min-h-[44px] rounded-xl bg-white dark:bg-[#10264C] hover:bg-[#FDF2F4] dark:hover:bg-[#153161] border border-stone-200 dark:border-slate-700 hover:border-[#C8102E]/40 dark:hover:border-[#FF8A9D]/50 text-xs sm:text-sm font-semibold text-stone-800 dark:text-slate-100 transition-colors shadow-2xs leading-relaxed"
                        >
                          {qp}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[82%] rounded-2xl p-3.5 sm:p-4 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#C8102E] text-white shadow-sm rounded-be-sm'
                          : msg.isError
                          ? 'bg-[#FDF2F4] dark:bg-rose-950/50 border border-[#C8102E]/35 dark:border-rose-800 text-[#8E0B20] dark:text-rose-200 shadow-xs'
                          : 'bg-white dark:bg-[#10264C] border border-stone-200 dark:border-slate-700 border-s-4 border-s-[#C8102E] text-stone-800 dark:text-slate-100 shadow-xs'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <div className="whitespace-pre-line font-medium">{msg.text}</div>
                      ) : msg.isError ? (
                        <div className="space-y-3">
                          <div className="flex items-start gap-2.5">
                            <AlertCircle className="w-4 h-4 text-[#C8102E] dark:text-rose-400 shrink-0 mt-0.5" />
                            <span className="text-xs sm:text-sm font-medium">{msg.text}</span>
                          </div>
                          {msg.failedQuery && (
                            <button
                              onClick={() =>
                                sendQuestion(msg.failedQuery, { replaceErrorId: msg.id })
                              }
                              disabled={loading}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold transition-colors"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>{language === 'ar' ? 'إعادة المحاولة' : 'Retry'}</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <>
                          <FormattedReplyText text={msg.text} />

                          {/* Grounding Sources (when Google Search grounding returned URLs) */}
                          {msg.sources && msg.sources.length > 0 && (
                            <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-slate-700/80 space-y-1.5">
                              <div className="text-xs font-bold text-stone-500 dark:text-slate-300">
                                {language === 'ar' ? 'مصادر ومراجع رسمية:' : 'Verified References:'}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {msg.sources.map((src, idx) => (
                                  <a
                                    key={idx}
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] dark:text-[#FF8A9D] hover:text-[#A50D25] dark:hover:text-[#FFB3BF] underline underline-offset-2"
                                  >
                                    <span className="max-w-[220px] truncate">{src.title}</span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Section Jump Actions & Copy Button Footer */}
                          <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {onNavigateSection &&
                                msg.suggestedSectionIds &&
                                msg.suggestedSectionIds.map((secId) => {
                                  const sec = VERIFIED_SITE_SECTIONS.find((s) => s.id === secId);
                                  if (!sec) return null;
                                  return (
                                    <button
                                      key={secId}
                                      onClick={() => {
                                        onNavigateSection(secId);
                                        onClose();
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#FDF2F4] dark:bg-[#091730] hover:bg-[#C8102E] dark:hover:bg-[#C8102E] text-[#C8102E] dark:text-[#FF8A9D] hover:text-white dark:hover:text-white border border-[#C8102E]/20 dark:border-slate-700 text-xs font-bold transition-colors"
                                    >
                                      <span>{language === 'ar' ? sec.titleAr : sec.titleEn}</span>
                                      <ArrowUpRight className="w-3.5 h-3.5" />
                                    </button>
                                  );
                                })}
                            </div>

                            <button
                              onClick={() => handleCopyMessage(msg)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold text-stone-500 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-[#091730] transition-colors"
                              aria-label={language === 'ar' ? 'نسخ الإجابة' : 'Copy answer'}
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                  <span className="text-emerald-700 dark:text-emerald-300">
                                    {language === 'ar' ? 'تم النسخ' : 'Copied'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>{language === 'ar' ? 'نسخ' : 'Copy'}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-3 bg-white dark:bg-[#10264C] border border-stone-200 dark:border-slate-700 border-s-4 border-s-[#C8102E] rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 shadow-xs">
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E] animate-bounce [animation-delay:-0.2s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E] animate-bounce [animation-delay:-0.1s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E] animate-bounce" />
                    </span>
                    <span>
                      {language === 'ar'
                        ? 'جاري إعداد الإجابة من Gemini AI...'
                        : 'Preparing grounded answer via Gemini AI...'}
                    </span>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Chat Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion();
              }}
              className="p-3 sm:p-4 bg-white dark:bg-[#0B1D3A] border-t border-stone-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                maxLength={1000}
                placeholder={
                  language === 'ar'
                    ? 'اكتب سؤالك عن البحرين (السياحة، الفنادق، المطاعم، المطار، الاستثمار...)'
                    : 'Ask about Bahrain (tourism, hotels, dining, airport, investment...)'
                }
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-[#10264C] border border-stone-200 dark:border-slate-700 focus:bg-white dark:focus:bg-[#091730] focus:border-[#C8102E] focus:outline-none text-sm text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="min-w-[44px] min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-45 transition-colors shadow-xs"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">{language === 'ar' ? 'إرسال' : 'Send'}</span>
              </button>
            </form>
          </>
        ) : (
          /* DAY-BY-DAY VERIFIED ITINERARY PLANNER TAB (PRESERVED) */
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-white dark:bg-[#091730]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-stone-50 dark:bg-[#10264C] p-4 rounded-2xl border border-stone-200 dark:border-slate-700">
              <div>
                <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-2">
                  {language === 'ar' ? 'مدة الزيارة' : 'Trip Duration'}
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3].map((d) => (
                    <button
                      key={d}
                      onClick={() => setDays(d)}
                      className={`flex-1 py-2 min-h-[40px] rounded-xl text-sm font-bold border transition-all ${
                        days === d
                          ? 'bg-[#C8102E] text-white border-[#C8102E] shadow-sm'
                          : 'bg-white dark:bg-[#091730] text-stone-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:border-stone-400'
                      }`}
                    >
                      {d} {language === 'ar' ? (d === 1 ? 'يوم' : 'أيام') : d === 1 ? 'Day' : 'Days'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 dark:text-slate-300 mb-2">
                  {language === 'ar' ? 'أسلوب الرحلة المفضل' : 'Travel Style'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'heritage', ar: 'التراث والثقافة', en: 'Heritage' },
                      { id: 'luxury', ar: 'الإقامة الفاخرة', en: 'Luxury' },
                      { id: 'sea', ar: 'البحر والمنتجعات', en: 'Coast & Beaches' }
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setInterest(opt.id)}
                      className={`px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                        interest === opt.id
                          ? 'bg-[#C8102E] text-white border-[#C8102E]'
                          : 'bg-white dark:bg-[#091730] text-stone-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-[#153161]'
                      }`}
                    >
                      {language === 'ar' ? opt.ar : opt.en}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {itinerary.map((dayPlan) => (
                <div
                  key={dayPlan.day}
                  className="bg-white dark:bg-[#10264C] rounded-2xl border border-stone-200 dark:border-slate-700 overflow-hidden shadow-xs"
                >
                  <div className="bg-[#FDF2F4] dark:bg-[#0B1D3A] px-4 sm:px-5 py-3.5 border-b border-[#C8102E]/15 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-stone-900 dark:text-white flex items-center gap-2">
                      <Compass className="w-5 h-5 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                      <span>{language === 'ar' ? dayPlan.titleAr : dayPlan.titleEn}</span>
                    </h3>
                    <button
                      onClick={() => {
                        onSelectHotel(dayPlan.suggestedHotel);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] dark:text-[#FF8A9D] bg-white dark:bg-[#10264C] px-3 py-1.5 min-h-[38px] rounded-lg border border-[#C8102E]/25 dark:border-slate-700 hover:bg-[#C8102E] dark:hover:bg-[#C8102E] hover:text-white dark:hover:text-white transition-colors"
                    >
                      <HotelIcon className="w-3.5 h-3.5" />
                      <span>
                        {language === 'ar'
                          ? dayPlan.suggestedHotel.nameAr
                          : dayPlan.suggestedHotel.nameEn}
                      </span>
                    </button>
                  </div>

                  <div className="divide-y divide-stone-100 dark:divide-slate-700/70">
                    {dayPlan.stops.map((stop, idx) => (
                      <div
                        key={idx}
                        className="p-4 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 hover:bg-stone-50/70 dark:hover:bg-[#14305F]/60 transition-colors"
                      >
                        <div className="shrink-0 sm:w-20 text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] flex items-center gap-1 sm:pt-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{stop.time}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {stop.type === 'restaurant' ? (
                              <Utensils className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                            ) : (
                              <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            )}
                            <button
                              onClick={() => {
                                if (stop.type === 'restaurant') {
                                  onSelectRestaurant(stop.item as Restaurant);
                                } else {
                                  onSelectLandmark(stop.item as Landmark);
                                }
                                onClose();
                              }}
                              className="font-bold text-sm sm:text-base text-stone-900 dark:text-white hover:text-[#C8102E] dark:hover:text-[#FF8A9D] transition-colors text-start"
                            >
                              {language === 'ar' ? stop.item.nameAr : stop.item.nameEn}
                            </button>
                          </div>
                          <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                            {language === 'ar' ? stop.noteAr : stop.noteEn}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
