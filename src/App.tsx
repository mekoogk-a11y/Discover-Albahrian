import React, { useState, useEffect, useCallback } from 'react';
import { Megaphone, ExternalLink, MessageSquare } from 'lucide-react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppErrorBoundary } from './firebase';
import { dataService } from './services/dataService';
import { firestoreService } from './services/firestoreService';
import { realtimeClient } from './services/realtimeClient';
import {
  Landmark,
  City,
  Museum,
  Hotel,
  Restaurant,
  HospitalityItem,
  BahrainEvent,
  FavoriteItem,
  DailyDiscovery,
  ItemType,
  CommercialDirectoryCategory,
  AdCampaign,
  PlatformSettings,
  InboundMailChannel,
  InboundMailCategory,
  UserNotification
} from './types';

// Components
import { Header } from './components/Header';
import { BahrainFlagAiIcon } from './components/BahrainFlagAiIcon';
import { LiveNewsTicker } from './components/LiveNewsTicker';
import { HeroSection } from './components/HeroSection';
import { BahrainNewsSection } from './components/BahrainNewsSection';
import { InvestmentSection } from './components/InvestmentSection';
import { TechArticleTeaserSection } from './components/TechArticleTeaserSection';
import { DigitalTransformationArticle } from './components/DigitalTransformationArticle';
import { DailyDiscoverySection } from './components/DailyDiscoverySection';
import { BahrainVideoFeature } from './components/BahrainVideoFeature';
import { HotelsSection } from './components/HotelsSection';
import { RestaurantsSection } from './components/RestaurantsSection';
import { HospitalitySection } from './components/HospitalitySection';
import { EventsSection } from './components/EventsSection';
import { BusinessDirectorySection } from './components/BusinessDirectorySection';
import { BahrainMarketplaceSection } from './components/BahrainMarketplaceSection';
import { BahrainJobsSection } from './components/BahrainJobsSection';
import { BahrainPropertiesSection } from './components/BahrainPropertiesSection';
import { BahrainCommunitySection } from './components/BahrainCommunitySection';
import { LandmarksSection } from './components/LandmarksSection';
import { CitiesSection } from './components/CitiesSection';
import { TimelineSection } from './components/TimelineSection';
import { HeritageSection } from './components/HeritageSection';
import { MuseumsSection } from './components/MuseumsSection';
import { TravelGuideSection } from './components/TravelGuideSection';
import { MapView } from './components/MapView';
import { Footer } from './components/Footer';

// Modals
import { SearchModal } from './components/SearchModal';
import { FavoritesModal } from './components/FavoritesModal';
import { ShareModal } from './components/ShareModal';
import { DetailModal } from './components/DetailModal';
import { AboutModal } from './components/AboutModal';
import { AdminModal } from './components/AdminModal';
import { SmartTouristAssistantModal } from './components/SmartTouristAssistantModal';
import { BusinessSubmissionModal } from './components/BusinessSubmissionModal';
import { AdvertisingModal } from './components/AdvertisingModal';
import { AuthProfileModal } from './components/AuthProfileModal';
import { ContactModal } from './components/ContactModal';
import { NotificationsCenterModal } from './components/NotificationsCenterModal';
import { LiveChatWidget } from './components/LiveChatWidget';
import { TargetCommentsPanel } from './components/TargetCommentsPanel';

function AppContent() {
  const { language } = useLanguage();
  const { user, authReady } = useAuth();

  // Dynamic Data States
  const [landmarks, setLandmarks] = useState<Landmark[]>(() => dataService.getLandmarks());
  const [cities, setCities] = useState<City[]>(() => dataService.getCities());
  const [museums, setMuseums] = useState<Museum[]>(() => dataService.getMuseums());
  const [hotels, setHotels] = useState<Hotel[]>(() => dataService.getHotels());
  const [restaurants, setRestaurants] = useState<Restaurant[]>(() => dataService.getRestaurants());
  const [hospitalityItems] = useState<HospitalityItem[]>(() => dataService.getHospitalityItems());
  const [events, setEvents] = useState<BahrainEvent[]>(() => dataService.getEvents());
  const [faqs] = useState(() => dataService.getTravelGuideFAQs());
  const [timeline] = useState(() => dataService.getTimeline());
  const [heritage] = useState(() => dataService.getHeritage());
  const [dailyDiscovery] = useState<DailyDiscovery>(() => dataService.getDailyDiscovery());
  const [homepageBannerAds, setHomepageBannerAds] = useState<AdCampaign[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings | null>(null);

  // Favorites
  const [favorites, setFavorites] = useState<FavoriteItem[]>(() => dataService.getFavorites());

  // Navigation State
  const [activeSection, setActiveSection] = useState('hero');
  const [currentView, setCurrentView] = useState<'home' | 'article'>(() => {
    if (typeof window === 'undefined') return 'home';
    const path = window.location.pathname;
    const params = new URLSearchParams(window.location.search);
    return path.includes('digital-transformation-bahrain') ||
      params.get('page') === 'digital-transformation-bahrain' ||
      params.get('article') === 'digital-transformation-bahrain'
      ? 'article'
      : 'home';
  });

  const handleOpenArticle = () => {
    setCurrentView('article');
    try {
      window.history.pushState(null, '', '/digital-transformation-bahrain');
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToHome = () => {
    setCurrentView('home');
    try {
      window.history.pushState(null, '', '/');
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Synchronize browser history popstate (Back/Forward buttons)
  useEffect(() => {
    const handlePopState = () => {
      const isArticle =
        window.location.pathname.includes('digital-transformation-bahrain') ||
        new URLSearchParams(window.location.search).get('page') === 'digital-transformation-bahrain' ||
        new URLSearchParams(window.location.search).get('article') === 'digital-transformation-bahrain';
      setCurrentView(isArticle ? 'article' : 'home');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Load approved homepage banner ads & global platform settings
  useEffect(() => {
    firestoreService
      .listApprovedAds()
      .then((ads) => setHomepageBannerAds(ads.filter((a) => a.placement === 'homepage_banner')))
      .catch(() => setHomepageBannerAds([]));
    firestoreService
      .getGlobalPlatformSettings()
      .then(setPlatformSettings)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (authReady && user) {
      firestoreService.trackEvent('pageViews');
      realtimeClient.sendAuthIfAvailable();
    }
  }, [authReady, user]);

  // Global real-time notifications subscription
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [liveChatOpen, setLiveChatOpen] = useState(false);
  const [openAdCommentsId, setOpenAdCommentsId] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setNotifications([]);
      return;
    }
    const unsub = firestoreService.subscribeMyNotifications(
      setNotifications,
      () => setNotifications([])
    );
    return () => unsub();
  }, [authReady, user]);

  // Modals
  const [searchOpen, setSearchOpen] = useState(false);
  const [initialSearchQuery, setInitialSearchQuery] = useState('');
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [advertiseOpen, setAdvertiseOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [contactConfig, setContactConfig] = useState<{
    isOpen: boolean;
    channel: InboundMailChannel;
    category: InboundMailCategory;
  }>({
    isOpen: false,
    channel: 'social',
    category: 'social_community'
  });
  const [businessModalOpen, setBusinessModalOpen] = useState(false);
  const [businessInitialCat, setBusinessInitialCat] = useState<CommercialDirectoryCategory>('hotel');

  // Detail Modal
  const [selectedDetail, setSelectedDetail] = useState<
    | { type: 'landmark'; data: Landmark }
    | { type: 'city'; data: City }
    | { type: 'museum'; data: Museum }
    | { type: 'hotel'; data: Hotel }
    | { type: 'restaurant'; data: Restaurant }
    | { type: 'hospitality'; data: HospitalityItem }
    | null
  >(null);

  // Smooth scroll handler
  const handleNavigate = useCallback((sectionId: string) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // SEO & Deep-linking: Parse URL query parameters on initial page mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const queryParam = params.get('q') || params.get('search');
      const landmarkId = params.get('landmark');
      const cityId = params.get('city');
      const museumId = params.get('museum');

      if (queryParam) {
        setInitialSearchQuery(queryParam);
        setSearchOpen(true);
      } else if (params.get('invest') || params.get('investment') || window.location.hash === '#investment') {
        setTimeout(() => handleNavigate('investment'), 250);
      } else if (landmarkId) {
        const found = landmarks.find((l) => l.id === landmarkId) || dataService.getLandmarkById(landmarkId);
        if (found) setSelectedDetail({ type: 'landmark', data: found });
      } else if (cityId) {
        const found = cities.find((c) => c.id === cityId) || dataService.getCityById(cityId);
        if (found) setSelectedDetail({ type: 'city', data: found });
      } else if (museumId) {
        const found = museums.find((m) => m.id === museumId) || dataService.getMuseumById(museumId);
        if (found) setSelectedDetail({ type: 'museum', data: found });
      }
    } catch {
      // Fallback gracefully if running in environment without URLSearchParams
    }
  }, [landmarks, cities, museums, handleNavigate]);

  // Share Modal
  const [shareConfig, setShareConfig] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
  }>({
    isOpen: false,
    title: '',
    description: ''
  });

  // Refresh data when admin edits
  const handleDataRefresh = useCallback(() => {
    setLandmarks(dataService.getLandmarks());
    setCities(dataService.getCities());
    setMuseums(dataService.getMuseums());
    setHotels(dataService.getHotels());
    setRestaurants(dataService.getRestaurants());
    setEvents(dataService.getEvents());
    firestoreService
      .listApprovedAds()
      .then((ads) => setHomepageBannerAds(ads.filter((a) => a.placement === 'homepage_banner')))
      .catch(() => {});
    firestoreService
      .getGlobalPlatformSettings()
      .then(setPlatformSettings)
      .catch(() => {});
  }, []);

  // Open Share helper
  const openShare = (title: string, description: string) => {
    setShareConfig({
      isOpen: true,
      title,
      description
    });
  };

  // Check if item is favorite
  const isFavorite = useCallback(
    (id: string) => favorites.some((f) => f.id === id),
    [favorites]
  );

  // Toggle favorite helper
  const handleToggleFavorite = useCallback(
    (item: {
      id: string;
      type: ItemType;
      titleAr: string;
      titleEn: string;
      subtitleAr: string;
      subtitleEn: string;
      image: string;
    }) => {
      dataService.toggleFavorite({
        ...item,
        addedAt: Date.now()
      });
      setFavorites(dataService.getFavorites());
    },
    []
  );

  // Specific entity favorite toggles
  const toggleLandmarkFavorite = (l: Landmark) => {
    handleToggleFavorite({
      id: l.id,
      type: 'landmark',
      titleAr: l.nameAr,
      titleEn: l.nameEn,
      subtitleAr: l.cityNameAr,
      subtitleEn: l.cityNameEn,
      image: l.image
    });
  };

  const toggleCityFavorite = (c: City) => {
    handleToggleFavorite({
      id: c.id,
      type: 'city',
      titleAr: c.nameAr,
      titleEn: c.nameEn,
      subtitleAr: c.governorateAr,
      subtitleEn: c.governorateEn,
      image: c.image
    });
  };

  const toggleMuseumFavorite = (m: Museum) => {
    handleToggleFavorite({
      id: m.id,
      type: 'museum',
      titleAr: m.nameAr,
      titleEn: m.nameEn,
      subtitleAr: m.cityNameAr,
      subtitleEn: m.cityNameEn,
      image: m.image
    });
  };

  const toggleDailyFavorite = () => {
    handleToggleFavorite({
      id: dailyDiscovery.id,
      type: 'story',
      titleAr: dailyDiscovery.titleAr,
      titleEn: dailyDiscovery.titleEn,
      subtitleAr: dailyDiscovery.categoryAr,
      subtitleEn: dailyDiscovery.categoryEn,
      image: dailyDiscovery.image
    });
  };

  // Open item from favorites
  const handleSelectFromFavorites = (fav: FavoriteItem) => {
    if (fav.type === 'landmark') {
      const l = dataService.getLandmarkById(fav.id);
      if (l) setSelectedDetail({ type: 'landmark', data: l });
    } else if (fav.type === 'city') {
      const c = dataService.getCityById(fav.id);
      if (c) setSelectedDetail({ type: 'city', data: c });
    } else if (fav.type === 'museum') {
      const m = dataService.getMuseumById(fav.id);
      if (m) setSelectedDetail({ type: 'museum', data: m });
    } else if (fav.type === 'hotel') {
      const h = dataService.getHotelById(fav.id);
      if (h) setSelectedDetail({ type: 'hotel', data: h });
    } else if (fav.type === 'restaurant') {
      const r = dataService.getRestaurantById(fav.id);
      if (r) setSelectedDetail({ type: 'restaurant', data: r });
    } else if (fav.type === 'souq' || fav.type === 'beach' || fav.type === 'activity') {
      const hosp = dataService.getHospitalityItemById(fav.id);
      if (hosp) setSelectedDetail({ type: 'hospitality', data: hosp });
    }
  };

  // Detail Modal generic toggle
  const handleDetailToggleFavorite = (id: string, type: ItemType) => {
    if (type === 'landmark') {
      const l = landmarks.find((x) => x.id === id);
      if (l) toggleLandmarkFavorite(l);
    } else if (type === 'city') {
      const c = cities.find((x) => x.id === id);
      if (c) toggleCityFavorite(c);
    } else if (type === 'museum') {
      const m = museums.find((x) => x.id === id);
      if (m) toggleMuseumFavorite(m);
    } else if (type === 'hotel') {
      const h = hotels.find((x) => x.id === id);
      if (h) {
        handleToggleFavorite({
          id: h.id,
          type: 'hotel',
          titleAr: h.nameAr,
          titleEn: h.nameEn,
          subtitleAr: h.areaAr,
          subtitleEn: h.areaEn,
          image: h.image
        });
      }
    } else if (type === 'restaurant') {
      const r = restaurants.find((x) => x.id === id);
      if (r) {
        handleToggleFavorite({
          id: r.id,
          type: 'restaurant',
          titleAr: r.nameAr,
          titleEn: r.nameEn,
          subtitleAr: r.areaAr,
          subtitleEn: r.areaEn,
          image: r.image
        });
      }
    } else {
      const hosp = hospitalityItems.find((x) => x.id === id);
      if (hosp) {
        handleToggleFavorite({
          id: hosp.id,
          type: hosp.type,
          titleAr: hosp.nameAr,
          titleEn: hosp.nameEn,
          subtitleAr: hosp.locationAr,
          subtitleEn: hosp.locationEn,
          image: hosp.image
        });
      }
    }
  };

  const openSubmitBusiness = (cat: CommercialDirectoryCategory = 'hotel') => {
    setBusinessInitialCat(cat);
    setBusinessModalOpen(true);
  };

  const enableSocial = platformSettings ? platformSettings.enableSocial !== false : true;
  const enableMarketplace = platformSettings ? platformSettings.enableMarketplace !== false : true;
  const enableJobs = platformSettings ? platformSettings.enableJobs !== false : true;
  const enableProperties = platformSettings ? platformSettings.enableProperties !== false : true;
  const announcementText =
    language === 'ar' ? platformSettings?.announcementAr : platformSettings?.announcementEn;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] dark:bg-[#061124] text-[#0B1D3A] dark:text-[#F5F1E8] selection:bg-[#C8102E] selection:text-white transition-colors">
      
      {announcementText && (
        <div className="bg-gradient-to-r from-[#D4AF37] via-[#E6C567] to-[#D4AF37] text-[#061124] text-xs sm:text-sm font-bold py-2.5 px-4 text-center leading-snug">
          {announcementText}
        </div>
      )}

      {/* 1. Header */}
      <Header
        onOpenSearch={() => setSearchOpen(true)}
        onOpenFavorites={() => setFavoritesOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
        unreadNotificationsCount={notifications.filter((n) => !n.isRead).length}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenAssistant={() => setAssistantOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenAdvertise={() => setAdvertiseOpen(true)}
        favoritesCount={favorites.length}
        activeSection={activeSection}
        onNavigate={(sec) => {
          if (currentView === 'article') {
            handleBackToHome();
            setTimeout(() => handleNavigate(sec), 100);
          } else {
            handleNavigate(sec);
          }
        }}
        onOpenArticle={handleOpenArticle}
        isArticleActive={currentView === 'article'}
      />

      {currentView === 'article' ? (
        <DigitalTransformationArticle
          onBackToHome={handleBackToHome}
          onNavigateSection={(sec) => {
            handleBackToHome();
            setTimeout(() => handleNavigate(sec), 150);
          }}
        />
      ) : (
        /* Main Content Area */
        <main className="flex-1">

          {/* 1.5 Live News & Sponsored Advertising Ticker */}
          <LiveNewsTicker
            onNavigateSection={handleNavigate}
            onOpenAdvertise={() => setAdvertiseOpen(true)}
          />

          {/* 2. Hero Section */}
          <HeroSection
            onNavigate={handleNavigate}
            onOpenAssistant={() => setAssistantOpen(true)}
          />

          {/* Approved Homepage Banner Sponsored Placements (Only rendered when admin-approved banners exist) */}
          {homepageBannerAds.length > 0 && (
            <section className="bg-[#F4EFE4] dark:bg-[#0B1C38] border-b border-[#C59B27]/30 py-4">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
                {homepageBannerAds.map((ad) => {
                  const commentsOpen = openAdCommentsId === ad.id;
                  return (
                    <div
                      key={ad.id}
                      className="bg-[#FAF7F0] dark:bg-[#0E2448] rounded-2xl border border-[#C59B27]/40 p-4 sm:p-5 space-y-3.5 shadow-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                        <div className="space-y-1.5 min-w-0">
                          <div className="inline-flex items-center gap-2 text-[#9E7B16] dark:text-[#E6C567] text-xs font-bold tracking-wide">
                            <Megaphone className="w-3.5 h-3.5 shrink-0" />
                            <span>{language === 'ar' ? 'إعلان مدفوع' : 'Sponsored'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{ad.businessName}</span>
                          </div>
                          <h3 className="font-bold text-[#0B1D3A] dark:text-white text-base sm:text-lg leading-snug">
                            {language === 'ar' ? ad.titleAr : ad.titleEn}
                          </h3>
                          <p className="text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
                            {language === 'ar' ? ad.summaryAr : ad.summaryEn}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setOpenAdCommentsId(commentsOpen ? null : ad.id)}
                            className="px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/30 text-[#0B1D3A] dark:text-[#E6C567] text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>{language === 'ar' ? 'التعليقات' : 'Comments'}</span>
                          </button>
                          {ad.targetUrl ? (
                            <a
                              href={ad.targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-stone-900 dark:bg-[#C8102E] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
                            >
                              <span>{language === 'ar' ? 'زيارة' : 'Visit'}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : ad.targetSection ? (
                            <button
                              onClick={() => handleNavigate(ad.targetSection!)}
                              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#C8102E] text-white text-xs sm:text-sm font-bold"
                            >
                              {language === 'ar' ? 'عرض' : 'Explore'}
                            </button>
                          ) : null}
                        </div>
                      </div>
                      {commentsOpen && (
                        <TargetCommentsPanel
                          targetType="ad"
                          targetId={ad.id}
                          targetOwnerUid={ad.advertiserUid}
                          onOpenAuthModal={() => setAuthOpen(true)}
                          compact
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3. Special Tech Article Teaser Banner */}
          <TechArticleTeaserSection onOpenArticle={handleOpenArticle} />

          {/* 4. Investment in Bahrain & Flagship Opportunities */}
          <InvestmentSection onOpenArticle={handleOpenArticle} />

          {/* 5. Daily Discovery */}
          <DailyDiscoverySection
            discovery={dailyDiscovery}
            onOpenLandmark={(landmarkId) => {
              const l = landmarks.find((x) => x.id === landmarkId);
              if (l) setSelectedDetail({ type: 'landmark', data: l });
            }}
            onShare={openShare}
            isFavorite={isFavorite(dailyDiscovery.id)}
            onToggleFavorite={toggleDailyFavorite}
          />

          {/* 6. Bahrain Cities Video Feature & Advertising Video Showcase */}
          <BahrainVideoFeature
            onSelectCityByName={(name) => {
              const found = cities.find(
                (c) => c.nameAr.includes(name) || name.includes(c.nameAr)
              );
              if (found) {
                setSelectedDetail({ type: 'city', data: found });
              }
            }}
          />

          {/* 7. Hotels & Resorts */}
          <HotelsSection
            hotels={hotels}
            onSelectHotel={(h) => setSelectedDetail({ type: 'hotel', data: h })}
            onOpenAddHotel={() => openSubmitBusiness('hotel')}
            onShare={openShare}
            isFavorite={isFavorite}
            onToggleFavorite={(id, type, titleAr, titleEn, subtitleAr, subtitleEn, image) =>
              handleToggleFavorite({ id, type, titleAr, titleEn, subtitleAr, subtitleEn, image })
            }
          />

          {/* 8. Restaurants & Cafes */}
          <RestaurantsSection
            restaurants={restaurants}
            onSelectRestaurant={(r) => setSelectedDetail({ type: 'restaurant', data: r })}
            onOpenAddRestaurant={() => openSubmitBusiness('restaurant')}
            onShare={openShare}
            isFavorite={isFavorite}
            onToggleFavorite={(id, type, titleAr, titleEn, subtitleAr, subtitleEn, image) =>
              handleToggleFavorite({ id, type, titleAr, titleEn, subtitleAr, subtitleEn, image })
            }
          />

          {/* 9. Beaches, Souqs & Hospitality Activities */}
          <HospitalitySection
            items={hospitalityItems}
            onSelectItem={(item) => setSelectedDetail({ type: 'hospitality', data: item })}
            onShare={openShare}
            isFavorite={isFavorite}
            onToggleFavorite={(item) =>
              handleToggleFavorite({
                id: item.id,
                type: item.type,
                titleAr: item.nameAr,
                titleEn: item.nameEn,
                subtitleAr: item.locationAr,
                subtitleEn: item.locationEn,
                image: item.image
              })
            }
          />

          {/* 10. Events & Festivals */}
          <EventsSection
            events={events}
            onShare={openShare}
            onOpenAuthModal={() => setAuthOpen(true)}
          />

          {/* 11. Commercial Business Directory (6 Categories + Verified Listings + Advertise CTA) */}
          <BusinessDirectorySection
            onOpenSubmitBusiness={(cat) => openSubmitBusiness(cat || 'hotel')}
            onOpenAdvertise={() => setAdvertiseOpen(true)}
          />

          {/* 11.5 Bahrain News Portal */}
          <BahrainNewsSection />

          {/* 11.6 Bahrain Marketplace */}
          {enableMarketplace && (
            <BahrainMarketplaceSection onOpenAuthModal={() => setAuthOpen(true)} />
          )}

          {/* 11.7 Bahrain Jobs */}
          {enableJobs && (
            <BahrainJobsSection onOpenAuthModal={() => setAuthOpen(true)} />
          )}

          {/* 11.8 Bahrain Properties */}
          {enableProperties && (
            <BahrainPropertiesSection onOpenAuthModal={() => setAuthOpen(true)} />
          )}

          {/* 12. Bahrain Community Social Network */}
          {enableSocial && (
            <BahrainCommunitySection
              onOpenAuthModal={() => setAuthOpen(true)}
              onShare={openShare}
              onOpenOfficialMailbox={(channel = 'social', category = 'social_community') =>
                setContactConfig({ isOpen: true, channel, category })
              }
            />
          )}

          {/* 13. Landmarks Section */}
          <LandmarksSection
            landmarks={landmarks}
            onSelectLandmark={(l) => setSelectedDetail({ type: 'landmark', data: l })}
            onShare={openShare}
            isFavorite={isFavorite}
            onToggleFavorite={toggleLandmarkFavorite}
          />

          {/* 14. Cities & Regions */}
          <CitiesSection
            cities={cities}
            onSelectCity={(c) => setSelectedDetail({ type: 'city', data: c })}
            isFavorite={isFavorite}
            onToggleFavorite={toggleCityFavorite}
          />

          {/* 15. History Timeline */}
          <TimelineSection events={timeline} />

          {/* 16. Heritage Section */}
          <HeritageSection heritage={heritage} />

          {/* 17. Museums Section */}
          <MuseumsSection
            museums={museums}
            onSelectMuseum={(m) => setSelectedDetail({ type: 'museum', data: m })}
            onShare={openShare}
            isFavorite={isFavorite}
            onToggleFavorite={toggleMuseumFavorite}
          />

          {/* 18. Travel Guide & Verified FAQ */}
          <TravelGuideSection faqs={faqs} />

          {/* 19. Interactive Map View */}
          <MapView
            landmarks={landmarks}
            cities={cities}
            museums={museums}
            onSelectLandmark={(l) => setSelectedDetail({ type: 'landmark', data: l })}
            onSelectCity={(c) => setSelectedDetail({ type: 'city', data: c })}
            onSelectMuseum={(m) => setSelectedDetail({ type: 'museum', data: m })}
          />

        </main>
      )}

      {/* Footer */}
      <Footer
        onOpenAbout={() => setAboutOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenAdvertise={() => setAdvertiseOpen(true)}
        onOpenAssistant={() => setAssistantOpen(true)}
        onOpenContact={() =>
          setContactConfig({
            isOpen: true,
            channel: 'contact',
            category: 'social_community'
          })
        }
        onNavigate={(sec) => {
          if (currentView === 'article') {
            handleBackToHome();
            setTimeout(() => handleNavigate(sec), 100);
          } else {
            handleNavigate(sec);
          }
        }}
        onOpenArticle={handleOpenArticle}
      />

      {/* Floating Discover Bahrain AI Launcher — Kingdom of Bahrain Flag Identity */}
      <button
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-30 inline-flex items-center gap-2.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl bg-gradient-to-r from-[#C8102E] to-[#9E0C23] hover:brightness-110 text-white shadow-xl shadow-[#C8102E]/30 border border-[#E6C567]/75 transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] min-h-[46px] sm:min-h-[50px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
        aria-label={language === 'ar' ? 'فتح مساعد اكتشف البحرين الذكي' : 'Open Discover Bahrain AI Assistant'}
      >
        <BahrainFlagAiIcon size="md" animated />
        <div className="flex flex-col items-start leading-tight text-start">
          <span className="text-xs sm:text-sm font-bold tracking-tight whitespace-nowrap">
            {language === 'ar' ? 'مساعد اكتشف البحرين الذكي' : 'Discover Bahrain AI'}
          </span>
          <span className="text-xs font-medium text-white/90 tracking-wide hidden sm:inline whitespace-nowrap">
            Gemini AI · {language === 'ar' ? 'خبير البحرين' : 'Bahrain Expert'}
          </span>
        </div>
      </button>

      {/* --- Modals & Overlays --- */}

      <SearchModal
        isOpen={searchOpen}
        initialQuery={initialSearchQuery}
        onClose={() => {
          setSearchOpen(false);
          setInitialSearchQuery('');
        }}
        onSelectLandmark={(l) => setSelectedDetail({ type: 'landmark', data: l })}
        onSelectCity={(c) => setSelectedDetail({ type: 'city', data: c })}
        onSelectMuseum={(m) => setSelectedDetail({ type: 'museum', data: m })}
      />

      <FavoritesModal
        isOpen={favoritesOpen}
        onClose={() => setFavoritesOpen(false)}
        favorites={favorites}
        onRemoveFavorite={(id) => {
          dataService.toggleFavorite({ id } as FavoriteItem);
          setFavorites(dataService.getFavorites());
        }}
        onSelectItem={handleSelectFromFavorites}
      />

      <ShareModal
        isOpen={shareConfig.isOpen}
        onClose={() => setShareConfig((prev) => ({ ...prev, isOpen: false }))}
        title={shareConfig.title}
        description={shareConfig.description}
      />

      <DetailModal
        item={selectedDetail}
        onClose={() => setSelectedDetail(null)}
        isFavorite={isFavorite}
        onToggleFavorite={handleDetailToggleFavorite}
        onShare={openShare}
      />

      <AboutModal
        isOpen={aboutOpen}
        onClose={() => setAboutOpen(false)}
      />

      <SmartTouristAssistantModal
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        onSelectHotel={(h) => setSelectedDetail({ type: 'hotel', data: h })}
        onSelectLandmark={(l) => setSelectedDetail({ type: 'landmark', data: l })}
        onSelectRestaurant={(r) => setSelectedDetail({ type: 'restaurant', data: r })}
        onNavigateSection={(sec) => {
          if (sec === 'digital-transformation-bahrain') {
            handleOpenArticle();
          } else {
            if (currentView === 'article') {
              handleBackToHome();
              setTimeout(() => handleNavigate(sec), 150);
            } else {
              handleNavigate(sec);
            }
          }
        }}
      />

      <BusinessSubmissionModal
        isOpen={businessModalOpen}
        onClose={() => setBusinessModalOpen(false)}
        initialCategory={businessInitialCat}
        onSubmitted={handleDataRefresh}
      />

      <AdvertisingModal
        isOpen={advertiseOpen}
        onClose={() => setAdvertiseOpen(false)}
      />

      <AuthProfileModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
      />

      <ContactModal
        isOpen={contactConfig.isOpen}
        onClose={() => setContactConfig((prev) => ({ ...prev, isOpen: false }))}
        initialChannel={contactConfig.channel}
        initialCategory={contactConfig.category}
      />

      <AdminModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        onDataUpdated={handleDataRefresh}
      />

      <NotificationsCenterModal
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={notifications}
        onOpenAuthModal={() => setAuthOpen(true)}
        onNavigateTarget={(section) => {
          if (section === 'livechat') {
            setLiveChatOpen(true);
          } else if (section === 'mailbox') {
            setContactConfig({ isOpen: true, channel: 'contact', category: 'social_community' });
          } else if (section) {
            if (currentView === 'article') {
              handleBackToHome();
              setTimeout(() => handleNavigate(section), 120);
            } else {
              handleNavigate(section);
            }
          }
        }}
      />

      <LiveChatWidget
        enabled={platformSettings ? platformSettings.enableLiveChat !== false : true}
        isOpenExternal={liveChatOpen}
        onOpenChange={setLiveChatOpen}
        onOpenAuthModal={() => setAuthOpen(true)}
      />

    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  );
}

