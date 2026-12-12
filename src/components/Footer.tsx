import React from 'react';
import { Phone, Heart, ExternalLink, ShieldCheck, Info, Megaphone, Bot } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface FooterProps {
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  onNavigate: (sectionId: string) => void;
  onOpenArticle?: () => void;
  onOpenAdvertise?: () => void;
  onOpenAssistant?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenAbout,
  onOpenAdmin,
  onNavigate,
  onOpenArticle,
  onOpenAdvertise,
  onOpenAssistant
}) => {
  const { language, t } = useLanguage();

  const whatsappNumber = '00249919980435';
  const whatsappClean = '249919980435';
  const whatsappMessage = encodeURIComponent(
    language === 'ar'
      ? 'السلام عليكم، تواصل بخصوص منصة اكتشف البحرين 🇧🇭'
      : 'Hello, inquiring regarding Discover Bahrain platform 🇧🇭'
  );

  return (
    <footer className="bg-gradient-to-b from-[#F9F6F0] via-[#F4EFE6] to-[#ECE5D8] dark:from-[#0B1D3A] dark:via-[#08162E] dark:to-[#050E1E] text-stone-800 dark:text-slate-200 pt-14 pb-24 sm:pt-16 sm:pb-14 border-t border-stone-300/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Tier: Brand & Royal Dedication */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 pb-12 border-b border-stone-300/80 dark:border-slate-800">
          
          {/* Brand Info */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl" aria-hidden="true">🇧🇭</span>
              <div>
                <h2 className="text-2xl font-black font-display tracking-tight text-[#0B1D3A] dark:text-white">
                  {t('appTitle')}
                </h2>
                <p className="text-sm font-bold text-[#C8102E] dark:text-[#E6C567] mt-0.5">
                  «{t('appSubtitle')}»
                </p>
              </div>
            </div>
            <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed max-w-md font-medium">
              {language === 'ar'
                ? 'منصة رقمية شاملة لمملكة البحرين تجمع السياحة والتراث، التواصل الاجتماعي، الأخبار الموثوقة، الأعمال، السوق، الوظائف، العقارات، والذكاء الاصطناعي.'
                : 'A global digital ecosystem for the Kingdom of Bahrain uniting tourism, heritage, social networking, verified news, business directory, marketplace, jobs, properties, and AI.'}
            </p>
          </div>

          {/* Elegant Dedication Card */}
          <div className="md:col-span-7 bg-white dark:bg-[#0F2447] rounded-2xl p-6 sm:p-7 border border-stone-200/90 dark:border-slate-700 shadow-md">
            <div className="flex items-center gap-2 text-[#C8102E] dark:text-[#E6C567] text-xs font-bold uppercase tracking-wider mb-2">
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>{t('dedicationTitle')}</span>
            </div>
            <blockquote className="text-base sm:text-lg font-serif italic text-stone-900 dark:text-stone-100 leading-relaxed font-semibold">
              «{t('dedicationText')}»
            </blockquote>
            
            <div className="mt-5 pt-4 border-t border-stone-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-stone-900 dark:text-white">
                  {t('designerCredit')}
                </p>
                <p className="text-xs text-stone-500 dark:text-slate-400 font-medium">
                  Founder · Discover Bahrain Digital Ecosystem
                </p>
              </div>

              {/* Direct WhatsApp Contact */}
              <a
                href={`https://wa.me/${whatsappClean}?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white transition-colors shadow-sm"
                title="تواصل عبر واتساب"
              >
                <Phone className="w-3.5 h-3.5 text-white" />
                <span dir="ltr">{whatsappNumber}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Quick Links & Institutional Sources */}
        <div className="py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm border-b border-stone-300/80 dark:border-slate-800">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[#0B1D3A] dark:text-[#E6C567] uppercase tracking-wider mb-3.5">
              {language === 'ar' ? 'أقسام المنصة' : 'Ecosystem'}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <button onClick={() => onNavigate('investment')} className="text-amber-800 dark:text-amber-300 hover:underline font-bold transition-colors text-start flex items-center gap-1">
                  <span>{language === 'ar' ? 'الاستثمار وفرص الأعمال' : 'Invest in Bahrain'}</span>
                </button>
              </li>
              {onOpenArticle && (
                <li>
                  <button onClick={onOpenArticle} className="text-blue-700 dark:text-sky-300 hover:underline font-bold transition-colors text-start">
                    {language === 'ar' ? 'دراسة التحول الرقمي والذكاء الاصطناعي' : 'Digital Transformation & AI Study'}
                  </button>
                </li>
              )}
              <li>
                <button onClick={() => onNavigate('news')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {language === 'ar' ? 'أخبار البحرين المباشرة' : 'Bahrain News'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('community')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {language === 'ar' ? 'مجتمع البحرين التفاعلي' : 'Bahrain Social'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('directory')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {language === 'ar' ? 'الدليل التجاري والشركات' : 'Bahrain Business'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('marketplace')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {language === 'ar' ? 'سوق البحرين' : 'Bahrain Marketplace'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('jobs')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {language === 'ar' ? 'وظائف البحرين' : 'Bahrain Jobs'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('properties')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {language === 'ar' ? 'عقارات البحرين' : 'Bahrain Properties'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('hotels')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {language === 'ar' ? 'الفنادق والمنتجعات' : 'Hotels & Resorts'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('events')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {language === 'ar' ? 'الفعاليات والمهرجانات' : 'Events & Festivals'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('landmarks')} className="text-stone-600 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium">
                  {t('landmarks')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[#0B1D3A] dark:text-[#E6C567] uppercase tracking-wider mb-3.5">
              {language === 'ar' ? 'الخدمات والتراث' : 'Services & Heritage'}
            </h3>
            <ul className="space-y-2.5">
              {onOpenAdvertise && (
                <li>
                  <button onClick={onOpenAdvertise} className="text-[#C8102E] dark:text-rose-400 hover:underline transition-colors flex items-center gap-1.5 font-bold text-start">
                    <Megaphone className="w-4 h-4 shrink-0" />
                    <span>{language === 'ar' ? 'أعلن معنا (Advertise With Us)' : 'Advertise With Us'}</span>
                  </button>
                </li>
              )}
              {onOpenAssistant && (
                <li>
                  <button onClick={onOpenAssistant} className="text-stone-800 dark:text-slate-100 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors flex items-center gap-1.5 font-bold text-start">
                    <Bot className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567] shrink-0" />
                    <span>{language === 'ar' ? 'المساعد السياحي الذكي' : 'AI Tourist Assistant'}</span>
                  </button>
                </li>
              )}
              <li>
                <button onClick={() => onNavigate('heritage')} className="text-stone-700 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium text-start">
                  {t('heritage')}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('guide')} className="text-stone-700 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium text-start">
                  {language === 'ar' ? 'دليل السفر والأسئلة' : 'Travel Guide & FAQ'}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('map')} className="text-stone-700 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors font-medium text-start">
                  {t('map')}
                </button>
              </li>
              <li>
                <button onClick={onOpenAbout} className="text-stone-700 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors flex items-center gap-1.5 font-medium text-start">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>{t('about')}</span>
                </button>
              </li>
              <li>
                <button onClick={onOpenAdmin} className="text-stone-700 dark:text-slate-300 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors flex items-center gap-1.5 font-medium text-start">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{t('adminDashboard')}</span>
                </button>
              </li>
            </ul>
          </div>

          <div className="sm:col-span-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#0B1D3A] dark:text-[#E6C567] uppercase tracking-wider mb-3.5">
              {language === 'ar' ? 'المصادر والجهات المرجعية الرسمية' : 'Official Verified References'}
            </h3>
            <div className="space-y-2.5 text-sm text-stone-700 dark:text-slate-300 font-medium">
              <a
                href="https://culture.gov.bh"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors"
              >
                <span>هيئة البحرين للثقافة والآثار (BACA)</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400 shrink-0" />
              </a>
              <a
                href="https://whc.unesco.org/en/statesparties/bh"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors"
              >
                <span>مواقع التراث العالمي لمملكة البحرين - اليونسكو (UNESCO)</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400 shrink-0" />
              </a>
              <a
                href="https://btea.bh"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors"
              >
                <span>هيئة البحرين للسياحة والمعارض (BTEA)</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400 shrink-0" />
              </a>
              <a
                href="https://www.bahrain.bh"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-blue-700 dark:hover:text-sky-300 transition-colors"
              >
                <span>البوابة الوطنية لمملكة البحرين (bahrain.bh)</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400 shrink-0" />
              </a>
              <a
                href="https://www.iga.gov.bh"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-blue-700 dark:hover:text-sky-300 transition-colors"
              >
                <span>هيئة المعلومات والحكومة الإلكترونية (iGA)</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400 shrink-0" />
              </a>
              <a
                href="https://www.ncsc.gov.bh"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-blue-700 dark:hover:text-sky-300 transition-colors"
              >
                <span>المركز الوطني للأمن السيبراني (NCSC)</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400 shrink-0" />
              </a>
              <a
                href="https://www.bahrain.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-amber-800 dark:hover:text-[#E6C567] transition-colors"
              >
                <span>مجلس التنمية الاقتصادية في البحرين (Bahrain EDB)</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400 shrink-0" />
              </a>
              <a
                href="https://www.sijilat.bh"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:text-amber-800 dark:hover:text-[#E6C567] transition-colors"
              >
                <span>بوابة السجلات والتراخيص التجارية (Sijilat.bh)</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400 dark:text-slate-400 shrink-0" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Independence Disclaimer */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-stone-600 dark:text-slate-300 font-medium text-center sm:text-start">
          <p>
            {language === 'ar'
              ? 'مشروع ثقافي رقمي مستقل، هدفه التوثيق والتعريف بتراث وحضارة البحرين.'
              : 'Independent digital cultural project dedicated to documenting Bahraini heritage.'}
          </p>
          <p className="tabular-nums">
            © {new Date().getFullYear()} {t('appTitle')}. All rights reserved.
          </p>
        </div>

      </div>
    </footer>
  );
};
