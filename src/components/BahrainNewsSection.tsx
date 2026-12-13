import React, { useEffect, useMemo, useState } from 'react';
import {
  Newspaper,
  Search,
  ExternalLink,
  Calendar,
  RefreshCw,
  X,
  ShieldCheck,
  MessageSquare
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { firestoreService } from '../services/firestoreService';
import { LiveNewsCategory, NewsItem } from '../types';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';
import { TargetCommentsPanel } from './TargetCommentsPanel';

export const BahrainNewsSection: React.FC = () => {
  const { language } = useLanguage();
  const [articles, setArticles] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState<'all' | LiveNewsCategory>('all');
  const [queryText, setQueryText] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);

  const loadNews = async () => {
    setLoading(true);
    try {
      const list = await firestoreService.listPublishedNews().catch(() => []);
      setArticles(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNews();
  }, []);

  const filteredArticles = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return articles.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (!q) return true;
      return (
        a.titleAr.toLowerCase().includes(q) ||
        a.titleEn.toLowerCase().includes(q) ||
        a.summaryAr.toLowerCase().includes(q) ||
        a.summaryEn.toLowerCase().includes(q) ||
        a.sourceName.toLowerCase().includes(q)
      );
    });
  }, [articles, category, queryText]);

  const catLabels: Record<LiveNewsCategory, { ar: string; en: string }> = {
    news: { ar: 'أخبار البحرين', en: 'News' },
    tourism: { ar: 'السياحة', en: 'Tourism' },
    offers: { ar: 'عروض', en: 'Offers' },
    events: { ar: 'فعاليات', en: 'Events' }
  };

  return (
    <section
      id="news"
      className="py-16 sm:py-20 bg-[#FAF7F0] dark:bg-[#061124] border-b border-[#E5DEC9] dark:border-[#C59B27]/20 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <SectionKicker
              label={language === 'ar' ? 'بوابة أخبار البحرين الموثوقة' : 'Bahrain Verified News Hub'}
              icon={<Newspaper className="w-4 h-4 shrink-0" />}
              align="start"
              className="mb-2.5"
            />
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] tracking-tight">
              {language === 'ar'
                ? 'الأخبار المصنّفة والتغطيات المعتمدة'
                : 'Verified News & Editorial Summaries'}
            </h2>
            <KhaleejiDivider align="start" className="my-3.5" />
            <p className="text-sm sm:text-base text-[#3D4B63] dark:text-[#CBD5E1] max-w-2xl">
              {language === 'ar'
                ? 'جميع الأخبار تخضع للتحقق الإداري مع حفظ اسم المصدر وتاريخ النشر ورابط الخبر الأصلي.'
                : 'Every published item passes editorial verification with attributed source links and timestamps.'}
            </p>
          </div>

          <button
            onClick={loadNews}
            className="self-start md:self-auto min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F4EFE4] dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/30 text-xs sm:text-sm font-bold text-[#0B1D3A] dark:text-[#F5F1E8] hover:border-[#C59B27]"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C59B27] dark:text-[#E6C567] ${loading ? 'animate-spin' : ''}`} />
            <span>{language === 'ar' ? 'تحديث الأخبار' : 'Refresh News'}</span>
          </button>
        </div>

        {/* Search + Categories */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#F4EFE4] dark:bg-[#0B1C38] p-3.5 rounded-2xl border border-[#E5DEC9] dark:border-[#C59B27]/25">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C889C] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={language === 'ar' ? 'ابحث في الأخبار والمصادر...' : 'Search news or sources...'}
              className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-base sm:text-sm text-[#0B1D3A] dark:text-[#F5F1E8]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {(['all', 'news', 'tourism', 'offers', 'events'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  category === c
                    ? 'bg-[#C8102E] text-white'
                    : 'bg-white dark:bg-[#061124] text-[#0B1D3A] dark:text-[#E2E8F0] border border-[#E5DEC9] dark:border-[#C59B27]/25 hover:border-[#C59B27]'
                }`}
              >
                {c === 'all'
                  ? language === 'ar'
                    ? 'الكل'
                    : 'All'
                  : language === 'ar'
                    ? catLabels[c].ar
                    : catLabels[c].en}
              </button>
            ))}
          </div>
        </div>

        {/* Articles Grid */}
        {filteredArticles.length === 0 ? (
          <div className="bg-[#F4EFE4] dark:bg-[#0B1C38] rounded-3xl p-10 text-center border border-[#E5DEC9] dark:border-[#C59B27]/25 space-y-2">
            <p className="text-base font-bold text-[#0B1D3A] dark:text-[#F5F1E8]">
              {language === 'ar'
                ? 'لا توجد أخبار منشورة مطابقة حالياً'
                : 'No verified news articles published yet'}
            </p>
            <p className="text-xs text-[#5A677D] dark:text-[#CBD5E1]">
              {language === 'ar'
                ? 'تُعتمد الأخبار من مصادر RSS الرسمية أو تُنشر عبر لوحة تحكم المشرف.'
                : 'Verified news from official RSS feeds or editorial submissions appear here once approved.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((art) => {
              const title = language === 'ar' ? art.titleAr : art.titleEn;
              const summary = language === 'ar' ? art.summaryAr : art.summaryEn;
              const cat = catLabels[art.category] || catLabels.news;
              return (
                <article
                  key={art.id}
                  onClick={() => setSelectedArticle(art)}
                  className="khaleeji-card bg-white dark:bg-[#0B1C38] rounded-3xl overflow-hidden border border-[#E5DEC9] dark:border-[#C59B27]/25 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  {art.imageUrl && (
                    <div className="aspect-16/9 overflow-hidden bg-[#F4EFE4] dark:bg-[#061124]">
                      <img
                        src={art.imageUrl}
                        alt={title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="text-[#C8102E] dark:text-[#E6C567] uppercase tracking-wider">
                          {language === 'ar' ? cat.ar : cat.en}
                        </span>
                        <span className="text-[#5A677D] dark:text-[#CBD5E1] flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-[#C59B27]" />
                          <span>{art.publishedDate}</span>
                        </span>
                      </div>

                      <h3 className="font-bold text-base sm:text-lg text-[#0B1D3A] dark:text-[#F5F1E8] group-hover:text-[#C8102E] dark:group-hover:text-[#E6C567] leading-snug line-clamp-2">
                        {title}
                      </h3>

                      <p className="text-sm text-[#3D4B63] dark:text-[#CBD5E1] leading-relaxed line-clamp-3">
                        {summary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E5DEC9]/80 dark:border-[#C59B27]/20 flex items-center justify-between text-xs font-semibold gap-2">
                      <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1 truncate">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{art.sourceName}</span>
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="inline-flex items-center gap-1 text-[#5A677D] dark:text-slate-300">
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'تعليق' : 'Discuss'}</span>
                        </span>
                        <span className="text-[#0B1D3A] dark:text-[#E6C567] font-bold">
                          {language === 'ar' ? 'اقرأ المزيد ←' : 'Read →'}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#061124]/80 backdrop-blur-xs"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl max-w-2xl w-full p-5 sm:p-8 shadow-2xl border border-[#C59B27]/40 space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E5DEC9] dark:border-[#C59B27]/20 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#C8102E] dark:text-[#E6C567] mb-1">
                  <span>{selectedArticle.sourceName}</span>
                  <span>·</span>
                  <span className="tabular-nums">{selectedArticle.publishedDate}</span>
                </div>
                <h3 className="text-xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8]">
                  {language === 'ar' ? selectedArticle.titleAr : selectedArticle.titleEn}
                </h3>
              </div>
              <button
                onClick={() => setSelectedArticle(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-[#F4EFE4] dark:bg-[#10264C] text-[#0B1D3A] dark:text-[#F5F1E8] shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedArticle.imageUrl && (
              <img
                src={selectedArticle.imageUrl}
                alt={selectedArticle.titleEn}
                className="w-full max-h-72 object-cover rounded-2xl border border-[#E5DEC9] dark:border-[#C59B27]/20"
                referrerPolicy="no-referrer"
              />
            )}

            <p className="text-sm sm:text-base text-[#3D4B63] dark:text-[#E2E8F0] leading-relaxed whitespace-pre-line">
              {language === 'ar' ? selectedArticle.summaryAr : selectedArticle.summaryEn}
            </p>

            <div className="pt-4 border-t border-[#E5DEC9] dark:border-[#C59B27]/20 flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-xs sm:text-sm text-[#5A677D] dark:text-[#CBD5E1]">
                {language === 'ar' ? 'المصدر الأصلي المعتمد:' : 'Verified Official Source:'}
              </span>
              <a
                href={selectedArticle.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs sm:text-sm font-bold"
              >
                <span>{selectedArticle.sourceName}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <TargetCommentsPanel
              targetType="news"
              targetId={selectedArticle.id}
            />
          </div>
        </div>
      )}
    </section>
  );
};
