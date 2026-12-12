import React, { useState, useEffect, useRef } from 'react';
import { Search, X, MapPin, Landmark, Building2, Clock, Sparkles, ArrowRight } from 'lucide-react';
import { dataService } from '../services/dataService';
import { City, Landmark as LandmarkType, Museum, HeritageTopic, TimelineEvent } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLandmark: (l: LandmarkType) => void;
  onSelectCity: (c: City) => void;
  onSelectMuseum: (m: Museum) => void;
  initialQuery?: string;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectLandmark,
  onSelectCity,
  onSelectMuseum,
  initialQuery = ''
}) => {
  const { language, t } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialQuery) {
        setQuery(initialQuery);
      }
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen, initialQuery]);

  if (!isOpen) return null;

  const results = dataService.search(query, language);
  const totalResults =
    results.landmarks.length +
    results.cities.length +
    results.museums.length +
    results.heritage.length +
    results.timeline.length;

  const suggestions = [
    { labelAr: 'الاستثمار في البحرين', labelEn: 'Invest in Bahrain' },
    { labelAr: 'قلعة البحرين', labelEn: 'Bahrain Fort' },
    { labelAr: 'طريق اللؤلؤ', labelEn: 'Pearling Path' },
    { labelAr: 'المحرق', labelEn: 'Muharraq' },
    { labelAr: 'شجرة الحياة', labelEn: 'Tree of Life' },
    { labelAr: 'متحف البحرين الوطني', labelEn: 'National Museum' },
    { labelAr: 'التحول الرقمي', labelEn: 'Digital Transformation' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-2xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-3 sm:my-8 flex flex-col max-h-[90dvh]">
        
        {/* Search Input Bar */}
        <div className="p-3.5 sm:p-5 border-b border-stone-200 dark:border-slate-800 flex items-center gap-2.5 sm:gap-3 bg-stone-50 dark:bg-[#091730] shrink-0">
          <Search className="w-5 h-5 text-stone-400 dark:text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full min-h-[40px] bg-transparent text-base sm:text-lg font-medium text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={language === 'ar' ? 'مسح البحث' : 'Clear search'}
              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-full text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-200 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200 dark:hover:bg-slate-800 transition-colors shrink-0 text-xs sm:text-sm font-semibold"
          >
            {t('close')}
          </button>
        </div>

        {/* Suggestions When Empty */}
        {!query && (
          <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
            <span className="text-xs font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wider block">
              {language === 'ar' ? 'اقتراحات شائعة للاستكشاف:' : 'Popular Explorations:'}
            </span>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setQuery(language === 'ar' ? s.labelAr : s.labelEn)}
                  className="min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium bg-stone-100 dark:bg-[#091730] hover:bg-stone-200 dark:hover:bg-[#10264C] text-stone-800 dark:text-slate-200 border border-stone-200/70 dark:border-slate-700 rounded-xl transition-colors"
                >
                  {language === 'ar' ? s.labelAr : s.labelEn}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search Results List */}
        {query && (
          <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 divide-y divide-stone-100 dark:divide-slate-800">
            {totalResults === 0 ? (
              <div className="text-center py-10 text-stone-500 dark:text-slate-400 space-y-2">
                <p className="text-base font-semibold text-stone-800 dark:text-white">
                  {language === 'ar' ? 'لم نتمكن من العثور على نتائج مطابقة' : 'No matching results found'}
                </p>
                <p className="text-xs sm:text-sm leading-relaxed">
                  {language === 'ar'
                    ? 'جرب البحث باسم معلم أو مدينة أخرى مثل: دلمون، باب البحرين، المحرق'
                    : 'Try searching for other landmarks such as: Dilmun, Bab Al Bahrain, Muharraq'}
                </p>
              </div>
            ) : (
              <>
                {/* Landmarks */}
                {results.landmarks.length > 0 && (
                  <div className="pt-2 first:pt-0">
                    <span className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider block mb-3">
                      {t('landmarks')} ({results.landmarks.length})
                    </span>
                    <div className="space-y-2">
                      {results.landmarks.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectLandmark(l);
                          }}
                          className="w-full text-start flex items-center justify-between p-3 rounded-2xl hover:bg-stone-50 dark:hover:bg-[#10264C] cursor-pointer border border-transparent hover:border-stone-200 dark:hover:border-slate-700 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={l.image}
                              alt={language === 'ar' ? `معلم ${l.nameAr}` : `${l.nameEn} landmark`}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 bg-stone-100 dark:bg-slate-800"
                              loading="lazy"
                              decoding="async"
                            />
                            <div className="min-w-0">
                              <h4 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white truncate">
                                {language === 'ar' ? l.nameAr : l.nameEn}
                              </h4>
                              <p className="text-xs text-stone-500 dark:text-slate-400 line-clamp-1">
                                {language === 'ar' ? l.cityNameAr : l.cityNameEn} · {language === 'ar' ? l.overviewAr : l.overviewEn}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-stone-400 dark:text-slate-500 rtl:rotate-180 shrink-0 ms-2" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Cities */}
                {results.cities.length > 0 && (
                  <div className="pt-4">
                    <span className="text-xs font-bold text-stone-700 dark:text-slate-300 uppercase tracking-wider block mb-3">
                      {t('cities')} ({results.cities.length})
                    </span>
                    <div className="space-y-2">
                      {results.cities.map((c: City) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectCity(c);
                          }}
                          className="w-full text-start flex items-center justify-between p-3 rounded-2xl hover:bg-stone-50 dark:hover:bg-[#10264C] cursor-pointer border border-transparent hover:border-stone-200 dark:hover:border-slate-700 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={c.image}
                              alt={language === 'ar' ? `مدينة ${c.nameAr}` : `${c.nameEn} city`}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 bg-stone-100 dark:bg-slate-800"
                              loading="lazy"
                              decoding="async"
                            />
                            <div className="min-w-0">
                              <h4 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white truncate">
                                {language === 'ar' ? c.nameAr : c.nameEn}
                              </h4>
                              <p className="text-xs text-stone-500 dark:text-slate-400 line-clamp-1">
                                {language === 'ar' ? c.governorateAr : c.governorateEn}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-stone-400 dark:text-slate-500 rtl:rotate-180 shrink-0 ms-2" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Museums */}
                {results.museums.length > 0 && (
                  <div className="pt-4">
                    <span className="text-xs font-bold text-stone-700 dark:text-slate-300 uppercase tracking-wider block mb-3">
                      {t('museums')} ({results.museums.length})
                    </span>
                    <div className="space-y-2">
                      {results.museums.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectMuseum(m);
                          }}
                          className="w-full text-start flex items-center justify-between p-3 rounded-2xl hover:bg-stone-50 dark:hover:bg-[#10264C] cursor-pointer border border-transparent hover:border-stone-200 dark:hover:border-slate-700 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={m.image}
                              alt={language === 'ar' ? `متحف ${m.nameAr}` : `${m.nameEn} museum`}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 bg-stone-100 dark:bg-slate-800"
                              loading="lazy"
                              decoding="async"
                            />
                            <div className="min-w-0">
                              <h4 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white truncate">
                                {language === 'ar' ? m.nameAr : m.nameEn}
                              </h4>
                              <p className="text-xs text-stone-500 dark:text-slate-400 line-clamp-1">
                                {language === 'ar' ? m.cityNameAr : m.cityNameEn} · {language === 'ar' ? m.descriptionAr : m.descriptionEn}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-stone-400 dark:text-slate-500 rtl:rotate-180 shrink-0 ms-2" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
