/**
 * Core Domain Types for "اكتشف البحرين" (Discover Bahrain)
 */

export type ContentStatus = 'published' | 'draft' | 'archived';

export type LandmarkCategory =
  | 'history'         // 🏛️ تاريخ وتراث
  | 'archaeological'   // 🏺 مواقع أثرية
  | 'culture'         // 🎨 ثقافة وفنون
  | 'sea'             // 🌊 بحر وشواطئ
  | 'modern'          // 🏙️ معالم حديثة
  | 'religious'       // 🕌 معالم دينية
  | 'nature';         // 🌳 طبيعة

export interface SourceReference {
  nameAr: string;
  nameEn: string;
  url: string;
  verifiedOrganization: string;
}

export interface City {
  id: string;
  nameAr: string;
  nameEn: string;
  governorateAr: string;
  governorateEn: string;
  image: string;
  descriptionAr: string;
  descriptionEn: string;
  historyAr: string;
  historyEn: string;
  coordinates: [number, number]; // [lat, lng]
  landmarksCount: number;
  museumsCount: number;
  heritageCount: number;
  source: SourceReference;
  status: ContentStatus;
}

export interface Landmark {
  id: string;
  nameAr: string;
  nameEn: string;
  category: LandmarkCategory;
  cityId: string;
  cityNameAr: string;
  cityNameEn: string;
  image: string;
  gallery: string[];
  overviewAr: string;
  overviewEn: string;
  storyAr: string;
  storyEn: string;
  historyAr: string;
  historyEn: string;
  coordinates: [number, number];
  nearbyPlaces: { id?: string; nameAr: string; nameEn: string; distance: string }[];
  source: SourceReference;
  isFeatured?: boolean;
  status: ContentStatus;
}

export interface Museum {
  id: string;
  nameAr: string;
  nameEn: string;
  cityId: string;
  cityNameAr: string;
  cityNameEn: string;
  image: string;
  gallery: string[];
  descriptionAr: string;
  descriptionEn: string;
  hoursAr: string;
  hoursEn: string;
  officialUrl: string;
  source: SourceReference;
  coordinates: [number, number];
  admissionAr: string;
  admissionEn: string;
  status: ContentStatus;
}

export interface TimelineEvent {
  id: string;
  eraAr: string;
  eraEn: string;
  dateLabelAr: string;
  dateLabelEn: string;
  yearSort: number;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  image: string;
  source: SourceReference;
  significanceAr: string;
  significanceEn?: string;
}

export type HeritageCategory =
  | 'crafts'
  | 'sea'
  | 'pearling'
  | 'architecture'
  | 'souqs'
  | 'cuisine'
  | 'customs'
  | 'majalis';

export interface HeritageTopic {
  id: string;
  category: HeritageCategory;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  fullContentAr: string;
  fullContentEn: string;
  image: string;
  elements: { titleAr: string; titleEn: string; descAr: string; descEn: string }[];
  source: SourceReference;
  status: ContentStatus;
}

export interface DailyDiscovery {
  id: string;
  date: string;
  titleAr: string;
  titleEn: string;
  factAr: string;
  factEn: string;
  fullStoryAr: string;
  fullStoryEn: string;
  image: string;
  source: SourceReference;
  categoryAr: string;
  categoryEn: string;
  relatedLandmarkId?: string;
}

export type HospitalityCategory = 'hotel' | 'restaurant' | 'souq' | 'beach' | 'activity';

export interface HospitalityItem {
  id: string;
  type: HospitalityCategory;
  nameAr: string;
  nameEn: string;
  cityNameAr: string;
  cityNameEn: string;
  categoryLabelAr: string;
  categoryLabelEn: string;
  descriptionAr: string;
  descriptionEn: string;
  featuresAr: string[];
  featuresEn: string[];
  image: string;
  rating: number; // e.g. 4.8
  locationAr: string;
  locationEn: string;
  officialUrl?: string;
  source: SourceReference;
}

export interface TravelGuideFAQ {
  id: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  category: 'general' | 'family' | 'beaches' | 'culture' | 'budget';
}

export type ItemType =
  | 'city'
  | 'landmark'
  | 'museum'
  | 'heritage'
  | 'story'
  | 'hotel'
  | 'restaurant'
  | 'souq'
  | 'beach'
  | 'activity'
  | 'event';

export interface Hotel {
  id: string;
  nameAr: string;
  nameEn: string;
  areaAr: string;
  areaEn: string;
  cityId: string;
  stars: number; // 3, 4, 5
  rating: number; // e.g. 4.9
  typeCategory: 'luxury' | 'family' | 'budget' | 'resort';
  descriptionAr: string;
  descriptionEn: string;
  featuresAr: string[];
  featuresEn: string[];
  image: string;
  gallery: string[];
  phone: string;
  email: string;
  websiteUrl: string;
  bookingUrl?: string;
  locationAr: string;
  locationEn: string;
  coordinates: [number, number];
  isFeatured?: boolean;
  status: ContentStatus;
}

export type RestaurantCuisine =
  | 'bahraini'
  | 'arab'
  | 'asian'
  | 'international'
  | 'family'
  | 'luxury'
  | 'cafe'
  | 'sweets';

export interface Restaurant {
  id: string;
  nameAr: string;
  nameEn: string;
  cuisineType: RestaurantCuisine;
  cuisineLabelAr: string;
  cuisineLabelEn: string;
  areaAr: string;
  areaEn: string;
  descriptionAr: string;
  descriptionEn: string;
  workingHoursAr: string;
  workingHoursEn: string;
  phone: string;
  whatsapp?: string;
  websiteUrl?: string;
  instagramUrl?: string;
  image: string;
  gallery: string[];
  coordinates: [number, number];
  locationAr: string;
  locationEn: string;
  isFeatured?: boolean;
  status: ContentStatus;
}

export type EventTimelineCategory = 'upcoming' | 'today' | 'this_week';

export interface BahrainEvent {
  id: string;
  titleAr: string;
  titleEn: string;
  dateStrAr: string;
  dateStrEn: string;
  dateISO: string; // YYYY-MM-DD
  timeAr: string;
  timeEn: string;
  venueAr: string;
  venueEn: string;
  category: EventTimelineCategory;
  descriptionAr: string;
  descriptionEn: string;
  image: string;
  officialUrl: string;
  coordinates: [number, number];
  isFeatured?: boolean;
  status: ContentStatus;
}

export interface BusinessSubmission {
  id: string;
  businessType: 'hotel' | 'restaurant' | 'attraction' | 'business';
  businessName: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  email: string;
  city: string;
  area: string;
  address: string;
  googleMapsUrl?: string;
  websiteUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  description: string;
  services: string;
  workingHours?: string;
  stars?: number;
  cuisineType?: string;
  imageUrl?: string;
  logoUrl?: string;
  agreedTerms: boolean;
  submittedAt: number;
  status: 'pending' | 'approved' | 'rejected';
  isFeatured?: boolean;
  adminNotes?: string;
}

export interface FavoriteItem {
  id: string;
  type: ItemType;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  image: string;
  addedAt: number;
}

export type InvestmentSectorKey =
  | 'all'
  | 'fintech'
  | 'tech'
  | 'logistics'
  | 'manufacturing'
  | 'tourism'
  | 'healthcare'
  | 'realestate'
  | 'energy';

export interface InvestmentOpportunity {
  id: string;
  titleAr: string;
  titleEn: string;
  sectorAr: string;
  sectorEn: string;
  sectorKey: InvestmentSectorKey;
  descriptionAr: string;
  descriptionEn: string;
  investmentRangeAr: string;
  investmentRangeEn: string;
  locationAr: string;
  locationEn: string;
  highlightsAr: string[];
  highlightsEn: string[];
  incentivesAr: string[];
  incentivesEn: string[];
  facilitatorAr: string;
  facilitatorEn: string;
  officialUrl: string;
  image: string;
  isFeatured?: boolean;
}

export interface InvestmentAdvantage {
  id: string;
  icon: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  statNumber?: string;
  statLabelAr?: string;
  statLabelEn?: string;
}

export interface InvestorInquiry {
  id: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  whatsapp: string;
  country: string;
  sector: string;
  capitalBudget: string;
  notes: string;
  createdAt: number;
}

// ---------------------------------------------------------------------------
// Discover Bahrain Live Domain Models (Synchronized with firebase-blueprint.json)
// ---------------------------------------------------------------------------

export type LiveNewsCategory = 'news' | 'tourism' | 'offers' | 'events';
export type AdPlacement =
  | 'ticker_sponsored'
  | 'homepage_banner'
  | 'directory_featured'
  | 'section_sponsor';

export interface NewsSource {
  id: string;
  nameAr: string;
  nameEn: string;
  url: string;
  category: LiveNewsCategory;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NewsItem {
  id: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  category: LiveNewsCategory;
  sourceName: string;
  sourceUrl: string;
  publishedDate: string;
  imageUrl?: string;
  status: 'pending' | 'published' | 'rejected';
  showInTicker: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdCampaign {
  id: string;
  advertiserUid: string;
  businessName: string;
  placement: AdPlacement;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  targetUrl?: string;
  targetSection?: string;
  isSponsored: boolean;
  status: 'pending' | 'approved' | 'rejected' | 'paused';
  clicksCount: number;
  impressionsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdCampaignPrivateContact {
  advertiserUid: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  notes?: string;
  createdAt?: unknown;
}

export type CommercialDirectoryCategory =
  | 'hotel'
  | 'restaurant'
  | 'tourism_company'
  | 'car_rental'
  | 'mall'
  | 'tourist_service';

export interface DirectoryListing {
  id: string;
  ownerUid: string;
  category: CommercialDirectoryCategory;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  areaAr?: string;
  areaEn?: string;
  descriptionAr: string;
  descriptionEn: string;
  verifiedPhone?: string;
  verifiedEmail?: string;
  websiteUrl?: string;
  instagramUrl?: string;
  imageUrl?: string;
  isFeatured: boolean;
  isVerified: boolean;
  status: 'published' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DirectorySubmissionRecord {
  id: string;
  submitterUid: string;
  category: CommercialDirectoryCategory;
  businessName: string;
  contactPerson: string;
  phone: string;
  whatsapp?: string;
  email: string;
  city: string;
  area?: string;
  address?: string;
  websiteUrl?: string;
  instagramUrl?: string;
  description: string;
  services?: string;
  workingHours?: string;
  imageUrl?: string;
  agreedTerms: boolean;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AccountVisibility = 'public' | 'private';
export type AccountType = 'personal' | 'business' | 'official';
export type AdminRole = 'super_admin' | 'moderator' | 'editor';

export interface AdminUserRecord {
  uid: string;
  email: string;
  role?: AdminRole;
  createdAt?: unknown;
}

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  handle: string;
  bio?: string;
  photoURL?: string;
  city?: string;
  showCity?: boolean;
  allowFollows?: boolean;
  accountVisibility?: AccountVisibility;
  accountType?: AccountType;
  isVerified?: boolean;
  isSuspended: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CommunityPostCategory = 'experience' | 'photo' | 'question' | 'tip' | 'event';

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhotoURL?: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  category: CommunityPostCategory;
  locationTag?: string;
  likesCount: number;
  commentsCount: number;
  status: 'published' | 'pending' | 'removed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  parentId?: string;
  replyToName?: string;
  content: string;
  status: 'published' | 'removed';
  createdAt?: unknown;
}

export interface EngagementComment {
  id: string;
  targetType: 'news' | 'ad';
  targetId: string;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  parentId?: string;
  replyToName?: string;
  content: string;
  status: 'published' | 'removed';
  createdAt?: unknown;
}

export interface SavedPostRecord {
  postId: string;
  authorId: string;
  createdAt?: unknown;
}

export type NotificationType =
  | 'like'
  | 'comment'
  | 'reply'
  | 'follow'
  | 'message'
  | 'live_chat'
  | 'admin_reply'
  | 'system'
  | 'application'
  | 'inquiry';

export interface UserNotification {
  id: string;
  recipientUid: string;
  actorUid: string;
  actorName: string;
  type: NotificationType;
  titleAr: string;
  titleEn: string;
  targetSection?: string;
  targetId?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface CommunityStory {
  id: string;
  authorId: string;
  authorName: string;
  authorPhotoURL?: string;
  caption: string;
  imageUrl?: string;
  accentTheme: 'navy' | 'red' | 'gold';
  expiresAtMs: number;
  status: 'published' | 'removed';
  createdAt?: unknown;
}

export interface DirectMessageThread {
  id: string;
  uidA: string;
  uidB: string;
  nameA: string;
  nameB: string;
  lastMessage: string;
  lastSenderId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt?: unknown;
}

export interface SocialGroup {
  id: string;
  creatorUid: string;
  creatorName: string;
  groupType: 'community' | 'business_page';
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: string;
  city?: string;
  imageUrl?: string;
  websiteUrl?: string;
  isVerified: boolean;
  membersCount: number;
  status: 'published' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ModerationTargetType =
  | 'post'
  | 'comment'
  | 'user'
  | 'listing'
  | 'story'
  | 'group'
  | 'news_comment'
  | 'ad_comment'
  | 'live_chat'
  | 'inbound_mail';

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: ModerationTargetType;
  targetId: string;
  targetAuthorId?: string;
  reason: 'spam' | 'privacy_doxxing' | 'harassment' | 'misinformation' | 'other';
  details?: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type MarketplaceCategory =
  | 'electronics'
  | 'vehicles'
  | 'services'
  | 'crafts'
  | 'fashion'
  | 'home'
  | 'other';

export interface MarketplaceListing {
  id: string;
  sellerUid: string;
  sellerName: string;
  titleAr: string;
  titleEn: string;
  category: MarketplaceCategory;
  condition: 'new' | 'used' | 'service';
  priceBhd: number;
  negotiable: boolean;
  cityAr: string;
  cityEn: string;
  descriptionAr: string;
  descriptionEn: string;
  imageUrl?: string;
  isFeatured: boolean;
  status: 'published' | 'sold' | 'archived' | 'removed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type JobCategory =
  | 'tech'
  | 'finance'
  | 'hospitality'
  | 'engineering'
  | 'sales'
  | 'healthcare'
  | 'operations'
  | 'other';

export type JobEmploymentType =
  | 'full_time'
  | 'part_time'
  | 'contract'
  | 'remote'
  | 'internship';

export interface JobListing {
  id: string;
  employerUid: string;
  companyName: string;
  titleAr: string;
  titleEn: string;
  category: JobCategory;
  employmentType: JobEmploymentType;
  cityAr: string;
  cityEn: string;
  salaryRange?: string;
  descriptionAr: string;
  descriptionEn: string;
  isFeatured: boolean;
  applicationsCount: number;
  status: 'published' | 'closed' | 'removed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  employerUid: string;
  applicantUid: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  portfolioUrl?: string;
  coverLetter: string;
  status: 'submitted' | 'reviewed' | 'shortlisted' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PropertyType = 'apartment' | 'villa' | 'commercial' | 'office' | 'land';

export interface PropertyListing {
  id: string;
  agentUid: string;
  agencyName: string;
  titleAr: string;
  titleEn: string;
  listingType: 'rent' | 'sale';
  propertyType: PropertyType;
  cityAr: string;
  cityEn: string;
  areaAr?: string;
  areaEn?: string;
  priceBhd: number;
  bedrooms?: number;
  bathrooms?: number;
  areaSqm?: number;
  descriptionAr: string;
  descriptionEn: string;
  imageUrl?: string;
  isFeatured: boolean;
  status: 'published' | 'archived' | 'removed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ListingInquiry {
  id: string;
  targetType: 'marketplace' | 'property' | 'directory';
  targetId: string;
  targetTitle: string;
  ownerUid: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderPhone?: string;
  message: string;
  status: 'new' | 'replied' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventSubmission {
  id: string;
  submitterUid: string;
  organizerName: string;
  titleAr: string;
  titleEn: string;
  dateISO: string;
  timeLabel?: string;
  venueAr: string;
  venueEn: string;
  category: 'exhibition' | 'conference' | 'cultural' | 'tourism' | 'festival';
  descriptionAr: string;
  descriptionEn: string;
  officialUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessSubscription {
  id: string;
  subscriberUid: string;
  businessName: string;
  planTier: 'starter' | 'growth' | 'enterprise';
  billingCycle: 'monthly' | 'annual';
  amountBhd: number;
  status: 'pending' | 'active' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RevenueRecord {
  id: string;
  sourceType: 'advertising' | 'subscription' | 'featured_listing' | 'partnership';
  referenceId?: string;
  businessName: string;
  amountBhd: number;
  notes?: string;
  recordedBy: string;
  createdAt?: unknown;
}

export interface PlatformSettings {
  defaultLanguage: 'ar' | 'en';
  announcementAr?: string;
  announcementEn?: string;
  enableMarketplace: boolean;
  enableJobs: boolean;
  enableProperties: boolean;
  enableSocial: boolean;
  enableLiveChat?: boolean;
  enableAdminEmailAlerts?: boolean;
  enableAdminWhatsappAlerts?: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface AnalyticsDailyRecord {
  dateId: string;
  pageViews: number;
  tickerClicks: number;
  aiQueries: number;
  communityActions: number;
  updatedAt?: unknown;
}

export type InboundMailChannel = 'social' | 'contact' | 'community_hub' | 'email_gateway';
export type InboundMailCategory =
  | 'social_community'
  | 'tourism'
  | 'business'
  | 'media_press'
  | 'support'
  | 'general';
export type InboundMailPriority = 'high' | 'normal' | 'low';
export type InboundMailStatus = 'received' | 'triaged' | 'archived' | 'quarantined';
export type InboundMailReadStatus = 'new' | 'read' | 'replied';
export type DispatchDeliveryStatus = 'sent' | 'not_configured' | 'skipped' | 'failed';

export interface InboundMailMessage {
  id: string;
  toAddress: 'info@discoverbahren.com';
  direction: 'inbound_only';
  ticketRef: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  channel: InboundMailChannel;
  category: InboundMailCategory;
  priority: InboundMailPriority;
  priorityScore: number;
  spamScore: number;
  language: 'ar' | 'en';
  dedupHash: string;
  status: InboundMailStatus;
  readStatus?: InboundMailReadStatus;
  repliesCount?: number;
  lastReplyPreview?: string;
  lastRepliedAt?: unknown;
  emailAlertStatus?: DispatchDeliveryStatus;
  whatsappAlertStatus?: DispatchDeliveryStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InboundMailReply {
  id: string;
  messageId: string;
  senderUid: string;
  senderName: string;
  senderRole: 'admin' | 'visitor';
  body: string;
  createdAt?: unknown;
}

export interface LiveChatSession {
  id: string;
  visitorUid: string;
  visitorName: string;
  visitorEmail?: string;
  topic: string;
  status: 'open' | 'active' | 'closed';
  unreadByAdmin: number;
  unreadByUser: number;
  lastMessage: string;
  lastSenderRole: 'user' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LiveChatMessage {
  id: string;
  sessionId: string;
  senderUid: string;
  senderName: string;
  senderRole: 'user' | 'admin';
  text: string;
  createdAt?: unknown;
}





