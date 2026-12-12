import React, { useState } from 'react';
import { Download, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { t, language } = useLanguage();

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#C8102E] dark:text-[#FF8A9D] bg-[#FDF2F4] dark:bg-[#C8102E]/20 border border-[#F9D2D8] dark:border-[#C8102E]/40 rounded-lg hover:bg-[#F9D2D8] dark:hover:bg-[#C8102E]/30 transition-colors whitespace-nowrap"
        title={t('installApp')}
      >
        <Download className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#FF8A9D]" />
        <span>{t('installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-slate-200 bg-white dark:bg-[#091730] border border-stone-200 dark:border-slate-700 rounded-lg hover:bg-stone-50 dark:hover:bg-[#10264C] transition-colors whitespace-nowrap"
          title={t('installApp')}
        >
          <Smartphone className="w-3.5 h-3.5 text-stone-600 dark:text-slate-300" />
          <span>{language === 'ar' ? 'تثبيت على iPhone' : 'Install on iOS'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-3 sm:p-4 animate-fade-in">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0B1D3A] p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-slate-800">
                <h3 className="text-base font-bold text-stone-900 dark:text-white font-display">
                  {language === 'ar' ? 'تثبيت التطبيق على الآيفون' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t('close')}
                  className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
                <div className="flex items-start gap-3 p-3 bg-stone-50 dark:bg-[#091730] rounded-xl border border-stone-100 dark:border-slate-800">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#C8102E] text-white text-xs font-bold shrink-0">1</span>
                  <p>
                    {language === 'ar'
                      ? 'اضغط على زر المشاركة (Share) في شريط أدوات سفاري.'
                      : 'Tap the Share button in Safari toolbar.'}
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-stone-50 dark:bg-[#091730] rounded-xl border border-stone-100 dark:border-slate-800">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#C8102E] text-white text-xs font-bold shrink-0">2</span>
                  <p>
                    {language === 'ar'
                      ? 'مرر لأسفل واضغط على "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).'
                      : 'Scroll down and select "Add to Home Screen".'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] py-2.5 text-sm font-medium text-white bg-[#C8102E] hover:bg-[#A50D25] rounded-xl transition-colors"
              >
                {t('close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
