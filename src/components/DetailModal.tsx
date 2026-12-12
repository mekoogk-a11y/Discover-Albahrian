import React, { useState, useEffect } from 'react';
import { Landmark, City, Museum, Hotel, Restaurant, HospitalityItem, ItemType } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  X,
  Heart,
  Share2,
  MapPin,
  ExternalLink,
  Clock,
  Compass,
  Building2,
  Info,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  Phone,
  MessageCircle,
  Star,
  CheckCircle2
} from 'lucide-react';

type DetailItem =
  | { type: 'landmark'; data: Landmark }
  | { type: 'city'; data: City }
  | { type: 'museum'; data: Museum }
  | { type: 'hotel'; data: Hotel }
  | { type: 'restaurant'; data: Restaurant }
  | { type: 'hospitality'; data: HospitalityItem };

interface DetailModalProps {
  item: DetailItem | null;
  onClose: () => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string, type: ItemType) => void;
  onShare: (title: string, text: string) => void;
  onSelectNearby?: (landmarkId: string) => void;
}

export const DetailModal: React.FC<DetailModalProps> = ({
  item,
  onClose,
  isFavorite,
  onToggleFavorite,
  onShare,
  onSelectNearby
}) => {
  const { language, t } = useLanguage();
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Dynamic SEO Title, Description, and Canonical URL synchronization
  useEffect(() => {
    if (!item) return;

    const originalTitle = document.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    const originalDesc = metaDesc?.getAttribute('content') || '';

    let newTitle = '';
    let newDesc = '';
    let urlParam = '';

    if (item.type === 'landmark') {
      const l = item.data;
      newTitle = `${language === 'ar' ? l.nameAr : l.nameEn} | ${language === 'ar' ? 'معالم البحرين' : 'Bahrain Landmarks'} - اكتشف البحرين`;
      newDesc = language === 'ar' ? l.overviewAr : l.overviewEn;
      urlParam = `?landmark=${encodeURIComponent(l.id)}`;
    } else if (item.type === 'city') {
      const c = item.data;
      newTitle = `${language === 'ar' ? `مدينة ${c.nameAr}` : `${c.nameEn} City`} | ${language === 'ar' ? 'مدن البحرين' : 'Bahrain Cities'} - اكتشف البحرين`;
      newDesc = language === 'ar' ? c.descriptionAr : c.descriptionEn;
      urlParam = `?city=${encodeURIComponent(c.id)}`;
    } else if (item.type === 'museum') {
      const m = item.data;
      newTitle = `${language === 'ar' ? `متحف ${m.nameAr}` : `${m.nameEn}`} | ${language === 'ar' ? 'متاحف البحرين' : 'Bahrain Museums'} - اكتشف البحرين`;
      newDesc = language === 'ar' ? m.descriptionAr : m.descriptionEn;
      urlParam = `?museum=${encodeURIComponent(m.id)}`;
    } else if (item.type === 'hotel') {
      const h = item.data;
      newTitle = `${language === 'ar' ? h.nameAr : h.nameEn} | ${language === 'ar' ? 'فنادق البحرين' : 'Bahrain Hotels'} - اكتشف البحرين`;
      newDesc = language === 'ar' ? h.descriptionAr : h.descriptionEn;
      urlParam = window.location.pathname;
    } else if (item.type === 'restaurant') {
      const r = item.data;
      newTitle = `${language === 'ar' ? r.nameAr : r.nameEn} | ${language === 'ar' ? 'مطاعم البحرين' : 'Bahrain Restaurants'} - اكتشف البحرين`;
      newDesc = language === 'ar' ? r.descriptionAr : r.descriptionEn;
      urlParam = window.location.pathname;
    } else if (item.type === 'hospitality') {
      const hosp = item.data;
      newTitle = `${language === 'ar' ? hosp.nameAr : hosp.nameEn} | ${language === 'ar' ? 'اكتشف البحرين' : 'Discover Bahrain'}`;
      newDesc = language === 'ar' ? hosp.descriptionAr : hosp.descriptionEn;
      urlParam = window.location.pathname;
    }

    document.title = newTitle;
    if (metaDesc && newDesc) {
      metaDesc.setAttribute('content', newDesc);
    }
    if (urlParam && urlParam.startsWith('?')) {
      window.history.replaceState(null, '', urlParam);
    }

    return () => {
      document.title = 'اكتشف البحرين | Discover Bahrain';
      if (metaDesc) {
        metaDesc.setAttribute('content', originalDesc || 'دليل معرفي وسياحي شامل لاكتشاف مملكة البحرين، مدنها ومعالمها وتاريخها وثقافتها وتراثها وأبرز الأماكن السياحية في المنامة والمحرق وكافة مناطق المملكة.');
      }
      window.history.replaceState(null, '', window.location.pathname);
    };
  }, [item, language]);

  if (!item) return null;

  const isFav = isFavorite(item.data.id);

  if (item.type === 'landmark') {
    const l = item.data;
    const name = language === 'ar' ? l.nameAr : l.nameEn;
    const overview = language === 'ar' ? l.overviewAr : l.overviewEn;
    const story = language === 'ar' ? l.storyAr : l.storyEn;
    const history = language === 'ar' ? l.historyAr : l.historyEn;
    const cityName = language === 'ar' ? l.cityNameAr : l.cityNameEn;
    const images = l.gallery?.length ? l.gallery : [l.image];

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 dark:bg-black/80 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
        <div className="w-full max-w-3xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-auto flex flex-col max-h-[92dvh]">
          
          {/* Breadcrumb Trail Navigation */}
          <nav aria-label="مسار التصفح" className="px-4 sm:px-5 py-2.5 bg-stone-50 dark:bg-[#091730] border-b border-stone-200/80 dark:border-slate-800 shrink-0 text-xs">
            <ol className="flex items-center gap-1.5 text-stone-600 dark:text-slate-300 overflow-x-auto whitespace-nowrap scrollbar-none font-medium">
              <li>
                <button type="button" onClick={onClose} className="hover:text-[#C8102E] dark:hover:text-[#FF8A9D] transition-colors py-1">
                  {language === 'ar' ? 'الرئيسية' : 'Home'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 dark:text-slate-500 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li>
                <button type="button" onClick={onClose} className="hover:text-[#C8102E] dark:hover:text-[#FF8A9D] transition-colors py-1">
                  {language === 'ar' ? 'معالم البحرين' : 'Landmarks'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 dark:text-slate-500 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li className="font-bold text-[#C8102E] dark:text-[#FF8A9D] truncate" aria-current="page">
                {name}
              </li>
            </ol>
          </nav>

          {/* Structured Data for Landmark */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'TouristAttraction',
                name: l.nameAr,
                alternateName: l.nameEn,
                description: l.overviewAr,
                image: l.image,
                geo: {
                  '@type': 'GeoCoordinates',
                  latitude: l.coordinates[0],
                  longitude: l.coordinates[1]
                },
                address: {
                  '@type': 'PostalAddress',
                  addressLocality: l.cityNameAr,
                  addressCountry: 'BH'
                }
              })
            }}
          />

          {/* Hero Visual Area with Gallery & Controls */}
          <div className="relative min-h-[220px] sm:min-h-0 sm:aspect-16/9 bg-stone-900 shrink-0">
            <img
              src={images[activeImageIdx] || l.image}
              alt={language === 'ar' ? `معلم ${l.nameAr} في ${cityName} - مملكة البحرين` : `${l.nameEn} landmark in ${cityName}, Bahrain`}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-black/35" />

            {/* Top Bar Controls */}
            <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-white/85 hover:bg-white text-stone-900 shadow-md backdrop-blur-md transition-colors"
                aria-label={t('close')}
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(l.id, 'landmark')}
                  className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full shadow-md backdrop-blur-md transition-colors ${
                    isFav
                      ? 'bg-white text-[#C8102E]'
                      : 'bg-black/55 text-white hover:bg-white hover:text-[#C8102E]'
                  }`}
                  title={isFav ? t('saved') : t('save')}
                  aria-label="Save to favorites"
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => onShare(name, overview)}
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-black/55 text-white hover:bg-white hover:text-stone-900 shadow-md backdrop-blur-md transition-colors"
                  title={t('share')}
                  aria-label="Share"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Title Overlay on Hero */}
            <div className="absolute bottom-3.5 sm:bottom-4 right-4 left-4 text-white">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#FDF2F4] mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#FF8A9D] shrink-0" />
                <span>{cityName}</span>
                <span aria-hidden="true">·</span>
                <span>{t(l.category + 'Category')}</span>
              </div>
              <h2 className="text-xl sm:text-3xl font-bold font-display leading-tight">
                {name}
              </h2>
            </div>
          </div>

          {/* Modal Content Scroll Area */}
          <div className="p-5 sm:p-8 overflow-y-auto space-y-6 flex-1 divide-y divide-stone-100 dark:divide-slate-800">
            
            {/* 1. Overview */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">
                {t('overview')}
              </h3>
              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed font-sans">
                {overview}
              </p>
            </div>

            {/* 2. Story */}
            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">
                {language === 'ar' ? 'القصة والرواية التراثية' : 'Story & Cultural Narrative'}
              </h3>
              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed font-sans">
                {story}
              </p>
            </div>

            {/* 3. History */}
            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">
                {language === 'ar' ? 'التسلسل والتاريخ الموثق' : 'Documented Historical Record'}
              </h3>
              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed font-sans">
                {history}
              </p>
            </div>

            {/* 4. Location & Coordinates */}
            <div className="pt-5 space-y-3">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">
                {t('location')}
              </h3>
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#091730] border border-stone-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                <div className="flex flex-wrap items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                  <span>{cityName}</span>
                  <span className="text-stone-300 dark:text-slate-600">|</span>
                  <span className="font-mono tabular-nums" dir="ltr">{l.coordinates[0].toFixed(4)}° N, {l.coordinates[1].toFixed(4)}° E</span>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${l.coordinates[0]},${l.coordinates[1]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#10264C] border border-stone-200 dark:border-slate-600 font-semibold text-xs text-stone-800 dark:text-white hover:text-[#C8102E] dark:hover:text-[#FF8A9D] inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                >
                  <span>{language === 'ar' ? 'فتح في خرائط Google' : 'Open in Google Maps'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* 5. Nearby Places */}
            {l.nearbyPlaces && l.nearbyPlaces.length > 0 && (
              <div className="pt-5 space-y-3">
                <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">
                  {t('nearbyPlaces')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {l.nearbyPlaces.map((place, idx) => (
                    <div key={idx} className="p-3.5 bg-stone-50 dark:bg-[#091730] rounded-xl border border-stone-200/70 dark:border-slate-700 text-xs sm:text-sm">
                      <span className="font-bold text-stone-900 dark:text-white block truncate">
                        {language === 'ar' ? place.nameAr : place.nameEn}
                      </span>
                      <span className="text-stone-500 dark:text-slate-400 font-mono text-xs mt-0.5 block">{place.distance}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. Documented Sources */}
            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wider">
                {t('source')}
              </h3>
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#091730] border border-stone-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="min-w-0">
                  <span className="font-bold text-stone-900 dark:text-white block">
                    {language === 'ar' ? l.source.nameAr : l.source.nameEn}
                  </span>
                  <span className="text-stone-500 dark:text-slate-400 text-xs">
                    {l.source.verifiedOrganization} · {language === 'ar' ? 'سجل رسمي موثق' : 'Official Verified Record'}
                  </span>
                </div>
                <a
                  href={l.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#10264C] border border-stone-200 dark:border-slate-600 text-xs font-semibold text-[#C8102E] dark:text-[#FF8A9D] hover:underline inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

          </div>

          {/* Modal Footer */}
          <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleFavorite(l.id, 'landmark')}
                className={`min-h-[40px] flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  isFav
                    ? 'bg-[#FDF2F4] dark:bg-[#C8102E]/20 text-[#C8102E] dark:text-[#FF8A9D] border-[#F9D2D8] dark:border-[#C8102E]/40'
                    : 'bg-white dark:bg-[#0B1D3A] text-stone-700 dark:text-slate-200 border-stone-200 dark:border-slate-700 hover:text-[#C8102E] dark:hover:text-[#FF8A9D]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                <span>{isFav ? t('saved') : t('save')}</span>
              </button>

              <button
                type="button"
                onClick={() => onShare(name, overview)}
                className="min-h-[40px] flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-[#0B1D3A] text-stone-700 dark:text-slate-200 border border-stone-200 dark:border-slate-700 hover:text-stone-900 dark:hover:text-white transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t('share')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-5 py-2 text-xs font-bold text-white bg-stone-900 dark:bg-[#C8102E] hover:bg-black dark:hover:bg-[#A50D25] rounded-xl transition-colors"
            >
              {t('close')}
            </button>
          </div>

        </div>
      </div>
    );
  }

  // Handle City View
  if (item.type === 'city') {
    const c = item.data;
    const name = language === 'ar' ? c.nameAr : c.nameEn;
    const subtitle = language === 'ar' ? c.nameEn : c.nameAr;
    const desc = language === 'ar' ? c.descriptionAr : c.descriptionEn;
    const history = language === 'ar' ? c.historyAr : c.historyEn;
    const governorate = language === 'ar' ? c.governorateAr : c.governorateEn;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 dark:bg-black/80 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
        <div className="w-full max-w-3xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-auto flex flex-col max-h-[92dvh]">
          
          {/* Breadcrumb Trail Navigation */}
          <nav aria-label="مسار التصفح" className="px-4 sm:px-5 py-2.5 bg-stone-50 dark:bg-[#091730] border-b border-stone-200/80 dark:border-slate-800 shrink-0 text-xs">
            <ol className="flex items-center gap-1.5 text-stone-600 dark:text-slate-300 overflow-x-auto whitespace-nowrap scrollbar-none font-medium">
              <li>
                <button type="button" onClick={onClose} className="hover:text-[#C8102E] dark:hover:text-[#FF8A9D] transition-colors py-1">
                  {language === 'ar' ? 'الرئيسية' : 'Home'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 dark:text-slate-500 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li>
                <button type="button" onClick={onClose} className="hover:text-[#C8102E] dark:hover:text-[#FF8A9D] transition-colors py-1">
                  {language === 'ar' ? 'مدن ومناطق البحرين' : 'Cities & Regions'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 dark:text-slate-500 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li className="font-bold text-[#C8102E] dark:text-[#FF8A9D] truncate" aria-current="page">
                {name}
              </li>
            </ol>
          </nav>

          {/* Structured Data for City */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'City',
                name: c.nameAr,
                alternateName: c.nameEn,
                description: c.descriptionAr,
                image: c.image,
                geo: {
                  '@type': 'GeoCoordinates',
                  latitude: c.coordinates[0],
                  longitude: c.coordinates[1]
                },
                containedInPlace: {
                  '@type': 'Country',
                  name: 'مملكة البحرين'
                }
              })
            }}
          />

          <div className="relative min-h-[220px] sm:min-h-0 sm:aspect-16/9 bg-stone-900 shrink-0">
            <img
              src={c.image}
              alt={language === 'ar' ? `مدينة ${c.nameAr} في ${governorate} - مملكة البحرين` : `${c.nameEn} city, ${governorate}, Bahrain`}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-black/35" />

            <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onClose}
                aria-label={t('close')}
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-white/85 hover:bg-white text-stone-900 shadow-md transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(c.id, 'city')}
                  aria-label="Save to favorites"
                  className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full shadow-md transition-colors ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/55 text-white hover:bg-white hover:text-[#C8102E]'}`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onShare(name, desc)}
                  aria-label="Share"
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-black/55 text-white hover:bg-white hover:text-stone-900 shadow-md transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="absolute bottom-3.5 sm:bottom-4 right-4 left-4 text-white">
              <span className="text-xs font-semibold text-stone-200">{governorate}</span>
              <h2 className="text-xl sm:text-3xl font-bold font-display leading-tight">
                {name} <span className="text-sm font-normal text-stone-300">({subtitle})</span>
              </h2>
            </div>
          </div>

          <div className="p-5 sm:p-8 overflow-y-auto space-y-6 flex-1 divide-y divide-stone-100 dark:divide-slate-800">
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">{t('overview')}</h3>
              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed font-sans">{desc}</p>
            </div>

            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">{t('history')}</h3>
              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed font-sans">{history}</p>
            </div>

            <div className="pt-5 space-y-3">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">{t('location')}</h3>
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#091730] border border-stone-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-stone-600 dark:text-slate-300">
                <div className="flex flex-wrap items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                  <span>{governorate}</span>
                  <span className="font-mono tabular-nums" dir="ltr">{c.coordinates[0]}° N, {c.coordinates[1]}° E</span>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${c.coordinates[0]},${c.coordinates[1]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#10264C] border border-stone-200 dark:border-slate-600 text-xs font-semibold text-stone-800 dark:text-white inline-flex items-center gap-1.5"
                >
                  <span>Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wider">{t('source')}</h3>
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <span className="text-stone-800 dark:text-slate-200 font-medium">{language === 'ar' ? c.source.nameAr : c.source.nameEn}</span>
                <a href={c.source.url} target="_blank" rel="noopener noreferrer" className="min-h-[36px] text-[#C8102E] dark:text-[#FF8A9D] font-semibold inline-flex items-center gap-1.5 hover:underline">
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-5 py-2 text-xs font-bold text-white bg-stone-900 dark:bg-[#C8102E] hover:bg-black dark:hover:bg-[#A50D25] rounded-xl transition-colors"
            >
              {t('close')}
            </button>
          </div>

        </div>
      </div>
    );
  }

  if (item.type === 'museum') {
    // Handle Museum View
    const m = item.data;
    const name = language === 'ar' ? m.nameAr : m.nameEn;
    const desc = language === 'ar' ? m.descriptionAr : m.descriptionEn;
    const hours = language === 'ar' ? m.hoursAr : m.hoursEn;
    const admission = language === 'ar' ? m.admissionAr : m.admissionEn;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
        <div className="w-full max-w-3xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-3 sm:my-8 flex flex-col max-h-[92dvh]">
          
          {/* Breadcrumb Trail Navigation */}
          <nav aria-label="مسار التصفح" className="px-4 sm:px-5 py-2.5 bg-stone-50 dark:bg-[#091730] border-b border-stone-200/80 dark:border-slate-800 shrink-0 text-xs">
            <ol className="flex items-center gap-1.5 text-stone-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap scrollbar-none font-medium">
              <li>
                <button onClick={onClose} className="hover:text-[#C8102E] dark:hover:text-[#FF8A9D] transition-colors">
                  {language === 'ar' ? 'الرئيسية' : 'Home'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 dark:text-slate-500 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li>
                <button onClick={onClose} className="hover:text-[#C8102E] dark:hover:text-[#FF8A9D] transition-colors">
                  {language === 'ar' ? 'متاحف البحرين' : 'Museums'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 dark:text-slate-500 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li className="font-bold text-[#C8102E] dark:text-[#FF8A9D] truncate" aria-current="page">
                {name}
              </li>
            </ol>
          </nav>

          {/* Structured Data for Museum */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Museum',
                name: m.nameAr,
                alternateName: m.nameEn,
                description: m.descriptionAr,
                image: m.image,
                address: {
                  '@type': 'PostalAddress',
                  addressLocality: m.cityNameAr,
                  addressCountry: 'BH'
                }
              })
            }}
          />

          <div className="relative min-h-[220px] sm:min-h-0 sm:aspect-16/9 bg-stone-900 shrink-0">
            <img
              src={m.image}
              alt={language === 'ar' ? `متحف ${m.nameAr} في ${m.cityNameAr} - مملكة البحرين` : `${m.nameEn} in ${m.cityNameEn}, Bahrain`}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-black/35" />
            <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 flex items-center justify-between">
              <button onClick={onClose} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-md">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFavorite(m.id, 'museum')}
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/55 text-white hover:bg-black/75'}`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>
                <button onClick={() => onShare(name, desc)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/55 hover:bg-black/75 text-white shadow-md">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="absolute bottom-3 sm:bottom-4 right-4 left-4 text-white">
              <span className="text-xs font-semibold text-stone-200">{language === 'ar' ? m.cityNameAr : m.cityNameEn}</span>
              <h2 className="text-xl sm:text-3xl font-bold font-display leading-snug">{name}</h2>
            </div>
          </div>

          <div className="p-4 sm:p-8 overflow-y-auto space-y-6 flex-1 divide-y divide-stone-100 dark:divide-slate-800 text-stone-800 dark:text-slate-200">
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">{t('overview')}</h3>
              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed font-sans">{desc}</p>
            </div>

            <div className="pt-5 space-y-3">
              <h3 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">ساعات العمل والزيارة</h3>
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#10264C] border border-stone-200/80 dark:border-slate-700 space-y-2.5 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center gap-2 text-stone-800 dark:text-slate-100">
                  <Clock className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                  <span className="font-bold">{t('workingHours')}:</span>
                  <span>{hours}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-stone-800 dark:text-slate-100">
                  <Building2 className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                  <span className="font-bold">{t('admission')}:</span>
                  <span>{admission}</span>
                </div>
              </div>
            </div>

            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-stone-400 dark:text-slate-400 uppercase tracking-wider">{t('source')}</h3>
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#10264C] border border-stone-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-stone-700 dark:text-slate-200">
                <span>{language === 'ar' ? m.source.nameAr : m.source.nameEn}</span>
                <a href={m.officialUrl} target="_blank" rel="noopener noreferrer" className="text-[#C8102E] dark:text-[#FF8A9D] font-semibold flex items-center gap-1.5 min-h-[36px]">
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex justify-end shrink-0">
            <button onClick={onClose} className="px-5 py-2 min-h-[40px] text-xs sm:text-sm font-bold text-white bg-stone-900 dark:bg-[#C8102E] hover:opacity-90 rounded-xl transition-opacity">
              {t('close')}
            </button>
          </div>

        </div>
      </div>
    );
  }

  if (item.type === 'hotel') {
    const h = item.data;
    const name = language === 'ar' ? h.nameAr : h.nameEn;
    const area = language === 'ar' ? h.areaAr : h.areaEn;
    const desc = language === 'ar' ? h.descriptionAr : h.descriptionEn;
    const features = language === 'ar' ? h.featuresAr : h.featuresEn;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
        <div className="w-full max-w-3xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-3 sm:my-8 flex flex-col max-h-[92dvh]">
          <div className="relative min-h-[220px] sm:min-h-0 sm:aspect-16/9 bg-stone-900 shrink-0">
            <img src={h.image} alt={name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-black/35" />
            <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 flex items-center justify-between">
              <button onClick={onClose} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-md">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFavorite(h.id, 'hotel')}
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/55 text-white hover:bg-black/75'}`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>
                <button onClick={() => onShare(name, desc)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/55 hover:bg-black/75 text-white shadow-md">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="absolute bottom-3 sm:bottom-4 right-4 left-4 text-white">
              <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-bold mb-1">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                <span>{h.rating} ({h.stars}★)</span>
                <span>·</span>
                <span className="text-stone-200">{area}</span>
              </div>
              <h2 className="text-xl sm:text-3xl font-bold font-display leading-snug">{name}</h2>
            </div>
          </div>

          <div className="p-4 sm:p-8 overflow-y-auto space-y-5 flex-1 text-stone-800 dark:text-slate-200">
            <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed">{desc}</p>
            <div className="flex flex-wrap gap-2">
              {features.map((feat, idx) => (
                <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-50 dark:bg-[#10264C] border border-stone-200 dark:border-slate-700 text-xs font-semibold text-stone-700 dark:text-slate-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  {feat}
                </span>
              ))}
            </div>
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#10264C] border border-stone-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-stone-800 dark:text-slate-100 font-semibold">
                  <MapPin className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                  <span>{language === 'ar' ? h.locationAr : h.locationEn}</span>
                </div>
                {h.phone && (
                  <div className="flex items-center gap-2 text-stone-600 dark:text-slate-300 font-mono" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400" />
                    <span>{h.phone}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {h.websiteUrl && (
                  <a
                    href={h.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>{t('officialWebsite')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${h.coordinates[0]},${h.coordinates[1]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <span>Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex justify-end shrink-0">
            <button onClick={onClose} className="px-5 py-2 min-h-[40px] text-xs sm:text-sm font-bold text-white bg-stone-900 dark:bg-[#C8102E] hover:opacity-90 rounded-xl transition-opacity">
              {t('close')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (item.type === 'restaurant') {
    const r = item.data;
    const name = language === 'ar' ? r.nameAr : r.nameEn;
    const area = language === 'ar' ? r.areaAr : r.areaEn;
    const desc = language === 'ar' ? r.descriptionAr : r.descriptionEn;
    const hours = language === 'ar' ? r.workingHoursAr : r.workingHoursEn;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
        <div className="w-full max-w-3xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-3 sm:my-8 flex flex-col max-h-[92dvh]">
          <div className="relative min-h-[220px] sm:min-h-0 sm:aspect-16/9 bg-stone-900 shrink-0">
            <img src={r.image} alt={name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-black/35" />
            <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 flex items-center justify-between">
              <button onClick={onClose} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-md">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFavorite(r.id, 'restaurant')}
                  className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/55 text-white hover:bg-black/75'}`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>
                <button onClick={() => onShare(name, desc)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/55 hover:bg-black/75 text-white shadow-md">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="absolute bottom-3 sm:bottom-4 right-4 left-4 text-white">
              <span className="text-xs font-semibold text-stone-200">{area} · {language === 'ar' ? r.cuisineLabelAr : r.cuisineLabelEn}</span>
              <h2 className="text-xl sm:text-3xl font-bold font-display leading-snug">{name}</h2>
            </div>
          </div>

          <div className="p-4 sm:p-8 overflow-y-auto space-y-5 flex-1 text-stone-800 dark:text-slate-200">
            <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed">{desc}</p>
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#10264C] border border-stone-200 dark:border-slate-700 space-y-2.5 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center gap-2 text-stone-800 dark:text-slate-100">
                <Clock className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                <span className="font-bold">{t('workingHours')}:</span>
                <span>{hours}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-stone-800 dark:text-slate-100">
                <MapPin className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                <span>{language === 'ar' ? r.locationAr : r.locationEn}</span>
              </div>
              {r.phone && (
                <div className="flex items-center gap-2 text-stone-700 dark:text-slate-300 font-mono" dir="ltr">
                  <Phone className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400" />
                  <span>{r.phone}</span>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {r.whatsapp && (
                <a
                  href={`https://wa.me/${r.whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
              {r.websiteUrl && (
                <a
                  href={r.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${r.coordinates[0]},${r.coordinates[1]}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 min-h-[40px] rounded-xl bg-stone-100 dark:bg-[#10264C] border border-transparent dark:border-slate-700 text-stone-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-stone-200 dark:hover:bg-slate-800 transition-colors"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex justify-end shrink-0">
            <button onClick={onClose} className="px-5 py-2 min-h-[40px] text-xs sm:text-sm font-bold text-white bg-stone-900 dark:bg-[#C8102E] hover:opacity-90 rounded-xl transition-opacity">
              {t('close')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Handle Hospitality item (souq / beach / activity / hotel / restaurant)
  const hosp = item.data;
  const hName = language === 'ar' ? hosp.nameAr : hosp.nameEn;
  const hDesc = language === 'ar' ? hosp.descriptionAr : hosp.descriptionEn;
  const hFeatures = language === 'ar' ? hosp.featuresAr : hosp.featuresEn;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-3xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-3 sm:my-8 flex flex-col max-h-[92dvh]">
        <div className="relative min-h-[220px] sm:min-h-0 sm:aspect-16/9 bg-stone-900 shrink-0">
          <img src={hosp.image} alt={hName} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-black/35" />
          <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 flex items-center justify-between">
            <button onClick={onClose} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-md">
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onToggleFavorite(hosp.id, hosp.type)}
                className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/55 text-white hover:bg-black/75'}`}
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
              </button>
              <button onClick={() => onShare(hName, hDesc)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/55 hover:bg-black/75 text-white shadow-md">
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="absolute bottom-3 sm:bottom-4 right-4 left-4 text-white">
            <span className="text-xs font-semibold text-stone-200">
              {language === 'ar' ? hosp.categoryLabelAr : hosp.categoryLabelEn} · {language === 'ar' ? hosp.locationAr : hosp.locationEn}
            </span>
            <h2 className="text-xl sm:text-3xl font-bold font-display leading-snug">{hName}</h2>
          </div>
        </div>

        <div className="p-4 sm:p-8 overflow-y-auto space-y-5 flex-1 text-stone-800 dark:text-slate-200">
          <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed">{hDesc}</p>
          <div className="flex flex-wrap gap-2">
            {hFeatures.map((f, idx) => (
              <span key={idx} className="px-3 py-1.5 bg-stone-100 dark:bg-[#10264C] border border-transparent dark:border-slate-700 rounded-xl text-xs font-medium text-stone-700 dark:text-slate-200">
                {f}
              </span>
            ))}
          </div>
          <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#10264C] border border-stone-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-stone-700 dark:text-slate-200">
            <span>{language === 'ar' ? hosp.source.nameAr : hosp.source.nameEn}</span>
            <a href={hosp.officialUrl || hosp.source.url} target="_blank" rel="noopener noreferrer" className="text-[#C8102E] dark:text-[#FF8A9D] font-bold flex items-center gap-1.5 min-h-[36px]">
              <span>{t('officialWebsite')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex justify-end shrink-0">
          <button onClick={onClose} className="px-5 py-2 min-h-[40px] text-xs sm:text-sm font-bold text-white bg-stone-900 dark:bg-[#C8102E] hover:opacity-90 rounded-xl transition-opacity">
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
