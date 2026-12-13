import React, { useState } from 'react';
import { HospitalityItem, HospitalityCategory } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  Hotel,
  UtensilsCrossed,
  ShoppingBag,
  Waves,
  Compass,
  Star,
  MapPin,
  ExternalLink,
  Heart,
  Share2
} from 'lucide-react';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface HospitalitySectionProps {
  items: HospitalityItem[];
  initialCategory?: HospitalityCategory;
  onSelectItem: (item: HospitalityItem) => void;
  onShare: (title: string, text: string) => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (item: HospitalityItem) => void;
}

export const HospitalitySection: React.FC<HospitalitySectionProps> = ({
  items,
  initialCategory = 'hotel',
  onSelectItem,
  onShare,
  isFavorite,
  onToggleFavorite
}) => {
  const { language, t } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<HospitalityCategory>(initialCategory);

  const categories: { id: HospitalityCategory; labelAr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'hotel', labelAr: 'الفنادق والإقامة', labelEn: 'Hotels & Resorts', icon: <Hotel className="w-4 h-4" /> },
    { id: 'restaurant', labelAr: 'المطاعم والضيافة', labelEn: 'Dining & Cafes', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'souq', labelAr: 'الأسواق الشعبية', labelEn: 'Traditional Souqs', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'beach', labelAr: 'الشواطئ والبحار', labelEn: 'Beaches & Waterfronts', icon: <Waves className="w-4 h-4" /> },
    { id: 'activity', labelAr: 'الأنشطة والجولات', labelEn: 'Activities & Tours', icon: <Compass className="w-4 h-4" /> }
  ];

  const filteredItems = items.filter((item) => item.type === activeCategory);

  return (
    <section id="hospitality" className="py-14 sm:py-16 bg-[#FAF7F0] dark:bg-[#061124] border-b border-[#E5DEC9] dark:border-[#C59B27]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <SectionKicker
            label={language === 'ar' ? 'السياحة والضيافة في البحرين' : 'Bahrain Hospitality & Leisure'}
            icon={<Compass className="w-3.5 h-3.5" />}
            className="mb-2.5"
          />
          <h2 className="text-2xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#FAF7F0] tracking-tight">
            {language === 'ar' ? 'الفنادق، المطاعم، الأسواق والأنشطة' : 'Hotels, Dining, Souqs & Activities'}
          </h2>
          <KhaleejiDivider className="my-3" />
          <p className="text-sm sm:text-base text-stone-600 dark:text-slate-300 leading-relaxed">
            {language === 'ar'
              ? 'دليلك لأرقى الفنادق والمنتجعات، أشهى المطاعم البحرينية والعالمية، أعرق الأسواق الشعبية، وأمتع الأنشطة الترفيهية في المملكة.'
              : 'Your guide to premier luxury stays, authentic Khaleeji gastronomy, bustling bazaars, and scenic coastline tours.'}
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-3 mb-10 scrollbar-none">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#C8102E] text-white shadow-md'
                    : 'bg-white dark:bg-[#0E2448] text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 border border-stone-200/80 dark:border-slate-700'
                }`}
              >
                {cat.icon}
                <span>{language === 'ar' ? cat.labelAr : cat.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {filteredItems.map((item) => {
            const isFav = isFavorite(item.id);
            const name = language === 'ar' ? item.nameAr : item.nameEn;
            const desc = language === 'ar' ? item.descriptionAr : item.descriptionEn;
            const categoryLabel = language === 'ar' ? item.categoryLabelAr : item.categoryLabelEn;
            const location = language === 'ar' ? item.locationAr : item.locationEn;
            const features = language === 'ar' ? item.featuresAr : item.featuresEn;

            return (
              <article
                key={item.id}
                className="bg-white dark:bg-[#0B1C38] rounded-3xl overflow-hidden border border-[#E5DEC9] dark:border-[#C59B27]/25 shadow-xs khaleeji-card flex flex-col group"
              >
                {/* Image */}
                <div className="relative aspect-16/9 bg-stone-200 dark:bg-slate-900 overflow-hidden">
                  <img
                    src={item.image}
                    alt={name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-transparent to-transparent" />
                  
                  {/* Floating Action Buttons */}
                  <div className="absolute top-3 end-3 flex items-center gap-1.5">
                    <button
                      onClick={() => onToggleFavorite(item)}
                      className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                        isFav
                          ? 'bg-white text-[#C8102E] shadow-sm'
                          : 'bg-black/45 text-white hover:bg-white hover:text-[#C8102E]'
                      }`}
                      title={isFav ? t('saved') : t('save')}
                      aria-label="Save"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                    </button>

                    <button
                      onClick={() => onShare(name, desc)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/45 text-white hover:bg-white hover:text-stone-900 backdrop-blur-md transition-colors"
                      title={t('share')}
                      aria-label="Share"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Rating Tag */}
                  <div className="absolute top-3 start-3 bg-white/95 dark:bg-slate-950/85 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-bold text-stone-900 dark:text-white flex items-center gap-1 shadow-sm">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{item.rating.toFixed(1)}</span>
                  </div>

                  {/* Bottom Image Label */}
                  <div className="absolute bottom-3 start-4 end-4 text-white">
                    <span className="text-xs text-stone-200 font-semibold">{categoryLabel}</span>
                    <h3 className="text-xl sm:text-2xl font-bold font-display leading-tight">
                      {name}
                    </h3>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                  <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed font-sans line-clamp-3">
                    {desc}
                  </p>

                  {/* Features list */}
                  <div className="flex flex-wrap gap-1.5">
                    {features.map((feat, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 text-xs font-medium bg-stone-100 dark:bg-[#10264C] text-stone-700 dark:text-slate-200 rounded-lg border border-transparent dark:border-slate-700/70"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>

                  {/* Location & Actions */}
                  <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5 font-medium truncate max-w-[220px] sm:max-w-xs">
                      <MapPin className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                      <span className="truncate">{location}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.officialUrl && (
                        <a
                          href={item.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#FF8A9D] hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
                          title={t('officialWebsite')}
                          aria-label={t('officialWebsite')}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        onClick={() => onSelectItem(item)}
                        className="px-4 py-2 min-h-[40px] bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold rounded-xl transition-colors"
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
