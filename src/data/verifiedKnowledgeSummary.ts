/**
 * Pure text/JSON knowledge catalog for Discover Bahrain Live & Gemini AI Grounding.
 * Intentionally contains ZERO image asset imports so it is safely usable in both Node/tsx server.ts and Vite browser bundles.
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
    summaryAr: 'مزايا الاستثمار في البحرين: تملك أجنبي 100%، ضرائب تنافسية 0%، دعم تمكين، الإقامة الذهبية، وقطاعات FinTech والذكاء الاصطناعي والخدمات اللوجستية والسياحة.',
    summaryEn: 'Investment advantages: 100% foreign ownership, 0% non-oil corporate tax, Tamkeen grants, Golden Residency, FinTech, Cloud/AI, logistics, and tourism sectors.'
  },
  {
    id: 'digital-transformation-bahrain',
    titleAr: 'مقال التحول الرقمي والذكاء الاصطناعي في البحرين',
    titleEn: 'Digital Transformation & AI in Bahrain Article',
    summaryAr: 'تقرير تقني شامل بقلم كمال جعفر زكريا موسى حول الحوسبة السحابية، الذكاء الاصطناعي، والأمن السيبراني في البحرين.',
    summaryEn: 'In-depth technical article by Kamal Gafar Zakaria Musa covering Cloud-First policy, AI, and cybersecurity in Bahrain.'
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
    summaryAr: 'الأسواق الشعبية، الشواطئ، والأنشطة البحرية والصحراوية في البحرين.',
    summaryEn: 'Traditional souqs, public and resort beaches, and sea/desert activities across Bahrain.'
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
    summaryAr: 'دليل يضم الفنادق، المطاعم، شركات السياحة، تأجير السيارات، المراكز التجارية، والخدمات السياحية المعتمدة.',
    summaryEn: 'Verified directory covering Hotels, Restaurants, Tourism Companies, Car Rentals, Shopping Malls, and Tourist Services.'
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
    id: 'museums',
    titleAr: 'المتاحف البحرينية',
    titleEn: 'Museums of Bahrain',
    summaryAr: 'متحف البحرين الوطني، متحف موقع قلعة البحرين، بيت القرآن، وغيرها من المتاحف المعتمدة.',
    summaryEn: 'Bahrain National Museum, Qal’at al-Bahrain Site Museum, Beit Al Quran, and heritage museums.'
  },
  {
    id: 'community',
    titleAr: 'مجتمع البحرين التفاعلي',
    titleEn: 'Bahrain Community Network',
    summaryAr: 'شبكة تواصل آمنة لتبادل التجارب السياحية والصور والنصائح في مملكة البحرين.',
    summaryEn: 'Moderated social community for sharing travel experiences, photography, tips, and local questions.'
  }
];

export const VERIFIED_KNOWLEDGE_ITEMS = {
  platform: {
    nameAr: 'اكتشف البحرين لايف (Discover Bahrain Live)',
    nameEn: 'Discover Bahrain Live',
    founder: 'كمال جعفر زكريا (Kamal Gafar Zakaria)',
    officialSources: [
      { name: 'Bahrain Authority for Culture & Antiquities (BACA)', url: 'https://culture.gov.bh' },
      { name: 'Bahrain Tourism & Exhibitions Authority (BTEA)', url: 'https://btea.bh' },
      { name: 'UNESCO World Heritage Centre — Bahrain', url: 'https://whc.unesco.org/en/statesparties/bh' },
      { name: 'Bahrain Economic Development Board (EDB)', url: 'https://www.bahrainedb.com' },
      { name: 'Pearling Path Official Portal', url: 'https://pearlingpath.bh' }
    ]
  },
  cities: [
    { id: 'manama', nameAr: 'المنامة', nameEn: 'Manama', highlights: 'Bab Al Bahrain, Manama Souq, Bahrain Bay, Qal’at al-Bahrain (Karbabad), Bahrain Financial Harbour' },
    { id: 'muharraq', nameAr: 'المحرق', nameEn: 'Muharraq', highlights: 'UNESCO Pearling Path (3.5km, 16 sites), Souq Al Qaisariya, Bu Maher Fort, Shaikh Ebrahim Centre' },
    { id: 'riffa', nameAr: 'الرفاع', nameEn: 'Riffa', highlights: 'Riffa Fort (Sheikh Salman bin Ahmed Al Fateh Fort), Hunainiya Valley' },
    { id: 'aali', nameAr: 'عالي', nameEn: 'Aali', highlights: 'Royal Dilmun Burial Mounds (UNESCO), Traditional Aali Pottery Kilns' },
    { id: 'sitra', nameAr: 'سترة', nameEn: 'Sitra', highlights: 'Traditional dhow fishing harbors, coastal palm groves, natural springs' },
    { id: 'zallaq', nameAr: 'الزلاق', nameEn: 'Zallaq', highlights: 'Zallaq Coastline, Al Areen Wildlife Park, Bahrain International Circuit (Sakhir), Tree of Life' }
  ],
  hotels: [
    { nameAr: 'فندق فورسيزونز خليج البحرين', nameEn: 'Four Seasons Hotel Bahrain Bay', area: 'Bahrain Bay, Manama', stars: 5, phone: '+973 1711 5000', website: 'https://www.fourseasons.com/bahrain/' },
    { nameAr: 'فندق وسبا ريتز-كارلتون البحرين', nameEn: 'The Ritz-Carlton, Bahrain', area: 'Seef District, Manama', stars: 5, phone: '+973 1758 0000', website: 'https://www.ritzcarlton.com/en/hotels/middle-east/bahrain' },
    { nameAr: 'منتجع وسبا قصر العرين', nameEn: 'Al Areen Palace & Spa', area: 'Sakhir / Zallaq', stars: 5, phone: '+973 1784 5000', website: 'https://www.alareenpalace.com' },
    { nameAr: 'فندق ذا ميرشانت هاوس', nameEn: 'The Merchant House Manama', area: 'Bab Al Bahrain, Manama', stars: 5, phone: '+973 1667 1000', website: 'https://themerchanthouse.bh' },
    { nameAr: 'فندق الخليج البحرين للمؤتمرات', nameEn: 'The Gulf Hotel Bahrain Convention & Spa', area: 'Adliya, Manama', stars: 5, phone: '+973 1771 3000', website: 'https://www.gulfhotelbahrain.com' },
    { nameAr: 'منتجع وسبا سوفيتل البحرين زلاق تالاسا', nameEn: 'Sofitel Bahrain Zallaq Thalassa Sea & Spa', area: 'Zallaq Beach', stars: 5, phone: '+973 1763 6363', website: 'https://all.accor.com/hotel/6722/index.en.shtml' },
    { nameAr: 'فندق سويس-بل هوتيل سيف البحرين', nameEn: 'Swiss-Belhotel Seef Bahrain', area: 'Seef District, Manama', stars: 4, phone: '+973 6631 0000', website: 'https://www.swiss-belhotel.com' }
  ],
  restaurants: [
    { nameAr: 'مقهى ومطعم حاجي الشعبي', nameEn: 'Haji Traditional Cafe & Restaurant', area: 'Old Manama Souq', phone: '+973 1721 0647', hours: '5:30 AM - 9:00 PM' },
    { nameAr: 'مطعم ومثلجات نصيف (1920)', nameEn: 'Naseef Restaurant & Ice Cream', area: 'Bab Al Bahrain / Muharraq', phone: '+973 1720 8888', hours: '8:00 AM - 11:30 PM' },
    { nameAr: 'زعفران من جنا', nameEn: 'Saffron by Jena', area: 'Souq Al Qaisariya, Muharraq', phone: '+973 1362 3191', hours: '8:00 AM - 10:00 PM' },
    { nameAr: 'مطعم كت للشيف وولفغانغ بوك', nameEn: 'CUT by Wolfgang Puck', area: 'Four Seasons Bahrain Bay', phone: '+973 1711 5044', hours: '12:30 PM - 11:30 PM' },
    { nameAr: 'لومي كافيه', nameEn: 'Lumee Street Cafe', area: 'Al Aali Mall (Seef) / The Avenues', phone: '+973 1743 4300', hours: '8:30 AM - 11:30 PM' },
    { nameAr: 'كافيه ليلو', nameEn: 'Café Lilou', area: 'Adliya Block 338', phone: '+973 1771 4440', hours: '8:00 AM - Midnight' },
    { nameAr: 'مطعم فيلا ماماز', nameEn: 'Villa Mamas Restaurant', area: 'Al Markh / Saar', officialUrl: 'https://villamamas.com' }
  ],
  events: [
    { titleAr: 'سباق جائزة البحرين الكبرى للفورمولا 1', titleEn: 'Formula 1 Gulf Air Bahrain Grand Prix', venue: 'Bahrain International Circuit (BIC), Sakhir', url: 'https://www.bahraingp.com' },
    { titleAr: 'مهرجان ربيع الثقافة الدولي', titleEn: 'Spring of Culture Festival', venue: 'Bahrain National Theatre & Cultural Venues', url: 'https://www.springofculture.org' },
    { titleAr: 'مهرجان البحرين للطعام', titleEn: 'Bahrain Food Festival', venue: 'Marassi Beach, Diyar Al Muharraq', url: 'https://btea.bh' },
    { titleAr: 'مهرجان التراث السنوي', titleEn: 'Annual Bahrain Heritage Festival', venue: 'Heritage Village, Arad / Muharraq', url: 'https://culture.gov.bh' }
  ],
  investmentHighlights: [
    '100% foreign ownership permitted in most commercial and industrial sectors',
    '0% personal income tax and 0% non-oil corporate tax',
    'Direct land connection to Saudi Arabia via King Fahd Causeway',
    'Tamkeen grants and Golden Residency options for investors',
    'Key sectors: FinTech (CBB Sandbox), Cloud-First & AI Data Centers (AWS Region), Logistics (BLZ & Khalifa Bin Salman Port)'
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
