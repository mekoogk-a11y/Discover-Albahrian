import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  Search,
  Plus,
  MapPin,
  MessageSquare,
  RefreshCw,
  X,
  CheckCircle2,
  ShieldCheck,
  Tag,
  Trash2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../services/firestoreService';
import { ListingInquiry, MarketplaceCategory, MarketplaceListing } from '../types';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface BahrainMarketplaceSectionProps {
  onOpenAuthModal: () => void;
}

export const BahrainMarketplaceSection: React.FC<BahrainMarketplaceSectionProps> = ({
  onOpenAuthModal
}) => {
  const { language } = useLanguage();
  const { user, profile, authReady } = useAuth();

  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [inquiries, setInquiries] = useState<ListingInquiry[]>([]);
  const [loading, setLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | MarketplaceCategory>('all');
  const [conditionFilter, setConditionFilter] = useState<'all' | 'new' | 'used' | 'service'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Listing Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [category, setCategory] = useState<MarketplaceCategory>('electronics');
  const [condition, setCondition] = useState<'new' | 'used' | 'service'>('new');
  const [priceBhd, setPriceBhd] = useState('25');
  const [negotiable, setNegotiable] = useState(true);
  const [city, setCity] = useState('Manama');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Inquiry Modal & My Inquiries Drawer
  const [inquiryTarget, setInquiryTarget] = useState<MarketplaceListing | null>(null);
  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqMsg, setInqMsg] = useState('');
  const [inqSuccess, setInqSuccess] = useState(false);
  const [inquiriesDrawerOpen, setInquiriesDrawerOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const list = await firestoreService.listMarketplaceListings().catch(() => []);
      setListings(list);
      if (user) {
        const myInq = await firestoreService.listMyInquiries().catch(() => []);
        setInquiries(myInq.filter((i) => i.targetType === 'marketplace'));
      } else {
        setInquiries([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  useEffect(() => {
    if (profile && !inqName) setInqName(profile.displayName);
    if (user?.email && !inqEmail) setInqEmail(user.email);
  }, [profile, user, inqName, inqEmail]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (conditionFilter !== 'all' && item.condition !== conditionFilter) return false;
      if (!q) return true;
      return (
        item.titleAr.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.cityAr.toLowerCase().includes(q) ||
        item.cityEn.toLowerCase().includes(q) ||
        item.sellerName.toLowerCase().includes(q)
      );
    });
  }, [listings, categoryFilter, conditionFilter, searchQuery]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      onOpenAuthModal();
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await firestoreService.createMarketplaceListing({
        sellerName: profile.displayName,
        titleAr,
        titleEn,
        category,
        condition,
        priceBhd: Number(priceBhd) || 0,
        negotiable,
        cityAr: city,
        cityEn: city,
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
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create listing');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !inquiryTarget) {
      onOpenAuthModal();
      return;
    }
    try {
      await firestoreService.submitListingInquiry({
        targetType: 'marketplace',
        targetId: inquiryTarget.id,
        targetTitle: language === 'ar' ? inquiryTarget.titleAr : inquiryTarget.titleEn,
        ownerUid: inquiryTarget.sellerUid,
        senderName: inqName,
        senderEmail: inqEmail,
        senderPhone: inqPhone,
        message: inqMsg
      });
      setInqMsg('');
      setInqSuccess(true);
      await loadData();
      setTimeout(() => {
        setInquiryTarget(null);
        setInqSuccess(false);
      }, 1500);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Inquiry failed');
    }
  };

  const categoryOptions: { id: MarketplaceCategory; ar: string; en: string }[] = [
    { id: 'electronics', ar: 'إلكترونيات', en: 'Electronics' },
    { id: 'vehicles', ar: 'مركبات', en: 'Vehicles' },
    { id: 'services', ar: 'خدمات', en: 'Services' },
    { id: 'crafts', ar: 'حرف تراثية', en: 'Crafts' },
    { id: 'fashion', ar: 'أزياء', en: 'Fashion' },
    { id: 'home', ar: 'منزلية', en: 'Home' },
    { id: 'other', ar: 'أخرى', en: 'Other' }
  ];

  return (
    <section
      id="marketplace"
      className="py-16 sm:py-20 bg-[#FAF7F0] dark:bg-[#061124] border-b border-[#E5DEC9] dark:border-[#C59B27]/20 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <SectionKicker
              label={language === 'ar' ? 'سوق البحرين المصنّف' : 'Bahrain Marketplace'}
              icon={<ShoppingBag className="w-4 h-4 shrink-0" />}
              align="start"
              className="mb-2.5"
            />
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] tracking-tight">
              {language === 'ar'
                ? 'بيع وشراء وتبادل الخدمات بأمان في البحرين'
                : 'Classifieds, Local Products & Verified Services'}
            </h2>
            <KhaleejiDivider align="start" className="my-3.5" />
            <p className="text-sm sm:text-base text-[#3D4B63] dark:text-[#CBD5E1] max-w-2xl">
              {language === 'ar'
                ? 'إعلانات حقيقية من الأعضاء مع نظام استفسارات محمي يحفظ خصوصية البائع والمشتري.'
                : 'Real member listings protected by private buyer-to-seller inquiry routing without exposing public phone numbers.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {user && (
              <button
                onClick={() => setInquiriesDrawerOpen((prev) => !prev)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F4EFE4] dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-xs font-bold text-[#0B1D3A] dark:text-[#F5F1E8]"
              >
                {language === 'ar' ? 'استفساراتي' : 'My Inquiries'} ({inquiries.length})
              </button>
            )}
            <button
              onClick={() => (user ? setCreateOpen(true) : onOpenAuthModal())}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'ar' ? 'أضف إعلاناً في السوق' : 'Post Listing'}</span>
            </button>
            <button
              onClick={loadData}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center p-2.5 rounded-xl bg-[#F4EFE4] dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-[#0B1D3A] dark:text-[#E6C567]"
              aria-label="Refresh Marketplace"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Private Inquiries Drawer */}
        {inquiriesDrawerOpen && user && (
          <div className="bg-white dark:bg-[#0B1C38] rounded-3xl p-5 border border-[#C59B27]/45 space-y-3">
            <h3 className="font-bold text-sm text-[#0B1D3A] dark:text-[#F5F1E8] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{language === 'ar' ? 'سجل الاستفسارات المحمية' : 'Protected Inquiries Inbox'}</span>
            </h3>
            {inquiries.length === 0 ? (
              <p className="text-xs text-[#5A677D] dark:text-[#CBD5E1]">
                {language === 'ar' ? 'لا توجد استفسارات مرسلة أو مستلمة بعد.' : 'No inquiries yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-3.5 rounded-2xl bg-[#F4EFE4] dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-xs sm:text-sm space-y-1"
                  >
                    <div className="font-bold text-[#0B1D3A] dark:text-[#F5F1E8]">{inq.targetTitle}</div>
                    <div className="text-[#3D4B63] dark:text-[#CBD5E1]">{inq.message}</div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400">
                      {inq.senderName} · {inq.senderEmail} {inq.senderPhone ? `· ${inq.senderPhone}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-[#F4EFE4] dark:bg-[#0B1C38] p-3.5 rounded-2xl border border-[#E5DEC9] dark:border-[#C59B27]/25">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C889C] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'ابحث عن منتج، مدينة، أو بائع...'
                  : 'Search products, cities, or sellers...'
              }
              className="w-full ps-10 pe-4 py-2 rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-base sm:text-sm text-[#0B1D3A] dark:text-[#F5F1E8]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-xs font-bold text-[#0B1D3A] dark:text-[#F5F1E8]"
            >
              <option value="all">{language === 'ar' ? 'كل الفئات' : 'All Categories'}</option>
              {categoryOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {language === 'ar' ? c.ar : c.en}
                </option>
              ))}
            </select>

            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value as typeof conditionFilter)}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-xs font-bold text-[#0B1D3A] dark:text-[#F5F1E8]"
            >
              <option value="all">{language === 'ar' ? 'كل الحالات' : 'All Conditions'}</option>
              <option value="new">{language === 'ar' ? 'جديد' : 'New'}</option>
              <option value="used">{language === 'ar' ? 'مستعمل' : 'Used'}</option>
              <option value="service">{language === 'ar' ? 'خدمة' : 'Service'}</option>
            </select>
          </div>
        </div>

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="bg-[#F4EFE4] dark:bg-[#0B1C38] rounded-3xl p-10 text-center border border-[#E5DEC9] dark:border-[#C59B27]/25 space-y-3">
            <p className="text-base font-bold text-[#0B1D3A] dark:text-[#F5F1E8]">
              {language === 'ar'
                ? 'لا توجد إعلانات في السوق مطابقة حالياً.'
                : 'No marketplace listings match right now.'}
            </p>
            <button
              onClick={() => (user ? setCreateOpen(true) : onOpenAuthModal())}
              className="px-5 py-2.5 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs font-bold"
            >
              {language === 'ar' ? 'كن أول من يضيف إعلاناً في السوق' : 'Post the First Listing'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const title = language === 'ar' ? item.titleAr : item.titleEn;
              const desc = language === 'ar' ? item.descriptionAr : item.descriptionEn;
              const isOwn = user?.uid === item.sellerUid;
              return (
                <article
                  key={item.id}
                  className="khaleeji-card bg-white dark:bg-[#0B1C38] rounded-3xl overflow-hidden border border-[#E5DEC9] dark:border-[#C59B27]/25 flex flex-col justify-between"
                >
                  <div>
                    {item.imageUrl && (
                      <div className="aspect-16/10 bg-[#F4EFE4] dark:bg-[#061124] overflow-hidden">
                        <img
                          src={item.imageUrl}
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
                        <span className="text-[#9E7B16] dark:text-[#E6C567] uppercase tracking-wider">
                          {categoryOptions.find((c) => c.id === item.category)?.[language === 'ar' ? 'ar' : 'en']}
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-black text-sm tabular-nums">
                          {item.priceBhd.toLocaleString()} BHD
                        </span>
                      </div>

                      <h3 className="font-bold text-base sm:text-lg text-[#0B1D3A] dark:text-[#F5F1E8] line-clamp-1">
                        {title}
                      </h3>
                      <p className="text-sm text-[#3D4B63] dark:text-[#CBD5E1] line-clamp-2 leading-relaxed">
                        {desc}
                      </p>

                      <div className="flex items-center justify-between text-xs text-[#5A677D] dark:text-[#CBD5E1] pt-1 gap-2">
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#E6C567] shrink-0" />
                          <span className="truncate">{language === 'ar' ? item.cityAr : item.cityEn}</span>
                        </span>
                        <span className="flex items-center gap-1 truncate">
                          <Tag className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                          <span className="truncate">{item.sellerName}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#E5DEC9]/80 dark:border-[#C59B27]/20 flex items-center justify-between gap-2">
                    {isOwn ? (
                      <div className="flex items-center gap-2 w-full justify-between">
                        <button
                          onClick={async () => {
                            await firestoreService.updateMarketplaceStatus(item.id, 'sold');
                            await loadData();
                          }}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold"
                        >
                          {language === 'ar' ? 'تحديد كمُباع' : 'Mark Sold'}
                        </button>
                        <button
                          onClick={async () => {
                            await firestoreService.deleteMarketplaceListing(item.id);
                            await loadData();
                          }}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                          title="Delete"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => (user ? setInquiryTarget(item) : onOpenAuthModal())}
                        className="w-full min-h-[42px] py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] hover:opacity-90 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'تواصل مع البائع' : 'Contact Seller'}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Listing Modal */}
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
                {language === 'ar' ? 'نشر إعلان في سوق البحرين' : 'Publish Marketplace Listing'}
              </h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {formError && <p className="text-sm text-rose-600 dark:text-rose-400">{formError}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                required
                minLength={2}
                maxLength={140}
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                placeholder={language === 'ar' ? 'العنوان بالعربية' : 'Arabic Title'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                required
                minLength={2}
                maxLength={140}
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="English Title"
                dir="ltr"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MarketplaceCategory)}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              >
                {categoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === 'ar' ? c.ar : c.en}
                  </option>
                ))}
              </select>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as 'new' | 'used' | 'service')}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              >
                <option value="new">{language === 'ar' ? 'جديد' : 'New'}</option>
                <option value="used">{language === 'ar' ? 'مستعمل' : 'Used'}</option>
                <option value="service">{language === 'ar' ? 'خدمة' : 'Service'}</option>
              </select>
              <input
                type="number"
                min={0}
                step="0.5"
                required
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
                maxLength={60}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={language === 'ar' ? 'المدينة' : 'City'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                type="url"
                maxLength={500}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="HTTPS Image URL (optional)"
                dir="ltr"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>

            <textarea
              required
              minLength={5}
              maxLength={1200}
              rows={2}
              value={descAr}
              onChange={(e) => setDescAr(e.target.value)}
              placeholder={language === 'ar' ? 'الوصف بالعربية (دون أرقام هواتف)' : 'Arabic description (no phone/email)'}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <textarea
              required
              minLength={5}
              maxLength={1200}
              rows={2}
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
              placeholder="English description (min 5 chars, no phone/email)"
              dir="ltr"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />

            <label className="flex items-center gap-2 text-sm text-stone-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
              />
              <span>{language === 'ar' ? 'السعر قابل للتفاوض' : 'Price negotiable'}</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm"
            >
              {submitting ? '...' : language === 'ar' ? 'نشر الإعلان الآن' : 'Publish Listing'}
            </button>
          </form>
        </div>
      )}

      {/* Protected Inquiry Modal */}
      {inquiryTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setInquiryTarget(null)}
        >
          <form
            onSubmit={handleSendInquiry}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-3 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0B1D3A] dark:text-white">
                {language === 'ar' ? 'إرسال استفسار محمي للبائع' : 'Send Private Inquiry to Seller'}
              </h3>
              <button type="button" onClick={() => setInquiryTarget(null)} className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {inqSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{language === 'ar' ? 'تم إرسال استفسارك بأمان!' : 'Inquiry sent securely!'}</span>
              </div>
            ) : (
              <>
                <input
                  required
                  minLength={2}
                  value={inqName}
                  onChange={(e) => setInqName(e.target.value)}
                  placeholder={language === 'ar' ? 'الاسم الكامل' : 'Your Name'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <input
                  type="email"
                  required
                  value={inqEmail}
                  onChange={(e) => setInqEmail(e.target.value)}
                  placeholder={language === 'ar' ? 'بريدك الإلكتروني' : 'Email'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <input
                  value={inqPhone}
                  onChange={(e) => setInqPhone(e.target.value)}
                  placeholder={language === 'ar' ? 'رقم الهاتف / واتساب (اختياري)' : 'Phone (optional)'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <textarea
                  required
                  minLength={5}
                  maxLength={1000}
                  rows={3}
                  value={inqMsg}
                  onChange={(e) => setInqMsg(e.target.value)}
                  placeholder={language === 'ar' ? 'رسالتك حول المنتج...' : 'Your message to the seller...'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm"
                >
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
