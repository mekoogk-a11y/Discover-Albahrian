import React, { useEffect, useState, useMemo } from 'react';
import {
  Radio,
  Pause,
  Play,
  ExternalLink,
  Calendar,
  Megaphone,
  Newspaper,
  Compass,
  Tag,
  Sparkles,
  X,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { firestoreService } from '../services/firestoreService';
import { AdCampaign, LiveNewsCategory, NewsItem } from '../types';
import { TargetCommentsPanel } from './TargetCommentsPanel';

export interface TickerDisplayItem {
  id: string;
  kind: 'news' | 'ad';
  category: LiveNewsCategory | 'ads';
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  sourceName: string;
  sourceUrl?: string;
  publishedDate: string;
  isSponsored: boolean;
  targetSection?: string;
}

interface LiveNewsTickerProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenAdvertise: () => void;
}

const VERIFIED_PORTAL_HIGHLIGHTS: TickerDisplayItem[] = [
  {
    id: 'portal-baca',
    kind: 'news',
    category: 'tourism',
    titleAr: 'هيئة البحرين للثقافة والآثار: استكشف مسار طريق اللؤلؤ في المحرق المدرج على قائمة اليونسكو',
    titleEn: 'BACA Official Guide: Explore the UNESCO World Heritage Pearling Path in Muharraq',
    summaryAr: 'يمتد مسار طريق اللؤلؤ لمسافة 3.5 كم عبر المحرق ويضم 16 موقعاً معمارياً تاريخياً تروي تاريخ الغوص على اللؤلؤ وتجارته.',
    summaryEn: 'Spanning 3.5 km in historic Muharraq, the UNESCO Pearling Path showcases 16 architectural complexes detailing Bahrain’s maritime heritage.',
    sourceName: 'Bahrain Authority for Culture & Antiquities',
    sourceUrl: 'https://pearlingpath.bh',
    publishedDate: 'Official Portal',
    isSponsored: false,
    targetSection: 'landmarks'
  },
  {
    id: 'portal-bic',
    kind: 'news',
    category: 'events',
    titleAr: 'حلبة البحرين الدولية: برامج الفعاليات والأنشطة السياحية في الصخير',
    titleEn: 'Bahrain International Circuit: Official Events & Track Experiences in Sakhir',
    summaryAr: 'تعرف على أجندة الفعاليات الرسمية وجولات حلبة البحرين الدولية عبر البوابة الرسمية للحلبة وهيئة السياحة والمعارض.',
    summaryEn: 'Discover official track schedules, motorsport events, and visitor tours directly via Bahrain International Circuit and BTEA.',
    sourceName: 'Bahrain International Circuit',
    sourceUrl: 'https://www.bahraingp.com',
    publishedDate: 'Official Portal',
    isSponsored: false,
    targetSection: 'events'
  },
  {
    id: 'portal-edb',
    kind: 'news',
    category: 'news',
    titleAr: 'مجلس التنمية الاقتصادية: بيئة الأعمال والتملك الأجنبي 100% وسياسة السحابة أولاً في البحرين',
    titleEn: 'Bahrain EDB: 100% Foreign Ownership & National Cloud-First Innovation Ecosystem',
    summaryAr: 'توفر مملكة البحرين للمستثمرين بيئة ضريبية تنافسية مع 0% ضرائب على دخل الأفراد والشركات غير النفطية وبنية رقمية رائدة.',
    summaryEn: 'Bahrain provides global investors 100% ownership in key sectors, 0% non-oil corporate tax, and regional FinTech & Cloud leadership.',
    sourceName: 'Bahrain Economic Development Board',
    sourceUrl: 'https://www.bahrainedb.com',
    publishedDate: 'Official Portal',
    isSponsored: false,
    targetSection: 'investment'
  },
  {
    id: 'portal-btea',
    kind: 'news',
    category: 'tourism',
    titleAr: 'هيئة البحرين للسياحة والمعارض: دليلك المعتمد للفنادق والمطاعم والشواطئ',
    titleEn: 'BTEA Official Directory: Verified Hotels, Gastronomy & Waterfront Escapes',
    summaryAr: 'استعرض الفنادق والمنتجعات والمطاعم البحرينية والشواطئ العامة المعتمدة في المنامة والزلاق والمحرق.',
    summaryEn: 'Browse verified luxury resorts, traditional Bahraini cuisine, and public waterfronts across Manama, Zallaq, and Muharraq.',
    sourceName: 'Bahrain Tourism & Exhibitions Authority',
    sourceUrl: 'https://btea.bh',
    publishedDate: 'Official Portal',
    isSponsored: false,
    targetSection: 'hotels'
  }
];

export const LiveNewsTicker: React.FC<LiveNewsTickerProps> = ({
  onNavigateSection,
  onOpenAdvertise
}) => {
  const { language, dir } = useLanguage();
  const [isPaused, setIsPaused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'news' | 'tourism' | 'offers' | 'ads' | 'events'>('all');
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [ads, setAds] = useState<AdCampaign[]>([]);
  const [selectedItem, setSelectedItem] = useState<TickerDisplayItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLiveFeed = async () => {
    setRefreshing(true);
    try {
      const [publishedNews, approvedAds] = await Promise.all([
        firestoreService.listPublishedNews().catch(() => [] as NewsItem[]),
        firestoreService.listApprovedAds().catch(() => [] as AdCampaign[])
      ]);
      setNewsItems(publishedNews.filter((n) => n.showInTicker));
      setAds(approvedAds.filter((a) => a.placement === 'ticker_sponsored' || a.placement === 'homepage_banner'));
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLiveFeed();
    const interval = setInterval(fetchLiveFeed, 180_000);
    return () => clearInterval(interval);
  }, []);

  const combinedItems = useMemo<TickerDisplayItem[]>(() => {
    const mappedNews: TickerDisplayItem[] = newsItems.map((n) => ({
      id: n.id,
      kind: 'news',
      category: n.category,
      titleAr: n.titleAr,
      titleEn: n.titleEn,
      summaryAr: n.summaryAr,
      summaryEn: n.summaryEn,
      sourceName: n.sourceName,
      sourceUrl: n.sourceUrl,
      publishedDate: n.publishedDate,
      isSponsored: false
    }));

    const mappedAds: TickerDisplayItem[] = ads.map((a) => ({
      id: a.id,
      kind: 'ad',
      category: 'ads',
      titleAr: `${a.businessName}: ${a.titleAr}`,
      titleEn: `${a.businessName}: ${a.titleEn}`,
      summaryAr: a.summaryAr,
      summaryEn: a.summaryEn,
      sourceName: a.businessName,
      sourceUrl: a.targetUrl,
      publishedDate: language === 'ar' ? 'إعلان مدفوع' : 'Sponsored',
      isSponsored: true,
      targetSection: a.targetSection
    }));

    const baseList = mappedNews.length > 0 ? mappedNews : VERIFIED_PORTAL_HIGHLIGHTS;
    const merged: TickerDisplayItem[] = [];
    const maxLen = Math.max(baseList.length, mappedAds.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < baseList.length) merged.push(baseList[i]);
      if (i < mappedAds.length) merged.push(mappedAds[i]);
    }
    return merged;
  }, [newsItems, ads, language]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'all') return combinedItems;
    return combinedItems.filter((item) => item.category === selectedCategory);
  }, [combinedItems, selectedCategory]);

  const categoryChips: { id: typeof selectedCategory; labelAr: string; labelEn: string }[] = [
    { id: 'all', labelAr: 'الكل', labelEn: 'All' },
    { id: 'news', labelAr: 'أخبار', labelEn: 'News' },
    { id: 'tourism', labelAr: 'سياحة', labelEn: 'Tourism' },
    { id: 'events', labelAr: 'فعاليات', labelEn: 'Events' },
    { id: 'offers', labelAr: 'عروض', labelEn: 'Offers' },
    { id: 'ads', labelAr: 'إعلانات', labelEn: 'Ads' }
  ];

  const getCategoryIcon = (cat: TickerDisplayItem['category']) => {
    switch (cat) {
      case 'ads':
        return <Megaphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'tourism':
        return <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
      case 'offers':
        return <Tag className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      case 'events':
        return <Sparkles className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      default:
        return <Newspaper className="w-3.5 h-3.5 text-stone-300 shrink-0" />;
    }
  };

  const handleOpenItem = (item: TickerDisplayItem) => {
    setSelectedItem(item);
    firestoreService.trackEvent('tickerClicks');
  };

  return (
    <>
      <section
        aria-label={language === 'ar' ? 'شريط الأخبار والإعلانات المباشر' : 'Live News and Advertising Ticker'}
        className="bg-[#061124] text-[#FAF7F0] border-b border-[#C59B27]/25"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5">
          {/* Controls Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 mb-1.5 border-b border-[#C59B27]/15">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#E6C567] shrink-0 whitespace-nowrap">
                <Radio className="w-3.5 h-3.5 text-[#C8102E]" />
                <span>{language === 'ar' ? 'اكتشف البحرين لايف' : 'Discover Bahrain Live'}</span>
              </span>
              <span className="text-[#C59B27]/40 shrink-0" aria-hidden="true">·</span>
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {categoryChips.map((chip) => (
                  <button
                    key={chip.id}
                    onClick={() => setSelectedCategory(chip.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
                      selectedCategory === chip.id
                        ? 'bg-[#C8102E] text-white shadow-xs'
                        : 'text-slate-300 hover:text-white hover:bg-[#10264C]'
                    }`}
                  >
                    {language === 'ar' ? chip.labelAr : chip.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                onClick={fetchLiveFeed}
                className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-stone-300 hover:text-white hover:bg-stone-800 transition-colors"
                title={language === 'ar' ? 'تحديث الشريط' : 'Refresh ticker'}
                aria-label="Refresh ticker"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setIsPaused((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[34px] rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-semibold text-stone-100 transition-colors whitespace-nowrap"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>
                  {isPaused
                    ? language === 'ar'
                      ? 'تشغيل'
                      : 'Resume'
                    : language === 'ar'
                      ? 'إيقاف مؤقت'
                      : 'Pause'}
                </span>
              </button>
              <button
                onClick={onOpenAdvertise}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[34px] rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-bold text-amber-300 transition-colors whitespace-nowrap"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'أعلن معنا' : 'Advertise'}</span>
              </button>
            </div>
          </div>

          {/* Continuous Ticker Viewport */}
          <div className="relative overflow-hidden py-1.5" dir={dir}>
            {filteredItems.length === 0 ? (
              <div className="text-xs sm:text-sm text-stone-300 py-1 flex flex-wrap items-center justify-between gap-2">
                <span>
                  {language === 'ar'
                    ? 'لا توجد عناصر منشورة في هذا التصنيف حالياً.'
                    : 'No published items in this category yet.'}
                </span>
                {selectedCategory === 'ads' && (
                  <button
                    onClick={onOpenAdvertise}
                    className="text-amber-300 underline font-semibold"
                  >
                    {language === 'ar' ? 'اطلب مساحة إعلانية الآن' : 'Book a Sponsored Spot'}
                  </button>
                )}
              </div>
            ) : (
              <div
                className="flex w-max items-center gap-6 hover:[animation-play-state:paused]"
                style={{
                  animationName: dir === 'rtl' ? 'ticker-marquee-rtl' : 'ticker-marquee-ltr',
                  animationDuration: `${Math.max(28, filteredItems.length * 10)}s`,
                  animationTimingFunction: 'linear',
                  animationIterationCount: 'infinite',
                  animationPlayState: isPaused ? 'paused' : 'running'
                }}
              >
                {[...filteredItems, ...filteredItems].map((item, idx) => (
                  <button
                    key={`${item.id}-${idx}`}
                    onClick={() => handleOpenItem(item)}
                    className="inline-flex items-center gap-2 text-sm text-stone-100 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 py-0.5"
                  >
                    {getCategoryIcon(item.category)}
                    {item.isSponsored && (
                      <span className="px-2 py-0.5 rounded bg-amber-500 text-stone-950 text-xs font-extrabold tracking-wide">
                        {language === 'ar' ? 'إعلان مدفوع' : 'Sponsored'}
                      </span>
                    )}
                    <span className="font-semibold">
                      {language === 'ar' ? item.titleAr : item.titleEn}
                    </span>
                    <span className="text-stone-400 text-xs">
                      — {item.sourceName}
                    </span>
                    <span className="text-stone-700 px-2" aria-hidden="true">|</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Local keyframes injected cleanly for smooth RTL/LTR marquee */}
      <style>{`
        @keyframes ticker-marquee-ltr {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        @keyframes ticker-marquee-rtl {
          0% { transform: translateX(0%); }
          100% { transform: translateX(50%); }
        }
      `}</style>

      {/* Ticker Item Details Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white dark:bg-[#0E2448] rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-4 text-stone-900 dark:text-slate-100 max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {selectedItem.isSponsored ? (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold">
                    {language === 'ar' ? 'إعلان مدفوع / Sponsored' : 'Sponsored Advertisement'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'مصدر موثق ومعتمد' : 'Verified Source'}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-xs text-stone-600 dark:text-slate-300">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{selectedItem.publishedDate}</span>
                </span>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="text-lg sm:text-xl font-bold font-display text-stone-900 dark:text-white leading-snug">
              {language === 'ar' ? selectedItem.titleAr : selectedItem.titleEn}
            </h3>

            <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed">
              {language === 'ar' ? selectedItem.summaryAr : selectedItem.summaryEn}
            </p>

            <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#122B54] border border-stone-200 dark:border-slate-700 text-xs sm:text-sm text-stone-700 dark:text-slate-200 space-y-1">
              <div>
                <strong className="text-stone-900 dark:text-white">
                  {language === 'ar' ? 'الجهة / المصدر:' : 'Source / Advertiser:'}{' '}
                </strong>
                <span>{selectedItem.sourceName}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {selectedItem.sourceUrl && (
                <a
                  href={selectedItem.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>{language === 'ar' ? 'فتح رابط المصدر الأصلي' : 'Open Verified Link'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {selectedItem.targetSection && (
                <button
                  onClick={() => {
                    const sec = selectedItem.targetSection!;
                    setSelectedItem(null);
                    onNavigateSection(sec);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-stone-900 dark:bg-slate-800 hover:bg-stone-800 text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <span>{language === 'ar' ? 'الانتقال للقسم داخل المنصة' : 'Go to Section'}</span>
                </button>
              )}
            </div>

            {!selectedItem.id.startsWith('portal-') && (
              <TargetCommentsPanel
                targetType={selectedItem.kind}
                targetId={selectedItem.id}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};
