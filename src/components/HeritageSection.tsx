import React, { useState } from 'react';
import { HeritageTopic } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Sparkles, CheckCircle2, ExternalLink } from 'lucide-react';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface HeritageSectionProps {
  heritage: HeritageTopic[];
}

export const HeritageSection: React.FC<HeritageSectionProps> = ({ heritage }) => {
  const { language, t } = useLanguage();
  const [selectedTopicId, setSelectedTopicId] = useState<string>(heritage[0]?.id || '');

  const activeTopic = heritage.find((h) => h.id === selectedTopicId) || heritage[0];

  return (
    <section id="heritage" className="py-14 sm:py-16 bg-[#FAF7F0] dark:bg-[#061124] border-b border-[#E5DEC9] dark:border-[#C59B27]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <SectionKicker
            label={t('heritage')}
            icon={<Sparkles className="w-3.5 h-3.5" />}
            className="mb-2.5"
          />
          <h2 className="text-2xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#FAF7F0] tracking-tight">
            {language === 'ar' ? 'تراث البحرين الأصيل' : 'Authentic Bahraini Heritage'}
          </h2>
          <KhaleejiDivider className="my-3" />
          <p className="text-sm sm:text-base text-stone-600 dark:text-slate-300 leading-relaxed">
            {language === 'ar'
              ? 'رحلة استكشافية في عادات الغوص، فنون العمارة المرجانية، الحرف اليدوية، وتقاليد الضيافة والمجالس.'
              : 'Immersion in pearling lore, coral stone architecture, living crafts, and hospitable majalis.'}
          </p>
        </div>

        {/* Heritage Category Tabs */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-3 mb-10 scrollbar-none">
          {heritage.map((topic) => {
            const isSelected = topic.id === activeTopic.id;
            const title = language === 'ar' ? topic.titleAr : topic.titleEn;

            return (
              <button
                key={topic.id}
                onClick={() => setSelectedTopicId(topic.id)}
                className={`px-5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#C8102E] text-white shadow-md'
                    : 'bg-white dark:bg-[#0B1C38] text-[#0B1D3A] dark:text-slate-200 hover:bg-[#F4EFE4] dark:hover:bg-[#10264C] border border-[#E5DEC9] dark:border-[#C59B27]/25'
                }`}
              >
                {title}
              </button>
            );
          })}
        </div>

        {/* Selected Topic Detailed Panel */}
        {activeTopic && (
          <div className="bg-white dark:bg-[#0B1C38] rounded-3xl p-5 sm:p-10 border border-[#C59B27]/35 shadow-md relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#C8102E] via-[#D4AF37] to-[#C8102E]" aria-hidden="true" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
              
              {/* Visual Box */}
              <div className="lg:col-span-5 space-y-4">
                <div className="aspect-4/3 rounded-2xl overflow-hidden shadow-sm border border-stone-200 dark:border-slate-700 bg-stone-100 dark:bg-slate-900">
                  <img
                    src={activeTopic.image}
                    alt={language === 'ar' ? `تراث البحرين الأصيل: ${activeTopic.titleAr}` : `Bahrain heritage: ${activeTopic.titleEn}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                </div>
                
                {/* Source note */}
                <div className="p-3.5 bg-stone-50 dark:bg-[#10264C] rounded-xl text-xs sm:text-sm text-stone-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2 border border-stone-200/60 dark:border-slate-700">
                  <span>{t('source')}: {language === 'ar' ? activeTopic.source.nameAr : activeTopic.source.nameEn}</span>
                  <a
                    href={activeTopic.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C8102E] dark:text-[#FF8A9D] hover:underline flex items-center gap-1 font-medium"
                  >
                    <span>{t('officialWebsite')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Text & Elements */}
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold font-display text-stone-900 dark:text-white">
                    {language === 'ar' ? activeTopic.titleAr : activeTopic.titleEn}
                  </h3>
                  <p className="mt-3 text-base sm:text-lg text-stone-700 dark:text-slate-200 font-sans leading-relaxed">
                    {language === 'ar' ? activeTopic.fullContentAr : activeTopic.fullContentEn}
                  </p>
                </div>

                {/* Key Heritage Elements */}
                <div className="pt-4 border-t border-stone-100 dark:border-slate-800">
                  <h4 className="text-xs sm:text-sm font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider mb-4 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{language === 'ar' ? 'العناصر والمفردات التراثية المرتبطة' : 'Associated Elements & Lore'}</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activeTopic.elements.map((el, i) => (
                      <div key={i} className="p-4 rounded-2xl bg-stone-50 dark:bg-[#10264C] border border-stone-200/60 dark:border-slate-700/70">
                        <div className="flex items-center gap-2 mb-1.5 text-sm sm:text-base font-bold text-stone-900 dark:text-white">
                          <CheckCircle2 className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                          <span>{language === 'ar' ? el.titleAr : el.titleEn}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                          {language === 'ar' ? el.descAr : el.descEn}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

      </div>
    </section>
  );
};
