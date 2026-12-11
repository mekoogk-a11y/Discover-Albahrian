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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
        <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-4 sm:my-8 flex flex-col max-h-[90vh]">
          
          {/* Breadcrumb Trail Navigation */}
          <nav aria-label="مسار التصفح" className="px-5 py-2.5 bg-stone-50 border-b border-stone-200/80 shrink-0 text-xs">
            <ol className="flex items-center gap-1.5 text-stone-500 overflow-x-auto whitespace-nowrap scrollbar-none font-medium">
              <li>
                <button onClick={onClose} className="hover:text-[#C8102E] transition-colors">
                  {language === 'ar' ? 'الرئيسية' : 'Home'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li>
                <button onClick={onClose} className="hover:text-[#C8102E] transition-colors">
                  {language === 'ar' ? 'معالم البحرين' : 'Landmarks'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li className="font-bold text-[#C8102E] truncate" aria-current="page">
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
          <div className="relative aspect-16/10 sm:aspect-16/9 bg-stone-900 shrink-0">
            <img
              src={images[activeImageIdx] || l.image}
              alt={language === 'ar' ? `معلم ${l.nameAr} في ${cityName} - مملكة البحرين` : `${l.nameEn} landmark in ${cityName}, Bahrain`}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-black/30" />

            {/* Top Bar Controls */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <button
                onClick={onClose}
                className="p-2 rounded-full bg-white/80 hover:bg-white text-stone-800 shadow-md backdrop-blur-md transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFavorite(l.id, 'landmark')}
                  className={`p-2.5 rounded-full shadow-md backdrop-blur-md transition-colors ${
                    isFav
                      ? 'bg-white text-[#C8102E]'
                      : 'bg-black/50 text-white hover:bg-white hover:text-[#C8102E]'
                  }`}
                  title={isFav ? t('saved') : t('save')}
                  aria-label="Save to favorites"
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>

                <button
                  onClick={() => onShare(name, overview)}
                  className="p-2.5 rounded-full bg-black/50 text-white hover:bg-white hover:text-stone-900 shadow-md backdrop-blur-md transition-colors"
                  title={t('share')}
                  aria-label="Share"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Title Overlay on Hero */}
            <div className="absolute bottom-4 right-4 left-4 text-white">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FDF2F4] mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#C8102E]" />
                <span>{cityName}</span>
                <span aria-hidden="true">·</span>
                <span>{t(l.category + 'Category')}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold font-display leading-tight">
                {name}
              </h2>
            </div>
          </div>

          {/* Modal Content Scroll Area */}
          <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 divide-y divide-stone-100">
            
            {/* 1. Overview (نبذة) */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">
                {t('overview')}
              </h3>
              <p className="text-base text-stone-700 leading-relaxed font-sans">
                {overview}
              </p>
            </div>

            {/* 2. Story (القصة) */}
            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">
                {language === 'ar' ? 'القصة والرواية التراثية' : 'Story & Cultural Narrative'}
              </h3>
              <p className="text-base text-stone-700 leading-relaxed font-sans">
                {story}
              </p>
            </div>

            {/* 3. History (التاريخ) */}
            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">
                {language === 'ar' ? 'التسلسل والتاريخ الموثق' : 'Documented Historical Record'}
              </h3>
              <p className="text-base text-stone-700 leading-relaxed font-sans">
                {history}
              </p>
            </div>

            {/* 4. Location & Coordinates (الموقع على الخريطة) */}
            <div className="pt-5 space-y-3">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">
                {t('location')}
              </h3>
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C8102E]" />
                  <span>{cityName}</span>
                  <span className="text-stone-300">|</span>
                  <span className="font-mono tabular-nums">{l.coordinates[0].toFixed(4)}° N, {l.coordinates[1].toFixed(4)}° E</span>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${l.coordinates[0]},${l.coordinates[1]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 font-semibold text-stone-800 hover:text-[#C8102E] flex items-center gap-1 shadow-2xs"
                >
                  <span>{language === 'ar' ? 'فتح في خرائط Google' : 'Open in Google Maps'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* 5. Nearby Places (أماكن قريبة) */}
            {l.nearbyPlaces && l.nearbyPlaces.length > 0 && (
              <div className="pt-5 space-y-3">
                <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">
                  {t('nearbyPlaces')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {l.nearbyPlaces.map((place, idx) => (
                    <div key={idx} className="p-3 bg-stone-50 rounded-xl border border-stone-200/70 text-xs">
                      <span className="font-bold text-stone-900 block truncate">
                        {language === 'ar' ? place.nameAr : place.nameEn}
                      </span>
                      <span className="text-stone-500 font-mono mt-0.5 block">{place.distance}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. Documented Sources (المصادر الموثوقة) */}
            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                {t('source')}
              </h3>
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-stone-900 block">
                    {language === 'ar' ? l.source.nameAr : l.source.nameEn}
                  </span>
                  <span className="text-stone-500">
                    {l.source.verifiedOrganization} · {language === 'ar' ? 'سجل رسمي موثق' : 'Official Verified Record'}
                  </span>
                </div>
                <a
                  href={l.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 font-semibold text-[#C8102E] hover:underline flex items-center gap-1"
                >
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

          </div>

          {/* Modal Footer */}
          <div className="p-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onToggleFavorite(l.id, 'landmark')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  isFav
                    ? 'bg-[#FDF2F4] text-[#C8102E] border-[#F9D2D8]'
                    : 'bg-white text-stone-700 border-stone-200 hover:text-[#C8102E]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                <span>{isFav ? t('saved') : t('save')}</span>
              </button>

              <button
                onClick={() => onShare(name, overview)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white text-stone-700 border border-stone-200 hover:text-stone-900 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t('share')}</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="px-5 py-2 text-xs font-bold text-white bg-stone-900 hover:bg-black rounded-xl transition-colors"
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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto animate-fade-in">
        <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-4 sm:my-8 flex flex-col max-h-[90vh]">
          
          {/* Breadcrumb Trail Navigation */}
          <nav aria-label="مسار التصفح" className="px-5 py-2.5 bg-stone-50 border-b border-stone-200/80 shrink-0 text-xs">
            <ol className="flex items-center gap-1.5 text-stone-500 overflow-x-auto whitespace-nowrap scrollbar-none font-medium">
              <li>
                <button onClick={onClose} className="hover:text-[#C8102E] transition-colors">
                  {language === 'ar' ? 'الرئيسية' : 'Home'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li>
                <button onClick={onClose} className="hover:text-[#C8102E] transition-colors">
                  {language === 'ar' ? 'مدن ومناطق البحرين' : 'Cities & Regions'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li className="font-bold text-[#C8102E] truncate" aria-current="page">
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

          <div className="relative aspect-16/9 bg-stone-900 shrink-0">
            <img
              src={c.image}
              alt={language === 'ar' ? `مدينة ${c.nameAr} في ${governorate} - مملكة البحرين` : `${c.nameEn} city, ${governorate}, Bahrain`}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-black/30" />

            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <button onClick={onClose} className="p-2 rounded-full bg-white/80 hover:bg-white text-stone-800 shadow-md">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFavorite(c.id, 'city')}
                  className={`p-2.5 rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/50 text-white'}`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>
                <button onClick={() => onShare(name, desc)} className="p-2.5 rounded-full bg-black/50 text-white">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="absolute bottom-4 right-4 left-4 text-white">
              <span className="text-xs font-semibold text-stone-300">{governorate}</span>
              <h2 className="text-2xl sm:text-3xl font-bold font-display">
                {name} <span className="text-sm font-normal text-stone-300">({subtitle})</span>
              </h2>
            </div>
          </div>

          <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 divide-y divide-stone-100">
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">{t('overview')}</h3>
              <p className="text-base text-stone-700 leading-relaxed font-sans">{desc}</p>
            </div>

            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">{t('history')}</h3>
              <p className="text-base text-stone-700 leading-relaxed font-sans">{history}</p>
            </div>

            <div className="pt-5 space-y-3">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">{t('location')}</h3>
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 flex items-center justify-between text-xs text-stone-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C8102E]" />
                  <span>{governorate}</span>
                  <span className="font-mono tabular-nums">{c.coordinates[0]}° N, {c.coordinates[1]}° E</span>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${c.coordinates[0]},${c.coordinates[1]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 font-semibold text-stone-800 flex items-center gap-1"
                >
                  <span>Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">{t('source')}</h3>
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                <span>{language === 'ar' ? c.source.nameAr : c.source.nameEn}</span>
                <a href={c.source.url} target="_blank" rel="noopener noreferrer" className="text-[#C8102E] font-medium flex items-center gap-1">
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          <div className="p-4 bg-stone-50 border-t border-stone-100 flex justify-end">
            <button onClick={onClose} className="px-5 py-2 text-xs font-bold text-white bg-stone-900 rounded-xl">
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
        <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-4 sm:my-8 flex flex-col max-h-[90vh]">
          
          {/* Breadcrumb Trail Navigation */}
          <nav aria-label="مسار التصفح" className="px-5 py-2.5 bg-stone-50 border-b border-stone-200/80 shrink-0 text-xs">
            <ol className="flex items-center gap-1.5 text-stone-500 overflow-x-auto whitespace-nowrap scrollbar-none font-medium">
              <li>
                <button onClick={onClose} className="hover:text-[#C8102E] transition-colors">
                  {language === 'ar' ? 'الرئيسية' : 'Home'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li>
                <button onClick={onClose} className="hover:text-[#C8102E] transition-colors">
                  {language === 'ar' ? 'متاحف البحرين' : 'Museums'}
                </button>
              </li>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-400 rtl:rotate-0 ltr:rotate-180 shrink-0" aria-hidden="true" />
              <li className="font-bold text-[#C8102E] truncate" aria-current="page">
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

          <div className="relative aspect-16/9 bg-stone-900 shrink-0">
            <img
              src={m.image}
              alt={language === 'ar' ? `متحف ${m.nameAr} في ${m.cityNameAr} - مملكة البحرين` : `${m.nameEn} in ${m.cityNameEn}, Bahrain`}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-black/30" />
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <button onClick={onClose} className="p-2 rounded-full bg-white/80 hover:bg-white text-stone-800 shadow-md">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFavorite(m.id, 'museum')}
                  className={`p-2.5 rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/50 text-white'}`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>
                <button onClick={() => onShare(name, desc)} className="p-2.5 rounded-full bg-black/50 text-white">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="absolute bottom-4 right-4 left-4 text-white">
              <span className="text-xs font-semibold text-stone-300">{language === 'ar' ? m.cityNameAr : m.cityNameEn}</span>
              <h2 className="text-2xl sm:text-3xl font-bold font-display">{name}</h2>
            </div>
          </div>

          <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 divide-y divide-stone-100">
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">{t('overview')}</h3>
              <p className="text-base text-stone-700 leading-relaxed font-sans">{desc}</p>
            </div>

            <div className="pt-5 space-y-3">
              <h3 className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">ساعات العمل والزيارة</h3>
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-stone-800">
                  <Clock className="w-4 h-4 text-[#C8102E]" />
                  <span className="font-bold">{t('workingHours')}:</span>
                  <span>{hours}</span>
                </div>
                <div className="flex items-center gap-2 text-stone-800">
                  <Building2 className="w-4 h-4 text-[#C8102E]" />
                  <span className="font-bold">{t('admission')}:</span>
                  <span>{admission}</span>
                </div>
              </div>
            </div>

            <div className="pt-5 space-y-2">
              <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">{t('source')}</h3>
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                <span>{language === 'ar' ? m.source.nameAr : m.source.nameEn}</span>
                <a href={m.officialUrl} target="_blank" rel="noopener noreferrer" className="text-[#C8102E] font-medium flex items-center gap-1">
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          <div className="p-4 bg-stone-50 border-t border-stone-100 flex justify-end">
            <button onClick={onClose} className="px-5 py-2 text-xs font-bold text-white bg-stone-900 rounded-xl">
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
        <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-4 sm:my-8 flex flex-col max-h-[90vh]">
          <div className="relative aspect-16/9 bg-stone-900 shrink-0">
            <img src={h.image} alt={name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-black/30" />
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <button onClick={onClose} className="p-2 rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-md">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFavorite(h.id, 'hotel')}
                  className={`p-2.5 rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/50 text-white'}`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>
                <button onClick={() => onShare(name, desc)} className="p-2.5 rounded-full bg-black/50 text-white">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="absolute bottom-4 right-4 left-4 text-white">
              <div className="flex items-center gap-2 text-xs text-amber-300 font-bold mb-1">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                <span>{h.rating} ({h.stars}★)</span>
                <span>·</span>
                <span className="text-stone-200">{area}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold font-display">{name}</h2>
            </div>
          </div>

          <div className="p-6 sm:p-8 overflow-y-auto space-y-5 flex-1">
            <p className="text-base text-stone-700 leading-relaxed">{desc}</p>
            <div className="flex flex-wrap gap-2">
              {features.map((feat, idx) => (
                <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {feat}
                </span>
              ))}
            </div>
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-stone-800 font-semibold">
                  <MapPin className="w-4 h-4 text-[#C8102E]" />
                  <span>{language === 'ar' ? h.locationAr : h.locationEn}</span>
                </div>
                {h.phone && (
                  <div className="flex items-center gap-2 text-stone-600 font-mono" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-stone-400" />
                    <span>{h.phone}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {h.websiteUrl && (
                  <a
                    href={h.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-[#C8102E] text-white font-bold inline-flex items-center gap-1.5"
                  >
                    <span>{t('officialWebsite')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${h.coordinates[0]},${h.coordinates[1]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-stone-800 font-bold inline-flex items-center gap-1.5"
                >
                  <span>Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          <div className="p-4 bg-stone-50 border-t border-stone-100 flex justify-end">
            <button onClick={onClose} className="px-5 py-2 text-xs font-bold text-white bg-stone-900 rounded-xl">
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
        <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-4 sm:my-8 flex flex-col max-h-[90vh]">
          <div className="relative aspect-16/9 bg-stone-900 shrink-0">
            <img src={r.image} alt={name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-black/30" />
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <button onClick={onClose} className="p-2 rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-md">
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFavorite(r.id, 'restaurant')}
                  className={`p-2.5 rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/50 text-white'}`}
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
                </button>
                <button onClick={() => onShare(name, desc)} className="p-2.5 rounded-full bg-black/50 text-white">
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="absolute bottom-4 right-4 left-4 text-white">
              <span className="text-xs font-semibold text-stone-200">{area} · {language === 'ar' ? r.cuisineLabelAr : r.cuisineLabelEn}</span>
              <h2 className="text-2xl sm:text-3xl font-bold font-display">{name}</h2>
            </div>
          </div>

          <div className="p-6 sm:p-8 overflow-y-auto space-y-5 flex-1">
            <p className="text-base text-stone-700 leading-relaxed">{desc}</p>
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-stone-800">
                <Clock className="w-4 h-4 text-[#C8102E]" />
                <span className="font-bold">{t('workingHours')}:</span>
                <span>{hours}</span>
              </div>
              <div className="flex items-center gap-2 text-stone-800">
                <MapPin className="w-4 h-4 text-[#C8102E]" />
                <span>{language === 'ar' ? r.locationAr : r.locationEn}</span>
              </div>
              {r.phone && (
                <div className="flex items-center gap-2 text-stone-700 font-mono" dir="ltr">
                  <Phone className="w-3.5 h-3.5 text-stone-400" />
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
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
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
                  className="px-4 py-2 rounded-xl bg-[#C8102E] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <span>{t('officialWebsite')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${r.coordinates[0]},${r.coordinates[1]}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-stone-100 text-stone-800 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="p-4 bg-stone-50 border-t border-stone-100 flex justify-end">
            <button onClick={onClose} className="px-5 py-2 text-xs font-bold text-white bg-stone-900 rounded-xl">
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
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-4 sm:my-8 flex flex-col max-h-[90vh]">
        <div className="relative aspect-16/9 bg-stone-900 shrink-0">
          <img src={hosp.image} alt={hName} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-black/30" />
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <button onClick={onClose} className="p-2 rounded-full bg-white/85 hover:bg-white text-stone-800 shadow-md">
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onToggleFavorite(hosp.id, hosp.type)}
                className={`p-2.5 rounded-full shadow-md ${isFav ? 'bg-white text-[#C8102E]' : 'bg-black/50 text-white'}`}
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-[#C8102E]' : ''}`} />
              </button>
              <button onClick={() => onShare(hName, hDesc)} className="p-2.5 rounded-full bg-black/50 text-white">
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="absolute bottom-4 right-4 left-4 text-white">
            <span className="text-xs font-semibold text-stone-200">
              {language === 'ar' ? hosp.categoryLabelAr : hosp.categoryLabelEn} · {language === 'ar' ? hosp.locationAr : hosp.locationEn}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-display">{hName}</h2>
          </div>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-5 flex-1">
          <p className="text-base text-stone-700 leading-relaxed">{hDesc}</p>
          <div className="flex flex-wrap gap-2">
            {hFeatures.map((f, idx) => (
              <span key={idx} className="px-3 py-1 bg-stone-100 rounded-xl text-xs font-medium text-stone-700">
                {f}
              </span>
            ))}
          </div>
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
            <span>{language === 'ar' ? hosp.source.nameAr : hosp.source.nameEn}</span>
            <a href={hosp.officialUrl || hosp.source.url} target="_blank" rel="noopener noreferrer" className="text-[#C8102E] font-bold flex items-center gap-1">
              <span>{t('officialWebsite')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="p-4 bg-stone-50 border-t border-stone-100 flex justify-end">
          <button onClick={onClose} className="px-5 py-2 text-xs font-bold text-white bg-stone-900 rounded-xl">
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
