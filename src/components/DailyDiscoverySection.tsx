import React, { useState } from 'react';
import { Sparkles, BookOpen, ExternalLink, X, Heart, Share2 } from 'lucide-react';
import { DailyDiscovery } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { BahrainRoyalCrest, SectionKicker } from './KhaleejiOrnament';

interface DailyDiscoverySectionProps {
  discovery: DailyDiscovery;
  onOpenLandmark?: (landmarkId: string) => void;
  onShare: (title: string, text: string) => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export const DailyDiscoverySection: React.FC<DailyDiscoverySectionProps> = ({
  discovery,
  onOpenLandmark,
  onShare,
  isFavorite,
  onToggleFavorite
}) => {
  const { language, t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);

  const title = language === 'ar' ? discovery.titleAr : discovery.titleEn;
  const fact = language === 'ar' ? discovery.factAr : discovery.factEn;
  const fullStory = language === 'ar' ? discovery.fullStoryAr : discovery.fullStoryEn;
  const category = language === 'ar' ? discovery.categoryAr : discovery.categoryEn;

  return (
    <section id="daily-discovery" className="py-14 sm:py-16 bg-[#FAF7F0] dark:bg-[#061124] border-b border-[#E5DEC9] dark:border-[#C59B27]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Royal Pearl Pavilion Card */}
        <div className="bg-gradient-to-br from-white via-[#FAF7F0] to-[#F4EFE4] dark:from-[#0B1C38] dark:via-[#0E2448] dark:to-[#08162E] rounded-3xl p-5 sm:p-8 lg:p-10 border border-[#C59B27]/35 shadow-sm relative overflow-hidden khaleeji-card">
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#C8102E] via-[#D4AF37] to-[#C8102E]" aria-hidden="true" />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
            
            {/* Visual Column */}
            <div className="lg:col-span-5 relative">
              <div className="aspect-4/3 rounded-2xl overflow-hidden shadow-lg border border-[#C59B27]/30 relative">
                <img
                  src={discovery.image}
                  alt={language === 'ar' ? `اكتشاف اليوم في البحرين: ${discovery.titleAr}` : `Daily discovery in Bahrain: ${discovery.titleEn}`}
                  className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-3 end-3 bg-[#061124]/85 backdrop-blur-md px-3 py-1 rounded-lg border border-[#E6C567]/40 text-xs font-bold text-[#E6C567] shadow-xs">
                  {category}
                </div>
              </div>
            </div>

            {/* Editorial Narrative Column */}
            <div className="lg:col-span-7 space-y-4">
              
              {/* Kicker Header */}
              <div className="flex flex-wrap items-center gap-2.5">
                <BahrainRoyalCrest size="xs" />
                <SectionKicker
                  label={`${t('dailyDiscovery')} · ${discovery.date}`}
                  icon={<Sparkles className="w-3.5 h-3.5" />}
                  align="start"
                />
              </div>

              {/* Title */}
              <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#0B1D3A] dark:text-[#FAF7F0] leading-snug">
                {title}
              </h2>

              {/* Short Fact */}
              <p className="text-base sm:text-lg text-stone-700 dark:text-slate-200 leading-relaxed font-sans">
                {fact}
              </p>

              {/* Source & Actions Ribbon */}
              <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-stone-200/70 dark:border-slate-700/70">
                
                {/* Source Citation */}
                <div className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-stone-800 dark:text-white">{t('source')}:</span>
                  <a
                    href={discovery.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#C8102E] dark:hover:text-[#FF8A9D] underline underline-offset-2 flex items-center gap-1"
                  >
                    <span>{language === 'ar' ? discovery.source.nameAr : discovery.source.nameEn}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                  </a>
                </div>

                {/* Primary CTA: Discover Story */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setModalOpen(true)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl font-bold text-sm text-white bg-[#C8102E] hover:bg-[#A50D25] shadow-xs hover:shadow-md transition-all active:scale-98 flex-1 sm:flex-initial"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>{t('discoverStory')}</span>
                  </button>

                  <button
                    onClick={onToggleFavorite}
                    className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border transition-colors ${
                      isFavorite
                        ? 'bg-[#FDF2F4] dark:bg-rose-950/60 text-[#C8102E] dark:text-[#FF8A9D] border-[#F9D2D8] dark:border-rose-800'
                        : 'bg-white dark:bg-slate-800 text-stone-600 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:text-[#C8102E] hover:bg-stone-50 dark:hover:bg-slate-700'
                    }`}
                    title={isFavorite ? t('saved') : t('save')}
                    aria-label="Save to favorites"
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#C8102E]' : ''}`} />
                  </button>

                  <button
                    onClick={() => onShare(title, fact)}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-50 dark:hover:bg-slate-700 transition-colors"
                    title={t('share')}
                    aria-label="Share"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>

              </div>

            </div>

          </div>

        </div>

      </div>

      {/* Full Discovery Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div className="w-full max-w-2xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-4 sm:my-8 max-h-[92dvh] flex flex-col">
            
            <div className="relative aspect-16/9 bg-stone-100 dark:bg-slate-900 shrink-0">
              <img
                src={discovery.image}
                alt={language === 'ar' ? `تفاصيل اكتشاف اليوم: ${discovery.titleAr}` : `Daily discovery detail: ${discovery.titleEn}`}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
              <button
                onClick={() => setModalOpen(false)}
                className="absolute top-3 end-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/95 dark:bg-slate-900/90 text-stone-800 dark:text-white hover:bg-white dark:hover:bg-slate-800 shadow-md transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 start-3 bg-black/65 backdrop-blur-md px-3.5 py-1 rounded-full text-xs font-semibold text-white">
                {category}
              </div>
            </div>

            <div className="p-5 sm:p-8 space-y-5 overflow-y-auto">
              <h3 className="text-xl sm:text-2xl font-bold font-display text-stone-900 dark:text-white leading-snug">
                {title}
              </h3>

              <div className="text-base text-stone-700 dark:text-slate-200 leading-relaxed space-y-4 font-sans">
                <p>{fullStory}</p>
              </div>

              {/* Source Box */}
              <div className="p-4 bg-stone-50 dark:bg-[#10264C] rounded-2xl border border-stone-200/80 dark:border-slate-700 text-xs sm:text-sm text-stone-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-stone-800 dark:text-white block mb-0.5">{t('source')}</span>
                  <span>{language === 'ar' ? discovery.source.nameAr : discovery.source.nameEn}</span>
                </div>
                <a
                  href={discovery.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 min-h-[40px] rounded-lg bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-600 text-stone-800 dark:text-white hover:text-[#C8102E] font-medium inline-flex items-center gap-1.5"
                >
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Actions Footer */}
              <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                {discovery.relatedLandmarkId && onOpenLandmark && (
                  <button
                    onClick={() => {
                      setModalOpen(false);
                      onOpenLandmark(discovery.relatedLandmarkId!);
                    }}
                    className="text-xs sm:text-sm font-bold text-[#C8102E] dark:text-[#FF8A9D] hover:underline py-2"
                  >
                    {language === 'ar' ? 'عرض الموقع المرتبط على الخريطة والمعالم ←' : 'View related landmark & map →'}
                  </button>
                )}
                <button
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 min-h-[42px] text-sm font-semibold text-stone-800 dark:text-white bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 rounded-xl transition-colors ms-auto"
                >
                  {t('close')}
                </button>
              </div>

            </div>

          </div>
        </div>
      )}
    </section>
  );
};
