import React, { useState, useMemo } from 'react';
import { Landmark, LandmarkCategory } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Heart, Share2, MapPin, ExternalLink, ArrowRight } from 'lucide-react';

interface LandmarksSectionProps {
  landmarks: Landmark[];
  onSelectLandmark: (landmark: Landmark) => void;
  onShare: (title: string, text: string) => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (landmark: Landmark) => void;
}

export const LandmarksSection: React.FC<LandmarksSectionProps> = ({
  landmarks,
  onSelectLandmark,
  onShare,
  isFavorite,
  onToggleFavorite
}) => {
  const { language, t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories: { id: string; label: string; icon: string }[] = [
    { id: 'all', label: t('all'), icon: '🇧🇭' },
    { id: 'history', label: t('historyCategory'), icon: '🏛️' },
    { id: 'archaeological', label: t('archaeologicalCategory'), icon: '🏺' },
    { id: 'culture', label: t('cultureCategory'), icon: '🎨' },
    { id: 'religious', label: t('religiousCategory'), icon: '🕌' },
    { id: 'nature', label: t('natureCategory'), icon: '🌳' },
    { id: 'sea', label: t('seaCategory'), icon: '🌊' },
    { id: 'modern', label: t('modernCategory'), icon: '🏙️' },
  ];

  const filteredLandmarks = useMemo(() => {
    if (selectedCategory === 'all') return landmarks;
    return landmarks.filter((l) => l.category === selectedCategory);
  }, [landmarks, selectedCategory]);

  return (
    <section id="landmarks" className="py-14 sm:py-16 bg-[#FAF8F5] dark:bg-[#081730] border-b border-stone-200/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#C8102E] dark:text-[#FF8A9D] mb-2">
              <span aria-hidden="true">🏛️</span>
              <span>{t('landmarks')}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold font-display text-stone-900 dark:text-white tracking-tight">
              {t('featuredLandmarks')}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {language === 'ar'
                ? 'استكشف أهم مواقع التراث الإنساني العالمي لليونسكو والقلاع والمتاحف والصروح المعمارية الخالدة.'
                : 'Explore prestigious UNESCO World Heritage sites, fortified citadels, and timeless cultural landmarks.'}
            </p>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 scrollbar-none">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#C8102E] text-white shadow-sm'
                    : 'bg-white dark:bg-[#0E2448] text-stone-700 dark:text-slate-200 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 border border-stone-200/80 dark:border-slate-700'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Landmarks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredLandmarks.map((landmark) => {
            const isFav = isFavorite(landmark.id);
            const name = language === 'ar' ? landmark.nameAr : landmark.nameEn;
            const overview = language === 'ar' ? landmark.overviewAr : landmark.overviewEn;
            const cityName = language === 'ar' ? landmark.cityNameAr : landmark.cityNameEn;

            return (
              <article
                key={landmark.id}
                className="bg-white dark:bg-[#0B1D3A] rounded-3xl overflow-hidden border border-stone-200/80 dark:border-slate-800 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                {/* Image Box */}
                <div className="relative aspect-16/10 overflow-hidden bg-stone-100 dark:bg-slate-900">
                  <img
                    src={landmark.image}
                    alt={language === 'ar' ? `معلم ${landmark.nameAr} في ${landmark.cityNameAr} - مملكة البحرين` : `${landmark.nameEn} landmark in ${landmark.cityNameEn}, Bahrain`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                  
                  {/* Floating Action Buttons */}
                  <div className="absolute top-3 end-3 flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(landmark);
                      }}
                      className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                        isFav
                          ? 'bg-white text-[#C8102E] shadow-sm'
                          : 'bg-black/45 text-white hover:bg-white hover:text-[#C8102E]'
                      }`}
                      title={isFav ? t('saved') : t('save')}
                      aria-label="Save to favorites"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onShare(name, overview);
                      }}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/45 text-white hover:bg-white hover:text-stone-900 backdrop-blur-md transition-colors"
                      title={t('share')}
                      aria-label="Share"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Location tag */}
                  <div className="absolute bottom-3 start-3 bg-stone-950/80 backdrop-blur-xs text-white text-xs font-medium px-2.5 py-1 rounded-lg flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF8A9D]" />
                    <span>{cityName}</span>
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-slate-300 mb-1.5 font-medium">
                      <span>{cityName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#C8102E] dark:text-[#FF8A9D] font-semibold">
                        {language === 'ar' ? landmark.source.nameAr : landmark.source.nameEn}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold font-display text-stone-900 dark:text-white group-hover:text-[#C8102E] dark:group-hover:text-[#FF8A9D] transition-colors line-clamp-1">
                      {name}
                    </h3>

                    <p className="mt-2 text-sm text-stone-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                      {overview}
                    </p>
                  </div>

                  {/* Card Footer: Action Button */}
                  <div className="pt-4 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between">
                    <button
                      onClick={() => onSelectLandmark(landmark)}
                      className="inline-flex items-center gap-1.5 py-2 text-sm font-bold text-[#C8102E] dark:text-[#FF8A9D] hover:text-[#A50D25] transition-colors"
                    >
                      <span>{t('viewDetails')}</span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </button>

                    <span className="text-xs font-medium text-stone-500 dark:text-slate-400">
                      {language === 'ar' ? 'موثق رسمياً' : 'Verified'}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

      </div>
    </section>
  );
};
