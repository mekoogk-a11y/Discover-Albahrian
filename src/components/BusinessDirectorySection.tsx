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
    <section id="directory" className="py-16 bg-white dark:bg-[#0B1D3A] border-b border-stone-200/80 dark:border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8102E] mb-2">
              <Building2 className="w-4 h-4" />
              <span>{language === 'ar' ? 'الدليل التجاري والسياحي المعتمد' : 'Verified Commercial Directory'}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-stone-900 dark:text-white tracking-tight">
              {language === 'ar'
                ? 'دليل الشركات والمنشآت السياحية في البحرين'
                : 'Bahrain Verified Business & Tourism Directory'}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-slate-300 max-w-2xl">
              {language === 'ar'
                ? 'كل منشأة جديدة تمر بمراجعة واعتماد الإدارة قبل النشر لضمان دقة البيانات وعدم وجود أي معلومات غير موثقة.'
                : 'Every business listing undergoes administrative verification before publication. Only verified contact and location records are displayed.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onOpenSubmitBusiness(activeCategory === 'all' ? 'tourism_company' : activeCategory)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'ar' ? 'أضف منشأتك للدليل' : 'Submit Business'}</span>
            </button>
            <button
              onClick={onOpenAdvertise}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B1D3A] dark:bg-[#13294B] border border-[#D4AF37]/40 hover:bg-[#13294B] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Megaphone className="w-4 h-4 text-[#D4AF37]" />
              <span>{language === 'ar' ? 'Advertise With Us / أعلن معنا' : 'Advertise With Us'}</span>
            </button>
          </div>
        </div>

        {/* 6 Commercial Categories */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeCategory === cat.id
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-stone-50 dark:bg-[#13294B] border border-stone-200 dark:border-white/10 text-stone-700 dark:text-slate-200 hover:bg-stone-100'
              }`}
            >
              {cat.icon}
              <span>{language === 'ar' ? cat.labelAr : cat.labelEn}</span>
            </button>
          ))}
        </div>

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="bg-[#FAF8F5] dark:bg-[#13294B] rounded-3xl p-10 text-center border border-stone-200 dark:border-white/10 space-y-3">
            <p className="text-base font-bold text-stone-900 dark:text-white">
              {language === 'ar'
                ? 'لا توجد منشآت معتمدة منشورة في هذا التصنيف حتى الآن.'
                : 'No admin-verified businesses published in this category yet.'}
            </p>
            <p className="text-xs text-stone-600 dark:text-slate-300 max-w-lg mx-auto">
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
                  className="bg-[#FAF8F5] dark:bg-[#13294B] rounded-3xl border border-stone-200 dark:border-white/10 overflow-hidden flex flex-col justify-between hover:shadow-lg transition-shadow"
                >
                  <div>
                    <div className="relative aspect-16/9 bg-stone-200 dark:bg-[#071327] overflow-hidden">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#0B1D3A] to-[#13294B] flex items-center justify-center text-white/80">
                          <Building2 className="w-10 h-10" />
                        </div>
                      )}
                      {item.isFeatured && (
                        <span className="absolute top-3 start-3 px-2.5 py-1 rounded-lg bg-[#D4AF37] text-[#0B1D3A] text-xs font-bold">
                          {language === 'ar' ? 'إعلان مميز' : 'Featured'}
                        </span>
                      )}
                      <span className="absolute top-3 end-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'موثق' : 'Verified'}</span>
                      </span>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <span className="text-xs font-bold text-[#C8102E] dark:text-[#E6C567]">
                        {getCategoryName(item.category)}
                      </span>
                      <h3 className="text-lg font-bold font-display text-stone-900 dark:text-white leading-snug">
                        {title}
                      </h3>
                      <p className="text-sm text-stone-600 dark:text-slate-300 line-clamp-3 leading-relaxed">{desc}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-stone-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-xs sm:text-sm text-stone-600 dark:text-slate-300 min-w-0 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                      <span className="truncate">{city}</span>
                    </div>
                    <button
                      onClick={() => setSelectedListing(item)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#1B3A6B] hover:bg-[#C8102E] dark:hover:bg-[#C8102E] text-white text-xs font-bold transition-colors shrink-0"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto"
          onClick={() => setSelectedListing(null)}
        >
          <div
            className="bg-white dark:bg-[#0D2142] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-stone-200 dark:border-slate-700 my-auto text-stone-900 dark:text-white max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedListing.imageUrl && (
              <div className="relative h-48 sm:h-56 bg-stone-200 dark:bg-[#071327]">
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
                  <span className="text-xs font-bold text-[#C8102E] dark:text-[#FF8A9D]">
                    {getCategoryName(selectedListing.category)}
                  </span>
                  <h3 className="text-xl font-bold font-display text-stone-900 dark:text-white mt-0.5">
                    {language === 'ar' ? selectedListing.nameAr : selectedListing.nameEn}
                  </h3>
                </div>
                {!selectedListing.imageUrl && (
                  <button
                    onClick={() => setSelectedListing(null)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-sm sm:text-base text-stone-700 dark:text-slate-200 leading-relaxed">
                {language === 'ar' ? selectedListing.descriptionAr : selectedListing.descriptionEn}
              </p>

              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 space-y-2.5 text-sm text-stone-700 dark:text-slate-200">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                  <span>{language === 'ar' ? selectedListing.cityAr : selectedListing.cityEn}</span>
                </div>
                {selectedListing.verifiedPhone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span dir="ltr">{selectedListing.verifiedPhone}</span>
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
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-[#1B3A6B] hover:opacity-90 text-white text-xs sm:text-sm font-bold transition-opacity"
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
