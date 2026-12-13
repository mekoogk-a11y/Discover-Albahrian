import React, { useState } from 'react';
import { TimelineEvent } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Clock, ExternalLink } from 'lucide-react';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface TimelineSectionProps {
  events: TimelineEvent[];
}

export const TimelineSection: React.FC<TimelineSectionProps> = ({ events }) => {
  const { language, t } = useLanguage();
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || '');

  const activeEvent = events.find((e) => e.id === selectedEventId) || events[0];

  return (
    <section id="history" className="py-14 sm:py-16 bg-gradient-to-b from-[#F4EFE4] via-[#FAF7F0] to-[#F4EFE4]/60 dark:from-[#061124] dark:via-[#0B1C38] dark:to-[#061124] text-[#0B1D3A] dark:text-[#FAF7F0] border-b border-[#E5DEC9] dark:border-[#C59B27]/20 khaleeji-lattice-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <SectionKicker
            label={t('history')}
            icon={<Clock className="w-3.5 h-3.5" />}
            className="mb-2.5"
          />
          <h2 className="text-2xl sm:text-4xl font-black font-display tracking-tight text-[#0B1D3A] dark:text-[#FAF7F0]">
            {t('historyAcrossTime')}
          </h2>
          <KhaleejiDivider className="my-3" />
          <p className="text-sm sm:text-base text-stone-600 dark:text-slate-300 leading-relaxed">
            {language === 'ar'
              ? 'تسلسل زمني يوثق المحطات الكبرى والموثقة في تاريخ البحرين الممتد لأكثر من 5,000 عام.'
              : 'A chronological journey across definitive milestones defining Bahrain’s 5,000-year civilizational legacy.'}
          </p>
        </div>

        {/* Timeline Horizontal Navigation Rail */}
        <div className="relative mb-10 sm:mb-12">
          <div className="flex items-stretch justify-between overflow-x-auto pb-4 gap-3 sm:gap-4 scrollbar-none border-b border-stone-200 dark:border-slate-800">
            {events.map((event, idx) => {
              const isSelected = event.id === activeEvent.id;
              const era = language === 'ar' ? event.eraAr : event.eraEn;
              const dateLabel = language === 'ar' ? event.dateLabelAr : event.dateLabelEn;

              return (
                <button
                  key={event.id}
                  onClick={() => setSelectedEventId(event.id)}
                  className={`flex-1 min-w-[200px] text-start p-4 rounded-2xl transition-all border ${
                    isSelected
                      ? 'bg-white dark:bg-[#0E2448] border-[#C8102E] ring-2 ring-[#C8102E]/25 shadow-md shadow-stone-200/50 dark:shadow-none'
                      : 'bg-white/80 dark:bg-[#0B1D3A] border-stone-200 dark:border-slate-800 hover:bg-white dark:hover:bg-[#10264C] text-stone-600 dark:text-slate-300 shadow-xs'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-mono text-stone-500 dark:text-slate-400 mb-1.5">
                    <span className="w-6 h-6 rounded-full flex items-center justify-center bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200 text-xs font-bold shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-[#C8102E] dark:text-[#FF8A9D] font-bold">{dateLabel}</span>
                  </div>
                  <h4 className={`text-sm font-bold font-display line-clamp-1 ${isSelected ? 'text-stone-950 dark:text-white' : 'text-stone-700 dark:text-slate-200'}`}>
                    {era}
                  </h4>
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Milestone Card */}
        {activeEvent && (
          <div className="bg-white dark:bg-[#0B1C38] rounded-3xl overflow-hidden border border-[#C59B27]/35 shadow-xl shadow-[#0B1D3A]/8 dark:shadow-none grid grid-cols-1 lg:grid-cols-12 relative">
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#C8102E] via-[#D4AF37] to-[#C8102E] z-10" aria-hidden="true" />
            
            {/* Visual Column */}
            <div className="lg:col-span-5 relative aspect-16/10 lg:aspect-auto min-h-[240px]">
              <img
                src={activeEvent.image}
                alt={language === 'ar' ? `محطة من تاريخ البحرين: ${activeEvent.titleAr} (${activeEvent.dateLabelAr})` : `Bahrain history milestone: ${activeEvent.titleEn} (${activeEvent.dateLabelEn})`}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#061124]/60 via-transparent to-transparent" />
              <div className="absolute bottom-4 start-4 bg-[#061124]/90 backdrop-blur-md px-3.5 py-1 rounded-lg border border-[#E6C567]/40 text-xs font-mono text-[#E6C567] font-bold shadow-md">
                {language === 'ar' ? activeEvent.dateLabelAr : activeEvent.dateLabelEn}
              </div>
            </div>

            {/* Narrative Column */}
            <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="text-xs sm:text-sm font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">
                  {language === 'ar' ? activeEvent.eraAr : activeEvent.eraEn}
                </div>
                <h3 className="text-2xl sm:text-3xl font-black font-display text-stone-950 dark:text-white leading-snug">
                  {language === 'ar' ? activeEvent.titleAr : activeEvent.titleEn}
                </h3>
                <p className="text-base sm:text-lg text-stone-700 dark:text-slate-200 leading-relaxed font-sans">
                  {language === 'ar' ? activeEvent.descriptionAr : activeEvent.descriptionEn}
                </p>
              </div>

              {/* Historical Significance Callout */}
              <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 text-sm text-stone-800 dark:text-amber-100 leading-relaxed">
                <span className="font-bold text-amber-950 dark:text-[#E6C567] block mb-1">
                  {language === 'ar' ? 'الأهمية التاريخية والحضارية:' : 'Historical Significance:'}
                </span>
                <p>{language === 'ar' ? activeEvent.significanceAr : (activeEvent.significanceEn || activeEvent.significanceAr)}</p>
              </div>

              {/* Source Attribution */}
              <div className="pt-4 border-t border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                <div className="flex items-center gap-1.5">
                  <span className="text-stone-800 dark:text-white font-semibold">{t('source')}:</span>
                  <span>{language === 'ar' ? activeEvent.source.nameAr : activeEvent.source.nameEn}</span>
                </div>
                <a
                  href={activeEvent.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline flex items-center gap-1.5 text-[#C8102E] dark:text-[#FF8A9D] font-semibold py-1"
                >
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

            </div>

          </div>
        )}

      </div>
    </section>
  );
};
