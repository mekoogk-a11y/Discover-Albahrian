/**
 * Pure text/JSON knowledge catalog for Discover Bahrain Live & Gemini AI Grounding.
 * Intentionally contains ZERO image asset imports so it is safely usable in both Node/tsx server.ts,
 * Vercel serverless functions, and Vite browser bundles.
 */

export interface VerifiedSiteSectionRef {
  id: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
}

export const VERIFIED_SITE_SECTIONS: VerifiedSiteSectionRef[] = [
  {
    id: 'hero',
    titleAr: 'الرئيسية — اكتشف البحرين',
    titleEn: 'Home — Discover Bahrain',
    summaryAr: 'بوابة اكتشف البحرين الرسمية للسياحة والتراث والاستثمار والمجتمع.',
    summaryEn: 'Discover Bahrain portal for tourism, heritage, investment, and community.'
  },
  {
    id: 'investment',
    titleAr: 'الاستثمار في البحرين',
    titleEn: 'Invest in Bahrain',
    summaryAr:
      'مزايا الاستثمار في البحرين: تملك أجنبي 100%، ضرائب تنافسية 0%، دعم تمكين، الإقامة الذهبية، وقطاعات FinTech والذكاء الاصطناعي والخدمات اللوجستية والسياحة.',
    summaryEn:
      'Investment advantages: 100% foreign ownership, 0% non-oil corporate tax, Tamkeen grants, Golden Residency, FinTech, Cloud/AI, logistics, and tourism sectors.'
  },
  {
    id: 'digital-transformation-bahrain',
    titleAr: 'مقال التحول الرقمي والذكاء الاصطناعي في البحرين',
    titleEn: 'Digital Transformation & AI in Bahrain Article',
    summaryAr:
      'تقرير تقني شامل بقلم كمال جعفر زكريا موسى حول الحوسبة السحابية، الذكاء الاصطناعي، والأمن السيبراني في البحرين.',
    summaryEn:
      'In-depth technical article by Kamal Gafar Zakaria Musa covering Cloud-First policy, AI, and cybersecurity in Bahrain.'
  },
  {
    id: 'hotels',
    titleAr: 'الفنادق والمنتجعات',
    titleEn: 'Hotels & Resorts',
    summaryAr: 'دليل الفنادق والمنتجعات المعتمدة في المنامة والسيف والزلاق وباب البحرين.',
    summaryEn: 'Verified hotels and resorts across Manama, Seef, Bahrain Bay, Zallaq, and Bab Al Bahrain.'
  },
  {
    id: 'restaurants',
    titleAr: 'المطاعم والمقاهي',
    titleEn: 'Restaurants & Cafes',
    summaryAr: 'أشهر المطاعم البحرينية الأصيلة والعالمية ومقاهي سوق المنامة والعدلية والمحرق.',
    summaryEn: 'Authentic Bahraini heritage eateries, waterfront fine dining, and cafes in Manama Souq, Adliya, and Muharraq.'
  },
  {
    id: 'hospitality',
    titleAr: 'الشواطئ والأسواق والأنشطة',
    titleEn: 'Beaches, Souqs & Activities',
    summaryAr: 'الأسواق الشعبية، المجمعات التجارية، الشواطئ، والأنشطة البحرية والصحراوية في البحرين.',
    summaryEn: 'Traditional souqs, shopping malls, public and resort beaches, and sea/desert activities across Bahrain.'
  },
  {
    id: 'events',
    titleAr: 'الفعاليات والمهرجانات',
    titleEn: 'Events & Festivals',
    summaryAr: 'سباق جائزة البحرين الكبرى للفورمولا 1، مهرجان ربيع الثقافة، مهرجان البحرين للطعام، ومهرجان التراث.',
    summaryEn: 'Formula 1 Bahrain Grand Prix, Spring of Culture, Bahrain Food Festival, and Annual Heritage Festival.'
  },
  {
    id: 'directory',
    titleAr: 'الدليل التجاري والشركات',
    titleEn: 'Commercial Business Directory',
    summaryAr:
      'دليل يضم الفنادق، المطاعم، شركات السياحة، تأجير السيارات، المراكز التجارية، والخدمات السياحية المعتمدة.',
    summaryEn:
      'Verified directory covering Hotels, Restaurants, Tourism Companies, Car Rentals, Shopping Malls, and Tourist Services.'
  },
  {
    id: 'landmarks',
    titleAr: 'المعالم السياحية والتاريخية',
    titleEn: 'Historical & Cultural Landmarks',
    summaryAr: 'قلعة البحرين، طريق اللؤلؤ في المحرق، باب البحرين، تلال مدافن دلمون، وشجرة الحياة.',
    summaryEn: 'Qal’at al-Bahrain, Pearling Path in Muharraq, Bab Al Bahrain, Dilmun Burial Mounds, and Tree of Life.'
  },
  {
    id: 'cities',
    titleAr: 'مدن ومحافظات البحرين',
    titleEn: 'Cities & Regions of Bahrain',
    summaryAr: 'المنامة، المحرق، الرفاع، عالي، سترة، والزلاق.',
    summaryEn: 'Manama, Muharraq, Riffa, Aali, Sitra, and Zallaq.'
  },
  {
    id: 'heritage',
    titleAr: 'التراث والثقافة البحرينية',
    titleEn: 'Bahraini Heritage & Culture',
    summaryAr: 'حضارة دلمون، الغوص على اللؤلؤ، الحرف التقليدية في عالي وبني جمرة، والضيافة البحرينية.',
    summaryEn: 'Dilmun civilization, pearling heritage, Aali pottery, Bani Jamrah textiles, and traditional Bahraini hospitality.'
  },
  {
    id: 'museums',
    titleAr: 'المتاحف البحرينية',
    titleEn: 'Museums of Bahrain',
    summaryAr: 'متحف البحرين الوطني، متحف موقع قلعة البحرين، بيت القرآن، وغيرها من المتاحف المعتمدة.',
    summaryEn: 'Bahrain National Museum, Qal’at al-Bahrain Site Museum, Beit Al Quran, and heritage museums.'
  },
  {
    id: 'map',
    titleAr: 'الخريطة السياحية التفاعلية',
    titleEn: 'Interactive Bahrain Map',
    summaryAr: 'خريطة تفاعلية لاستكشاف المعالم والمدن والفنادق في مملكة البحرين.',
    summaryEn: 'Interactive map to explore landmarks, cities, and hospitality across Bahrain.'
  },
  {
    id: 'community',
    titleAr: 'مجتمع البحرين التفاعلي',
    titleEn: 'Bahrain Community Network',
    summaryAr: 'شبكة تواصل آمنة لتبادل التجارب السياحية والصور والنصائح في مملكة البحرين.',
    summaryEn: 'Moderated social community for sharing travel experiences, photography, tips, and local questions.'
  },
  {
    id: 'news',
    titleAr: 'بوابة أخبار البحرين المباشرة',
    titleEn: 'Bahrain Live News Portal',
    summaryAr: 'أخبار البحرين المعتمدة من مصادر رسمية وموثقة مع ملخصات ثنائية اللغة وروابط المصادر.',
    summaryEn: 'Verified Bahrain news portal with source-attributed summaries across tourism, business, and events.'
  },
  {
    id: 'marketplace',
    titleAr: 'سوق البحرين المفتوح',
    titleEn: 'Bahrain Marketplace & Classifieds',
    summaryAr: 'إعلانات مبوبة لبيع وشراء المنتجات والخدمات والحرف في البحرين مع استفسارات خاصة محمية.',
    summaryEn: 'Moderated classifieds marketplace across electronics, vehicles, crafts, and services with private inquiries.'
  },
  {
    id: 'jobs',
    titleAr: 'بوابة وظائف البحرين',
    titleEn: 'Bahrain Jobs & Careers',
    summaryAr: 'فرص العمل والتوظيف في مختلف القطاعات بالبحرين مع تقديم طلبات توظيف خاصة وآمنة.',
    summaryEn: 'Verified Bahrain career openings across hospitality, fintech, tech, and engineering with private applications.'
  },
  {
    id: 'properties',
    titleAr: 'عقارات البحرين',
    titleEn: 'Bahrain Real Estate & Properties',
    summaryAr: 'دليل الشقق والفلل والمكاتب والعقارات للإيجار والبيع في مناطق البحرين المختلفة.',
    summaryEn: 'Apartments, villas, commercial offices, and land for rent or sale across Bahrain with private agent inquiries.'
  }
];

export const VERIFIED_KNOWLEDGE_ITEMS = {
  platform: {
    nameAr: 'اكتشف البحرين لايف (Discover Bahrain Live)',
    nameEn: 'Discover Bahrain Live',
    founder: 'كمال جعفر زكريا (Kamal Gafar Zakaria)',
    officialSources: [
      { name: 'Kingdom of Bahrain National Portal', url: 'https://www.bahrain.bh' },
      { name: 'Bahrain Authority for Culture & Antiquities (BACA)', url: 'https://culture.gov.bh' },
      { name: 'Bahrain Tourism & Exhibitions Authority (BTEA)', url: 'https://btea.bh' },
      { name: 'UNESCO World Heritage Centre — Bahrain', url: 'https://whc.unesco.org/en/statesparties/bh' },
      { name: 'Bahrain Economic Development Board (EDB)', url: 'https://www.bahrainedb.com' },
      { name: 'Pearling Path Official Portal', url: 'https://pearlingpath.bh' },
      { name: 'Bahrain International Airport (BAH)', url: 'https://www.bahrainairport.bh' },
      { name: 'Sijilat Business Licensing Portal', url: 'https://www.sijilat.bh' },
      { name: 'Tamkeen Labour Fund', url: 'https://www.tamkeen.bh' }
    ]
  },
  cities: [
    {
      id: 'manama',
      nameAr: 'المنامة',
      nameEn: 'Manama',
      highlights:
        'Bab Al Bahrain, Old Manama Souq, Bahrain Bay, Qal’at al-Bahrain (Karbabad), Bahrain Financial Harbour, Bahrain National Museum, Al Fateh Grand Mosque'
    },
    {
      id: 'muharraq',
      nameAr: 'المحرق',
      nameEn: 'Muharraq',
      highlights:
        'UNESCO Pearling Path (3.5km, 16 historic sites), Souq Al Qaisariya, Bu Maher Fort, Shaikh Ebrahim Centre, Arad Fort, Bahrain International Airport'
    },
    {
      id: 'riffa',
      nameAr: 'الرفاع',
      nameEn: 'Riffa',
      highlights: 'Riffa Fort (Sheikh Salman bin Ahmed Al Fateh Fort), Hunainiya Valley'
    },
    {
      id: 'aali',
      nameAr: 'عالي',
      nameEn: 'Aali',
      highlights: 'Royal Dilmun Burial Mounds (UNESCO World Heritage), Traditional Aali Pottery Kilns'
    },
    {
      id: 'sitra',
      nameAr: 'سترة',
      nameEn: 'Sitra',
      highlights: 'Traditional dhow fishing harbors, coastal palm groves, natural springs'
    },
    {
      id: 'zallaq',
      nameAr: 'الزلاق والصخير',
      nameEn: 'Zallaq & Sakhir',
      highlights:
        'Bilaj Al Jazayer & Zallaq Coastline, Al Areen Wildlife Park & Reserve, Bahrain International Circuit (F1 Sakhir), Tree of Life (Shajarat-al-Hayat)'
    }
  ],
  landmarksAndHeritage: [
    {
      nameAr: 'قلعة البحرين (موقع اليونسكو)',
      nameEn: 'Qal’at al-Bahrain (UNESCO World Heritage Site)',
      area: 'Karbabad, Northern Coast',
      summary: 'Ancient Dilmun capital harbor and 16th-century coastal fortress with an adjacent interactive Site Museum.'
    },
    {
      nameAr: 'طريق اللؤلؤ في المحرق (اليونسكو)',
      nameEn: 'Pearling Path in Muharraq (UNESCO World Heritage Site)',
      area: 'Muharraq',
      summary: '3.5 km trail linking Bu Maher Fort, Siyadi House, historic merchant residences, and offshore oyster beds.'
    },
    {
      nameAr: 'تلال مدافن دلمون (اليونسكو)',
      nameEn: 'Dilmun Burial Mounds (UNESCO World Heritage Site)',
      area: 'Aali & Hamad Town',
      summary: 'Thousands of ancient Bronze Age tumuli representing the 4,000-year-old Dilmun civilization.'
    },
    {
      nameAr: 'باب البحرين',
      nameEn: 'Bab Al Bahrain',
      area: 'Central Manama',
      summary: 'Historic 1945 gateway arch leading into the Old Manama Souq.'
    },
    {
      nameAr: 'جامع الفاتح الكبير',
      nameEn: 'Al Fateh Grand Mosque',
      area: 'Juffair, Manama',
      summary: 'One of the largest mosques in Bahrain welcoming visitors for cultural guided tours outside prayer times.'
    },
    {
      nameAr: 'شجرة الحياة',
      nameEn: 'Tree of Life (Shajarat-al-Hayat)',
      area: 'Sakhir Desert',
      summary: 'Over 400-year-old Prosopis cineraria tree thriving solitary in the southern desert near Jebel Al Dukhan.'
    },
    {
      nameAr: 'تراث وحرف البحرين',
      nameEn: 'Bahraini Culture & Traditional Crafts',
      area: 'Aali, Bani Jamrah, Muharraq',
      summary: 'Famous for Aali pottery workshops, Bani Jamrah traditional woven textiles/bishts, Bahraini Halwa, Gahwa hospitality, and dhow boatbuilding.'
    }
  ],
  hotels: [
    {
      nameAr: 'فندق فورسيزونز خليج البحرين',
      nameEn: 'Four Seasons Hotel Bahrain Bay',
      area: 'Bahrain Bay, Manama',
      stars: 5,
      phone: '+973 1711 5000',
      website: 'https://www.fourseasons.com/bahrain/'
    },
    {
      nameAr: 'فندق وسبا ريتز-كارلتون البحرين',
      nameEn: 'The Ritz-Carlton, Bahrain',
      area: 'Seef District, Manama',
      stars: 5,
      phone: '+973 1758 0000',
      website: 'https://www.ritzcarlton.com/en/hotels/middle-east/bahrain'
    },
    {
      nameAr: 'منتجع وسبا قصر العرين',
      nameEn: 'Al Areen Palace & Spa',
      area: 'Sakhir / Zallaq',
      stars: 5,
      phone: '+973 1784 5000',
      website: 'https://www.alareenpalace.com'
    },
    {
      nameAr: 'فندق ذا ميرشانت هاوس',
      nameEn: 'The Merchant House Manama',
      area: 'Bab Al Bahrain, Manama',
      stars: 5,
      phone: '+973 1667 1000',
      website: 'https://themerchanthouse.bh'
    },
    {
      nameAr: 'فندق الخليج البحرين للمؤتمرات',
      nameEn: 'The Gulf Hotel Bahrain Convention & Spa',
      area: 'Adliya, Manama',
      stars: 5,
      phone: '+973 1771 3000',
      website: 'https://www.gulfhotelbahrain.com'
    },
    {
      nameAr: 'منتجع وسبا سوفيتل البحرين زلاق تالاسا',
      nameEn: 'Sofitel Bahrain Zallaq Thalassa Sea & Spa',
      area: 'Zallaq Beach',
      stars: 5,
      phone: '+973 1763 6363',
      website: 'https://all.accor.com/hotel/6722/index.en.shtml'
    },
    {
      nameAr: 'فندق سويس-بل هوتيل سيف البحرين',
      nameEn: 'Swiss-Belhotel Seef Bahrain',
      area: 'Seef District, Manama',
      stars: 4,
      phone: '+973 6631 0000',
      website: 'https://www.swiss-belhotel.com'
    }
  ],
  restaurants: [
    {
      nameAr: 'مقهى ومطعم حاجي الشعبي',
      nameEn: 'Haji Traditional Cafe & Restaurant',
      area: 'Old Manama Souq',
      phone: '+973 1721 0647',
      hours: '5:30 AM - 9:00 PM'
    },
    {
      nameAr: 'مطعم ومثلجات نصيف (1920)',
      nameEn: 'Naseef Restaurant & Ice Cream',
      area: 'Bab Al Bahrain / Muharraq',
      phone: '+973 1720 8888',
      hours: '8:00 AM - 11:30 PM'
    },
    {
      nameAr: 'زعفران من جنا',
      nameEn: 'Saffron by Jena',
      area: 'Souq Al Qaisariya, Muharraq',
      phone: '+973 1362 3191',
      hours: '8:00 AM - 10:00 PM'
    },
    {
      nameAr: 'مطعم كت للشيف وولفغانغ بوك',
      nameEn: 'CUT by Wolfgang Puck',
      area: 'Four Seasons Bahrain Bay',
      phone: '+973 1711 5044',
      hours: '12:30 PM - 11:30 PM'
    },
    {
      nameAr: 'لومي كافيه',
      nameEn: 'Lumee Street Cafe',
      area: 'Al Aali Mall (Seef) / The Avenues',
      phone: '+973 1743 4300',
      hours: '8:30 AM - 11:30 PM'
    },
    {
      nameAr: 'كافيه ليلو',
      nameEn: 'Café Lilou',
      area: 'Adliya Block 338',
      phone: '+973 1771 4440',
      hours: '8:00 AM - Midnight'
    },
    {
      nameAr: 'مطعم فيلا ماماز',
      nameEn: 'Villa Mamas Restaurant',
      area: 'Al Markh / Saar',
      officialUrl: 'https://villamamas.com'
    }
  ],
  shoppingMallsAndSouqs: [
    {
      nameAr: 'سوق المنامة القديم',
      nameEn: 'Old Manama Souq',
      area: 'Central Manama (behind Bab Al Bahrain)',
      summary: 'Historic traditional bazaar known for 21k gold jewelry, spices, Bahraini halwa, textiles, and traditional cafes.'
    },
    {
      nameAr: 'سوق القيصرية التاريخي',
      nameEn: 'Souq Al Qaisariya',
      area: 'Muharraq (along the Pearling Path)',
      summary: 'Historic waterfront market famous for pearl shops, traditional sweets, spices, and heritage tea rooms.'
    },
    {
      nameAr: 'الأفنيوز - البحرين',
      nameEn: 'The Avenues Bahrain',
      area: 'Bahrain Bay Waterfront, Manama',
      summary: 'Waterfront shopping, dining, and leisure promenade overlooking Bahrain Bay.'
    },
    {
      nameAr: 'سيتي سنتر البحرين',
      nameEn: 'City Centre Bahrain',
      area: 'Seef District, Manama',
      summary: 'Major premier shopping, entertainment, cinema, and dining destination in the Seef District.'
    },
    {
      nameAr: 'مجمع السيف',
      nameEn: 'Seef Mall',
      area: 'Seef District, Manama',
      summary: 'Popular family mall featuring retail outlets, dining, and indoor leisure.'
    },
    {
      nameAr: 'مودا مول',
      nameEn: 'Moda Mall',
      area: 'Bahrain World Trade Center, Manama',
      summary: 'Luxury fashion and fine-dining retail destination located at the iconic twin-turbine Bahrain World Trade Center.'
    },
    {
      nameAr: 'مراسي جاليريا',
      nameEn: 'Marassi Galleria',
      area: 'Diyar Al Muharraq / Marassi Beach',
      summary: 'Modern beachfront retail and hospitality destination connected directly to Marassi Beachfront.'
    }
  ],
  airportsAndTransport: [
    {
      nameAr: 'مطار البحرين الدولي (BAH)',
      nameEn: 'Bahrain International Airport (BAH)',
      area: 'Muharraq Island',
      officialUrl: 'https://www.bahrainairport.bh',
      summary: 'Primary international aviation gateway of the Kingdom of Bahrain with modern terminal facilities connected to Manama via highway and bridge crossings.'
    },
    {
      nameAr: 'جسر الملك فهد',
      nameEn: 'King Fahd Causeway',
      area: 'West Coast linking Bahrain (Al Jasra) to Saudi Arabia (Al Khobar)',
      summary: '25 km causeway providing direct overland road connectivity between the Kingdom of Bahrain and the Kingdom of Saudi Arabia.'
    },
    {
      nameAr: 'المواصلات العامة وسيارات الأجرة',
      nameEn: 'Public Buses & Licensed Taxis',
      officialUrl: 'https://bahrainbus.bh',
      summary: 'Scheduled public bus network operated across Bahrain governorates alongside licensed metered airport/city taxis and regulated ride-hailing apps.'
    }
  ],
  events: [
    {
      titleAr: 'سباق جائزة البحرين الكبرى للفورمولا 1',
      titleEn: 'Formula 1 Gulf Air Bahrain Grand Prix',
      venue: 'Bahrain International Circuit (BIC), Sakhir',
      url: 'https://www.bahraingp.com'
    },
    {
      titleAr: 'مهرجان ربيع الثقافة الدولي',
      titleEn: 'Spring of Culture Festival',
      venue: 'Bahrain National Theatre & Cultural Venues',
      url: 'https://www.springofculture.org'
    },
    {
      titleAr: 'مهرجان البحرين للطعام',
      titleEn: 'Bahrain Food Festival',
      venue: 'Marassi Beach, Diyar Al Muharraq',
      url: 'https://btea.bh'
    },
    {
      titleAr: 'مهرجان التراث السنوي',
      titleEn: 'Annual Bahrain Heritage Festival',
      venue: 'Heritage Village, Arad / Muharraq',
      url: 'https://culture.gov.bh'
    }
  ],
  investmentHighlights: [
    '100% foreign ownership permitted in most commercial and industrial sectors via Sijilat (https://www.sijilat.bh)',
    '0% personal income tax and 0% non-oil corporate tax across general business sectors',
    'Direct land connection to Saudi Arabia via King Fahd Causeway and maritime access via Khalifa Bin Salman Port & Bahrain Logistics Zone (BLZ)',
    'Tamkeen grants (https://www.tamkeen.bh) and Golden Residency options for qualified investors and talent',
    'Key sectors supported by Bahrain EDB (https://www.bahrainedb.com): FinTech (CBB Regulatory Sandbox), Cloud-First & AI Data Centers (AWS Middle East Bahrain Region), Tourism, and Financial Services'
  ]
};

export const DEFAULT_VERIFIED_RSS_SOURCES = [
  {
    id: 'google-news-bahrain-ar',
    nameAr: 'أخبار البحرين والسياحة (Google News AR)',
    nameEn: 'Bahrain Tourism & Local News (Google News AR)',
    url: 'https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%A8%D8%AD%D8%B1%D9%8A%D9%86+%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%AD%D8%A9+OR+%D8%A7%D9%84%D9%85%D9%86%D8%A7%D9%85%D8%A9&hl=ar&gl=BH&ceid=BH:ar',
    category: 'tourism' as const
  },
  {
    id: 'google-news-bahrain-en',
    nameAr: 'أخبار البحرين والسياحة بالانجليزية (Google News EN)',
    nameEn: 'Bahrain Tourism & Manama News (Google News EN)',
    url: 'https://news.google.com/rss/search?q=Bahrain+tourism+OR+Manama+when:7d&hl=en-US&gl=US&ceid=US:en',
    category: 'news' as const
  }
];
