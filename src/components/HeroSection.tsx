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
import { BahrainRoyalCrest, KhaleejiDivider } from './KhaleejiOrnament';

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
      className="relative min-h-[640px] sm:min-h-[700px] flex items-center justify-center overflow-hidden bg-[#061124]"
    >
      {/* Background Architectural Skylines */}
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
        {/* Royal Gulf Obsidian Navy & Warm Gold-Crimson Atmospheric Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#061124] via-[#0B1D3A]/68 to-[#061124]/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#C8102E]/18 via-transparent to-[#D4AF37]/14 mix-blend-overlay" />
        {/* Architectural Bottom Gold Hairline */}
        <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#E6C567]/60 to-transparent" />
      </div>

      {/* Subtle Corner Architectural Brackets */}
      <div
        className="hidden md:block absolute top-6 inset-x-8 bottom-8 border border-[#E6C567]/15 rounded-3xl pointer-events-none z-[1]"
        aria-hidden="true"
      />

      {/* Hero Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-22 text-center">
        {/* Bespoke Royal Crest & Unboxed Editorial Eyebrow */}
        <div className="flex flex-col items-center gap-3 mb-5 animate-fade-in">
          <BahrainRoyalCrest size="lg" className="drop-shadow-[0_6px_18px_rgba(212,175,55,0.3)]" />
          <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#E6C567]">
            <span className="w-8 h-px bg-gradient-to-r from-transparent to-[#E6C567]" aria-hidden="true" />
            <span>
              {language === 'ar'
                ? 'مملكة البحرين · المنصة الرقمية العالمية المتكاملة'
                : 'Kingdom of Bahrain · Global Digital Ecosystem'}
            </span>
            <span className="w-8 h-px bg-gradient-to-l from-transparent to-[#E6C567]" aria-hidden="true" />
          </div>
        </div>

        {/* Display Headline */}
        <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-[4rem] font-black font-display tracking-tight text-[#FAF7F0] leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)] max-w-4xl mx-auto text-balance">
          {t('appTitle')}
        </h1>

        {/* Poetic Royal Subtitle in Amiri Calligraphic Serif */}
        <p className="mt-3 text-xl sm:text-2xl md:text-3xl font-bold text-[#E6C567] font-royal-serif tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
          «{t('appSubtitle')}»
        </p>

        <KhaleejiDivider className="mt-5 mb-4 opacity-90" />

        {/* Narrative */}
        <p className="text-base sm:text-lg text-[#EFEAE0]/95 max-w-3xl mx-auto leading-relaxed font-medium drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
          {language === 'ar'
            ? 'البوابة الرقمية الشاملة لمملكة البحرين: السياحة والتراث، التواصل الاجتماعي، الأخبار الموثوقة، دليل الأعمال، السوق، الوظائف، العقارات، الفعاليات، والذكاء الاصطناعي.'
            : 'The unified digital destination for Bahrain: tourism & heritage, social community, verified news, business directory, marketplace, jobs, real estate, events, and Bahrain AI.'}
        </p>

        {/* Primary Action Hierarchy */}
        <div className="mt-8 grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-center gap-3 max-w-md sm:max-w-none mx-auto">
          <button
            onClick={() => onNavigate('investment')}
            className="flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl font-bold text-sm sm:text-base text-[#061124] bg-gradient-to-r from-[#F0D47A] via-[#D4AF37] to-[#B8901E] hover:brightness-105 shadow-[0_10px_28px_-6px_rgba(212,175,55,0.45)] transition-all duration-200 hover:-translate-y-0.5"
          >
            <Briefcase className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{language === 'ar' ? 'الاستثمار في البحرين' : 'Invest in Bahrain'}</span>
          </button>

          <button
            onClick={() => onNavigate('video-tour')}
            className="flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl font-bold text-sm sm:text-base text-white bg-[#C8102E] hover:bg-[#A30D24] shadow-lg transition-all duration-200 hover:-translate-y-0.5 ring-1 ring-[#E6C567]/35"
          >
            <Video className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{language === 'ar' ? 'فيديو مدن البحرين' : 'Bahrain Video'}</span>
          </button>

          <button
            onClick={() => onNavigate('landmarks')}
            className="flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl font-semibold text-sm sm:text-base text-[#0B1D3A] bg-[#FAF7F0] hover:bg-white shadow-md transition-all duration-200 hover:-translate-y-0.5"
          >
            <Compass className="w-4 h-4 sm:w-5 sm:h-5 text-[#C8102E] shrink-0" />
            <span>{t('exploreNow')}</span>
          </button>

          <button
            onClick={() => onNavigate('map')}
            className="flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl font-semibold text-sm sm:text-base text-[#FAF7F0] bg-[#0B1D3A]/65 hover:bg-[#10264C]/85 backdrop-blur-md border border-[#E6C567]/35 transition-all"
          >
            <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-[#E6C567] shrink-0" />
            <span>{t('map')}</span>
          </button>

          {onOpenAssistant && (
            <button
              onClick={onOpenAssistant}
              className="flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl font-semibold text-sm sm:text-base text-[#FAF7F0] bg-[#061124]/85 hover:bg-[#10264C] backdrop-blur-md border border-[#E6C567]/55 transition-all"
            >
              <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-[#E6C567] shrink-0" />
              <span>{language === 'ar' ? 'اسأل الذكاء الاصطناعي' : 'Ask Bahrain AI'}</span>
            </button>
          )}
        </div>

        {/* Architectural 8-Portal Gulf Dock */}
        <div className="mt-10 bg-[#061124]/70 backdrop-blur-lg rounded-2xl border border-[#E6C567]/25 p-2.5 sm:p-3 max-w-5xl mx-auto shadow-2xl">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {ecosystemQuickCards.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className="group flex flex-col items-center justify-center gap-1.5 px-2.5 py-2.5 min-h-[58px] rounded-xl bg-[#0B1D3A]/65 hover:bg-[#122B54] border border-white/10 hover:border-[#E6C567]/60 text-[#FAF7F0] transition-all hover:-translate-y-0.5"
                >
                  <Icon className="w-4.5 h-4.5 text-[#E6C567] group-hover:scale-110 transition-transform" />
                  <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
                    {language === 'ar' ? item.labelAr : item.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="mt-7 flex justify-center">
          <button
            onClick={() => onNavigate('news')}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#E6C567]/80 hover:text-[#E6C567] transition-colors animate-bounce"
            aria-label="Scroll to discover"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  );
};
