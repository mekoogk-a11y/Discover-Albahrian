import React from 'react';
import { X, Heart, Shield, Award, Phone, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  const { language, t } = useLanguage();

  if (!isOpen) return null;

  const whatsappNumber = '00249919980435';
  const whatsappClean = '249919980435';
  const whatsappMessage = encodeURIComponent('السلام عليكم، تواصل بخصوص منصة اكتشف البحرين 🇧🇭');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-2xl bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-auto flex flex-col max-h-[92dvh]">
        
        {/* Top Header */}
        <div className="p-4 sm:p-6 border-b border-stone-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-stone-50/70 dark:bg-[#091730] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-2xl shrink-0" aria-hidden="true">🇧🇭</span>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold font-display text-stone-900 dark:text-white truncate">
                {t('about')}
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400 font-medium truncate">
                {t('appTitle')} · «{t('appSubtitle')}»
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-7 space-y-6 overflow-y-auto flex-1">
          
          {/* Mission & Purpose */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase tracking-wider">
              {language === 'ar' ? 'فلسفة ورؤية المشروع' : 'Project Vision & Essence'}
            </h4>
            <blockquote className="text-base sm:text-lg text-stone-800 dark:text-slate-100 leading-relaxed font-sans font-medium p-4 bg-stone-50 dark:bg-[#091730] rounded-2xl border-s-4 border-[#C8102E]">
              «اكتشف البحرين هو مشروع رقمي ثقافي يهدف إلى تقديم تاريخ مملكة البحرين ومدنها ومعالمها وتراثها بطريقة حديثة وتفاعلية.»
            </blockquote>
          </div>

          {/* Independence Disclaimer */}
          <div className="p-4 rounded-2xl bg-stone-100 dark:bg-[#091730] border border-transparent dark:border-slate-700 text-sm text-stone-700 dark:text-slate-300 flex items-start gap-3">
            <Shield className="w-4 h-4 text-stone-500 dark:text-slate-400 shrink-0 mt-1" />
            <p className="leading-relaxed">
              «هذا التطبيق مشروع ثقافي رقمي مستقل، وليس موقعًا حكوميًا رسميًا.»
            </p>
          </div>

          {/* Royal Dedication Card */}
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#FDF2F4] via-white to-[#FDF2F4] dark:from-[#1A0D16] dark:via-[#0D1E3A] dark:to-[#13182E] border border-[#F9D2D8] dark:border-[#C8102E]/40 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 text-[#C8102E] dark:text-[#FF8A9D] text-xs font-bold uppercase tracking-wider">
              <Heart className="w-4 h-4 fill-current shrink-0" />
              <span>🇧🇭 {t('dedicationTitle')}</span>
            </div>

            <p className="text-base sm:text-lg font-serif italic text-stone-900 dark:text-slate-100 leading-relaxed">
              «{t('dedicationText')}»
            </p>

            <div className="pt-4 border-t border-[#F9D2D8]/80 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wider block">
                  {language === 'ar' ? 'تصميم وهندسة المنصة' : 'Platform Architecture & Design'}
                </span>
                <span className="text-sm font-bold text-stone-900 dark:text-white font-display">
                  {t('designerCredit')}
                </span>
              </div>

              <a
                href={`https://wa.me/${whatsappClean}?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#091730] border border-stone-300 dark:border-slate-600 text-xs sm:text-sm font-semibold text-stone-800 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors shadow-2xs"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span dir="ltr">{whatsappNumber}</span>
              </a>
            </div>
          </div>

          {/* Sources and Verifications */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-stone-500 dark:text-slate-400 uppercase tracking-wider">
              {language === 'ar' ? 'الجهات والمراجع الأكاديمية والرسمية' : 'Verified Academic References'}
            </h4>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
              {language === 'ar'
                ? 'استند المحتوى العلمي والتاريخي إلى منشورات هيئة البحرين للثقافة والآثار (BACA)، ومركز التراث العالمي لليونسكو (UNESCO)، ومتحف البحرين الوطني، ومركز عيسى الثقافي للوثائق التاريخية.'
                : 'Content is strictly referenced from BACA, UNESCO World Heritage Centre, Bahrain National Museum, and the Isa Cultural Centre.'}
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2.5 text-xs sm:text-sm font-bold text-white bg-stone-900 dark:bg-[#C8102E] hover:bg-black dark:hover:bg-[#A50D25] rounded-xl transition-colors"
          >
            {t('close')}
          </button>
        </div>

      </div>
    </div>
  );
};
