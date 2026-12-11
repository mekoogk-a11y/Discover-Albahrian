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
  serverTimestamp,
  writeBatch,
  increment,
  Timestamp
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AdCampaign,
  AdPlacement,
  AnalyticsDailyRecord,
  CommercialDirectoryCategory,
  CommunityPost,
  CommunityPostCategory,
  DirectoryListing,
  DirectorySubmissionRecord,
  LiveNewsCategory,
  ModerationReport,
  NewsItem,
  NewsSource,
  PostComment,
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

  async createCommunityPost(input: {
    profile: UserPublicProfile;
    content: string;
    category: CommunityPostCategory;
    imageUrl?: string;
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

  async togglePostLike(postId: string, currentlyLiked: boolean): Promise<boolean> {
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

  async addPostComment(postId: string, profile: UserPublicProfile, content: string): Promise<string> {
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
      return commentId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${postId}/comments/${commentId}`);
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

  async toggleFollowUser(targetUid: string, currentlyFollowing: boolean): Promise<boolean> {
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
    targetType: 'post' | 'comment' | 'user';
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
  // Admin Database Backup Export (JSON)
  // -------------------------------------------------------------------------
  async exportAdminBackupJson() {
    const [news, sources, ads, listings, submissions, users, reports, analytics] = await Promise.all([
      this.listAllNewsAdmin(),
      this.listNewsSourcesAdmin(),
      this.listAllAdsAdmin(),
      this.listPublishedDirectoryListings(),
      this.listDirectorySubmissionsAdmin(),
      this.listAllUsersAdmin(),
      this.listReportsAdmin(),
      this.listAnalyticsDaily()
    ]);

    return {
      exportedAt: new Date().toISOString(),
      platform: 'Discover Bahrain Live',
      counts: {
        news: news.length,
        sources: sources.length,
        ads: ads.length,
        listings: listings.length,
        submissions: submissions.length,
        users: users.length,
        reports: reports.length,
        analytics: analytics.length
      },
      data: {
        news,
        sources,
        ads,
        listings,
        submissions,
        users,
        reports,
        analytics
      }
    };
  }
};
