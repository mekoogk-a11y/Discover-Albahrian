import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Search,
  Plus,
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
  RefreshCw,
  MessageSquare,
  X,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../services/firestoreService';
import { PropertyListing, PropertyType } from '../types';

interface BahrainPropertiesSectionProps {
  onOpenAuthModal: () => void;
}

export const BahrainPropertiesSection: React.FC<BahrainPropertiesSectionProps> = ({
  onOpenAuthModal
}) => {
  const { language } = useLanguage();
  const { user, profile, authReady } = useAuth();

  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [listingFilter, setListingFilter] = useState<'all' | 'rent' | 'sale'>('all');
  const [propFilter, setPropFilter] = useState<'all' | PropertyType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Property Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [agencyName, setAgencyName] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [listingType, setListingType] = useState<'rent' | 'sale'>('rent');
  const [propertyType, setPropertyType] = useState<PropertyType>('apartment');
  const [city, setCity] = useState('Manama');
  const [area, setArea] = useState('Juffair');
  const [priceBhd, setPriceBhd] = useState('450');
  const [bedrooms, setBedrooms] = useState('2');
  const [bathrooms, setBathrooms] = useState('2');
  const [areaSqm, setAreaSqm] = useState('120');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Inquiry Modal
  const [inquiryTarget, setInquiryTarget] = useState<PropertyListing | null>(null);
  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqMsg, setInqMsg] = useState('');
  const [inqSuccess, setInqSuccess] = useState(false);

  const loadProperties = async () => {
    setLoading(true);
    try {
      const list = await firestoreService.listPropertyListings().catch(() => []);
      setProperties(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady) loadProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  useEffect(() => {
    if (profile && !inqName) setInqName(profile.displayName);
    if (user?.email && !inqEmail) setInqEmail(user.email);
  }, [profile, user, inqName, inqEmail]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return properties.filter((p) => {
      if (listingFilter !== 'all' && p.listingType !== listingFilter) return false;
      if (propFilter !== 'all' && p.propertyType !== propFilter) return false;
      if (!q) return true;
      return (
        p.titleAr.toLowerCase().includes(q) ||
        p.titleEn.toLowerCase().includes(q) ||
        p.cityAr.toLowerCase().includes(q) ||
        p.cityEn.toLowerCase().includes(q) ||
        (p.areaAr || '').toLowerCase().includes(q) ||
        p.agencyName.toLowerCase().includes(q)
      );
    });
  }, [properties, listingFilter, propFilter, searchQuery]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuthModal();
      return;
    }
    setFormError(null);
    try {
      await firestoreService.createPropertyListing({
        agencyName,
        titleAr,
        titleEn,
        listingType,
        propertyType,
        cityAr: city,
        cityEn: city,
        areaAr: area,
        areaEn: area,
        priceBhd: Number(priceBhd) || 0,
        bedrooms: bedrooms ? Number(bedrooms) : undefined,
        bathrooms: bathrooms ? Number(bathrooms) : undefined,
        areaSqm: areaSqm ? Number(areaSqm) : undefined,
        descriptionAr: descAr,
        descriptionEn: descEn,
        imageUrl
      });
      setTitleAr('');
      setTitleEn('');
      setDescAr('');
      setDescEn('');
      setImageUrl('');
      setCreateOpen(false);
      await loadProperties();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add property');
    }
  };

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !inquiryTarget) {
      onOpenAuthModal();
      return;
    }
    try {
      await firestoreService.submitListingInquiry({
        targetType: 'property',
        targetId: inquiryTarget.id,
        targetTitle: language === 'ar' ? inquiryTarget.titleAr : inquiryTarget.titleEn,
        ownerUid: inquiryTarget.agentUid,
        senderName: inqName,
        senderEmail: inqEmail,
        senderPhone: inqPhone,
        message: inqMsg
      });
      setInqMsg('');
      setInqSuccess(true);
      setTimeout(() => {
        setInquiryTarget(null);
        setInqSuccess(false);
      }, 1500);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Inquiry failed');
    }
  };

  const propTypeLabels: Record<PropertyType, { ar: string; en: string }> = {
    apartment: { ar: 'شقة', en: 'Apartment' },
    villa: { ar: 'فيلا', en: 'Villa' },
    commercial: { ar: 'عقار تجاري', en: 'Commercial' },
    office: { ar: 'مكتب', en: 'Office' },
    land: { ar: 'أرض', en: 'Land' }
  };

  return (
    <section
      id="properties"
      className="py-16 bg-[#FAF8F5] dark:bg-[#071327] border-b border-stone-200/80 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8102E] dark:text-[#E6C567] mb-2">
              <Building2 className="w-4 h-4" />
              <span>{language === 'ar' ? 'بوابة عقارات البحرين' : 'Bahrain Real Estate'}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-white tracking-tight">
              {language === 'ar'
                ? 'عقارات للإيجار والبيع في مملكة البحرين'
                : 'Verified Apartments, Villas & Commercial Spaces'}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-slate-300 max-w-2xl">
              {language === 'ar'
                ? 'استكشف الشقق والفلل والمكاتب والمساحات التجارية وتواصل مباشرة مع المعلن عبر نظام الاستفسارات الآمن.'
                : 'Explore residential and commercial properties across Bahrain with private inquiry routing to agents.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => (user ? setCreateOpen(true) : onOpenAuthModal())}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'ar' ? 'أضف عقاراً' : 'List Property'}</span>
            </button>
            <button
              onClick={loadProperties}
              className="p-2.5 rounded-xl bg-white dark:bg-[#0D1E3A] border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-200"
              aria-label="Refresh Properties"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-white dark:bg-[#0D1E3A] p-3.5 rounded-2xl border border-stone-200/80 dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'ابحث بالمنطقة (الجفير، السيف، الرفاع...) أو الوكالة...'
                  : 'Search area (Juffair, Seef, Riffa...) or agency...'
              }
              className="w-full ps-10 pe-4 py-2 rounded-xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-sm text-stone-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {(['all', 'rent', 'sale'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setListingFilter(t)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                  listingFilter === t
                    ? 'bg-[#0B1D3A] dark:bg-[#C9A227] text-white dark:text-[#0B1D3A]'
                    : 'bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200'
                }`}
              >
                {t === 'all'
                  ? language === 'ar'
                    ? 'الكل'
                    : 'All'
                  : t === 'rent'
                    ? language === 'ar'
                      ? 'للإيجار'
                      : 'For Rent'
                    : language === 'ar'
                      ? 'للبيع'
                      : 'For Sale'}
              </button>
            ))}

            <select
              value={propFilter}
              onChange={(e) => setPropFilter(e.target.value as typeof propFilter)}
              className="px-3 py-2 rounded-xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-xs font-bold text-stone-800 dark:text-white"
            >
              <option value="all">{language === 'ar' ? 'كل الأنواع' : 'All Types'}</option>
              {(Object.keys(propTypeLabels) as PropertyType[]).map((k) => (
                <option key={k} value={k}>
                  {language === 'ar' ? propTypeLabels[k].ar : propTypeLabels[k].en}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#0D1E3A] rounded-3xl p-10 text-center border border-stone-200 dark:border-slate-800 space-y-3">
            <p className="text-base font-bold text-stone-800 dark:text-white">
              {language === 'ar' ? 'لا توجد عقارات منشورة حالياً.' : 'No property listings available right now.'}
            </p>
            <button
              onClick={() => (user ? setCreateOpen(true) : onOpenAuthModal())}
              className="px-5 py-2.5 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs font-bold"
            >
              {language === 'ar' ? 'أضف أول عقار في البحرين' : 'List the First Property'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => {
              const title = language === 'ar' ? p.titleAr : p.titleEn;
              const desc = language === 'ar' ? p.descriptionAr : p.descriptionEn;
              const isOwn = user?.uid === p.agentUid;
              return (
                <article
                  key={p.id}
                  className="bg-white dark:bg-[#0D1E3A] rounded-3xl overflow-hidden border border-stone-200 dark:border-slate-800 flex flex-col justify-between shadow-xs"
                >
                  <div>
                    {p.imageUrl && (
                      <div className="aspect-16/10 bg-stone-100 dark:bg-slate-900 overflow-hidden">
                        <img
                          src={p.imageUrl}
                          alt={title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#FDF2F4] dark:bg-rose-950/50 text-[#C8102E] dark:text-[#FF8A9D]">
                          {p.listingType === 'rent'
                            ? language === 'ar'
                              ? 'للإيجار'
                              : 'For Rent'
                            : language === 'ar'
                              ? 'للبيع'
                              : 'For Sale'}
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-black text-sm tabular-nums">
                          {p.priceBhd.toLocaleString()} BHD
                        </span>
                      </div>

                      <h3 className="font-bold text-base sm:text-lg text-[#0B1D3A] dark:text-white line-clamp-1">
                        {title}
                      </h3>

                      <div className="text-xs sm:text-sm text-stone-500 dark:text-slate-300 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                        <span className="truncate">
                          {language === 'ar' ? p.cityAr : p.cityEn}
                          {p.areaAr ? ` · ${language === 'ar' ? p.areaAr : p.areaEn}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-semibold text-stone-600 dark:text-slate-300">
                        {p.bedrooms !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <BedDouble className="w-3.5 h-3.5" />
                            {p.bedrooms}
                          </span>
                        )}
                        {p.bathrooms !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <Bath className="w-3.5 h-3.5" />
                            {p.bathrooms}
                          </span>
                        )}
                        {p.areaSqm !== undefined && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Maximize2 className="w-3.5 h-3.5" />
                            {p.areaSqm} m²
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-stone-600 dark:text-slate-300 line-clamp-2">{desc}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-stone-500 dark:text-slate-400 truncate">{p.agencyName}</span>
                    {isOwn ? (
                      <button
                        onClick={async () => {
                          await firestoreService.updatePropertyStatus(p.id, 'archived');
                          await loadProperties();
                        }}
                        className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'أرشفة' : 'Archive'}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => (user ? setInquiryTarget(p) : onOpenAuthModal())}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs font-bold shrink-0"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'استفسار' : 'Inquire'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Property Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-3 my-auto max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0B1D3A] dark:text-white">
                {language === 'ar' ? 'إضافة عقار في البحرين' : 'List a Bahrain Property'}
              </h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && <p className="text-sm text-rose-600 dark:text-rose-400">{formError}</p>}

            <input
              required
              minLength={2}
              maxLength={100}
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              placeholder={language === 'ar' ? 'اسم المكتب العقاري أو المعلن' : 'Agency / Agent Name'}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                required
                minLength={2}
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                placeholder={language === 'ar' ? 'العنوان بالعربية' : 'Arabic Title'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                required
                minLength={2}
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="English Title"
                dir="ltr"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={listingType}
                onChange={(e) => setListingType(e.target.value as 'rent' | 'sale')}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              >
                <option value="rent">{language === 'ar' ? 'إيجار' : 'Rent'}</option>
                <option value="sale">{language === 'ar' ? 'بيع' : 'Sale'}</option>
              </select>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              >
                {(Object.keys(propTypeLabels) as PropertyType[]).map((k) => (
                  <option key={k} value={k}>
                    {language === 'ar' ? propTypeLabels[k].ar : propTypeLabels[k].en}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={0}
                value={priceBhd}
                onChange={(e) => setPriceBhd(e.target.value)}
                placeholder="BHD"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                required
                minLength={2}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={language === 'ar' ? 'المدينة' : 'City'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder={language === 'ar' ? 'المنطقة' : 'Area'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="number"
                min={0}
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                placeholder={language === 'ar' ? 'الغرف' : 'Beds'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                type="number"
                min={0}
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                placeholder={language === 'ar' ? 'الحمامات' : 'Baths'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                type="number"
                min={1}
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
                placeholder={language === 'ar' ? 'المساحة م²' : 'Sqm'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>

            <input
              type="url"
              maxLength={500}
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="HTTPS Image URL (optional)"
              dir="ltr"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <textarea
              required
              minLength={10}
              maxLength={1400}
              rows={2}
              value={descAr}
              onChange={(e) => setDescAr(e.target.value)}
              placeholder={language === 'ar' ? 'الوصف بالعربية (10 أحرف فأكثر)' : 'Arabic description (min 10 chars)'}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <textarea
              required
              minLength={10}
              maxLength={1400}
              rows={2}
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
              placeholder="English description (min 10 chars)"
              dir="ltr"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <button type="submit" className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm">
              {language === 'ar' ? 'نشر العقار' : 'Publish Property'}
            </button>
          </form>
        </div>
      )}

      {/* Property Inquiry Modal */}
      {inquiryTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setInquiryTarget(null)}
        >
          <form
            onSubmit={handleInquiry}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-3 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0B1D3A] dark:text-white">
                {language === 'ar' ? 'استفسار خاص عن العقار' : 'Private Property Inquiry'}
              </h3>
              <button type="button" onClick={() => setInquiryTarget(null)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {inqSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{language === 'ar' ? 'تم إرسال استفسارك للمكتب العقاري!' : 'Inquiry sent securely!'}</span>
              </div>
            ) : (
              <>
                <input
                  required
                  minLength={2}
                  value={inqName}
                  onChange={(e) => setInqName(e.target.value)}
                  placeholder={language === 'ar' ? 'الاسم' : 'Your Name'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <input
                  type="email"
                  required
                  value={inqEmail}
                  onChange={(e) => setInqEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <input
                  value={inqPhone}
                  onChange={(e) => setInqPhone(e.target.value)}
                  placeholder={language === 'ar' ? 'رقم الهاتف (اختياري)' : 'Phone (optional)'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <textarea
                  required
                  minLength={5}
                  maxLength={1000}
                  rows={3}
                  value={inqMsg}
                  onChange={(e) => setInqMsg(e.target.value)}
                  placeholder={language === 'ar' ? 'تفاصيل المعاينة أو الاستفسار...' : 'Viewing request or inquiry...'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <button type="submit" className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm">
                  {language === 'ar' ? 'إرسال الاستفسار' : 'Send Inquiry'}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </section>
  );
};
