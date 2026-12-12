import React, { useState } from 'react';
import {
  Search,
  Heart,
  Globe,
  Menu,
  X,
  ShieldCheck,
  User as UserIcon,
  Megaphone
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { PWAInstallButton } from './PWAInstallButton';
import { BahrainFlagAiIcon } from './BahrainFlagAiIcon';

interface HeaderProps {
  onOpenSearch: () => void;
  onOpenFavorites: () => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  onOpenAssistant: () => void;
  onOpenAuth: () => void;
  onOpenAdvertise: () => void;
  favoritesCount: number;
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onOpenArticle?: () => void;
  isArticleActive?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSearch,
  onOpenFavorites,
  onOpenAbout,
  onOpenAdmin,
  onOpenAssistant,
  onOpenAuth,
  onOpenAdvertise,
  favoritesCount,
  activeSection,
  onNavigate,
  onOpenArticle,
  isArticleActive = false
}) => {
  const { language, toggleLanguage, t } = useLanguage();
  const { user, profile, isAdmin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Strict single-row 6 concise primary desktop links
  const desktopNavLinks = [
    { id: 'landmarks', label: t('landmarks') },
    { id: 'hotels', label: language === 'ar' ? 'الفنادق' : 'Hotels' },
    { id: 'directory', label: language === 'ar' ? 'الدليل التجاري' : 'Directory' },
    { id: 'community', label: language === 'ar' ? 'المجتمع' : 'Community' },
    { id: 'investment', label: language === 'ar' ? 'الاستثمار' : 'Invest' },
    { id: 'digital-transformation-bahrain', label: language === 'ar' ? 'التحول الرقمي' : 'Digital AI' }
  ];

  const mobileNavLinks = [
    ...desktopNavLinks,
    { id: 'restaurants', label: language === 'ar' ? 'المطاعم' : 'Dining' },
    { id: 'events', label: language === 'ar' ? 'الفعاليات' : 'Events' },
    { id: 'cities', label: t('cities') },
    { id: 'museums', label: t('museums') },
    { id: 'heritage', label: t('heritage') },
    { id: 'map', label: t('map') }
  ];

  const handleNavClick = (id: string) => {
    if (id === 'digital-transformation-bahrain' && onOpenArticle) {
      onOpenArticle();
    } else {
      onNavigate(id);
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/80 transition-shadow duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        
        {/* Zone 1: Brand Identity */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => handleNavClick('hero')}
            className="flex items-center gap-2 text-right font-display text-base sm:text-lg font-bold tracking-tight text-stone-900 hover:text-[#C8102E] transition-colors"
          >
            <span className="text-xl" aria-hidden="true">🇧🇭</span>
            <span className="whitespace-nowrap">{t('appTitle')}</span>
          </button>
        </div>

        {/* Zone 2: Single-row concise desktop links */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-stone-600">
          {desktopNavLinks.map((link) => {
            const isActive =
              link.id === 'digital-transformation-bahrain'
                ? isArticleActive
                : activeSection === link.id && !isArticleActive;
            return (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`relative py-1 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-[#C8102E] font-bold'
                    : 'hover:text-stone-900'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#C8102E] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Discover Bahrain AI Assistant */}
          <button
            onClick={onOpenAssistant}
            className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-bold text-white bg-[#C8102E] hover:bg-[#A50D25] rounded-xl shadow-xs border border-[#C8102E] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
            title={language === 'ar' ? 'مساعد اكتشف البحرين الذكي — Gemini AI' : 'Discover Bahrain AI — Gemini AI'}
          >
            <BahrainFlagAiIcon size="sm" animated={false} className="w-5 h-5" />
            <span className="hidden xl:inline">
              {language === 'ar' ? 'مساعد اكتشف البحرين الذكي' : 'Discover Bahrain AI'}
            </span>
            <span className="xl:hidden">
              {language === 'ar' ? 'المساعد الذكي' : 'Bahrain AI'}
            </span>
          </button>

          {/* Quick Search */}
          <button
            onClick={onOpenSearch}
            className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
            title={t('searchPlaceholder')}
            aria-label="Search"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Favorites */}
          <button
            onClick={onOpenFavorites}
            className="relative p-2 text-stone-600 hover:text-[#C8102E] hover:bg-stone-100 rounded-lg transition-colors"
            title={t('favorites')}
            aria-label="Favorites"
          >
            <Heart className="w-4 h-4" />
            {favoritesCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center w-4 h-4 text-[10px] font-bold text-white bg-[#C8102E] rounded-full ring-2 ring-white">
                {favoritesCount}
              </span>
            )}
          </button>

          {/* Language Switch */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-stone-700 hover:text-[#C8102E] hover:bg-stone-100 border border-stone-200 rounded-lg transition-colors"
            title={language === 'ar' ? 'Switch to English' : 'التحويل إلى العربية'}
          >
            <Globe className="w-3.5 h-3.5 text-stone-500" />
            <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {/* Auth / Profile */}
          <button
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 transition-colors whitespace-nowrap"
            title={user ? (profile?.displayName || user.email || '') : (language === 'ar' ? 'تسجيل الدخول' : 'Sign In')}
          >
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                className="w-4 h-4 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <UserIcon className="w-3.5 h-3.5 text-[#C8102E]" />
            )}
            <span className="hidden sm:inline max-w-[90px] truncate">
              {user
                ? profile?.displayName || (language === 'ar' ? 'حسابي' : 'Profile')
                : language === 'ar'
                ? 'دخول'
                : 'Sign In'}
            </span>
          </button>

          {/* Admin Shortcut if authorized */}
          {isAdmin && (
            <button
              onClick={onOpenAdmin}
              className="hidden md:inline-flex items-center gap-1 px-2 py-1.5 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              title={t('adminDashboard')}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 pt-3 pb-6 space-y-3 shadow-lg animate-fade-in">
          <nav aria-label="التنقل الرئيسي للهاتف" className="grid grid-cols-2 gap-2 pb-3 border-b border-stone-100">
            {mobileNavLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`flex items-center justify-start p-2.5 rounded-xl text-sm font-medium text-right transition-colors ${
                  activeSection === link.id
                    ? 'bg-[#FDF2F4] text-[#C8102E] font-bold'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              onClick={() => {
                onOpenAssistant();
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#C8102E] text-white text-xs font-bold shadow-xs"
            >
              <BahrainFlagAiIcon size="sm" animated={false} className="w-5 h-5" />
              <span>{language === 'ar' ? 'مساعد اكتشف البحرين الذكي' : 'Discover Bahrain AI'}</span>
            </button>
            <button
              onClick={() => {
                onOpenAdvertise();
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FDF2F4] text-[#C8102E] text-xs font-bold"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'أعلن معنا' : 'Advertise'}</span>
            </button>
            <button
              onClick={() => {
                onOpenAbout();
                setMobileMenuOpen(false);
              }}
              className="text-xs font-medium text-stone-600 hover:text-stone-900"
            >
              {t('about')}
            </button>
            <button
              onClick={() => {
                onOpenAdmin();
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-[#C8102E]"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('adminDashboard')}</span>
            </button>
            <PWAInstallButton />
          </div>
        </div>
      )}
    </header>
  );
};
