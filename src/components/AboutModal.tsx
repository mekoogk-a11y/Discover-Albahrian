import React from 'react';
import { X, Heart, Shield, Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { BahrainRoyalCrest, KhaleejiDivider } from './KhaleejiOrnament';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  const { language, t } = useLanguage();

  if (!isOpen) return null;

  const whatsappNumber = '00249919980435';
  const whatsappClean = '249919980435';
  const whatsappMessage = encodeURIComponent('السلام عليكم، تواصل بخصوص منصة اكتشف البحرين');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061124]/80 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-2xl bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl shadow-2xl border border-[#C59B27]/45 overflow-hidden my-auto flex flex-col max-h-[92dvh]">

        {/* Top Header */}
        <div className="p-4 sm:p-6 border-b border-[#E5DEC9] dark:border-[#C59B27]/20 flex items-center justify-between gap-3 bg-[#F4EFE4] dark:bg-[#061124] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BahrainRoyalCrest size="sm" />
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] truncate">
                {t('about')}
              </h3>
              <p className="text-xs text-[#5A677D] dark:text-[#E6C567] font-medium truncate">
                {t('appTitle')} · «{t('appSubtitle')}»
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full text-[#3D4B63] dark:text-[#E2E8F0] hover:bg-[#E5DEC9]/60 dark:hover:bg-[#10264C] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-7 space-y-6 overflow-y-auto flex-1">

          {/* Mission & Purpose */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-[#9E7B16] dark:text-[#E6C567] uppercase tracking-wider">
              {language === 'ar' ? 'فلسفة ورؤية المشروع' : 'Project Vision & Essence'}
            </h4>
            <blockquote className="text-base sm:text-lg text-[#0B1D3A] dark:text-[#F5F1E8] leading-relaxed font-royal-serif font-medium p-5 bg-[#F4EFE4] dark:bg-[#061124] rounded-2xl border border-[#C59B27]/35 shadow-2xs relative overflow-hidden">
              <span className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#C8102E] via-[#E6C567] to-[#C8102E]" aria-hidden="true" />
              «اكتشف البحرين هو مشروع رقمي ثقافي يهدف إلى تقديم تاريخ مملكة البحرين ومدنها ومعالمها وتراثها بطريقة حديثة وتفاعلية.»
            </blockquote>
          </div>

          {/* Independence Disclaimer */}
          <div className="p-4 rounded-2xl bg-[#F4EFE4] dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/20 text-sm text-[#3D4B63] dark:text-[#CBD5E1] flex items-start gap-3">
            <Shield className="w-4 h-4 text-[#C59B27] dark:text-[#E6C567] shrink-0 mt-1" />
            <p className="leading-relaxed">
              «هذا التطبيق مشروع ثقافي رقمي مستقل، وليس موقعًا حكوميًا رسميًا.»
            </p>
          </div>

          {/* Royal Dedication Card */}
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0B1D3A] via-[#0E2448] to-[#061124] text-[#F5F1E8] border border-[#C59B27]/45 space-y-4 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#E6C567] to-transparent" aria-hidden="true" />
            <div className="flex items-center gap-2.5 text-[#E6C567] text-xs font-bold uppercase tracking-wider">
              <Heart className="w-4 h-4 text-[#C8102E] fill-[#C8102E] shrink-0" />
              <span>{t('dedicationTitle')}</span>
            </div>

            <p className="text-base sm:text-xl font-royal-serif italic text-[#F5F1E8] leading-relaxed">
              «{t('dedicationText')}»
            </p>

            <KhaleejiDivider align="start" className="my-2" />

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-[#E6C567]/85 uppercase tracking-wider block">
                  {language === 'ar' ? 'تصميم وهندسة المنصة' : 'Platform Architecture & Design'}
                </span>
                <span className="text-sm font-bold text-white font-display">
                  {t('designerCredit')}
                </span>
              </div>

              <a
                href={`https://wa.me/${whatsappClean}?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-[#E6C567]/35 text-xs sm:text-sm font-semibold text-[#F5F1E8] transition-colors shadow-2xs"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span dir="ltr" className="tabular-nums">{whatsappNumber}</span>
              </a>
            </div>
          </div>

          {/* Sources and Verifications */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-[#9E7B16] dark:text-[#E6C567] uppercase tracking-wider">
              {language === 'ar' ? 'الجهات والمراجع الأكاديمية والرسمية' : 'Verified Academic References'}
            </h4>
            <p className="text-xs sm:text-sm text-[#3D4B63] dark:text-[#CBD5E1] leading-relaxed">
              {language === 'ar'
                ? 'استند المحتوى العلمي والتاريخي إلى منشورات هيئة البحرين للثقافة والآثار (BACA)، ومركز التراث العالمي لليونسكو (UNESCO)، ومتحف البحرين الوطني، ومركز عيسى الثقافي للوثائق التاريخية.'
                : 'Content is strictly referenced from BACA, UNESCO World Heritage Centre, Bahrain National Museum, and the Isa Cultural Centre.'}
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-[#F4EFE4] dark:bg-[#061124] border-t border-[#E5DEC9] dark:border-[#C59B27]/20 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#0B1D3A] dark:bg-[#C8102E] hover:opacity-90 rounded-xl transition-opacity"
          >
            {t('close')}
          </button>
        </div>

      </div>
    </div>
  );
};
