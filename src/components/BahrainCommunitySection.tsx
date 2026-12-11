import React, { useEffect, useState, useMemo } from 'react';
import {
  Users,
  Heart,
  MessageSquare,
  Search,
  Send,
  Image as ImageIcon,
  MapPin,
  Flag,
  Ban,
  Trash2,
  UserPlus,
  UserCheck,
  ShieldAlert,
  X,
  RefreshCw
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService, extractTimestampMs } from '../services/firestoreService';
import {
  CommunityPost,
  CommunityPostCategory,
  PostComment,
  UserPublicProfile
} from '../types';
import { AuthProfileModal } from './AuthProfileModal';

interface BahrainCommunitySectionProps {
  onOpenAuthModal: () => void;
}

export const BahrainCommunitySection: React.FC<BahrainCommunitySectionProps> = ({
  onOpenAuthModal
}) => {
  const { language } = useLanguage();
  const { user, profile, authReady } = useAuth();

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [members, setMembers] = useState<UserPublicProfile[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [commentsMap, setCommentsMap] = useState<Record<string, PostComment[]>>({});
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');

  // Composer State
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] = useState<CommunityPostCategory>('experience');
  const [postImageUrl, setPostImageUrl] = useState('');
  const [postLocation, setPostLocation] = useState('');
  const [composerError, setComposerError] = useState<string | null>(null);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Filters & Views
  const [activeView, setActiveView] = useState<'feed' | 'members'>('feed');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CommunityPostCategory>('all');
  const [loading, setLoading] = useState(false);

  // Profile Inspector & Reporting Modals
  const [inspectedUser, setInspectedUser] = useState<UserPublicProfile | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    type: 'post' | 'user';
    id: string;
    authorId?: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<
    'spam' | 'privacy_doxxing' | 'harassment' | 'misinformation' | 'other'
  >('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportStatusMsg, setReportStatusMsg] = useState<string | null>(null);

  const loadCommunityData = async () => {
    setLoading(true);
    try {
      const [fetchedPosts, fetchedMembers] = await Promise.all([
        firestoreService.listCommunityPosts().catch(() => [] as CommunityPost[]),
        firestoreService.listCommunityMembers().catch(() => [] as UserPublicProfile[])
      ]);
      setPosts(fetchedPosts);
      setMembers(fetchedMembers);

      if (user) {
        const [fIds, bIds] = await Promise.all([
          firestoreService.listMyFollowingIds().catch(() => []),
          firestoreService.listMyBlockedIds().catch(() => [])
        ]);
        setFollowingIds(fIds);
        setBlockedIds(bIds);

        // Check liked status for visible posts
        const likeChecks = await Promise.all(
          fetchedPosts.slice(0, 20).map(async (p) => [p.id, await firestoreService.hasLikedPost(p.id)] as const)
        );
        const likeMap: Record<string, boolean> = {};
        for (const [id, liked] of likeChecks) likeMap[id] = liked;
        setLikedPostIds(likeMap);
      } else {
        setFollowingIds([]);
        setBlockedIds([]);
        setLikedPostIds({});
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authReady) {
      loadCommunityData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (blockedIds.includes(post.authorId)) return false;
      if (categoryFilter !== 'all' && post.category !== categoryFilter) return false;
      if (q) {
        const matchText =
          post.content.toLowerCase().includes(q) ||
          post.authorName.toLowerCase().includes(q) ||
          post.authorHandle.toLowerCase().includes(q) ||
          (post.locationTag || '').toLowerCase().includes(q);
        if (!matchText) return false;
      }
      return true;
    });
  }, [posts, blockedIds, categoryFilter, searchQuery]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (blockedIds.includes(m.uid)) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.handle.toLowerCase().includes(q) ||
        (m.city || '').toLowerCase().includes(q)
      );
    });
  }, [members, blockedIds, searchQuery]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      onOpenAuthModal();
      return;
    }
    if (!postContent.trim()) return;
    setComposerError(null);
    setSubmittingPost(true);
    try {
      await firestoreService.createCommunityPost({
        profile,
        content: postContent,
        category: postCategory,
        imageUrl: postImageUrl,
        locationTag: postLocation
      });
      setPostContent('');
      setPostImageUrl('');
      setPostLocation('');
      await loadCommunityData();
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Unable to publish post');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    const prev = Boolean(likedPostIds[postId]);
    setLikedPostIds((m) => ({ ...m, [postId]: !prev }));
    setPosts((arr) =>
      arr.map((p) =>
        p.id === postId ? { ...p, likesCount: Math.max(0, p.likesCount + (prev ? -1 : 1)) } : p
      )
    );
    try {
      await firestoreService.togglePostLike(postId, prev);
    } catch {
      await loadCommunityData();
    }
  };

  const handleOpenComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    const list = await firestoreService.listPostComments(postId).catch(() => []);
    setCommentsMap((m) => ({ ...m, [postId]: list }));
  };

  const handleAddComment = async (postId: string) => {
    if (!user || !profile) {
      onOpenAuthModal();
      return;
    }
    if (!commentInput.trim()) return;
    try {
      await firestoreService.addPostComment(postId, profile, commentInput);
      setCommentInput('');
      const list = await firestoreService.listPostComments(postId);
      setCommentsMap((m) => ({ ...m, [postId]: list }));
      setPosts((arr) =>
        arr.map((p) => (p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p))
      );
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Comment error');
    }
  };

  const handleToggleFollow = async (targetUid: string) => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    const isCurrently = followingIds.includes(targetUid);
    await firestoreService.toggleFollowUser(targetUid, isCurrently);
    setFollowingIds((prev) =>
      isCurrently ? prev.filter((id) => id !== targetUid) : [...prev, targetUid]
    );
    await loadCommunityData();
  };

  const handleToggleBlock = async (targetUid: string) => {
    if (!user) return;
    const isBlocked = blockedIds.includes(targetUid);
    await firestoreService.toggleBlockUser(targetUid, isBlocked);
    setBlockedIds((prev) =>
      isBlocked ? prev.filter((id) => id !== targetUid) : [...prev, targetUid]
    );
    setInspectedUser(null);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !user) return;
    await firestoreService.submitReport({
      targetType: reportTarget.type,
      targetId: reportTarget.id,
      targetAuthorId: reportTarget.authorId,
      reason: reportReason,
      details: reportDetails
    });
    setReportStatusMsg(
      language === 'ar'
        ? 'تم استلام البلاغ وسيراجعه فريق الإدارة.'
        : 'Report submitted for admin moderation review.'
    );
    setTimeout(() => {
      setReportTarget(null);
      setReportDetails('');
      setReportStatusMsg(null);
    }, 1800);
  };

  const categories: { id: 'all' | CommunityPostCategory; labelAr: string; labelEn: string }[] = [
    { id: 'all', labelAr: 'أحدث المنشورات', labelEn: 'Latest Posts' },
    { id: 'experience', labelAr: 'تجارب سياحية', labelEn: 'Experiences' },
    { id: 'photo', labelAr: 'صور البحرين', labelEn: 'Photos' },
    { id: 'tip', labelAr: 'نصائح الزوار', labelEn: 'Travel Tips' },
    { id: 'question', labelAr: 'استفسارات', labelEn: 'Questions' },
    { id: 'event', labelAr: 'فعاليات', labelEn: 'Events' }
  ];

  const formatPostDate = (ts: unknown) => {
    const ms = extractTimestampMs(ts);
    if (!ms) return language === 'ar' ? 'الآن' : 'Just now';
    return new Date(ms).toLocaleDateString(language === 'ar' ? 'ar-BH' : 'en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <section id="community" className="py-16 bg-[#FAF8F5] border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8102E] mb-2">
              <Users className="w-4 h-4" />
              <span>{language === 'ar' ? 'مجتمع البحرين التفاعلي' : 'Bahrain Community Network'}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-stone-900 tracking-tight">
              {language === 'ar'
                ? 'شارك تجربتك وتواصل مع محبي البحرين'
                : 'Share Experiences & Connect Across Bahrain'}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-600 max-w-2xl">
              {language === 'ar'
                ? 'مساحة مجتمعية خاضعة للإشراف لتبادل الصور والترشيحات والنصائح السياحية. يُمنع نشر أي بيانات اتصال شخصية للآخرين.'
                : 'A moderated community space to exchange verified recommendations, photos, and questions. Sharing others’ private contact details is strictly prohibited.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenAuthModal}
              className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-[#C8102E] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              {user
                ? language === 'ar'
                  ? `ملفي (${profile?.displayName || 'عضو'})`
                  : `My Profile (${profile?.displayName || 'Member'})`
                : language === 'ar'
                  ? 'تسجيل الدخول / حساب جديد'
                  : 'Sign In / Join Community'}
            </button>
            <button
              onClick={loadCommunityData}
              className="p-2.5 rounded-xl bg-white border border-stone-200 text-stone-600 hover:text-stone-900"
              aria-label="Refresh Community"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search + View Switcher */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'ابحث في المنشورات أو الأعضاء أو المواقع...'
                  : 'Search posts, members, or Bahrain locations...'
              }
              className="w-full ps-10 pe-4 py-2 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveView('feed')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeView === 'feed'
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {language === 'ar' ? 'آخر المنشورات' : 'Latest Feed'} ({posts.length})
            </button>
            <button
              onClick={() => setActiveView('members')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeView === 'members'
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {language === 'ar' ? 'الأعضاء' : 'Members'} ({members.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left/Top Column: Composer & Guidelines */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4">
              <h3 className="font-bold text-base text-stone-900">
                {language === 'ar' ? 'إنشاء منشور جديد' : 'Create a Community Post'}
              </h3>

              {profile?.isSuspended && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {language === 'ar'
                    ? 'تم تقييد صلاحية النشر لهذا الحساب بواسطة الإدارة.'
                    : 'Posting is currently suspended on this account.'}
                </div>
              )}

              {composerError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {composerError}
                </div>
              )}

              <form onSubmit={handleCreatePost} className="space-y-3">
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder={
                    language === 'ar'
                      ? 'شارك انطباعك عن معلم في البحرين، مطعم مميز، أو سؤال للزوار...'
                      : 'Share your favorite spot in Bahrain, travel tip, or question...'
                  }
                  className="w-full p-3.5 rounded-2xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value as CommunityPostCategory)}
                    className="px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs font-medium"
                  >
                    <option value="experience">{language === 'ar' ? 'تجربة' : 'Experience'}</option>
                    <option value="photo">{language === 'ar' ? 'صورة' : 'Photo'}</option>
                    <option value="tip">{language === 'ar' ? 'نصيحة' : 'Tip'}</option>
                    <option value="question">{language === 'ar' ? 'سؤال' : 'Question'}</option>
                    <option value="event">{language === 'ar' ? 'فعالية' : 'Event'}</option>
                  </select>

                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
                    <input
                      type="text"
                      maxLength={80}
                      value={postLocation}
                      onChange={(e) => setPostLocation(e.target.value)}
                      placeholder={language === 'ar' ? 'المكان (اختياري)' : 'Location (opt)'}
                      className="w-full ps-8 pe-2.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs"
                    />
                  </div>
                </div>

                <div className="relative">
                  <ImageIcon className="w-3.5 h-3.5 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="url"
                    maxLength={500}
                    value={postImageUrl}
                    onChange={(e) => setPostImageUrl(e.target.value)}
                    placeholder={language === 'ar' ? 'رابط صورة عامة HTTPS (اختياري)' : 'Optional HTTPS image URL'}
                    className="w-full ps-9 pe-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs"
                    dir="ltr"
                  />
                </div>

                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
                  <span>
                    {language === 'ar'
                      ? 'قواعد المجتمع: يمنع نشر أرقام الهواتف أو البريد الشخصي أو الإعلانات غير المصرح بها.'
                      : 'Community Rules: Do not post personal phone numbers, emails, or unauthorized ads.'}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submittingPost || profile?.isSuspended}
                  className="w-full py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {user
                      ? submittingPost
                        ? '...'
                        : language === 'ar'
                          ? 'نشر في المجتمع'
                          : 'Publish Post'
                      : language === 'ar'
                        ? 'سجّل الدخول للنشر'
                        : 'Sign In to Post'}
                  </span>
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Feed or Member Search */}
          <div className="lg:col-span-8 space-y-5">
            {activeView === 'feed' ? (
              <>
                {/* Category Filter */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setCategoryFilter(c.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                        categoryFilter === c.id
                          ? 'bg-stone-900 text-white'
                          : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {language === 'ar' ? c.labelAr : c.labelEn}
                    </button>
                  ))}
                </div>

                {visiblePosts.length === 0 ? (
                  <div className="bg-white rounded-3xl p-10 text-center border border-stone-200 space-y-2">
                    <p className="text-base font-bold text-stone-800">
                      {language === 'ar'
                        ? 'كن أول من يشارك تجربة أو نصيحة في مجتمع البحرين!'
                        : 'Be the first to share a story or travel tip in Bahrain Community!'}
                    </p>
                    <p className="text-xs text-stone-500">
                      {language === 'ar'
                        ? 'سجّل الدخول بحسابك وأنشئ أول منشور للمسافرين والمقيمين.'
                        : 'Sign in above and publish the first community post.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {visiblePosts.map((post) => {
                      const isLiked = Boolean(likedPostIds[post.id]);
                      const isOwn = user?.uid === post.authorId;
                      const authorObj = members.find((m) => m.uid === post.authorId);
                      const isFollowingAuthor = followingIds.includes(post.authorId);
                      const postComments = commentsMap[post.id] || [];

                      return (
                        <article
                          key={post.id}
                          className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-4"
                        >
                          {/* Post Header */}
                          <div className="flex items-start justify-between gap-3">
                            <button
                              onClick={() => {
                                if (authorObj) {
                                  setInspectedUser(authorObj);
                                } else {
                                  setInspectedUser({
                                    uid: post.authorId,
                                    displayName: post.authorName,
                                    handle: post.authorHandle,
                                    photoURL: post.authorPhotoURL,
                                    isSuspended: false,
                                    followersCount: 0,
                                    followingCount: 0,
                                    postsCount: 1
                                  });
                                }
                              }}
                              className="flex items-center gap-3 text-start hover:opacity-85 transition-opacity"
                            >
                              {post.authorPhotoURL ? (
                                <img
                                  src={post.authorPhotoURL}
                                  alt={post.authorName}
                                  className="w-11 h-11 rounded-2xl object-cover border border-stone-200"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-2xl bg-stone-900 text-white flex items-center justify-center font-bold">
                                  {post.authorName.slice(0, 1).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-bold text-sm text-stone-900">{post.authorName}</div>
                                <div className="text-xs text-stone-500 flex items-center gap-1.5 flex-wrap">
                                  <span>@{post.authorHandle}</span>
                                  <span>·</span>
                                  <span>{formatPostDate(post.createdAt)}</span>
                                  {post.locationTag && (
                                    <>
                                      <span>·</span>
                                      <span className="text-[#C8102E] font-medium">{post.locationTag}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5">
                              {user && !isOwn && (
                                <>
                                  <button
                                    onClick={() => handleToggleFollow(post.authorId)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                                      isFollowingAuthor
                                        ? 'bg-stone-200 text-stone-800'
                                        : 'bg-[#FDF2F4] text-[#C8102E] hover:bg-[#C8102E] hover:text-white'
                                    }`}
                                  >
                                    {isFollowingAuthor
                                      ? language === 'ar'
                                        ? 'تتابعه'
                                        : 'Following'
                                      : language === 'ar'
                                        ? 'متابعة'
                                        : 'Follow'}
                                  </button>
                                  <button
                                    onClick={() =>
                                      setReportTarget({
                                        type: 'post',
                                        id: post.id,
                                        authorId: post.authorId
                                      })
                                    }
                                    className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                                    title={language === 'ar' ? 'إبلاغ' : 'Report'}
                                  >
                                    <Flag className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleToggleBlock(post.authorId)}
                                    className="p-1.5 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100"
                                    title={language === 'ar' ? 'حظر المستخدم' : 'Block user'}
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {isOwn && (
                                <button
                                  onClick={async () => {
                                    await firestoreService.deleteCommunityPost(post.id);
                                    await loadCommunityData();
                                  }}
                                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50"
                                  title={language === 'ar' ? 'حذف' : 'Delete'}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Body */}
                          <p className="text-sm sm:text-base text-stone-800 leading-relaxed whitespace-pre-line">
                            {post.content}
                          </p>

                          {post.imageUrl && (
                            <div className="rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 max-h-96">
                              <img
                                src={post.imageUrl}
                                alt={post.locationTag || post.authorName}
                                className="w-full h-full object-cover"
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                                }}
                              />
                            </div>
                          )}

                          {/* Actions Footer */}
                          <div className="pt-3 border-t border-stone-100 flex items-center gap-4 text-xs font-semibold text-stone-600">
                            <button
                              onClick={() => handleToggleLike(post.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-colors ${
                                isLiked
                                  ? 'bg-[#FDF2F4] text-[#C8102E]'
                                  : 'hover:bg-stone-100 text-stone-600'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#C8102E]' : ''}`} />
                              <span>{post.likesCount}</span>
                            </button>

                            <button
                              onClick={() => handleOpenComments(post.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-stone-100 transition-colors"
                            >
                              <MessageSquare className="w-4 h-4" />
                              <span>
                                {post.commentsCount} {language === 'ar' ? 'تعليق' : 'Comments'}
                              </span>
                            </button>
                          </div>

                          {/* Comments Drawer */}
                          {openCommentsPostId === post.id && (
                            <div className="pt-3 border-t border-stone-100 space-y-3 bg-stone-50/70 p-4 rounded-2xl">
                              {postComments.length === 0 ? (
                                <p className="text-xs text-stone-500">
                                  {language === 'ar'
                                    ? 'لا توجد تعليقات بعد. أضف أول تعليق!'
                                    : 'No comments yet. Start the conversation!'}
                                </p>
                              ) : (
                                <div className="space-y-2.5 max-h-60 overflow-y-auto">
                                  {postComments.map((c) => (
                                    <div key={c.id} className="bg-white p-3 rounded-xl border border-stone-200/80 text-xs">
                                      <div className="font-bold text-stone-900 mb-0.5">{c.authorName}</div>
                                      <p className="text-stone-700">{c.content}</p>
                                    </div>
                                  ))}
                                </div>
                              )}

                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  maxLength={800}
                                  value={commentInput}
                                  onChange={(e) => setCommentInput(e.target.value)}
                                  placeholder={
                                    language === 'ar' ? 'اكتب تعليقك هنا...' : 'Write a comment...'
                                  }
                                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddComment(post.id)}
                                  className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-[#C8102E] text-white text-xs font-bold"
                                >
                                  {language === 'ar' ? 'إرسال' : 'Reply'}
                                </button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              /* Members Directory View */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredMembers.length === 0 ? (
                  <div className="col-span-full bg-white rounded-3xl p-8 text-center border border-stone-200 text-sm text-stone-500">
                    {language === 'ar' ? 'لا يوجد أعضاء مطابقون لبحثك.' : 'No members match your search.'}
                  </div>
                ) : (
                  filteredMembers.map((member) => {
                    const isMe = member.uid === user?.uid;
                    const isFollowing = followingIds.includes(member.uid);
                    return (
                      <div
                        key={member.uid}
                        className="bg-white rounded-2xl p-4 border border-stone-200 flex items-center justify-between gap-3"
                      >
                        <button
                          onClick={() => setInspectedUser(member)}
                          className="flex items-center gap-3 text-start min-w-0"
                        >
                          {member.photoURL ? (
                            <img
                              src={member.photoURL}
                              alt={member.displayName}
                              className="w-12 h-12 rounded-xl object-cover shrink-0"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-[#C8102E] text-white flex items-center justify-center font-bold shrink-0">
                              {member.displayName.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-stone-900 truncate">
                              {member.displayName}
                            </div>
                            <div className="text-xs text-stone-500 truncate">@{member.handle}</div>
                            <div className="text-[11px] text-stone-400">
                              {member.followersCount} {language === 'ar' ? 'متابع' : 'followers'}
                            </div>
                          </div>
                        </button>

                        {!isMe && user && member.allowFollows !== false && (
                          <button
                            onClick={() => handleToggleFollow(member.uid)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1 ${
                              isFollowing
                                ? 'bg-stone-200 text-stone-800'
                                : 'bg-[#C8102E] text-white hover:bg-[#A50D25]'
                            }`}
                          >
                            {isFollowing ? (
                              <UserCheck className="w-3.5 h-3.5" />
                            ) : (
                              <UserPlus className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {isFollowing
                                ? language === 'ar'
                                  ? 'يتابع'
                                  : 'Following'
                                : language === 'ar'
                                  ? 'متابعة'
                                  : 'Follow'}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inspect Another Member Modal */}
      {inspectedUser && (
        <AuthProfileModal
          isOpen={Boolean(inspectedUser)}
          onClose={() => setInspectedUser(null)}
          inspectingProfile={inspectedUser}
          inspectingPosts={posts.filter((p) => p.authorId === inspectedUser.uid)}
          isFollowingInspected={followingIds.includes(inspectedUser.uid)}
          isBlockedInspected={blockedIds.includes(inspectedUser.uid)}
          onToggleFollow={handleToggleFollow}
          onToggleBlock={handleToggleBlock}
          onReportUser={(uid) => {
            setInspectedUser(null);
            setReportTarget({ type: 'user', id: uid, authorId: uid });
          }}
        />
      )}

      {/* Report Post/User Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setReportTarget(null)}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-stone-900">
                {language === 'ar' ? 'الإبلاغ عن مخالفة' : 'Submit Moderation Report'}
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="p-1.5 rounded-full bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reportStatusMsg ? (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold">
                {reportStatusMsg}
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    {language === 'ar' ? 'سبب البلاغ' : 'Reason'}
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as typeof reportReason)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  >
                    <option value="privacy_doxxing">
                      {language === 'ar'
                        ? 'نشر بيانات اتصال خاصة دون موافقة'
                        : 'Sharing private contact info without consent'}
                    </option>
                    <option value="spam">{language === 'ar' ? 'محتوى مزعج أو إعلاني' : 'Spam / Unsolicited ad'}</option>
                    <option value="harassment">{language === 'ar' ? 'إساءة أو مضايقة' : 'Harassment'}</option>
                    <option value="misinformation">
                      {language === 'ar' ? 'معلومات مضللة' : 'Misinformation'}
                    </option>
                    <option value="other">{language === 'ar' ? 'أخرى' : 'Other'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    {language === 'ar' ? 'تفاصيل إضافية (اختياري)' : 'Additional details (optional)'}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm"
                >
                  {language === 'ar' ? 'إرسال البلاغ للإدارة' : 'Submit Report'}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </section>
  );
};
