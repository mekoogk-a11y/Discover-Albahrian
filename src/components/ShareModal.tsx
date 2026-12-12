import React, { useState } from 'react';
import { X, Check, Copy, Share2, Send } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  url?: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  url
}) => {
  const { language, t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
  const shareText = `${title}\n«${description.slice(0, 120)}...»\n\n🇧🇭 اكتشف البحرين - منصة الثقافة والسياحة:`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n${currentUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: description,
          url: currentUrl
        });
        onClose();
      } catch {
        // User dismissed or failed
      }
    }
  };

  const whatsappHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}\n${currentUrl}`)}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(shareText)}`;
  const twitterHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(currentUrl)}`;

  const hasNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-md bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden max-h-[92dvh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-[#FDF2F4] dark:bg-[#C8102E]/20 text-[#C8102E] dark:text-[#FF8A9D] shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <h3 className="text-lg font-bold font-display text-stone-900 dark:text-white truncate">
              {t('share')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Share Preview Card */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#091730] border border-stone-200/90 dark:border-slate-700 shadow-2xs space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D] uppercase">
              <span>🇧🇭 {t('appTitle')}</span>
              <span className="text-stone-300 dark:text-slate-600">·</span>
              <span className="text-stone-500 dark:text-slate-400 font-normal">
                {language === 'ar' ? 'بطاقة مشاركة' : 'Share Card'}
              </span>
            </div>
            <h4 className="text-base font-bold font-display text-stone-900 dark:text-white leading-snug">
              {title}
            </h4>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
              {description}
            </p>
          </div>

          {/* Social Platforms Action Links */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {/* WhatsApp */}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[68px] flex flex-col items-center justify-center p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 transition-colors border border-emerald-200/80 dark:border-emerald-800/70"
            >
              <span className="text-xl mb-1" aria-hidden="true">💬</span>
              <span className="text-xs font-semibold">WhatsApp</span>
            </a>

            {/* Telegram */}
            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[68px] flex flex-col items-center justify-center p-3 rounded-2xl bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 transition-colors border border-sky-200/80 dark:border-sky-800/70"
            >
              <Send className="w-5 h-5 mb-1 text-sky-600 dark:text-sky-400" />
              <span className="text-xs font-semibold">Telegram</span>
            </a>

            {/* X / Twitter */}
            <a
              href={twitterHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[68px] flex flex-col items-center justify-center p-3 rounded-2xl bg-stone-100 dark:bg-[#091730] hover:bg-stone-200 dark:hover:bg-[#10264C] text-stone-900 dark:text-slate-100 transition-colors border border-stone-300/80 dark:border-slate-700"
            >
              <span className="text-xl mb-1 font-bold">𝕏</span>
              <span className="text-xs font-semibold">X (Twitter)</span>
            </a>
          </div>

          {/* Native Web Share API */}
          {hasNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-stone-900 dark:bg-[#C8102E] hover:bg-black dark:hover:bg-[#A50D25] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>{language === 'ar' ? 'مشاركة عبر تطبيقات الهاتف' : 'Share via Device Apps'}</span>
            </button>
          )}

          {/* Copy Link Input Box */}
          <div className="pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-2 bg-stone-100 dark:bg-[#091730] rounded-xl border border-stone-200 dark:border-slate-700">
              <input
                type="text"
                readOnly
                value={currentUrl}
                dir="ltr"
                className="w-full min-h-[36px] bg-transparent text-xs sm:text-sm text-stone-700 dark:text-slate-200 outline-none px-2 truncate"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[40px] flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white dark:bg-[#10264C] hover:bg-stone-50 dark:hover:bg-[#163466] border border-stone-300 dark:border-slate-600 text-xs font-semibold text-stone-800 dark:text-white shrink-0 shadow-2xs transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t('copied') : t('copyLink')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 dark:bg-[#091730] border-t border-stone-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 hover:text-stone-900 dark:hover:text-white rounded-xl hover:bg-stone-200/70 dark:hover:bg-slate-800 transition-colors"
          >
            {t('close')}
          </button>
        </div>

      </div>
    </div>
  );
};
