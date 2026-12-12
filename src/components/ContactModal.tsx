import React, { useState } from 'react';
import { X, Mail, Phone, MapPin, Send, CheckCircle, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  const { language, t } = useLanguage();
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  if (!isOpen) return null;

  const whatsappDisplay = '+24919980435';
  const whatsappClean = '24919980435';
  const whatsappUrl = `https://wa.me/${whatsappClean}?text=${encodeURIComponent(
    language === 'ar' ? 'السلام عليكم، تواصل بخصوص منصة اكتشف البحرين' : 'Hello, contact regarding Discover Bahrain'
  )}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setName('');
      setEmail('');
      setMessage('');
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-[#0B1D3A] rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-700 overflow-hidden my-auto flex flex-col max-h-[92dvh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-stone-50 dark:bg-[#091730] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-[#FDF2F4] dark:bg-[#C8102E]/20 text-[#C8102E] dark:text-[#FF8A9D] shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold font-display text-stone-900 dark:text-white truncate">
                {language === 'ar' ? 'تواصل معنا' : 'Contact Us'}
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400 truncate">
                {language === 'ar' ? 'اكتشف البحرين · نسعد باستفساراتكم وملاحظاتكم' : 'Discover Bahrain · We welcome your feedback'}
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

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* Quick Contact Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[56px] p-3 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 flex items-center gap-3 transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                💬
              </div>
              <div className="min-w-0">
                <span className="font-bold block">{language === 'ar' ? 'واتساب مباشر' : 'WhatsApp'}</span>
                <span dir="ltr" className="font-mono text-xs">{whatsappDisplay}</span>
              </div>
            </a>

            <div className="min-h-[56px] p-3 bg-stone-50 dark:bg-[#091730] text-stone-800 dark:text-slate-100 rounded-2xl border border-stone-200 dark:border-slate-700 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#C8102E] text-white flex items-center justify-center shrink-0">
                📍
              </div>
              <div className="min-w-0">
                <span className="font-bold block">{language === 'ar' ? 'الجهة المبادرة' : 'Project Focus'}</span>
                <span className="text-stone-600 dark:text-slate-300 text-xs">{language === 'ar' ? 'مملكة البحرين' : 'Kingdom of Bahrain'}</span>
              </div>
            </div>
          </div>

          {/* Form */}
          {submitted ? (
            <div className="p-6 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 rounded-2xl border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
              <CheckCircle className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h4 className="font-bold text-base">{language === 'ar' ? 'شكراً لتواصلكم!' : 'Thank you for reaching out!'}</h4>
              <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
                {language === 'ar' ? 'تم استلام رسالتكم بنجاح وسنقوم بالرد عليكم في أقرب وقت.' : 'Your message has been received successfully.'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 mb-1.5">
                  {language === 'ar' ? 'الاسم الكريم' : 'Your Name'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={language === 'ar' ? 'أدخل اسمك' : 'Enter your name'}
                  className="w-full min-h-[44px] text-sm p-3 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#C8102E] dark:focus:border-[#FF8A9D]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 mb-1.5">
                  {language === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@domain.com"
                  className="w-full min-h-[44px] text-sm p-3 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#C8102E] dark:focus:border-[#FF8A9D]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 mb-1.5">
                  {language === 'ar' ? 'الرسالة أو الاستفسار' : 'Message'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={language === 'ar' ? 'اكتب استفسارك أو اقتراحك هنا...' : 'Write your inquiry here...'}
                  className="w-full text-sm p-3 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#C8102E] dark:focus:border-[#FF8A9D] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] py-3 bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{language === 'ar' ? 'إرسال الرسالة' : 'Send Message'}</span>
              </button>
            </form>
          )}

          <div className="pt-3 border-t border-stone-100 dark:border-slate-800 text-center text-xs text-stone-500 dark:text-slate-400">
            <span>{language === 'ar' ? 'تصميم كمال جعفر زكريا · واتساب: +24919980435' : 'Designed by Kamal Jaafar Zakaria · WhatsApp: +24919980435'}</span>
          </div>
        </div>

      </div>
    </div>
  );
};
