import React from 'react';
import { Museum } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Building2, Clock, Ticket, MapPin, ExternalLink, Heart, Share2 } from 'lucide-react';

interface MuseumsSectionProps {
  museums: Museum[];
  onSelectMuseum: (museum: Museum) => void;
  onShare: (title: string, text: string) => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (museum: Museum) => void;
}

export const MuseumsSection: React.FC<MuseumsSectionProps> = ({
  museums,
  onSelectMuseum,
  onShare,
  isFavorite,
  onToggleFavorite
}) => {
  const { language, t } = useLanguage();

  return (
    <section id="museums" className="py-14 sm:py-16 bg-white dark:bg-[#071327] border-b border-stone-200/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#C8102E] dark:text-[#FF8A9D] mb-2">
            <Building2 className="w-4 h-4 shrink-0" />
            <span>{t('museums')}</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-bold font-display text-stone-900 dark:text-white tracking-tight">
            {language === 'ar' ? 'متاحف البحرين الوطنية والتخصصية' : 'Museums of Bahrain'}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-slate-300 leading-relaxed">
            {language === 'ar'
              ? 'صروح تحفظ مقتنيات دلمون النادرة، روائع المصاحف القرآنية، وتاريخ التجارة والبريد.'
              : 'Institutional repositories guarding Dilmun artifacts, Islamic codices, and postal milestones.'}
          </p>
        </div>

        {/* Museums Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {museums.map((museum) => {
            const isFav = isFavorite(museum.id);
            const name = language === 'ar' ? museum.nameAr : museum.nameEn;
            const description = language === 'ar' ? museum.descriptionAr : museum.descriptionEn;
            const hours = language === 'ar' ? museum.hoursAr : museum.hoursEn;
            const admission = language === 'ar' ? museum.admissionAr : museum.admissionEn;
            const cityName = language === 'ar' ? museum.cityNameAr : museum.cityNameEn;

            return (
              <article
                key={museum.id}
                className="bg-stone-50 dark:bg-[#0B1D3A] rounded-3xl overflow-hidden border border-stone-200 dark:border-slate-800 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                {/* Visual */}
                <div className="relative aspect-16/9 bg-stone-200 dark:bg-slate-900 overflow-hidden">
                  <img
                    src={museum.image}
                    alt={language === 'ar' ? `متحف ${museum.nameAr} في ${museum.cityNameAr} - مملكة البحرين` : `${museum.nameEn} in ${museum.cityNameEn}, Bahrain`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-transparent to-transparent" />
                  
                  {/* Floating Action Buttons */}
                  <div className="absolute top-3 end-3 flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(museum);
                      }}
                      className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                        isFav
                          ? 'bg-white text-[#C8102E] shadow-sm'
                          : 'bg-black/45 text-white hover:bg-white hover:text-[#C8102E]'
                      }`}
                      title={isFav ? t('saved') : t('save')}
                      aria-label="Save museum"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onShare(name, description);
                      }}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/45 text-white hover:bg-white hover:text-stone-900 backdrop-blur-md transition-colors"
                      title={t('share')}
                      aria-label="Share"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="absolute bottom-3 start-4 end-4 text-white">
                    <div className="flex items-center gap-1.5 text-xs text-stone-200 mb-1">
                      <MapPin className="w-3.5 h-3.5 text-[#FF8A9D] shrink-0" />
                      <span>{cityName}</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold font-display leading-tight">
                      {name}
                    </h3>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                  <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {description}
                  </p>

                  {/* Operational Utility Ribbon */}
                  <div className="space-y-2.5 py-3 border-y border-stone-200/70 dark:border-slate-800 text-xs sm:text-sm">
                    <div className="flex items-start gap-2 text-stone-700 dark:text-slate-200">
                      <Clock className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-stone-900 dark:text-white block">{t('workingHours')}:</span>
                        <span className="text-stone-600 dark:text-slate-300">{hours}</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-stone-700 dark:text-slate-200">
                      <Ticket className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-stone-900 dark:text-white block">{t('admission')}:</span>
                        <span className="text-stone-600 dark:text-slate-300">{admission}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Base */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs text-stone-500 dark:text-slate-400">
                      <span>{t('source')}: {language === 'ar' ? museum.source.nameAr : museum.source.nameEn}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <a
                        href={museum.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 hover:text-[#C8102E] dark:hover:text-[#FF8A9D] flex items-center gap-1 py-2"
                      >
                        <span>{t('officialWebsite')}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      <button
                        onClick={() => onSelectMuseum(museum)}
                        className="px-4 py-2 min-h-[40px] text-xs sm:text-sm font-bold text-white bg-[#C8102E] hover:bg-[#A50D25] rounded-xl transition-colors"
                      >
                        {t('viewDetails')}
                      </button>
                    </div>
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
