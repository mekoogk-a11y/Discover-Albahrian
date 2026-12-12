import React from 'react';
import {
  Compass,
  MapPin,
  Video,
  Briefcase,
  ArrowDown,
  Newspaper,
  Users,
  ShoppingBag,
  Building2,
  Calendar,
  Bot
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import heroImage from '../assets/images/hero_bahrain_skyline_1790335198535.jpg';

interface HeroSectionProps {
  onNavigate: (sectionId: string) => void;
  onOpenAssistant?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate, onOpenAssistant }) => {
  const { language, t } = useLanguage();

  const ecosystemQuickCards = [
    { id: 'landmarks', labelAr: 'السياحة والتراث', labelEn: 'Tourism', icon: Compass },
    { id: 'community', labelAr: 'المجتمع', labelEn: 'Social', icon: Users },
    { id: 'news', labelAr: 'الأخبار', labelEn: 'News', icon: Newspaper },
    { id: 'directory', labelAr: 'الأعمال', labelEn: 'Business', icon: Briefcase },
    { id: 'marketplace', labelAr: 'السوق', labelEn: 'Marketplace', icon: ShoppingBag },
    { id: 'events', labelAr: 'الفعاليات', labelEn: 'Events', icon: Calendar },
    { id: 'jobs', labelAr: 'الوظائف', labelEn: 'Jobs', icon: Briefcase },
    { id: 'properties', labelAr: 'العقارات', labelEn: 'Properties', icon: Building2 }
  ];

  return (
    <section
      id="hero"
      className="relative min-h-[610px] sm:min-h-[660px] flex items-center justify-center overflow-hidden bg-[#0B1D3A]"
    >
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img
          src={heroImage}
          alt={
            language === 'ar'
              ? 'منظر بانورامي لأفق المنامة ومعالم مملكة البحرين الحديثة'
              : 'Panoramic view of Manama skyline and modern landmarks of the Kingdom of Bahrain'
          }
          className="w-full h-full object-cover object-center scale-102 transform duration-700 transition-transform"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
        />
        {/* Royal Navy + Gold atmospheric gradient for crisp legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D3A]/95 via-[#0B1D3A]/55 to-[#0B1D3A]/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#C8102E]/20 via-transparent to-[#C9A227]/15 mix-blend-overlay" />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 text-center">
        {/* Emblem */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0B1D3A]/75 backdrop-blur-md border border-[#C9A227]/50 text-white text-xs sm:text-sm font-semibold mb-5 shadow-md animate-fade-in">
          <span className="text-base" aria-hidden="true">🇧🇭</span>
          <span className="tracking-wide text-[#FAF8F5]">
            {language === 'ar'
              ? 'مملكة البحرين · المنصة الرقمية العالمية المتكاملة'
              : 'Kingdom of Bahrain · Global Digital Ecosystem'}
          </span>
        </div>

        {/* Single H1 */}
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black font-display tracking-tight text-white leading-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)] max-w-4xl mx-auto text-balance">
          {t('appTitle')}
        </h1>

        {/* Subtitle */}
        <p className="mt-3 text-lg sm:text-2xl md:text-3xl font-bold text-[#E6C567] font-display drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
          «{t('appSubtitle')}»
        </p>

        {/* Narrative */}
        <p className="mt-4 text-base sm:text-lg text-stone-100 max-w-3xl mx-auto leading-relaxed font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
          {language === 'ar'
            ? 'البوابة الرقمية الشاملة لمملكة البحرين: السياحة والتراث، التواصل الاجتماعي، الأخبار الموثوقة، دليل الأعمال، السوق، الوظائف، العقارات، الفعاليات، والذكاء الاصطناعي.'
            : 'The unified digital destination for Bahrain: tourism & heritage, social community, verified news, business directory, marketplace, jobs, real estate, events, and Bahrain AI.'}
        </p>

        {/* Primary Action Buttons */}
        <div className="mt-8 grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-center gap-3 max-w-md sm:max-w-none mx-auto">
          <button
            onClick={() => onNavigate('investment')}
            className="flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl font-bold text-sm sm:text-base text-[#0B1D3A] bg-gradient-to-r from-[#E6C567] via-[#D4AF37] to-[#C9A227] hover:brightness-105 shadow-xl transition-all duration-200 hover:-translate-y-0.5"
          >
            <Briefcase className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{language === 'ar' ? 'الاستثمار في البحرين' : 'Invest in Bahrain'}</span>
          </button>

          <button
            onClick={() => onNavigate('video-tour')}
            className="flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl font-bold text-sm sm:text-base text-white bg-[#C8102E] hover:bg-[#A50D25] shadow-lg transition-all duration-200 hover:-translate-y-0.5 ring-1 ring-white/25"
          >
            <Video className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{language === 'ar' ? 'فيديو مدن البحرين' : 'Bahrain Video'}</span>
          </button>

          <button
            onClick={() => onNavigate('landmarks')}
            className="flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl font-semibold text-sm sm:text-base text-[#0B1D3A] bg-[#FAF8F5] hover:bg-white shadow-md transition-all duration-200 hover:-translate-y-0.5"
          >
            <Compass className="w-4 h-4 sm:w-5 sm:h-5 text-[#C8102E] shrink-0" />
            <span>{t('exploreNow')}</span>
          </button>

          <button
            onClick={() => onNavigate('map')}
            className="flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl font-semibold text-sm sm:text-base text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 transition-all"
          >
            <MapPin className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{t('map')}</span>
          </button>

          {onOpenAssistant && (
            <button
              onClick={onOpenAssistant}
              className="flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl font-semibold text-sm sm:text-base text-[#FAF8F5] bg-[#0B1D3A]/85 hover:bg-[#122B54] backdrop-blur-md border border-[#C9A227]/50 transition-all"
            >
              <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-[#E6C567] shrink-0" />
              <span>{language === 'ar' ? 'اسأل الذكاء الاصطناعي' : 'Ask Bahrain AI'}</span>
            </button>
          )}
        </div>

        {/* Unified 8-Module Quick Access Dock */}
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3 max-w-5xl mx-auto">
          {ecosystemQuickCards.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="group flex flex-col items-center justify-center gap-2 px-3 py-3 min-h-[60px] rounded-2xl bg-[#0B1D3A]/80 hover:bg-[#122B54] backdrop-blur-md border border-white/20 hover:border-[#C9A227]/70 text-white transition-all shadow-sm hover:-translate-y-0.5"
              >
                <Icon className="w-4.5 h-4.5 text-[#E6C567] group-hover:scale-110 transition-transform" />
                <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
                  {language === 'ar' ? item.labelAr : item.labelEn}
                </span>
              </button>
            );
          })}
        </div>

        {/* Scroll Indicator */}
        <div className="mt-8 flex justify-center">
          <button
            onClick={() => onNavigate('news')}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-stone-300 hover:text-white transition-colors animate-bounce"
            aria-label="Scroll to discover"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  );
};
