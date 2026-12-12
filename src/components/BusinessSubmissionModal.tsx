import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService } from '../services/firestoreService';
import { CommercialDirectoryCategory } from '../types';
import {
  X,
  Building2,
  Hotel,
  UtensilsCrossed,
  Compass,
  Car,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface BusinessSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: CommercialDirectoryCategory;
  onSubmitted?: () => void;
}

export const BusinessSubmissionModal: React.FC<BusinessSubmissionModalProps> = ({
  isOpen,
  onClose,
  initialCategory = 'hotel',
  onSubmitted
}) => {
  const { language } = useLanguage();
  const { user, signInWithGoogle } = useAuth();

  const [category, setCategory] = useState<CommercialDirectoryCategory>(initialCategory);
  const [businessName, setBusinessName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Manama');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [description, setDescription] = useState('');
  const [services, setServices] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  if (!isOpen) return null;

  const categories: {
    id: CommercialDirectoryCategory;
    labelAr: string;
    labelEn: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'hotel', labelAr: 'فندق / منتجع', labelEn: 'Hotel', icon: <Hotel className="w-4 h-4" /> },
    { id: 'restaurant', labelAr: 'مطعم / مقهى', labelEn: 'Restaurant', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'tourism_company', labelAr: 'شركة سياحة', labelEn: 'Tourism Co.', icon: <Compass className="w-4 h-4" /> },
    { id: 'car_rental', labelAr: 'تأجير سيارات', labelEn: 'Car Rental', icon: <Car className="w-4 h-4" /> },
    { id: 'mall', labelAr: 'مركز تجاري', labelEn: 'Mall', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'tourist_service', labelAr: 'خدمات سياحية', labelEn: 'Tourist Service', icon: <Sparkles className="w-4 h-4" /> }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!user) {
      setErrorMessage(
        language === 'ar'
          ? 'يرجى تسجيل الدخول أولاً لإرسال طلب المنشأة للمراجعة الإدارية.'
          : 'Please sign in first to submit your business application for admin review.'
      );
      return;
    }

    if (
      businessName.trim().length < 2 ||
      contactPerson.trim().length < 2 ||
      phone.trim().length < 5 ||
      email.trim().length < 3 ||
      description.trim().length < 10
    ) {
      setErrorMessage(
        language === 'ar'
          ? 'يرجى استيفاء جميع الحقول الأساسية بشكل صحيح (الوصف 10 أحرف على الأقل).'
          : 'Please complete all required fields properly (description at least 10 characters).'
      );
      return;
    }

    if (!agreedTerms) {
      setErrorMessage(
        language === 'ar'
          ? 'يرجى الإقرار بصحة البيانات والموافقة على مراجعة الإدارة.'
          : 'Please confirm data accuracy before submitting.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await firestoreService.submitDirectoryApplication({
        category,
        businessName,
        contactPerson,
        phone,
        whatsapp: whatsapp || phone,
        email,
        city,
        area,
        address,
        websiteUrl,
        instagramUrl,
        description,
        services,
        workingHours,
        imageUrl,
        agreedTerms: true
      });
      setSubmittedSuccess(true);
      if (onSubmitted) onSubmitted();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setSubmittedSuccess(false);
    setErrorMessage('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 dark:bg-black/80 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-auto flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-6 border-b border-stone-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-stone-50/80 dark:bg-[#091730] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8102E] dark:text-[#FF8A9D]">
              <Building2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{language === 'ar' ? 'بوابة الدليل التجاري المعتمد' : 'Verified Business Directory Portal'}</span>
            </div>
            <h3 className="text-lg sm:text-2xl font-bold font-display text-stone-900 dark:text-white mt-1 leading-snug">
              {language === 'ar' ? 'تقديم طلب إضافة منشأة للدليل' : 'Submit Business for Admin Approval'}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label={language === 'ar' ? 'إغلاق' : 'Close'}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-white dark:bg-[#0B1D3A] text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white border border-stone-200 dark:border-slate-700 shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-8 overflow-y-auto flex-1">
          {submittedSuccess ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl sm:text-2xl font-bold font-display text-stone-900 dark:text-white">
                {language === 'ar' ? 'تم حفظ طلبك بانتظار موافقة الإدارة' : 'Application Saved — Pending Admin Review'}
              </h4>
              <p className="text-stone-600 dark:text-slate-300 max-w-md mx-auto text-sm leading-relaxed">
                {language === 'ar'
                  ? 'لا يتم نشر أي منشأة تلقائياً. سيراجع فريق الإدارة طلبك والتحقق من صحته قبل نشره في الدليل العام.'
                  : 'All business listings wait for administrative verification before public listing.'}
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="min-h-[44px] px-6 py-2.5 rounded-xl font-bold text-sm text-white bg-[#C8102E] hover:bg-[#A50D25] transition-colors"
              >
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {!user && (
                <div className="p-4 rounded-2xl bg-stone-900 dark:bg-[#091730] border border-transparent dark:border-slate-700 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs sm:text-sm leading-relaxed">
                    {language === 'ar'
                      ? 'يتطلب إرسال الطلب توثيق الحساب لضمان موثوقية بيانات المنشآت.'
                      : 'Sign in with Google to verify your submission ownership.'}
                  </span>
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-xs sm:text-sm font-bold shrink-0 transition-colors"
                  >
                    {language === 'ar' ? 'دخول سريع عبر Google' : 'Sign In with Google'}
                  </button>
                </div>
              )}

              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div>
                <label className="text-xs sm:text-sm font-bold text-stone-800 dark:text-slate-100 block mb-2">
                  {language === 'ar' ? 'تصنيف المنشأة *' : 'Business Category *'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setCategory(cat.id)}
                      className={`min-h-[44px] flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-colors ${
                        category === cat.id
                          ? 'bg-[#C8102E] text-white border-[#C8102E]'
                          : 'bg-stone-50 dark:bg-[#091730] border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-[#10264C]'
                      }`}
                    >
                      {cat.icon}
                      <span>{language === 'ar' ? cat.labelAr : cat.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                    {language === 'ar' ? 'اسم المنشأة *' : 'Business Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                    {language === 'ar' ? 'اسم المسؤول *' : 'Contact Person *'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                    {language === 'ar' ? 'الهاتف *' : 'Phone *'}
                  </label>
                  <input
                    type="tel"
                    required
                    minLength={5}
                    maxLength={40}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                    {language === 'ar' ? 'واتساب' : 'WhatsApp'}
                  </label>
                  <input
                    type="tel"
                    maxLength={40}
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                    {language === 'ar' ? 'البريد الرسمي *' : 'Official Email *'}
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                    {language === 'ar' ? 'المدينة *' : 'City *'}
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 text-sm bg-white dark:bg-[#091730] text-stone-900 dark:text-white"
                  >
                    <option value="Manama">المنامة (Manama)</option>
                    <option value="Muharraq">المحرق (Muharraq)</option>
                    <option value="Riffa">الرفاع (Riffa)</option>
                    <option value="Aali">عالي (Aali)</option>
                    <option value="Sitra">سترة (Sitra)</option>
                    <option value="Zallaq">الزلاق (Zallaq)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                    {language === 'ar' ? 'المنطقة' : 'Area'}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                    {language === 'ar' ? 'ساعات العمل' : 'Hours'}
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">
                  {language === 'ar' ? 'وصف المنشأة والخدمات (10 أحرف فأكثر) *' : 'Description (min 10 chars) *'}
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={1200}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">Website</label>
                  <input
                    type="url"
                    maxLength={400}
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">Instagram</label>
                  <input
                    type="url"
                    maxLength={400}
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-slate-200 block mb-1">Image URL</label>
                  <input
                    type="url"
                    maxLength={500}
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 cursor-pointer text-xs sm:text-sm text-stone-800 dark:text-amber-100 leading-relaxed">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded accent-[#C8102E]"
                />
                <span>
                  {language === 'ar'
                    ? 'أقر بصحة البيانات المقدمة وأعلم أن المنشأة ستظل قيد انتظار موافقة الإدارة قبل النشر.'
                    : 'I certify all business info is accurate and understand it awaits admin approval before publication.'}
                </span>
              </label>

              <div className="flex flex-wrap justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 transition-colors"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#C8102E] hover:bg-[#A50D25] text-white disabled:opacity-50 transition-colors"
                >
                  {submitting
                    ? '...'
                    : language === 'ar'
                      ? 'إرسال للمراجعة الإدارية'
                      : 'Submit for Review'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
