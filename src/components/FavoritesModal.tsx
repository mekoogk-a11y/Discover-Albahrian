import React, { useState } from 'react';
import { Heart, Trash2, X, ArrowRight, ExternalLink } from 'lucide-react';
import { FavoriteItem, ItemType } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface FavoritesModalProps {
  isOpen: boolean;
  onClose: () => void;
  favorites: FavoriteItem[];
  onRemoveFavorite: (id: string) => void;
  onSelectItem: (item: FavoriteItem) => void;
}

export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  isOpen,
  onClose,
  favorites,
  onRemoveFavorite,
  onSelectItem
}) => {
  const { language, t } = useLanguage();
  const [filterType, setFilterType] = useState<string>('all');

  if (!isOpen) return null;

  const filtered = favorites.filter((item) => {
    if (filterType === 'all') return true;
    return item.type === filterType;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-2xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-auto flex flex-col max-h-[90dvh]">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-[#FDF2F4] dark:bg-[#C8102E]/20 text-[#C8102E] dark:text-[#FF8A9D] shrink-0">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold font-display text-stone-900 dark:text-white truncate">
                {t('favorites')}
              </h3>
              <span className="text-xs text-stone-500 dark:text-slate-400 tabular-nums">
                {favorites.length} {language === 'ar' ? 'عنصر محفوظ' : 'saved items'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label={t('close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        {favorites.length > 0 && (
          <div className="px-4 sm:px-5 py-2.5 bg-stone-50 dark:bg-[#091730] border-b border-stone-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0">
            {['all', 'landmark', 'city', 'museum', 'story'].map((type) => {
              const labelMap: Record<string, string> = {
                all: t('all'),
                landmark: t('landmarks'),
                city: t('cities'),
                museum: t('museums'),
                story: language === 'ar' ? 'القصص' : 'Stories'
              };
              const count =
                type === 'all'
                  ? favorites.length
                  : favorites.filter((f) => f.type === type).length;

              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilterType(type)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    filterType === type
                      ? 'bg-[#C8102E] text-white'
                      : 'bg-white dark:bg-[#0B1D3A] text-stone-700 dark:text-slate-300 border border-stone-200/80 dark:border-slate-700 hover:bg-stone-200/60 dark:hover:bg-[#10264C]'
                  }`}
                >
                  {labelMap[type]} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 divide-y divide-stone-100 dark:divide-slate-800">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-stone-500 dark:text-slate-400 space-y-3">
              <Heart className="w-12 h-12 text-stone-300 dark:text-slate-600 mx-auto stroke-1" />
              <p className="text-base font-semibold text-stone-700 dark:text-slate-200">
                {t('noFavoritesYet')}
              </p>
              <p className="text-xs sm:text-sm max-w-sm mx-auto leading-relaxed text-stone-500 dark:text-slate-400">
                {t('startExploring')}
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const title = language === 'ar' ? item.titleAr : item.titleEn;
              const subtitle = language === 'ar' ? item.subtitleAr : item.subtitleEn;

              return (
                <div
                  key={item.id}
                  className="py-3.5 flex items-center justify-between gap-3 group first:pt-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectItem(item);
                    }}
                    className="flex items-center gap-3.5 cursor-pointer flex-1 min-w-0 text-start"
                  >
                    <img
                      src={item.image}
                      alt={language === 'ar' ? item.titleAr : item.titleEn}
                      className="w-14 h-14 rounded-2xl object-cover shrink-0 shadow-xs bg-stone-100 dark:bg-slate-800"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#C8102E] dark:text-[#FF8A9D] uppercase block">
                        {item.type === 'landmark'
                          ? t('landmarks')
                          : item.type === 'city'
                          ? t('cities')
                          : item.type === 'museum'
                          ? t('museums')
                          : t('dailyDiscovery')}
                      </span>
                      <h4 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white group-hover:text-[#C8102E] dark:group-hover:text-[#FF8A9D] transition-colors line-clamp-1">
                        {title}
                      </h4>
                      <p className="text-xs text-stone-500 dark:text-slate-400 line-clamp-1">{subtitle}</p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRemoveFavorite(item.id)}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-stone-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-xl transition-colors"
                      title={language === 'ar' ? 'حذف من المفضلة' : 'Remove'}
                      aria-label={language === 'ar' ? 'حذف من المفضلة' : 'Remove'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectItem(item);
                      }}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                      aria-label={title}
                    >
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-100 dark:border-slate-800 bg-stone-50 dark:bg-[#091730] flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500 dark:text-slate-400 shrink-0">
          <span>{language === 'ar' ? 'البيانات محفوظة محلياً على هذا الجهاز بأمان' : 'Safely stored locally on this device'}</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 font-semibold text-stone-700 dark:text-slate-200 bg-white dark:bg-[#0B1D3A] border border-stone-200 dark:border-slate-700 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
          >
            {t('close')}
          </button>
        </div>

      </div>
    </div>
  );
};
