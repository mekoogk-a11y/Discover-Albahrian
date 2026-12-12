import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  increment,
  Timestamp,
  type Unsubscribe
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AccountType,
  AdCampaign,
  AdPlacement,
  AdminRole,
  AdminUserRecord,
  AnalyticsDailyRecord,
  BusinessSubscription,
  CommercialDirectoryCategory,
  CommunityPost,
  CommunityPostCategory,
  CommunityStory,
  DirectMessage,
  DirectMessageThread,
  DirectoryListing,
  DirectorySubmissionRecord,
  EventSubmission,
  JobApplication,
  JobCategory,
  JobEmploymentType,
  JobListing,
  ListingInquiry,
  LiveNewsCategory,
  MarketplaceCategory,
  MarketplaceListing,
  ModerationReport,
  NewsItem,
  NewsSource,
  NotificationType,
  PlatformSettings,
  PostComment,
  PropertyListing,
  PropertyType,
  RevenueRecord,
  SocialGroup,
  UserNotification,
  UserPublicProfile
} from '../types';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

function getTodayDateId(): string {
  return new Date().toISOString().slice(0, 10);
}

export function extractTimestampMs(ts: unknown): number {
  if (!ts) return 0;
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  if (typeof ts === 'number') return ts;
  return 0;
}

/**
 * Anti-doxxing safeguard: detects unauthorized sharing of private phone numbers or emails inside community text.
 */
export function containsPersonalContactInfo(text: string): boolean {
  const emailPattern = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
  const phonePattern = /(?:\+?\d[\d\s\-()]{6,}\d)/;
  return emailPattern.test(text) || phonePattern.test(text);
}

export const firestoreService = {
  // -------------------------------------------------------------------------
  // Analytics (Bounded aggregate counters)
  // -------------------------------------------------------------------------
  async trackEvent(field: 'pageViews' | 'tickerClicks' | 'aiQueries' | 'communityActions') {
    if (!auth.currentUser) return;
    const dateId = getTodayDateId();
    const ref = doc(db, 'analytics_daily', dateId);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          dateId,
          pageViews: field === 'pageViews' ? 1 : 0,
          tickerClicks: field === 'tickerClicks' ? 1 : 0,
          aiQueries: field === 'aiQueries' ? 1 : 0,
          communityActions: field === 'communityActions' ? 1 : 0,
          updatedAt: serverTimestamp()
        });
      } else {
        await updateDoc(ref, {
          [field]: increment(1),
          updatedAt: serverTimestamp()
        });
      }
    } catch {
      // Non-blocking analytics failure should never disrupt UX
    }
  },

  async listAnalyticsDaily(): Promise<AnalyticsDailyRecord[]> {
    try {
      const snap = await getDocs(query(collection(db, 'analytics_daily'), limit(30)));
      return snap.docs
        .map((d) => d.data() as AnalyticsDailyRecord)
        .sort((a, b) => b.dateId.localeCompare(a.dateId));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'analytics_daily');
    }
  },

  // -------------------------------------------------------------------------
  // Live News & Verified Sources
  // -------------------------------------------------------------------------
  async listPublishedNews(): Promise<NewsItem[]> {
    try {
      const q = query(
        collection(db, 'news_items'),
        where('status', '==', 'published'),
        limit(40)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<NewsItem, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'news_items');
    }
  },

  async listAllNewsAdmin(): Promise<NewsItem[]> {
    try {
      const snap = await getDocs(query(collection(db, 'news_items'), limit(80)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<NewsItem, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'news_items');
    }
  },

  async createNewsItemAdmin(input: {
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
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Admin login required');
    const id = makeDocId('news');
    try {
      const payload: Record<string, unknown> = {
        titleAr: input.titleAr.trim().slice(0, 200),
        titleEn: input.titleEn.trim().slice(0, 200),
        summaryAr: input.summaryAr.trim().slice(0, 1200),
        summaryEn: input.summaryEn.trim().slice(0, 1200),
        category: input.category,
        sourceName: input.sourceName.trim().slice(0, 120),
        sourceUrl: input.sourceUrl.trim().slice(0, 600),
        publishedDate: input.publishedDate.trim().slice(0, 80),
        status: input.status,
        showInTicker: input.showInTicker,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.imageUrl?.trim()) {
        payload.imageUrl = input.imageUrl.trim().slice(0, 500);
      }
      await setDoc(doc(db, 'news_items', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `news_items/${id}`);
    }
  },

  async updateNewsStatusAdmin(
    newsId: string,
    updates: { status?: 'pending' | 'published' | 'rejected'; showInTicker?: boolean }
  ) {
    try {
      await updateDoc(doc(db, 'news_items', newsId), {
        ...updates,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `news_items/${newsId}`);
    }
  },

  async deleteNewsItemAdmin(newsId: string) {
    try {
      await deleteDoc(doc(db, 'news_items', newsId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `news_items/${newsId}`);
    }
  },

  async listNewsSourcesAdmin(): Promise<NewsSource[]> {
    try {
      const snap = await getDocs(query(collection(db, 'news_sources'), limit(30)));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsSource, 'id'>) }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'news_sources');
    }
  },

  async createNewsSourceAdmin(input: {
    nameAr: string;
    nameEn: string;
    url: string;
    category: LiveNewsCategory;
  }): Promise<string> {
    const id = makeDocId('src');
    try {
      await setDoc(doc(db, 'news_sources', id), {
        nameAr: input.nameAr.trim().slice(0, 100),
        nameEn: input.nameEn.trim().slice(0, 100),
        url: input.url.trim().slice(0, 500),
        category: input.category,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `news_sources/${id}`);
    }
  },

  async toggleNewsSourceAdmin(sourceId: string, isActive: boolean) {
    try {
      await updateDoc(doc(db, 'news_sources', sourceId), {
        isActive,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `news_sources/${sourceId}`);
    }
  },

  async deleteNewsSourceAdmin(sourceId: string) {
    try {
      await deleteDoc(doc(db, 'news_sources', sourceId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `news_sources/${sourceId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Sponsored Ad Campaigns (PII Isolated)
  // -------------------------------------------------------------------------
  async listApprovedAds(): Promise<AdCampaign[]> {
    try {
      const q = query(
        collection(db, 'ad_campaigns'),
        where('status', '==', 'approved'),
        limit(30)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<AdCampaign, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'ad_campaigns');
    }
  },

  async listAllAdsAdmin(): Promise<AdCampaign[]> {
    try {
      const snap = await getDocs(query(collection(db, 'ad_campaigns'), limit(60)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<AdCampaign, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'ad_campaigns');
    }
  },

  async createAdRequest(input: {
    businessName: string;
    placement: AdPlacement;
    titleAr: string;
    titleEn: string;
    summaryAr: string;
    summaryEn: string;
    targetUrl?: string;
    targetSection?: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    notes?: string;
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to submit advertising request.');
    const id = makeDocId('ad');
    const batch = writeBatch(db);
    try {
      const publicPayload: Record<string, unknown> = {
        advertiserUid: uid,
        businessName: input.businessName.trim().slice(0, 120),
        placement: input.placement,
        titleAr: input.titleAr.trim().slice(0, 160),
        titleEn: input.titleEn.trim().slice(0, 160),
        summaryAr: input.summaryAr.trim().slice(0, 600),
        summaryEn: input.summaryEn.trim().slice(0, 600),
        isSponsored: true,
        status: 'pending',
        clicksCount: 0,
        impressionsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.targetUrl?.trim()) publicPayload.targetUrl = input.targetUrl.trim().slice(0, 500);
      if (input.targetSection?.trim()) {
        publicPayload.targetSection = input.targetSection.trim().slice(0, 80);
      }

      const privatePayload: Record<string, unknown> = {
        advertiserUid: uid,
        contactName: input.contactName.trim().slice(0, 100),
        contactEmail: input.contactEmail.trim().slice(0, 160),
        contactPhone: input.contactPhone.trim().slice(0, 40),
        createdAt: serverTimestamp()
      };
      if (input.notes?.trim()) privatePayload.notes = input.notes.trim().slice(0, 600);

      batch.set(doc(db, 'ad_campaigns', id), publicPayload);
      batch.set(doc(db, 'ad_campaigns', id, 'private', 'contact'), privatePayload);
      await batch.commit();
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `ad_campaigns/${id}`);
    }
  },

  async updateAdStatusAdmin(adId: string, status: 'pending' | 'approved' | 'rejected' | 'paused') {
    try {
      await updateDoc(doc(db, 'ad_campaigns', adId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `ad_campaigns/${adId}`);
    }
  },

  async deleteAdAdmin(adId: string) {
    try {
      await deleteDoc(doc(db, 'ad_campaigns', adId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `ad_campaigns/${adId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Commercial Directory & Business Submissions
  // -------------------------------------------------------------------------
  async listPublishedDirectoryListings(): Promise<DirectoryListing[]> {
    try {
      const q = query(
        collection(db, 'directory_listings'),
        where('status', '==', 'published'),
        limit(80)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<DirectoryListing, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'directory_listings');
    }
  },

  async listDirectorySubmissionsAdmin(): Promise<DirectorySubmissionRecord[]> {
    try {
      const snap = await getDocs(query(collection(db, 'directory_submissions'), limit(60)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<DirectorySubmissionRecord, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'directory_submissions');
    }
  },

  async submitDirectoryApplication(input: {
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
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to submit a business listing.');
    const id = makeDocId('sub');
    try {
      const payload: Record<string, unknown> = {
        submitterUid: uid,
        category: input.category,
        businessName: input.businessName.trim().slice(0, 120),
        contactPerson: input.contactPerson.trim().slice(0, 100),
        phone: input.phone.trim().slice(0, 40),
        email: input.email.trim().slice(0, 160),
        city: input.city.trim().slice(0, 80),
        description: input.description.trim().slice(0, 1200),
        agreedTerms: Boolean(input.agreedTerms),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.whatsapp?.trim()) payload.whatsapp = input.whatsapp.trim().slice(0, 40);
      if (input.area?.trim()) payload.area = input.area.trim().slice(0, 100);
      if (input.address?.trim()) payload.address = input.address.trim().slice(0, 240);
      if (input.websiteUrl?.trim()) payload.websiteUrl = input.websiteUrl.trim().slice(0, 400);
      if (input.instagramUrl?.trim()) payload.instagramUrl = input.instagramUrl.trim().slice(0, 400);
      if (input.services?.trim()) payload.services = input.services.trim().slice(0, 400);
      if (input.workingHours?.trim()) payload.workingHours = input.workingHours.trim().slice(0, 120);
      if (input.imageUrl?.trim()) payload.imageUrl = input.imageUrl.trim().slice(0, 500);

      await setDoc(doc(db, 'directory_submissions', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `directory_submissions/${id}`);
    }
  },

  async approveSubmissionAdmin(submission: DirectorySubmissionRecord, isFeatured = false) {
    const batch = writeBatch(db);
    const listingId = makeDocId('dir');
    try {
      batch.update(doc(db, 'directory_submissions', submission.id), {
        status: 'approved',
        updatedAt: serverTimestamp()
      });

      const listingPayload: Record<string, unknown> = {
        ownerUid: submission.submitterUid,
        category: submission.category,
        nameAr: submission.businessName.slice(0, 120),
        nameEn: submission.businessName.slice(0, 120),
        cityAr: submission.city.slice(0, 80),
        cityEn: submission.city.slice(0, 80),
        descriptionAr: submission.description.slice(0, 1200),
        descriptionEn: submission.description.slice(0, 1200),
        verifiedPhone: submission.phone.slice(0, 40),
        verifiedEmail: submission.email.slice(0, 160),
        isFeatured,
        isVerified: true,
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (submission.area) {
        listingPayload.areaAr = submission.area.slice(0, 100);
        listingPayload.areaEn = submission.area.slice(0, 100);
      }
      if (submission.websiteUrl) listingPayload.websiteUrl = submission.websiteUrl.slice(0, 400);
      if (submission.instagramUrl) {
        listingPayload.instagramUrl = submission.instagramUrl.slice(0, 400);
      }
      if (submission.imageUrl) listingPayload.imageUrl = submission.imageUrl.slice(0, 500);

      batch.set(doc(db, 'directory_listings', listingId), listingPayload);
      await batch.commit();
      return listingId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `directory_submissions/${submission.id}`);
    }
  },

  async rejectSubmissionAdmin(submissionId: string, adminNotes = '') {
    try {
      await updateDoc(doc(db, 'directory_submissions', submissionId), {
        status: 'rejected',
        adminNotes: adminNotes.slice(0, 400),
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `directory_submissions/${submissionId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Bahrain Community Social Network
  // -------------------------------------------------------------------------
  async listCommunityPosts(): Promise<CommunityPost[]> {
    try {
      const q = query(
        collection(db, 'posts'),
        where('status', '==', 'published'),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityPost, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'posts');
    }
  },

  async listCommunityMembers(): Promise<UserPublicProfile[]> {
    try {
      const q = query(
        collection(db, 'users'),
        where('isSuspended', '==', false),
        limit(60)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({
        uid: d.id,
        ...(d.data() as Omit<UserPublicProfile, 'uid'>)
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  },

  async listAllUsersAdmin(): Promise<UserPublicProfile[]> {
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(100)));
      return snap.docs.map((d) => ({
        uid: d.id,
        ...(d.data() as Omit<UserPublicProfile, 'uid'>)
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  },

  async setUserSuspensionAdmin(uid: string, isSuspended: boolean) {
    try {
      await updateDoc(doc(db, 'users', uid), {
        isSuspended,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  },

  async setUserVerifiedAdmin(uid: string, isVerified: boolean, accountType?: AccountType) {
    try {
      const payload: Record<string, unknown> = {
        isVerified,
        updatedAt: serverTimestamp()
      };
      if (accountType) payload.accountType = accountType;
      await updateDoc(doc(db, 'users', uid), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  },

  async listAdminsAdmin(): Promise<AdminUserRecord[]> {
    try {
      const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
      return snap.docs.map((d) => ({
        uid: d.id,
        ...(d.data() as Omit<AdminUserRecord, 'uid'>)
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admins');
    }
  },

  async addAdminRoleAdmin(uid: string, email: string, role: AdminRole) {
    try {
      await setDoc(doc(db, 'admins', uid.trim()), {
        uid: uid.trim(),
        email: email.trim().slice(0, 160),
        role,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `admins/${uid}`);
    }
  },

  async removeAdminRoleAdmin(uid: string) {
    try {
      await deleteDoc(doc(db, 'admins', uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
    }
  },

  async createCommunityPost(input: {
    profile: UserPublicProfile;
    content: string;
    category: CommunityPostCategory;
    imageUrl?: string;
    videoUrl?: string;
    locationTag?: string;
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required');
    if (containsPersonalContactInfo(input.content)) {
      throw new Error(
        'حرصاً على الخصوصية، يمنع نشر أرقام الهواتف أو البريد الإلكتروني في المنشورات العامة. / Sharing personal phone numbers or emails in public posts is not allowed.'
      );
    }

    const postId = makeDocId('post');
    const batch = writeBatch(db);
    try {
      const postPayload: Record<string, unknown> = {
        authorId: uid,
        authorName: input.profile.displayName.slice(0, 60),
        authorHandle: input.profile.handle.slice(0, 32),
        content: input.content.trim().slice(0, 2000),
        category: input.category,
        likesCount: 0,
        commentsCount: 0,
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.profile.photoURL) {
        postPayload.authorPhotoURL = input.profile.photoURL.slice(0, 500);
      }
      if (input.imageUrl?.trim()) {
        postPayload.imageUrl = input.imageUrl.trim().slice(0, 500);
      }
      if (input.videoUrl?.trim()) {
        postPayload.videoUrl = input.videoUrl.trim().slice(0, 500);
      }
      if (input.locationTag?.trim()) {
        postPayload.locationTag = input.locationTag.trim().slice(0, 80);
      }

      batch.set(doc(db, 'posts', postId), postPayload);
      batch.update(doc(db, 'users', uid), {
        postsCount: increment(1),
        updatedAt: serverTimestamp()
      });
      await batch.commit();
      this.trackEvent('communityActions');
      return postId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${postId}`);
    }
  },

  async deleteCommunityPost(postId: string) {
    try {
      await deleteDoc(doc(db, 'posts', postId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `posts/${postId}`);
    }
  },

  async setPostStatusAdmin(postId: string, status: 'published' | 'pending' | 'removed') {
    try {
      await updateDoc(doc(db, 'posts', postId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
    }
  },

  async hasLikedPost(postId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    try {
      const snap = await getDoc(doc(db, 'posts', postId, 'likes', uid));
      return snap.exists();
    } catch {
      return false;
    }
  },

  async togglePostLike(
    postId: string,
    currentlyLiked: boolean,
    notifyTarget?: { authorId: string; actorName: string }
  ): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to like posts.');
    const batch = writeBatch(db);
    const likeRef = doc(db, 'posts', postId, 'likes', uid);
    const postRef = doc(db, 'posts', postId);
    try {
      if (currentlyLiked) {
        batch.delete(likeRef);
        batch.update(postRef, {
          likesCount: increment(-1),
          updatedAt: serverTimestamp()
        });
      } else {
        batch.set(likeRef, {
          userId: uid,
          createdAt: serverTimestamp()
        });
        batch.update(postRef, {
          likesCount: increment(1),
          updatedAt: serverTimestamp()
        });
      }
      await batch.commit();
      this.trackEvent('communityActions');
      if (!currentlyLiked && notifyTarget && notifyTarget.authorId !== uid) {
        this.createNotification({
          recipientUid: notifyTarget.authorId,
          actorName: notifyTarget.actorName,
          type: 'like',
          titleAr: `أعجب ${notifyTarget.actorName} بمنشورك`,
          titleEn: `${notifyTarget.actorName} liked your post`,
          targetSection: 'community',
          targetId: postId
        });
      }
      return !currentlyLiked;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `posts/${postId}/likes/${uid}`);
    }
  },

  async listPostComments(postId: string): Promise<PostComment[]> {
    try {
      const q = query(
        collection(db, 'posts', postId, 'comments'),
        where('postId', '==', postId),
        where('status', '==', 'published'),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PostComment, 'id'>) }))
        .sort((a, b) => extractTimestampMs(a.createdAt) - extractTimestampMs(b.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `posts/${postId}/comments`);
    }
  },

  async addPostComment(
    postId: string,
    profile: UserPublicProfile,
    content: string,
    postAuthorId?: string
  ): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to comment.');
    if (containsPersonalContactInfo(content)) {
      throw new Error(
        'حرصاً على الخصوصية، يمنع نشر أرقام الهواتف أو البريد الإلكتروني في التعليقات. / Sharing personal phone numbers or emails in comments is not allowed.'
      );
    }
    const commentId = makeDocId('cmt');
    const batch = writeBatch(db);
    try {
      const payload: Record<string, unknown> = {
        postId,
        authorId: uid,
        authorName: profile.displayName.slice(0, 60),
        content: content.trim().slice(0, 800),
        status: 'published',
        createdAt: serverTimestamp()
      };
      if (profile.photoURL) payload.authorPhotoURL = profile.photoURL.slice(0, 500);

      batch.set(doc(db, 'posts', postId, 'comments', commentId), payload);
      batch.update(doc(db, 'posts', postId), {
        commentsCount: increment(1),
        updatedAt: serverTimestamp()
      });
      await batch.commit();
      this.trackEvent('communityActions');
      if (postAuthorId && postAuthorId !== uid) {
        this.createNotification({
          recipientUid: postAuthorId,
          actorName: profile.displayName,
          type: 'comment',
          titleAr: `علّق ${profile.displayName} على منشورك`,
          titleEn: `${profile.displayName} commented on your post`,
          targetSection: 'community',
          targetId: postId
        });
      }
      return commentId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${postId}/comments/${commentId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Saved Posts (Bookmarks)
  // -------------------------------------------------------------------------
  async listSavedPostIds(): Promise<string[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, 'saved_posts'), limit(60)));
      return snap.docs.map((d) => d.id);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/saved_posts`);
    }
  },

  async toggleSavePost(postId: string, authorId: string, currentlySaved: boolean): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to save posts.');
    const ref = doc(db, 'users', uid, 'saved_posts', postId);
    try {
      if (currentlySaved) {
        await deleteDoc(ref);
        return false;
      }
      await setDoc(ref, {
        postId,
        authorId,
        createdAt: serverTimestamp()
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/saved_posts/${postId}`);
    }
  },

  // -------------------------------------------------------------------------
  // User Notifications
  // -------------------------------------------------------------------------
  async createNotification(input: {
    recipientUid: string;
    actorName: string;
    type: NotificationType;
    titleAr: string;
    titleEn: string;
    targetSection?: string;
    targetId?: string;
  }) {
    const actorUid = auth.currentUser?.uid;
    if (!actorUid || !input.recipientUid || actorUid === input.recipientUid) return;
    const notifId = makeDocId('ntf');
    try {
      const payload: Record<string, unknown> = {
        recipientUid: input.recipientUid,
        actorUid,
        actorName: input.actorName.trim().slice(0, 80) || 'Member',
        type: input.type,
        titleAr: input.titleAr.trim().slice(0, 180),
        titleEn: input.titleEn.trim().slice(0, 180),
        isRead: false,
        createdAt: serverTimestamp()
      };
      if (input.targetSection) payload.targetSection = input.targetSection.slice(0, 80);
      if (input.targetId) payload.targetId = input.targetId.slice(0, 128);
      await setDoc(doc(db, 'users', input.recipientUid, 'notifications', notifId), payload);
    } catch {
      // Non-blocking notification failure should not interrupt UX
    }
  },

  async listMyNotifications(): Promise<UserNotification[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    try {
      const snap = await getDocs(
        query(
          collection(db, 'users', uid, 'notifications'),
          where('recipientUid', '==', uid),
          limit(40)
        )
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<UserNotification, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`);
    }
  },

  async markNotificationRead(notifId: string) {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    try {
      await updateDoc(doc(db, 'users', uid, 'notifications', notifId), { isRead: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications/${notifId}`);
    }
  },

  async markAllNotificationsRead(notifications: UserNotification[]) {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const unread = notifications.filter((n) => !n.isRead).slice(0, 25);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'users', uid, 'notifications', n.id), { isRead: true });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications`);
    }
  },

  // -------------------------------------------------------------------------
  // Social Stories (24h Highlights)
  // -------------------------------------------------------------------------
  async listStories(): Promise<CommunityStory[]> {
    try {
      const snap = await getDocs(
        query(collection(db, 'stories'), where('status', '==', 'published'), limit(40))
      );
      const nowMs = Date.now();
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityStory, 'id'>) }))
        .filter((s) => s.expiresAtMs > nowMs)
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'stories');
    }
  },

  async createStory(input: {
    profile: UserPublicProfile;
    caption: string;
    imageUrl?: string;
    accentTheme: 'navy' | 'red' | 'gold';
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to share a story.');
    if (containsPersonalContactInfo(input.caption)) {
      throw new Error(
        'يمنع نشر أرقام الهواتف أو البريد في القصص العامة. / Sharing phone numbers or emails in public stories is not allowed.'
      );
    }
    const id = makeDocId('sty');
    try {
      const payload: Record<string, unknown> = {
        authorId: uid,
        authorName: input.profile.displayName.slice(0, 60),
        caption: input.caption.trim().slice(0, 300),
        accentTheme: input.accentTheme,
        expiresAtMs: Date.now() + 24 * 60 * 60 * 1000,
        status: 'published',
        createdAt: serverTimestamp()
      };
      if (input.profile.photoURL) payload.authorPhotoURL = input.profile.photoURL.slice(0, 500);
      if (input.imageUrl?.trim()) payload.imageUrl = input.imageUrl.trim().slice(0, 500);
      await setDoc(doc(db, 'stories', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `stories/${id}`);
    }
  },

  async deleteStory(storyId: string) {
    try {
      await deleteDoc(doc(db, 'stories', storyId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `stories/${storyId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Private Direct Messaging (Participant-Locked)
  // -------------------------------------------------------------------------
  makeDmThreadId(uid1: string, uid2: string): string {
    return [uid1, uid2].sort().join('__');
  },

  async listMyDmThreads(): Promise<DirectMessageThread[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    try {
      const [snapA, snapB] = await Promise.all([
        getDocs(query(collection(db, 'dm_threads'), where('uidA', '==', uid), limit(30))),
        getDocs(query(collection(db, 'dm_threads'), where('uidB', '==', uid), limit(30)))
      ]);
      const map = new Map<string, DirectMessageThread>();
      for (const d of [...snapA.docs, ...snapB.docs]) {
        map.set(d.id, { id: d.id, ...(d.data() as Omit<DirectMessageThread, 'id'>) });
      }
      return Array.from(map.values()).sort(
        (a, b) => extractTimestampMs(b.updatedAt) - extractTimestampMs(a.updatedAt)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'dm_threads');
    }
  },

  subscribeDmMessages(
    threadId: string,
    onData: (messages: DirectMessage[]) => void,
    onError?: (err: unknown) => void
  ): Unsubscribe {
    const q = query(
      collection(db, 'dm_threads', threadId, 'messages'),
      where('threadId', '==', threadId),
      limit(60)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<DirectMessage, 'id'>) }))
          .sort((a, b) => extractTimestampMs(a.createdAt) - extractTimestampMs(b.createdAt));
        onData(list);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  },

  async sendDirectMessage(input: {
    myProfile: UserPublicProfile;
    targetProfile: UserPublicProfile;
    text: string;
  }): Promise<string> {
    const myUid = auth.currentUser?.uid;
    if (!myUid) throw new Error('Sign in required to send direct messages.');
    if (myUid === input.targetProfile.uid) throw new Error('Cannot message yourself.');
    const trimmed = input.text.trim().slice(0, 1200);
    if (!trimmed) throw new Error('Message text is required.');

    const sortedUids = [myUid, input.targetProfile.uid].sort();
    const uidA = sortedUids[0];
    const uidB = sortedUids[1];
    const nameA = uidA === myUid ? input.myProfile.displayName : input.targetProfile.displayName;
    const nameB = uidB === myUid ? input.myProfile.displayName : input.targetProfile.displayName;
    const threadId = `${uidA}__${uidB}`;
    const threadRef = doc(db, 'dm_threads', threadId);
    const msgId = makeDocId('msg');

    try {
      const existingSnap = await getDoc(threadRef);
      if (!existingSnap.exists()) {
        await setDoc(threadRef, {
          uidA,
          uidB,
          nameA: nameA.slice(0, 60),
          nameB: nameB.slice(0, 60),
          lastMessage: trimmed.slice(0, 500),
          lastSenderId: myUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } else {
        await updateDoc(threadRef, {
          lastMessage: trimmed.slice(0, 500),
          lastSenderId: myUid,
          updatedAt: serverTimestamp()
        });
      }

      await setDoc(doc(db, 'dm_threads', threadId, 'messages', msgId), {
        threadId,
        senderId: myUid,
        senderName: input.myProfile.displayName.slice(0, 60),
        text: trimmed,
        createdAt: serverTimestamp()
      });

      this.createNotification({
        recipientUid: input.targetProfile.uid,
        actorName: input.myProfile.displayName,
        type: 'message',
        titleAr: `رسالة خاصة جديدة من ${input.myProfile.displayName}`,
        titleEn: `New private message from ${input.myProfile.displayName}`,
        targetSection: 'community',
        targetId: threadId
      });

      return threadId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `dm_threads/${threadId}/messages/${msgId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Social Groups & Verified Business Pages
  // -------------------------------------------------------------------------
  async listSocialGroups(): Promise<SocialGroup[]> {
    try {
      const snap = await getDocs(
        query(collection(db, 'social_groups'), where('status', '==', 'published'), limit(50))
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SocialGroup, 'id'>) }))
        .sort((a, b) => b.membersCount - a.membersCount);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'social_groups');
    }
  },

  async createSocialGroup(input: {
    profile: UserPublicProfile;
    groupType: 'community' | 'business_page';
    nameAr: string;
    nameEn: string;
    descriptionAr: string;
    descriptionEn: string;
    category: string;
    city?: string;
    websiteUrl?: string;
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to create a group or business page.');
    if (input.nameAr.trim().length < 2 || input.nameEn.trim().length < 2) {
      throw new Error('Group name must be at least 2 characters.');
    }
    if (input.descriptionAr.trim().length < 5 || input.descriptionEn.trim().length < 5) {
      throw new Error('Description must be at least 5 characters.');
    }

    const groupId = makeDocId('grp');
    const batch = writeBatch(db);
    try {
      const groupPayload: Record<string, unknown> = {
        creatorUid: uid,
        creatorName: input.profile.displayName.slice(0, 60),
        groupType: input.groupType,
        nameAr: input.nameAr.trim().slice(0, 100),
        nameEn: input.nameEn.trim().slice(0, 100),
        descriptionAr: input.descriptionAr.trim().slice(0, 600),
        descriptionEn: input.descriptionEn.trim().slice(0, 600),
        category: input.category.trim().slice(0, 60),
        isVerified: false,
        membersCount: 1,
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.city?.trim()) groupPayload.city = input.city.trim().slice(0, 60);
      if (input.websiteUrl?.trim()) groupPayload.websiteUrl = input.websiteUrl.trim().slice(0, 400);

      batch.set(doc(db, 'social_groups', groupId), groupPayload);
      batch.set(doc(db, 'social_groups', groupId, 'members', uid), {
        groupId,
        uid,
        displayName: input.profile.displayName.slice(0, 60),
        role: 'owner',
        createdAt: serverTimestamp()
      });
      await batch.commit();
      return groupId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `social_groups/${groupId}`);
    }
  },

  async hasJoinedGroup(groupId: string): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) return false;
    try {
      const snap = await getDoc(doc(db, 'social_groups', groupId, 'members', uid));
      return snap.exists();
    } catch {
      return false;
    }
  },

  async toggleJoinGroup(
    groupId: string,
    profile: UserPublicProfile,
    currentlyMember: boolean
  ): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to join groups.');
    const batch = writeBatch(db);
    const memberRef = doc(db, 'social_groups', groupId, 'members', uid);
    const groupRef = doc(db, 'social_groups', groupId);
    try {
      if (currentlyMember) {
        batch.delete(memberRef);
        batch.update(groupRef, {
          membersCount: increment(-1),
          updatedAt: serverTimestamp()
        });
      } else {
        batch.set(memberRef, {
          groupId,
          uid,
          displayName: profile.displayName.slice(0, 60),
          role: 'member',
          createdAt: serverTimestamp()
        });
        batch.update(groupRef, {
          membersCount: increment(1),
          updatedAt: serverTimestamp()
        });
      }
      await batch.commit();
      return !currentlyMember;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `social_groups/${groupId}/members/${uid}`);
    }
  },

  async setGroupVerifiedAdmin(groupId: string, isVerified: boolean) {
    try {
      await updateDoc(doc(db, 'social_groups', groupId), {
        isVerified,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `social_groups/${groupId}`);
    }
  },

  async listMyFollowingIds(): Promise<string[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, 'following'), limit(50)));
      return snap.docs.map((d) => d.id);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/following`);
    }
  },

  async toggleFollowUser(
    targetUid: string,
    currentlyFollowing: boolean,
    actorName?: string
  ): Promise<boolean> {
    const myUid = auth.currentUser?.uid;
    if (!myUid) throw new Error('Sign in required to follow members.');
    if (myUid === targetUid) throw new Error('Cannot follow yourself.');

    const batch = writeBatch(db);
    const followingRef = doc(db, 'users', myUid, 'following', targetUid);
    const followerRef = doc(db, 'users', targetUid, 'followers', myUid);
    const targetUserRef = doc(db, 'users', targetUid);
    const myUserRef = doc(db, 'users', myUid);

    try {
      if (currentlyFollowing) {
        batch.delete(followingRef);
        batch.delete(followerRef);
        batch.update(targetUserRef, {
          followersCount: increment(-1),
          updatedAt: serverTimestamp()
        });
        batch.update(myUserRef, {
          followingCount: increment(-1),
          updatedAt: serverTimestamp()
        });
      } else {
        batch.set(followingRef, { uid: targetUid, createdAt: serverTimestamp() });
        batch.set(followerRef, { uid: myUid, createdAt: serverTimestamp() });
        batch.update(targetUserRef, {
          followersCount: increment(1),
          updatedAt: serverTimestamp()
        });
        batch.update(myUserRef, {
          followingCount: increment(1),
          updatedAt: serverTimestamp()
        });
      }
      await batch.commit();
      if (!currentlyFollowing && actorName) {
        this.createNotification({
          recipientUid: targetUid,
          actorName,
          type: 'follow',
          titleAr: `بدأ ${actorName} بمتابعتك`,
          titleEn: `${actorName} started following you`,
          targetSection: 'community',
          targetId: myUid
        });
      }
      return !currentlyFollowing;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${myUid}/following/${targetUid}`);
    }
  },

  async listMyBlockedIds(): Promise<string[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, 'blocks'), limit(50)));
      return snap.docs.map((d) => d.id);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/blocks`);
    }
  },

  async toggleBlockUser(targetUid: string, currentlyBlocked: boolean): Promise<boolean> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required.');
    if (uid === targetUid) throw new Error('Cannot block yourself.');
    const ref = doc(db, 'users', uid, 'blocks', targetUid);
    try {
      if (currentlyBlocked) {
        await deleteDoc(ref);
        return false;
      }
      await setDoc(ref, {
        blockedUid: targetUid,
        createdAt: serverTimestamp()
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/blocks/${targetUid}`);
    }
  },

  async submitReport(input: {
    targetType: 'post' | 'comment' | 'user' | 'listing' | 'story' | 'group';
    targetId: string;
    targetAuthorId?: string;
    reason: 'spam' | 'privacy_doxxing' | 'harassment' | 'misinformation' | 'other';
    details?: string;
  }) {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to submit a moderation report.');
    const id = makeDocId('rep');
    try {
      const payload: Record<string, unknown> = {
        reporterId: uid,
        targetType: input.targetType,
        targetId: input.targetId.slice(0, 128),
        reason: input.reason,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.targetAuthorId) payload.targetAuthorId = input.targetAuthorId.slice(0, 128);
      if (input.details?.trim()) payload.details = input.details.trim().slice(0, 600);
      await setDoc(doc(db, 'reports', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${id}`);
    }
  },

  async listReportsAdmin(): Promise<ModerationReport[]> {
    try {
      const snap = await getDocs(query(collection(db, 'reports'), limit(60)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ModerationReport, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'reports');
    }
  },

  async updateReportStatusAdmin(
    reportId: string,
    status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken'
  ) {
    try {
      await updateDoc(doc(db, 'reports', reportId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Bahrain Marketplace (Classifieds, Zero Public PII)
  // -------------------------------------------------------------------------
  async listMarketplaceListings(): Promise<MarketplaceListing[]> {
    try {
      const snap = await getDocs(
        query(collection(db, 'marketplace_listings'), where('status', '==', 'published'), limit(60))
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<MarketplaceListing, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'marketplace_listings');
    }
  },

  async createMarketplaceListing(input: {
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
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to post a marketplace listing.');
    if (containsPersonalContactInfo(input.descriptionAr + ' ' + input.descriptionEn)) {
      throw new Error(
        'يمنع كتابة أرقام الهواتف أو الإيميلات في الوصف العام؛ يتواصل المشترون معك عبر نظام الاستفسارات المحمي. / Personal phone numbers and emails are not allowed in public descriptions; buyers reach you via protected inquiries.'
      );
    }
    const id = makeDocId('mkt');
    try {
      const payload: Record<string, unknown> = {
        sellerUid: uid,
        sellerName: input.sellerName.trim().slice(0, 80),
        titleAr: input.titleAr.trim().slice(0, 140),
        titleEn: input.titleEn.trim().slice(0, 140),
        category: input.category,
        condition: input.condition,
        priceBhd: Math.max(0, Number(input.priceBhd) || 0),
        negotiable: Boolean(input.negotiable),
        cityAr: input.cityAr.trim().slice(0, 60),
        cityEn: input.cityEn.trim().slice(0, 60),
        descriptionAr: input.descriptionAr.trim().slice(0, 1200),
        descriptionEn: input.descriptionEn.trim().slice(0, 1200),
        isFeatured: false,
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.imageUrl?.trim()) payload.imageUrl = input.imageUrl.trim().slice(0, 500);
      await setDoc(doc(db, 'marketplace_listings', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `marketplace_listings/${id}`);
    }
  },

  async updateMarketplaceStatus(listingId: string, status: 'published' | 'sold' | 'archived' | 'removed') {
    try {
      await updateDoc(doc(db, 'marketplace_listings', listingId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `marketplace_listings/${listingId}`);
    }
  },

  async deleteMarketplaceListing(listingId: string) {
    try {
      await deleteDoc(doc(db, 'marketplace_listings', listingId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `marketplace_listings/${listingId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Bahrain Jobs & Applications
  // -------------------------------------------------------------------------
  async listJobListings(): Promise<JobListing[]> {
    try {
      const snap = await getDocs(
        query(collection(db, 'job_listings'), where('status', '==', 'published'), limit(60))
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<JobListing, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'job_listings');
    }
  },

  async createJobListing(input: {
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
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to publish a job opening.');
    if (input.descriptionAr.trim().length < 10 || input.descriptionEn.trim().length < 10) {
      throw new Error('Job description must be at least 10 characters.');
    }
    const id = makeDocId('job');
    try {
      const payload: Record<string, unknown> = {
        employerUid: uid,
        companyName: input.companyName.trim().slice(0, 100),
        titleAr: input.titleAr.trim().slice(0, 140),
        titleEn: input.titleEn.trim().slice(0, 140),
        category: input.category,
        employmentType: input.employmentType,
        cityAr: input.cityAr.trim().slice(0, 60),
        cityEn: input.cityEn.trim().slice(0, 60),
        descriptionAr: input.descriptionAr.trim().slice(0, 1500),
        descriptionEn: input.descriptionEn.trim().slice(0, 1500),
        isFeatured: false,
        applicationsCount: 0,
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.salaryRange?.trim()) payload.salaryRange = input.salaryRange.trim().slice(0, 80);
      await setDoc(doc(db, 'job_listings', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `job_listings/${id}`);
    }
  },

  async updateJobStatus(jobId: string, status: 'published' | 'closed' | 'removed') {
    try {
      await updateDoc(doc(db, 'job_listings', jobId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `job_listings/${jobId}`);
    }
  },

  async submitJobApplication(input: {
    job: JobListing;
    applicantName: string;
    applicantEmail: string;
    applicantPhone: string;
    portfolioUrl?: string;
    coverLetter: string;
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to submit a job application.');
    if (input.coverLetter.trim().length < 10) {
      throw new Error('Cover letter must be at least 10 characters.');
    }
    const appId = makeDocId('app');
    const batch = writeBatch(db);
    try {
      const payload: Record<string, unknown> = {
        jobId: input.job.id,
        jobTitle: input.job.titleEn.slice(0, 140),
        employerUid: input.job.employerUid,
        applicantUid: uid,
        applicantName: input.applicantName.trim().slice(0, 100),
        applicantEmail: input.applicantEmail.trim().slice(0, 160),
        applicantPhone: input.applicantPhone.trim().slice(0, 40),
        coverLetter: input.coverLetter.trim().slice(0, 1500),
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.portfolioUrl?.trim()) payload.portfolioUrl = input.portfolioUrl.trim().slice(0, 400);

      batch.set(doc(db, 'job_applications', appId), payload);
      batch.update(doc(db, 'job_listings', input.job.id), {
        applicationsCount: increment(1),
        updatedAt: serverTimestamp()
      });
      await batch.commit();

      this.createNotification({
        recipientUid: input.job.employerUid,
        actorName: input.applicantName,
        type: 'application',
        titleAr: `طلب توظيف جديد لوظيفة ${input.job.titleAr}`,
        titleEn: `New application for ${input.job.titleEn}`,
        targetSection: 'jobs',
        targetId: input.job.id
      });
      return appId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `job_applications/${appId}`);
    }
  },

  async listMyApplications(): Promise<JobApplication[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    try {
      const snap = await getDocs(
        query(collection(db, 'job_applications'), where('applicantUid', '==', uid), limit(40))
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<JobApplication, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'job_applications');
    }
  },

  async listEmployerApplications(): Promise<JobApplication[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    try {
      const snap = await getDocs(
        query(collection(db, 'job_applications'), where('employerUid', '==', uid), limit(50))
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<JobApplication, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'job_applications');
    }
  },

  async updateApplicationStatus(
    applicationId: string,
    status: 'submitted' | 'reviewed' | 'shortlisted' | 'closed'
  ) {
    try {
      await updateDoc(doc(db, 'job_applications', applicationId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `job_applications/${applicationId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Bahrain Properties (Real Estate, Zero Public PII)
  // -------------------------------------------------------------------------
  async listPropertyListings(): Promise<PropertyListing[]> {
    try {
      const snap = await getDocs(
        query(collection(db, 'property_listings'), where('status', '==', 'published'), limit(60))
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyListing, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'property_listings');
    }
  },

  async createPropertyListing(input: {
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
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to list a property.');
    if (input.descriptionAr.trim().length < 10 || input.descriptionEn.trim().length < 10) {
      throw new Error('Property description must be at least 10 characters.');
    }
    const id = makeDocId('prop');
    try {
      const payload: Record<string, unknown> = {
        agentUid: uid,
        agencyName: input.agencyName.trim().slice(0, 100),
        titleAr: input.titleAr.trim().slice(0, 140),
        titleEn: input.titleEn.trim().slice(0, 140),
        listingType: input.listingType,
        propertyType: input.propertyType,
        cityAr: input.cityAr.trim().slice(0, 60),
        cityEn: input.cityEn.trim().slice(0, 60),
        priceBhd: Math.max(0, Number(input.priceBhd) || 0),
        descriptionAr: input.descriptionAr.trim().slice(0, 1400),
        descriptionEn: input.descriptionEn.trim().slice(0, 1400),
        isFeatured: false,
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.areaAr?.trim()) payload.areaAr = input.areaAr.trim().slice(0, 80);
      if (input.areaEn?.trim()) payload.areaEn = input.areaEn.trim().slice(0, 80);
      if (input.bedrooms !== undefined && input.bedrooms >= 0) {
        payload.bedrooms = Math.floor(input.bedrooms);
      }
      if (input.bathrooms !== undefined && input.bathrooms >= 0) {
        payload.bathrooms = Math.floor(input.bathrooms);
      }
      if (input.areaSqm !== undefined && input.areaSqm >= 1) {
        payload.areaSqm = Math.floor(input.areaSqm);
      }
      if (input.imageUrl?.trim()) payload.imageUrl = input.imageUrl.trim().slice(0, 500);
      await setDoc(doc(db, 'property_listings', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `property_listings/${id}`);
    }
  },

  async updatePropertyStatus(propertyId: string, status: 'published' | 'archived' | 'removed') {
    try {
      await updateDoc(doc(db, 'property_listings', propertyId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `property_listings/${propertyId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Private Listing Inquiries (Marketplace / Properties / Directory)
  // -------------------------------------------------------------------------
  async submitListingInquiry(input: {
    targetType: 'marketplace' | 'property' | 'directory';
    targetId: string;
    targetTitle: string;
    ownerUid: string;
    senderName: string;
    senderEmail: string;
    senderPhone?: string;
    message: string;
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to send an inquiry.');
    if (input.message.trim().length < 5) {
      throw new Error('Inquiry message must be at least 5 characters.');
    }
    const id = makeDocId('inq');
    try {
      const payload: Record<string, unknown> = {
        targetType: input.targetType,
        targetId: input.targetId.slice(0, 128),
        targetTitle: input.targetTitle.trim().slice(0, 140),
        ownerUid: input.ownerUid.slice(0, 128),
        senderUid: uid,
        senderName: input.senderName.trim().slice(0, 80),
        senderEmail: input.senderEmail.trim().slice(0, 160),
        message: input.message.trim().slice(0, 1000),
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.senderPhone?.trim()) payload.senderPhone = input.senderPhone.trim().slice(0, 40);
      await setDoc(doc(db, 'inquiries', id), payload);

      this.createNotification({
        recipientUid: input.ownerUid,
        actorName: input.senderName,
        type: 'inquiry',
        titleAr: `استفسار جديد حول: ${input.targetTitle}`,
        titleEn: `New inquiry about: ${input.targetTitle}`,
        targetSection: input.targetType === 'property' ? 'properties' : 'marketplace',
        targetId: input.targetId
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `inquiries/${id}`);
    }
  },

  async listMyInquiries(): Promise<ListingInquiry[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    try {
      const [sentSnap, receivedSnap] = await Promise.all([
        getDocs(query(collection(db, 'inquiries'), where('senderUid', '==', uid), limit(30))),
        getDocs(query(collection(db, 'inquiries'), where('ownerUid', '==', uid), limit(30)))
      ]);
      const map = new Map<string, ListingInquiry>();
      for (const d of [...sentSnap.docs, ...receivedSnap.docs]) {
        map.set(d.id, { id: d.id, ...(d.data() as Omit<ListingInquiry, 'id'>) });
      }
      return Array.from(map.values()).sort(
        (a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt)
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'inquiries');
    }
  },

  async updateInquiryStatus(inquiryId: string, status: 'new' | 'replied' | 'closed') {
    try {
      await updateDoc(doc(db, 'inquiries', inquiryId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${inquiryId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Event Submissions & Admin Moderation
  // -------------------------------------------------------------------------
  async listApprovedEventSubmissions(): Promise<EventSubmission[]> {
    try {
      const snap = await getDocs(
        query(collection(db, 'event_submissions'), where('status', '==', 'approved'), limit(40))
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<EventSubmission, 'id'>) }))
        .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'event_submissions');
    }
  },

  async listAllEventSubmissionsAdmin(): Promise<EventSubmission[]> {
    try {
      const snap = await getDocs(query(collection(db, 'event_submissions'), limit(60)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<EventSubmission, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'event_submissions');
    }
  },

  async submitEventProposal(input: {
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
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to propose a Bahrain event.');
    if (input.descriptionAr.trim().length < 10 || input.descriptionEn.trim().length < 10) {
      throw new Error('Event description must be at least 10 characters.');
    }
    const id = makeDocId('evt');
    try {
      const payload: Record<string, unknown> = {
        submitterUid: uid,
        organizerName: input.organizerName.trim().slice(0, 100),
        titleAr: input.titleAr.trim().slice(0, 160),
        titleEn: input.titleEn.trim().slice(0, 160),
        dateISO: input.dateISO.trim(),
        venueAr: input.venueAr.trim().slice(0, 120),
        venueEn: input.venueEn.trim().slice(0, 120),
        category: input.category,
        descriptionAr: input.descriptionAr.trim().slice(0, 1000),
        descriptionEn: input.descriptionEn.trim().slice(0, 1000),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.timeLabel?.trim()) payload.timeLabel = input.timeLabel.trim().slice(0, 60);
      if (input.officialUrl?.trim()) payload.officialUrl = input.officialUrl.trim().slice(0, 400);
      await setDoc(doc(db, 'event_submissions', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `event_submissions/${id}`);
    }
  },

  async moderateEventSubmissionAdmin(eventId: string, status: 'pending' | 'approved' | 'rejected') {
    try {
      await updateDoc(doc(db, 'event_submissions', eventId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `event_submissions/${eventId}`);
    }
  },

  // -------------------------------------------------------------------------
  // Commercial Subscriptions, Revenue Ledger & Global Platform Settings
  // -------------------------------------------------------------------------
  async requestSubscription(input: {
    businessName: string;
    planTier: 'starter' | 'growth' | 'enterprise';
    billingCycle: 'monthly' | 'annual';
    amountBhd: number;
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in required to request a business subscription.');
    const id = makeDocId('subp');
    try {
      await setDoc(doc(db, 'subscriptions', id), {
        subscriberUid: uid,
        businessName: input.businessName.trim().slice(0, 120),
        planTier: input.planTier,
        billingCycle: input.billingCycle,
        amountBhd: Math.max(0, Number(input.amountBhd) || 0),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `subscriptions/${id}`);
    }
  },

  async listAllSubscriptionsAdmin(): Promise<BusinessSubscription[]> {
    try {
      const snap = await getDocs(query(collection(db, 'subscriptions'), limit(60)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<BusinessSubscription, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'subscriptions');
    }
  },

  async updateSubscriptionStatusAdmin(subId: string, status: 'pending' | 'active' | 'cancelled') {
    try {
      await updateDoc(doc(db, 'subscriptions', subId), {
        status,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `subscriptions/${subId}`);
    }
  },

  async listRevenueRecordsAdmin(): Promise<RevenueRecord[]> {
    try {
      const snap = await getDocs(query(collection(db, 'revenue_records'), limit(80)));
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<RevenueRecord, 'id'>) }))
        .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'revenue_records');
    }
  },

  async addRevenueRecordAdmin(input: {
    sourceType: 'advertising' | 'subscription' | 'featured_listing' | 'partnership';
    referenceId?: string;
    businessName: string;
    amountBhd: number;
    notes?: string;
  }): Promise<string> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Admin authentication required');
    const id = makeDocId('rev');
    try {
      const payload: Record<string, unknown> = {
        sourceType: input.sourceType,
        businessName: input.businessName.trim().slice(0, 120),
        amountBhd: Math.max(0, Number(input.amountBhd) || 0),
        recordedBy: uid,
        createdAt: serverTimestamp()
      };
      if (input.referenceId?.trim()) payload.referenceId = input.referenceId.trim().slice(0, 128);
      if (input.notes?.trim()) payload.notes = input.notes.trim().slice(0, 300);
      await setDoc(doc(db, 'revenue_records', id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `revenue_records/${id}`);
    }
  },

  async getGlobalPlatformSettings(): Promise<PlatformSettings | null> {
    try {
      const snap = await getDoc(doc(db, 'platform_settings', 'global'));
      if (!snap.exists()) return null;
      return snap.data() as PlatformSettings;
    } catch {
      return null;
    }
  },

  async saveGlobalPlatformSettingsAdmin(input: Omit<PlatformSettings, 'updatedBy' | 'updatedAt'>) {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Admin authentication required');
    try {
      const payload: Record<string, unknown> = {
        defaultLanguage: input.defaultLanguage,
        enableMarketplace: Boolean(input.enableMarketplace),
        enableJobs: Boolean(input.enableJobs),
        enableProperties: Boolean(input.enableProperties),
        enableSocial: Boolean(input.enableSocial),
        updatedBy: uid,
        updatedAt: serverTimestamp()
      };
      if (input.announcementAr?.trim()) payload.announcementAr = input.announcementAr.trim().slice(0, 240);
      if (input.announcementEn?.trim()) payload.announcementEn = input.announcementEn.trim().slice(0, 240);
      await setDoc(doc(db, 'platform_settings', 'global'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platform_settings/global');
    }
  },

  // -------------------------------------------------------------------------
  // Admin Database Backup Export (JSON)
  // -------------------------------------------------------------------------
  async exportAdminBackupJson() {
    const [
      news,
      sources,
      ads,
      listings,
      submissions,
      users,
      reports,
      analytics,
      marketplace,
      jobs,
      properties,
      events,
      subscriptions,
      revenue
    ] = await Promise.all([
      this.listAllNewsAdmin(),
      this.listNewsSourcesAdmin(),
      this.listAllAdsAdmin(),
      this.listPublishedDirectoryListings(),
      this.listDirectorySubmissionsAdmin(),
      this.listAllUsersAdmin(),
      this.listReportsAdmin(),
      this.listAnalyticsDaily(),
      this.listMarketplaceListings(),
      this.listJobListings(),
      this.listPropertyListings(),
      this.listAllEventSubmissionsAdmin(),
      this.listAllSubscriptionsAdmin(),
      this.listRevenueRecordsAdmin()
    ]);

    return {
      exportedAt: new Date().toISOString(),
      platform: 'Discover Bahrain Global Ecosystem',
      counts: {
        news: news.length,
        sources: sources.length,
        ads: ads.length,
        listings: listings.length,
        submissions: submissions.length,
        users: users.length,
        reports: reports.length,
        analytics: analytics.length,
        marketplace: marketplace.length,
        jobs: jobs.length,
        properties: properties.length,
        events: events.length,
        subscriptions: subscriptions.length,
        revenue: revenue.length
      },
      data: {
        news,
        sources,
        ads,
        listings,
        submissions,
        users,
        reports,
        analytics,
        marketplace,
        jobs,
        properties,
        events,
        subscriptions,
        revenue
      }
    };
  }
};
