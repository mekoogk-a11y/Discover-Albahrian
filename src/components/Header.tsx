import React, { useState } from 'react';
import {
  Search,
  Heart,
  Globe,
  Menu,
  X,
  ShieldCheck,
  User as UserIcon,
  Megaphone,
  Sun,
  Moon,
  ChevronDown,
  Newspaper,
  ShoppingBag,
  Briefcase,
  Building2,
  Calendar,
  Bell
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PWAInstallButton } from './PWAInstallButton';
import { BahrainFlagAiIcon } from './BahrainFlagAiIcon';
import { BahrainRoyalCrest } from './KhaleejiOrnament';

interface HeaderProps {
  onOpenSearch: () => void;
  onOpenFavorites: () => void;
  onOpenNotifications?: () => void;
  unreadNotificationsCount?: number;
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
  onOpenNotifications,
  unreadNotificationsCount = 0,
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
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hubMenuOpen, setHubMenuOpen] = useState(false);

  const desktopNavLinks = [
    { id: 'landmarks', label: t('landmarks') },
    { id: 'news', label: language === 'ar' ? 'الأخبار' : 'News' },
    { id: 'community', label: language === 'ar' ? 'التواصل' : 'Social' },
    { id: 'directory', label: language === 'ar' ? 'الأعمال' : 'Business' },
    { id: 'marketplace', label: language === 'ar' ? 'السوق' : 'Market' },
    { id: 'investment', label: language === 'ar' ? 'الاستثمار' : 'Invest' }
  ];

  const ecosystemMoreLinks = [
    { id: 'news', label: language === 'ar' ? 'أخبار البحرين' : 'Bahrain News', icon: Newspaper },
    { id: 'jobs', label: language === 'ar' ? 'وظائف البحرين' : 'Bahrain Jobs', icon: Briefcase },
    { id: 'properties', label: language === 'ar' ? 'عقارات البحرين' : 'Bahrain Properties', icon: Building2 },
    { id: 'marketplace', label: language === 'ar' ? 'سوق البحرين' : 'Bahrain Marketplace', icon: ShoppingBag },
    { id: 'events', label: language === 'ar' ? 'الفعاليات' : 'Events', icon: Calendar },
    { id: 'hotels', label: language === 'ar' ? 'الفنادق والمنتجعات' : 'Hotels & Resorts', icon: Building2 },
    { id: 'restaurants', label: language === 'ar' ? 'المطاعم والمقاهي' : 'Dining & Cafes', icon: Building2 },
    { id: 'digital-transformation-bahrain', label: language === 'ar' ? 'دراسة التحول الرقمي' : 'Digital AI Study', icon: Newspaper }
  ];

  const mobileNavLinks = [
    ...desktopNavLinks,
    { id: 'jobs', label: language === 'ar' ? 'الوظائف' : 'Jobs' },
    { id: 'properties', label: language === 'ar' ? 'العقارات' : 'Properties' },
    { id: 'hotels', label: language === 'ar' ? 'الفنادق' : 'Hotels' },
    { id: 'restaurants', label: language === 'ar' ? 'المطاعم' : 'Dining' },
    { id: 'events', label: language === 'ar' ? 'الفعاليات' : 'Events' },
    { id: 'cities', label: t('cities') },
    { id: 'museums', label: t('museums') },
    { id: 'map', label: t('map') },
    { id: 'digital-transformation-bahrain', label: language === 'ar' ? 'التحول الرقمي' : 'Digital AI' }
  ];

  const handleNavClick = (id: string) => {
    if (id === 'digital-transformation-bahrain' && onOpenArticle) {
      onOpenArticle();
    } else {
      onNavigate(id);
    }
    setMobileMenuOpen(false);
    setHubMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F0]/95 dark:bg-[#061124]/95 backdrop-blur-md border-b border-[#E5DEC9]/90 dark:border-[#C59B27]/20 transition-colors duration-200 shadow-[0_1px_12px_rgba(11,29,58,0.04)]">
      {/* Subtle Top Pearl-Gold Hairline */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[#C8102E] via-[#D4AF37] to-[#C8102E]" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Royal Brand Identity */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            onClick={() => handleNavClick('hero')}
            className="group flex items-center gap-2.5 text-start font-display text-base sm:text-lg font-extrabold tracking-tight text-[#0B1D3A] dark:text-[#FAF7F0] hover:text-[#C8102E] dark:hover:text-[#E6C567] transition-colors min-h-[44px]"
          >
            <BahrainRoyalCrest size="sm" className="group-hover:scale-105 transition-transform duration-300" />
            <span className="whitespace-nowrap">{t('appTitle')}</span>
          </button>
        </div>

        {/* Zone 2: Concise Desktop Links + Ecosystem More Dropdown */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-semibold text-stone-700 dark:text-slate-200">
          {desktopNavLinks.map((link) => {
            const isActive =
              link.id === 'digital-transformation-bahrain'
                ? isArticleActive
                : activeSection === link.id && !isArticleActive;
            return (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#C8102E] dark:text-[#E6C567] font-bold'
                    : 'hover:text-[#0B1D3A] dark:hover:text-[#FAF7F0]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-[#C8102E] via-[#C59B27] to-[#C8102E] dark:from-[#E6C567] dark:to-[#C59B27]" />
                )}
              </button>
            );
          })}

          <div className="relative">
            <button
              type="button"
              onClick={() => setHubMenuOpen((prev) => !prev)}
              aria-expanded={hubMenuOpen}
              className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg hover:bg-stone-200/60 dark:hover:bg-slate-800 text-sm font-bold text-[#0B1D3A] dark:text-[#D4AF37] whitespace-nowrap shrink-0"
            >
              <span>{language === 'ar' ? 'المزيد' : 'More'}</span>
              <ChevronDown className="w-4 h-4" />
            </button>
            {hubMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setHubMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute top-full mt-2 end-0 w-60 bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-2xl shadow-2xl border border-[#E5DEC9] dark:border-[#C59B27]/30 py-2 z-50">
                  {ecosystemMoreLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNavClick(item.id)}
                        className="w-full px-4 py-2.5 text-start text-sm font-semibold text-stone-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#10264C] hover:text-[#C8102E] dark:hover:text-[#E6C567] flex items-center gap-2.5 transition-colors"
                      >
                        <Icon className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567] shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Discover Bahrain AI Assistant (Desktop & Tablet) */}
          <button
            onClick={onOpenAssistant}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#C8102E] to-[#A30D24] hover:brightness-110 rounded-xl shadow-xs border border-[#E6C567]/40 transition-all whitespace-nowrap min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
            title={language === 'ar' ? 'مساعد اكتشف البحرين الذكي — Gemini AI' : 'Discover Bahrain AI — Gemini AI'}
          >
            <BahrainFlagAiIcon size="sm" animated={false} className="w-5 h-5" />
            <span className="hidden xl:inline">
              {language === 'ar' ? 'مساعد البحرين الذكي' : 'Bahrain AI'}
            </span>
            <span className="xl:hidden">AI</span>
          </button>

          {/* Theme Toggle (Light / Dark) */}
          <button
            onClick={toggleTheme}
            className="min-w-[40px] min-h-[40px] sm:min-w-[42px] sm:min-h-[42px] inline-flex items-center justify-center text-stone-700 dark:text-[#E6C567] hover:text-[#0B1D3A] dark:hover:text-amber-200 hover:bg-[#F4EFE4] dark:hover:bg-[#10264C] rounded-xl transition-colors"
            title={theme === 'dark' ? (language === 'ar' ? 'الوضع النهاري' : 'Light Mode') : (language === 'ar' ? 'الوضع الليلي' : 'Dark Mode')}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>

          {/* Quick Search */}
          <button
            onClick={onOpenSearch}
            className="min-w-[40px] min-h-[40px] sm:min-w-[42px] sm:min-h-[42px] inline-flex items-center justify-center text-stone-700 dark:text-slate-200 hover:text-[#0B1D3A] dark:hover:text-white hover:bg-[#F4EFE4] dark:hover:bg-[#10264C] rounded-xl transition-colors"
            title={t('searchPlaceholder')}
            aria-label="Search"
          >
            <Search className="w-4.5 h-4.5" />
          </button>

          {/* Notifications Center Bell */}
          {onOpenNotifications && (
            <button
              onClick={onOpenNotifications}
              className="relative min-w-[40px] min-h-[40px] sm:min-w-[42px] sm:min-h-[42px] inline-flex items-center justify-center text-stone-700 dark:text-slate-200 hover:text-[#C8102E] dark:hover:text-[#E6C567] hover:bg-[#F4EFE4] dark:hover:bg-[#10264C] rounded-xl transition-colors"
              title={language === 'ar' ? 'الإشعارات الفورية' : 'Notifications'}
              aria-label={language === 'ar' ? 'مركز الإشعارات' : 'Notifications Center'}
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[11px] font-bold text-white bg-[#C8102E] rounded-full ring-2 ring-[#FAF7F0] dark:ring-[#061124] tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          )}

          {/* Favorites (Tablet & Desktop; accessible in Mobile Drawer on < sm) */}
          <button
            onClick={onOpenFavorites}
            className="hidden sm:inline-flex relative min-w-[42px] min-h-[42px] items-center justify-center text-stone-700 dark:text-slate-200 hover:text-[#C8102E] dark:hover:text-[#E6C567] hover:bg-[#F4EFE4] dark:hover:bg-[#10264C] rounded-xl transition-colors"
            title={t('favorites')}
            aria-label="Favorites"
          >
            <Heart className="w-4.5 h-4.5" />
            {favoritesCount > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[11px] font-bold text-white bg-[#C8102E] rounded-full ring-2 ring-[#FAF7F0] dark:ring-[#061124] tabular-nums">
                {favoritesCount}
              </span>
            )}
          </button>

          {/* Language Switch */}
          <button
            onClick={toggleLanguage}
            className="inline-flex items-center justify-center gap-1 px-2.5 min-h-[40px] sm:min-h-[42px] text-xs sm:text-sm font-bold text-[#0B1D3A] dark:text-[#FAF7F0] hover:text-[#C8102E] dark:hover:text-[#E6C567] hover:bg-[#F4EFE4] dark:hover:bg-[#10264C] border border-[#E5DEC9] dark:border-[#C59B27]/25 rounded-xl transition-colors whitespace-nowrap"
            title={language === 'ar' ? 'Switch to English' : 'التحويل إلى العربية'}
          >
            <Globe className="w-4 h-4 text-[#9E7B16] dark:text-[#E6C567] shrink-0" />
            <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {/* Auth / Profile (Tablet & Desktop; accessible in Mobile Drawer on < sm) */}
          <button
            onClick={onOpenAuth}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 min-h-[42px] text-xs sm:text-sm font-bold rounded-xl border border-[#E5DEC9] dark:border-[#C59B27]/30 bg-white dark:bg-[#10264C] hover:bg-[#F4EFE4] dark:hover:bg-[#163160] text-[#0B1D3A] dark:text-[#FAF7F0] transition-colors whitespace-nowrap"
            title={user ? (profile?.displayName || user.email || '') : (language === 'ar' ? 'تسجيل الدخول' : 'Sign In')}
          >
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                className="w-5 h-5 rounded-full object-cover ring-1 ring-[#C59B27]/50"
                referrerPolicy="no-referrer"
              />
            ) : (
              <UserIcon className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567]" />
            )}
            <span className="max-w-[100px] truncate">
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
              className="hidden md:inline-flex items-center justify-center min-w-[42px] min-h-[42px] px-2.5 text-xs font-bold rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
              title={t('adminDashboard')}
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden min-w-[42px] min-h-[42px] inline-flex items-center justify-center text-[#0B1D3A] dark:text-[#FAF7F0] hover:bg-[#F4EFE4] dark:hover:bg-[#10264C] rounded-xl transition-colors"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E5DEC9] dark:border-[#C59B27]/25 bg-[#FAF7F0] dark:bg-[#061124] px-4 pt-4 pb-6 space-y-4 shadow-2xl max-h-[calc(100dvh-4.25rem)] overflow-y-auto animate-fade-in">
          {/* Quick Account & Favorites Bar for Phone */}
          <div className="grid grid-cols-2 gap-2.5 sm:hidden">
            <button
              onClick={() => {
                onOpenAuth();
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#122B54] text-[#0B1D3A] dark:text-white text-sm font-bold"
            >
              <UserIcon className="w-4 h-4 text-[#C8102E] dark:text-[#D4AF37] shrink-0" />
              <span className="truncate">
                {user
                  ? profile?.displayName || (language === 'ar' ? 'حسابي' : 'Profile')
                  : language === 'ar'
                  ? 'تسجيل الدخول'
                  : 'Sign In'}
              </span>
            </button>

            <button
              onClick={() => {
                onOpenFavorites();
                setMobileMenuOpen(false);
              }}
              className="flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#122B54] text-[#0B1D3A] dark:text-white text-sm font-bold"
            >
              <Heart className="w-4 h-4 text-[#C8102E] shrink-0" />
              <span>{t('favorites')}</span>
              {favoritesCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#C8102E] text-white text-xs tabular-nums">
                  {favoritesCount}
                </span>
              )}
            </button>
          </div>

          <nav aria-label="التنقل الرئيسي للهاتف" className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-4 border-b border-stone-200/80 dark:border-slate-800">
            {mobileNavLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleNavClick(link.id)}
                className={`flex items-center justify-start px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-start transition-colors ${
                  activeSection === link.id
                    ? 'bg-[#FDF2F4] dark:bg-slate-800 text-[#C8102E] dark:text-[#D4AF37] font-bold'
                    : 'text-stone-800 dark:text-slate-100 hover:bg-stone-100 dark:hover:bg-slate-800'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <button
              onClick={() => {
                onOpenAssistant();
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#C8102E] text-white text-sm font-bold shadow-xs"
            >
              <BahrainFlagAiIcon size="sm" animated={false} className="w-5 h-5" />
              <span>{language === 'ar' ? 'مساعد اكتشف البحرين الذكي' : 'Discover Bahrain AI'}</span>
            </button>
            <button
              onClick={() => {
                onOpenAdvertise();
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#FDF2F4] dark:bg-slate-800 text-[#C8102E] dark:text-[#D4AF37] text-sm font-bold"
            >
              <Megaphone className="w-4 h-4" />
              <span>{language === 'ar' ? 'أعلن معنا' : 'Advertise'}</span>
            </button>
            <button
              onClick={() => {
                onOpenAbout();
                setMobileMenuOpen(false);
              }}
              className="px-3 py-2 min-h-[44px] text-sm font-semibold text-stone-700 dark:text-slate-200 hover:text-stone-950 dark:hover:text-white"
            >
              {t('about')}
            </button>
            <button
              onClick={() => {
                onOpenAdmin();
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-sm font-semibold text-stone-700 dark:text-slate-200 hover:text-[#C8102E]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t('adminDashboard')}</span>
            </button>
            <PWAInstallButton />
          </div>
        </div>
      )}
    </header>
  );
};
