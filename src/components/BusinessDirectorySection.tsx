import React, { useEffect, useState, useMemo } from 'react';
import {
  Building2,
  Hotel,
  UtensilsCrossed,
  Compass,
  Car,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  Megaphone,
  Plus,
  X
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { firestoreService } from '../services/firestoreService';
import { HOTELS_DATA, RESTAURANTS_DATA } from '../data/hotelsAndRestaurantsData';
import { CommercialDirectoryCategory, DirectoryListing } from '../types';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';

interface BusinessDirectorySectionProps {
  onOpenSubmitBusiness: (cat?: CommercialDirectoryCategory) => void;
  onOpenAdvertise: () => void;
}

export const BusinessDirectorySection: React.FC<BusinessDirectorySectionProps> = ({
  onOpenSubmitBusiness,
  onOpenAdvertise
}) => {
  const { language } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<'all' | CommercialDirectoryCategory>('all');
  const [approvedListings, setApprovedListings] = useState<DirectoryListing[]>([]);
  const [selectedListing, setSelectedListing] = useState<DirectoryListing | null>(null);

  useEffect(() => {
    firestoreService
      .listPublishedDirectoryListings()
      .then(setApprovedListings)
      .catch(() => setApprovedListings([]));
  }, []);

  // Merge admin-approved Firestore directory listings with verified core Bahrain directory records
  const allListings = useMemo<DirectoryListing[]>(() => {
    const coreHotels: DirectoryListing[] = HOTELS_DATA.map((h) => ({
      id: `core-hotel-${h.id}`,
      ownerUid: 'verified_platform',
      category: 'hotel',
      nameAr: h.nameAr,
      nameEn: h.nameEn,
      cityAr: h.locationAr,
      cityEn: h.locationEn,
      areaAr: h.areaAr,
      areaEn: h.areaEn,
      descriptionAr: h.descriptionAr,
      descriptionEn: h.descriptionEn,
      verifiedPhone: h.phone,
      verifiedEmail: h.email,
      websiteUrl: h.websiteUrl,
      imageUrl: h.image,
      isFeatured: Boolean(h.isFeatured),
      isVerified: true,
      status: 'published'
    }));

    const coreRestaurants: DirectoryListing[] = RESTAURANTS_DATA.map((r) => ({
      id: `core-rest-${r.id}`,
      ownerUid: 'verified_platform',
      category: 'restaurant',
      nameAr: r.nameAr,
      nameEn: r.nameEn,
      cityAr: r.locationAr,
      cityEn: r.locationEn,
      areaAr: r.areaAr,
      areaEn: r.areaEn,
      descriptionAr: r.descriptionAr,
      descriptionEn: r.descriptionEn,
      verifiedPhone: r.phone,
      websiteUrl: r.websiteUrl,
      instagramUrl: r.instagramUrl,
      imageUrl: r.image,
      isFeatured: Boolean(r.isFeatured),
      isVerified: true,
      status: 'published'
    }));

    return [...approvedListings, ...coreHotels, ...coreRestaurants];
  }, [approvedListings]);

  const filtered = useMemo(() => {
    if (activeCategory === 'all') return allListings;
    return allListings.filter((item) => item.category === activeCategory);
  }, [allListings, activeCategory]);

  const categories: {
    id: 'all' | CommercialDirectoryCategory;
    labelAr: string;
    labelEn: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'all', labelAr: 'الكل', labelEn: 'All', icon: <Building2 className="w-4 h-4" /> },
    { id: 'hotel', labelAr: 'الفنادق', labelEn: 'Hotels', icon: <Hotel className="w-4 h-4" /> },
    { id: 'restaurant', labelAr: 'المطاعم', labelEn: 'Restaurants', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'tourism_company', labelAr: 'شركات السياحة', labelEn: 'Tourism Companies', icon: <Compass className="w-4 h-4" /> },
    { id: 'car_rental', labelAr: 'تأجير السيارات', labelEn: 'Car Rental', icon: <Car className="w-4 h-4" /> },
    { id: 'mall', labelAr: 'المراكز التجارية', labelEn: 'Shopping Malls', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'tourist_service', labelAr: 'الخدمات السياحية', labelEn: 'Tourist Services', icon: <Sparkles className="w-4 h-4" /> }
  ];

  const getCategoryName = (cat: CommercialDirectoryCategory) => {
    const found = categories.find((c) => c.id === cat);
    return found ? (language === 'ar' ? found.labelAr : found.labelEn) : cat;
  };

  return (
    <section id="directory" className="py-16 sm:py-20 bg-[#F4EFE4] dark:bg-[#08162E] border-b border-[#E5DEC9] dark:border-[#C59B27]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <SectionKicker
              label={language === 'ar' ? 'الدليل التجاري والسياحي المعتمد' : 'Verified Commercial Directory'}
              icon={<Building2 className="w-4 h-4 shrink-0" />}
              align="start"
              className="mb-2.5"
            />
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] tracking-tight">
              {language === 'ar'
                ? 'دليل الشركات والمنشآت السياحية في البحرين'
                : 'Bahrain Verified Business & Tourism Directory'}
            </h2>
            <KhaleejiDivider align="start" className="my-3.5" />
            <p className="text-sm sm:text-base text-[#3D4B63] dark:text-[#CBD5E1] max-w-2xl">
              {language === 'ar'
                ? 'كل منشأة جديدة تمر بمراجعة واعتماد الإدارة قبل النشر لضمان دقة البيانات وعدم وجود أي معلومات غير موثقة.'
                : 'Every business listing undergoes administrative verification before publication. Only verified contact and location records are displayed.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onOpenSubmitBusiness(activeCategory === 'all' ? 'tourism_company' : activeCategory)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'ar' ? 'أضف منشأتك للدليل' : 'Submit Business'}</span>
            </button>
            <button
              onClick={onOpenAdvertise}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B1D3A] dark:bg-[#10264C] border border-[#C59B27]/50 hover:bg-[#13294B] text-[#F5F1E8] text-xs sm:text-sm font-bold transition-colors"
            >
              <Megaphone className="w-4 h-4 text-[#E6C567]" />
              <span>{language === 'ar' ? 'أعلن معنا | Advertise' : 'Advertise With Us'}</span>
            </button>
          </div>
        </div>

        {/* 6 Commercial Categories */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                activeCategory === cat.id
                  ? 'bg-[#C8102E] text-white shadow-xs'
                  : 'bg-[#FAF7F0] dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-[#0B1D3A] dark:text-[#E2E8F0] hover:border-[#C59B27]'
              }`}
            >
              {cat.icon}
              <span>{language === 'ar' ? cat.labelAr : cat.labelEn}</span>
            </button>
          ))}
        </div>

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl p-10 text-center border border-[#E5DEC9] dark:border-[#C59B27]/25 space-y-3">
            <p className="text-base font-bold text-[#0B1D3A] dark:text-[#F5F1E8]">
              {language === 'ar'
                ? 'لا توجد منشآت معتمدة منشورة في هذا التصنيف حتى الآن.'
                : 'No admin-verified businesses published in this category yet.'}
            </p>
            <p className="text-xs text-[#3D4B63] dark:text-[#CBD5E1] max-w-lg mx-auto">
              {language === 'ar'
                ? 'نلتزم بعرض المنشآت التي تم التحقق من بياناتها فعلياً فقط. إذا كنت تمثل شركة في هذا القطاع يمكنك إرسال طلب الإدراج للمراجعة.'
                : 'We only publish real businesses after administrative verification. Submit your verified business details for review.'}
            </p>
            <button
              onClick={() => onOpenSubmitBusiness(activeCategory === 'all' ? 'tourism_company' : activeCategory)}
              className="px-5 py-2.5 rounded-xl bg-[#C8102E] text-white text-xs font-bold"
            >
              {language === 'ar' ? 'تقديم طلب إدراج منشأة' : 'Submit Verified Listing'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const title = language === 'ar' ? item.nameAr : item.nameEn;
              const desc = language === 'ar' ? item.descriptionAr : item.descriptionEn;
              const city = language === 'ar' ? item.cityAr : item.cityEn;
              return (
                <article
                  key={item.id}
                  className="khaleeji-card bg-white dark:bg-[#0B1C38] rounded-3xl border border-[#E5DEC9] dark:border-[#C59B27]/25 overflow-hidden flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="relative aspect-16/9 bg-[#F4EFE4] dark:bg-[#061124] overflow-hidden">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#0B1D3A] to-[#10264C] flex items-center justify-center text-[#E6C567]/70">
                          <Building2 className="w-10 h-10" />
                        </div>
                      )}
                      {item.isFeatured && (
                        <span className="absolute top-3 start-3 px-2.5 py-1 rounded-lg bg-[#E6C567] text-[#0B1D3A] text-xs font-bold shadow-xs">
                          {language === 'ar' ? 'إعلان مميز' : 'Featured'}
                        </span>
                      )}
                      <span className="absolute top-3 end-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700/95 text-white text-xs font-bold shadow-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'موثق' : 'Verified'}</span>
                      </span>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <span className="text-xs font-bold text-[#9E7B16] dark:text-[#E6C567] uppercase tracking-wider">
                        {getCategoryName(item.category)}
                      </span>
                      <h3 className="text-lg font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] leading-snug">
                        {title}
                      </h3>
                      <p className="text-sm text-[#3D4B63] dark:text-[#CBD5E1] line-clamp-3 leading-relaxed">{desc}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#E5DEC9]/80 dark:border-[#C59B27]/20 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-xs sm:text-sm text-[#5A677D] dark:text-[#CBD5E1] min-w-0 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#E6C567] shrink-0" />
                      <span className="truncate">{city}</span>
                    </div>
                    <button
                      onClick={() => setSelectedListing(item)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#10264C] border border-[#C59B27]/30 hover:bg-[#C8102E] dark:hover:bg-[#C8102E] text-[#F5F1E8] text-xs font-bold transition-colors shrink-0"
                    >
                      {language === 'ar' ? 'صفحة المنشأة' : 'View Profile'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Dedicated Verified Listing Profile Modal */}
      {selectedListing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#061124]/80 backdrop-blur-xs overflow-y-auto"
          onClick={() => setSelectedListing(null)}
        >
          <div
            className="bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#C59B27]/40 my-auto text-[#0B1D3A] dark:text-[#F5F1E8] max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedListing.imageUrl && (
              <div className="relative h-48 sm:h-56 bg-[#F4EFE4] dark:bg-[#061124]">
                <img
                  src={selectedListing.imageUrl}
                  alt={language === 'ar' ? selectedListing.nameAr : selectedListing.nameEn}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <button
                  onClick={() => setSelectedListing(null)}
                  className="absolute top-3 end-3 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-black/60 text-white hover:bg-black"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-[#9E7B16] dark:text-[#E6C567] uppercase tracking-wider">
                    {getCategoryName(selectedListing.category)}
                  </span>
                  <h3 className="text-xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] mt-0.5">
                    {language === 'ar' ? selectedListing.nameAr : selectedListing.nameEn}
                  </h3>
                </div>
                {!selectedListing.imageUrl && (
                  <button
                    onClick={() => setSelectedListing(null)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-[#F4EFE4] dark:bg-[#10264C] text-[#0B1D3A] dark:text-[#F5F1E8]"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-sm sm:text-base text-[#3D4B63] dark:text-[#CBD5E1] leading-relaxed">
                {language === 'ar' ? selectedListing.descriptionAr : selectedListing.descriptionEn}
              </p>

              <div className="p-4 rounded-2xl bg-[#F4EFE4] dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 space-y-2.5 text-sm text-[#0B1D3A] dark:text-[#E2E8F0]">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567] shrink-0" />
                  <span>{language === 'ar' ? selectedListing.cityAr : selectedListing.cityEn}</span>
                </div>
                {selectedListing.verifiedPhone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span dir="ltr" className="tabular-nums">{selectedListing.verifiedPhone}</span>
                  </div>
                )}
                {selectedListing.verifiedEmail && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0" />
                    <span dir="ltr" className="break-all">{selectedListing.verifiedEmail}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                {selectedListing.websiteUrl && (
                  <a
                    href={selectedListing.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <span>{language === 'ar' ? 'الموقع الرسمي' : 'Official Website'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {selectedListing.instagramUrl && (
                  <a
                    href={selectedListing.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B1D3A] dark:bg-[#10264C] border border-[#C59B27]/35 hover:opacity-90 text-white text-xs sm:text-sm font-bold transition-opacity"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
