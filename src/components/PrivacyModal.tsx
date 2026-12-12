import React from 'react';
import { X, ShieldCheck, Lock, Eye, Database } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-2xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-auto flex flex-col max-h-[90dvh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-stone-50 dark:bg-[#091730] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold font-display text-stone-900 dark:text-white truncate">
                {language === 'ar' ? 'سياسة الخصوصية وحماية البيانات' : 'Privacy Policy & Data Protection'}
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400 truncate">
                {language === 'ar' ? 'منصة اكتشف البحرين · آخر تحديث: 2026' : 'Discover Bahrain · Last Updated: 2026'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'ar' ? 'إغلاق' : 'Close'}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-stone-700 dark:text-slate-300 leading-relaxed font-sans flex-1">
          
          <section className="space-y-1.5">
            <h4 className="font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
              <span>{language === 'ar' ? '1. التزامنا التام بالخصوصية' : '1. Our Privacy Commitment'}</span>
            </h4>
            <p>
              {language === 'ar'
                ? 'نحن نولي خصوصية زوار منصة "اكتشف البحرين" أقصى درجات الاهتمام والشفافية. هذا الموقع مصمم كمنصة ثقافية وسياحية رقمية لا تقوم بجمع أي بيانات شخصية حساسة أو بيعها لأي أطراف ثالثة على الإطلاق.'
                : 'We prioritize user privacy with utmost transparency. Discover Bahrain is an educational and tourism resource that collects no sensitive personal data nor sells any info to third parties.'}
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
              <span>{language === 'ar' ? '2. التخزين المحلي (Local Storage)' : '2. Local Storage Usage'}</span>
            </h4>
            <p>
              {language === 'ar'
                ? 'يستخدم الموقع ميزة التخزين المحلي في متصفحك (Local Storage) حصرياً لحفظ قائمة "مفضلتي" وتفضيلات اللغة، وتبقى هذه البيانات محفوظة على جهازك الشخصي ولا يتم نقلها أو مشاركتها مع أي خوادم خارجية.'
                : 'The application uses browser Local Storage strictly to remember your "My Favorites" bookmarks and language preferences directly on your device without transmitting data externally.'}
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
              <span>{language === 'ar' ? '3. ملفات تعريف الارتباط والتحليلات' : '3. Cookies & Analytics'}</span>
            </h4>
            <p>
              {language === 'ar'
                ? 'لا نستخدم أي ملفات تعريف ارتباط تتبعية مزعجة أو برمجيات إعلانية متطفلة. التحسينات التقنية تقتصر على مراقبة أداء سرعة التصفح لضمان تجربة مستخدم سلسة وفورية وفق معايير Core Web Vitals.'
                : 'We do not deploy invasive tracking cookies or aggressive ad software. Performance metrics serve solely to maintain swift page rendering.'}
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-stone-900 dark:text-white">
              {language === 'ar' ? '4. الروابط الخارجية' : '4. External Links'}
            </h4>
            <p>
              {language === 'ar'
                ? 'يحتوي الموقع على روابط لمواقع رسمية موثوقة (مثل هيئة البحرين للثقافة والآثار وهيئة البحرين للسياحة والمعارض ومنظمة اليونسكو). نحن غير مسؤولين عن ممارسات الخصوصية الخاصة بالمواقع الخارجية.'
                : 'Our website references verified external portals (e.g. BACA, BTEA, UNESCO). We are not responsible for third-party privacy policies.'}
            </p>
          </section>

        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 text-xs sm:text-sm font-bold text-white bg-stone-900 dark:bg-[#C8102E] hover:bg-black dark:hover:bg-[#A50D25] rounded-xl transition-colors"
          >
            {language === 'ar' ? 'إغلاق' : 'Close'}
          </button>
        </div>

      </div>
    </div>
  );
};
