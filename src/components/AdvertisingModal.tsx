import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../services/firestoreService';
import { AdPlacement } from '../types';
import {
  X,
  Megaphone,
  Check,
  Send,
  Building2,
  Radio,
  Compass,
  LayoutTemplate,
  CheckCircle2,
  AlertCircle,
  Phone,
  Crown
} from 'lucide-react';

interface AdvertisingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdvertisingModal: React.FC<AdvertisingModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();
  const { user, signInWithGoogle } = useAuth();

  const [mode, setMode] = useState<'ad' | 'subscription'>('ad');
  const [placement, setPlacement] = useState<AdPlacement>('ticker_sponsored');
  const [businessName, setBusinessName] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [summaryAr, setSummaryAr] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [targetSection, setTargetSection] = useState('directory');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [notes, setNotes] = useState('');

  // Business Subscription state
  const [planTier, setPlanTier] = useState<'starter' | 'growth' | 'enterprise'>('growth');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [amountBhd, setAmountBhd] = useState('0');

  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const placements: {
    id: AdPlacement;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'ticker_sponsored',
      titleAr: 'إعلان مدفوع في شريط الأخبار (Sponsored)',
      titleEn: 'Sponsored Live Ticker Ad',
      descAr: 'ظهور في أعلى الموقع داخل الشريط الإخباري المباشر مع شارة Sponsored.',
      descEn: 'Top-of-homepage live marquee item explicitly badged as Sponsored.',
      icon: <Radio className="w-5 h-5 text-[#C8102E]" />
    },
    {
      id: 'homepage_banner',
      titleAr: 'إعلان في الصفحة الرئيسية',
      titleEn: 'Homepage Spotlight Banner',
      descAr: 'مساحة تعريفية بارزة لعرض منشأتك أو عرضك الموسمي للزوار.',
      descEn: 'Prominent homepage placement highlighting your seasonal offer or venue.',
      icon: <LayoutTemplate className="w-5 h-5 text-amber-600" />
    },
    {
      id: 'directory_featured',
      titleAr: 'إدراج مدفوع / إعلان مميز في الدليل',
      titleEn: 'Featured Commercial Directory Listing',
      descAr: 'أسبقية الظهور في نتائج الدليل التجاري وشارة إعلان مميز.',
      descEn: 'Priority placement and Featured badge inside the Business Directory.',
      icon: <Building2 className="w-5 h-5 text-stone-800 dark:text-slate-200" />
    },
    {
      id: 'section_sponsor',
      titleAr: 'رعاية قسم سياحي',
      titleEn: 'Tourism Section Sponsorship',
      descAr: 'رعاية حصرية لأحد أقسام المنصة (الفنادق، المطاعم، الفعاليات، الشواطئ).',
      descEn: 'Exclusive sponsorship across Hotels, Dining, Events, or Beaches.',
      icon: <Compass className="w-5 h-5 text-emerald-700" />
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg(
        language === 'ar'
          ? 'يرجى تسجيل الدخول أولاً لحفظ الطلب وإرساله للمراجعة الإدارية.'
          : 'Please sign in first to submit your request.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'subscription') {
        await firestoreService.requestSubscription({
          businessName,
          planTier,
          billingCycle,
          amountBhd: Number(amountBhd) || 0
        });
      } else {
        await firestoreService.createAdRequest({
          businessName,
          placement,
          titleAr: titleAr || titleEn,
          titleEn: titleEn || titleAr,
          summaryAr: summaryAr || summaryEn,
          summaryEn: summaryEn || summaryAr,
          targetUrl,
          targetSection,
          contactName,
          contactEmail,
          contactPhone,
          notes
        });
      }
      setSentSuccess(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white dark:bg-[#0D2142] rounded-3xl shadow-2xl border border-stone-200 dark:border-white/10 overflow-hidden my-3 sm:my-8 flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-6 border-b border-stone-100 dark:border-white/10 flex items-center justify-between gap-3 bg-[#0B1D3A] text-white shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D4AF37] mb-1">
              <Megaphone className="w-4 h-4 shrink-0" />
              <span>{language === 'ar' ? 'Advertise With Us · أعلن معنا' : 'Advertise & Business Plans'}</span>
            </div>
            <h3 className="text-lg sm:text-2xl font-bold font-display leading-snug">
              {language === 'ar'
                ? 'نظام الإعلانات التجارية والاشتراكات في اكتشف البحرين'
                : 'Commercial Advertising & Business Subscriptions'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white shrink-0 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-8 overflow-y-auto space-y-6 flex-1 bg-stone-50/50 dark:bg-[#071327] text-stone-900 dark:text-slate-100">
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('ad');
                setSentSuccess(false);
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                mode === 'ad'
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-white dark:bg-[#13294B] border border-stone-200 dark:border-white/10'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'حملة إعلانية ممولة' : 'Sponsored Ad Campaign'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('subscription');
                setSentSuccess(false);
                setErrorMsg('');
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                mode === 'subscription'
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-white dark:bg-[#13294B] border border-stone-200 dark:border-white/10'
              }`}
            >
              <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{language === 'ar' ? 'باقات اشتراك المنشآت' : 'Business Subscription Tier'}</span>
            </button>
          </div>

          {/* Online Billing Disabled Notice */}
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs sm:text-sm leading-relaxed text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <strong>
                {language === 'ar'
                  ? 'تنبيه الدفع والاعتماد الإداري:'
                  : 'Billing & Admin Review Notice:'}
              </strong>{' '}
              <span>
                {language === 'ar'
                  ? 'الدفع الإلكتروني غير مفعل حالياً حتى إتمام ربط بوابة دفع رسمية. جميع الإعلانات المدفوعة تُراجع وتُعتمد عبر الإدارة مع وسمها بوضوح كـ Sponsored / إعلان مدفوع.'
                  : 'Online card checkout is inactive until an official payment gateway is integrated. Paid ads undergo admin review and are clearly badged Sponsored.'}
              </span>
            </div>
            <a
              href="https://wa.me/249919980435"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span dir="ltr">00249919980435</span>
            </a>
          </div>

          {/* Mode Content */}
          {mode === 'ad' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {placements.map((p) => {
                const selected = placement === p.id;
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setPlacement(p.id)}
                    className={`text-start p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                      selected
                        ? 'bg-white dark:bg-[#13294B] border-[#C8102E] ring-2 ring-[#C8102E]/20 shadow-sm'
                        : 'bg-white dark:bg-[#13294B] border-stone-200 dark:border-white/10 hover:border-stone-300'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-stone-100 dark:bg-[#0B1D3A] shrink-0">{p.icon}</div>
                    <div className="flex-1">
                      <div className="font-bold text-sm text-stone-900 dark:text-white flex items-center justify-between">
                        <span>{language === 'ar' ? p.titleAr : p.titleEn}</span>
                        {selected && <Check className="w-4 h-4 text-[#C8102E]" />}
                      </div>
                      <p className="text-xs text-stone-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {language === 'ar' ? p.descAr : p.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Order Form */}
          <div className="bg-white dark:bg-[#13294B] rounded-2xl p-4 sm:p-6 border border-stone-200 dark:border-white/10 shadow-xs">
            {sentSuccess ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h5 className="text-lg font-bold text-stone-900 dark:text-white">
                  {mode === 'subscription'
                    ? language === 'ar'
                      ? 'تم تسجيل طلب الاشتراك التجاري بنجاح'
                      : 'Subscription Request Submitted'
                    : language === 'ar'
                    ? 'تم إرسال طلب الإعلان للمراجعة بنجاح'
                    : 'Ad Request Submitted for Review'}
                </h5>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                  {language === 'ar'
                    ? 'بيانات التواصل محفوظة بشكل خاص ولا تُعرض للعامة. ستراجع الإدارة الطلب وتفعيله.'
                    : 'Your details are stored privately. Admin review is required before activation.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {!user && (
                  <div className="p-3.5 rounded-xl bg-[#0B1D3A] text-white flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                    <span>
                      {language === 'ar'
                        ? 'سجل الدخول بحسابك لربط الطلب بحساب منشأتك'
                        : 'Sign in with Google to submit your business request'}
                    </span>
                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      className="px-4 py-2 min-h-[40px] rounded-lg bg-[#C8102E] hover:bg-[#A50D25] text-xs font-bold shrink-0 transition-colors"
                    >
                      Google Sign-In
                    </button>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {mode === 'subscription' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(['starter', 'growth', 'enterprise'] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setPlanTier(tier)}
                          className={`p-3.5 min-h-[72px] rounded-xl border text-start transition-colors ${
                            planTier === tier
                              ? 'border-[#D4AF37] bg-[#0B1D3A] text-white'
                              : 'border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0B1D3A]/60 text-stone-900 dark:text-slate-100'
                          }`}
                        >
                          <div className="font-bold text-sm uppercase">{tier}</div>
                          <div className="text-xs opacity-85 mt-1 leading-snug">
                            {tier === 'starter'
                              ? language === 'ar'
                                ? 'إدراج موثق بالدليل'
                                : 'Verified Directory Profile'
                              : tier === 'growth'
                              ? language === 'ar'
                                ? 'إدراج مميز + صفحة أعمال موثقة'
                                : 'Featured + Verified Social Page'
                              : language === 'ar'
                              ? 'رعاية شاملة + أولوية الشريط المباشر'
                              : 'Full Sponsor + Ticker Priority'}
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'اسم الشركة أو العلامة *' : 'Business Name *'}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'دورة الفوترة' : 'Billing Cycle'}
                        </label>
                        <select
                          value={billingCycle}
                          onChange={(e) => setBillingCycle(e.target.value as 'monthly' | 'annual')}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        >
                          <option value="monthly">{language === 'ar' ? 'شهري' : 'Monthly'}</option>
                          <option value="annual">{language === 'ar' ? 'سنوي' : 'Annual'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'قيمة الاتفاق (د.ب)' : 'Agreed Budget (BHD)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="1"
                          dir="ltr"
                          value={amountBhd}
                          onChange={(e) => setAmountBhd(e.target.value)}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'اسم الشركة أو العلامة *' : 'Business / Brand Name *'}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'اسم المسؤول (محفوظ بخصوصية) *' : 'Contact Name (Private) *'}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={100}
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'عنوان الإعلان بالعربية *' : 'Arabic Headline *'}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={160}
                          value={titleAr}
                          onChange={(e) => setTitleAr(e.target.value)}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'عنوان الإعلان بالإنجليزية *' : 'English Headline *'}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={160}
                          value={titleEn}
                          onChange={(e) => setTitleEn(e.target.value)}
                          dir="ltr"
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'ملخص الإعلان بالعربية *' : 'Arabic Ad Details *'}
                        </label>
                        <textarea
                          rows={2}
                          required
                          minLength={5}
                          maxLength={600}
                          value={summaryAr}
                          onChange={(e) => setSummaryAr(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'ملخص الإعلان بالإنجليزية *' : 'English Ad Details *'}
                        </label>
                        <textarea
                          rows={2}
                          required
                          minLength={5}
                          maxLength={600}
                          value={summaryEn}
                          onChange={(e) => setSummaryEn(e.target.value)}
                          dir="ltr"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'الهاتف / واتساب *' : 'Phone / WhatsApp *'}
                        </label>
                        <input
                          type="tel"
                          required
                          minLength={5}
                          maxLength={40}
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          dir="ltr"
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'البريد الإلكتروني *' : 'Email *'}
                        </label>
                        <input
                          type="email"
                          required
                          maxLength={160}
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          dir="ltr"
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'الرابط المستهدف (HTTPS)' : 'Target URL (HTTPS)'}
                        </label>
                        <input
                          type="url"
                          maxLength={500}
                          value={targetUrl}
                          onChange={(e) => setTargetUrl(e.target.value)}
                          dir="ltr"
                          placeholder="https://..."
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'القسم المرتبط' : 'Linked Section'}
                        </label>
                        <select
                          value={targetSection}
                          onChange={(e) => setTargetSection(e.target.value)}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        >
                          <option value="directory">{language === 'ar' ? 'الدليل التجاري' : 'Business Directory'}</option>
                          <option value="hotels">{language === 'ar' ? 'الفنادق' : 'Hotels'}</option>
                          <option value="restaurants">{language === 'ar' ? 'المطاعم' : 'Restaurants'}</option>
                          <option value="events">{language === 'ar' ? 'الفعاليات' : 'Events'}</option>
                          <option value="investment">{language === 'ar' ? 'الاستثمار' : 'Investment'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'ملاحظات إضافية' : 'Campaign Notes'}
                        </label>
                        <input
                          type="text"
                          maxLength={600}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A] text-sm"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-6 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-white bg-[#C8102E] hover:bg-[#A50D25] disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submitting
                        ? '...'
                        : mode === 'subscription'
                        ? language === 'ar'
                          ? 'إرسال طلب الاشتراك'
                          : 'Submit Subscription Request'
                        : language === 'ar'
                        ? 'إرسال طلب الإعلان للمراجعة'
                        : 'Submit Ad Request'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
