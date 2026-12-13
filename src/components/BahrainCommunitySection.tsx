import React, { useEffect, useState, useMemo } from 'react';
import {
  Users,
  Heart,
  MessageSquare,
  Search,
  Send,
  Image as ImageIcon,
  Video as VideoIcon,
  MapPin,
  Flag,
  Ban,
  Trash2,
  UserPlus,
  UserCheck,
  ShieldAlert,
  X,
  RefreshCw,
  Bookmark,
  Share2,
  Bell,
  MessageCircle,
  Hash,
  Sparkles,
  CheckCircle2,
  Building2,
  Plus,
  Lock,
  Mail,
  Inbox,
  Copy,
  Check,
  ShieldCheck
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService, extractTimestampMs } from '../services/firestoreService';
import { OFFICIAL_INBOUND_EMAIL } from '../services/inboundMailCore';
import {
  CommunityPost,
  CommunityPostCategory,
  CommunityStory,
  InboundMailCategory,
  InboundMailChannel,
  SocialGroup,
  UserNotification,
  UserPublicProfile
} from '../types';
import { AuthProfileModal } from './AuthProfileModal';
import { SocialInboxPanel } from './SocialInboxPanel';
import { KhaleejiDivider, SectionKicker } from './KhaleejiOrnament';
import { TargetCommentsPanel } from './TargetCommentsPanel';

interface BahrainCommunitySectionProps {
  onOpenAuthModal: () => void;
  onShare?: (title: string, description: string) => void;
  onOpenOfficialMailbox?: (channel?: InboundMailChannel, category?: InboundMailCategory) => void;
}

function getSafeYouTubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return null;
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 20);
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id)
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v') || '';
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id)
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : null;
    }
    return null;
  } catch {
    return null;
  }
}

export const BahrainCommunitySection: React.FC<BahrainCommunitySectionProps> = ({
  onOpenAuthModal,
  onShare,
  onOpenOfficialMailbox
}) => {
  const { language } = useLanguage();
  const { user, profile, authReady } = useAuth();
  const [copiedOfficialEmail, setCopiedOfficialEmail] = useState(false);

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [members, setMembers] = useState<UserPublicProfile[]>([]);
  const [stories, setStories] = useState<CommunityStory[]>([]);
  const [groups, setGroups] = useState<SocialGroup[]>([]);
  const [joinedGroupMap, setJoinedGroupMap] = useState<Record<string, boolean>>({});
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);

  // Composer State
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] = useState<CommunityPostCategory>('experience');
  const [postImageUrl, setPostImageUrl] = useState('');
  const [postVideoUrl, setPostVideoUrl] = useState('');
  const [postLocation, setPostLocation] = useState('');
  const [composerError, setComposerError] = useState<string | null>(null);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Story Modal State
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyCaption, setStoryCaption] = useState('');
  const [storyImageUrl, setStoryImageUrl] = useState('');
  const [storyTheme, setStoryTheme] = useState<'navy' | 'red' | 'gold'>('navy');
  const [viewingStory, setViewingStory] = useState<CommunityStory | null>(null);

  // Group Modal State
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupType, setGroupType] = useState<'community' | 'business_page'>('community');
  const [groupNameAr, setGroupNameAr] = useState('');
  const [groupNameEn, setGroupNameEn] = useState('');
  const [groupDescAr, setGroupDescAr] = useState('');
  const [groupDescEn, setGroupDescEn] = useState('');
  const [groupCat, setGroupCat] = useState('Tourism');
  const [groupCity, setGroupCity] = useState('Manama');
  const [groupWeb, setGroupWeb] = useState('');

  // Filters & Views
  const [activeView, setActiveView] = useState<
    'feed' | 'saved' | 'groups' | 'messages' | 'notifications' | 'members'
  >('feed');
  const [dmRecipient, setDmRecipient] = useState<UserPublicProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);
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

  const loadNotifications = async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    const list = await firestoreService.listMyNotifications().catch(() => []);
    setNotifications(list);
  };

  const loadCommunityData = async () => {
    setLoading(true);
    try {
      const [fetchedPosts, fetchedMembers, fetchedStories, fetchedGroups] = await Promise.all([
        firestoreService.listCommunityPosts().catch(() => [] as CommunityPost[]),
        firestoreService.listCommunityMembers().catch(() => [] as UserPublicProfile[]),
        firestoreService.listStories().catch(() => [] as CommunityStory[]),
        firestoreService.listSocialGroups().catch(() => [] as SocialGroup[])
      ]);
      setPosts(fetchedPosts);
      setMembers(fetchedMembers);
      setStories(fetchedStories);
      setGroups(fetchedGroups);

      if (user) {
        const [fIds, bIds, sIds, notifs] = await Promise.all([
          firestoreService.listMyFollowingIds().catch(() => []),
          firestoreService.listMyBlockedIds().catch(() => []),
          firestoreService.listSavedPostIds().catch(() => []),
          firestoreService.listMyNotifications().catch(() => [])
        ]);
        setFollowingIds(fIds);
        setBlockedIds(bIds);
        setSavedPostIds(sIds);
        setNotifications(notifs);

        const likeChecks = await Promise.all(
          fetchedPosts.slice(0, 20).map(async (p) => [p.id, await firestoreService.hasLikedPost(p.id)] as const)
        );
        const likeMap: Record<string, boolean> = {};
        for (const [id, liked] of likeChecks) likeMap[id] = liked;
        setLikedPostIds(likeMap);

        const groupChecks = await Promise.all(
          fetchedGroups.slice(0, 20).map(async (g) => [g.id, await firestoreService.hasJoinedGroup(g.id)] as const)
        );
        const gMap: Record<string, boolean> = {};
        for (const [id, joined] of groupChecks) gMap[id] = joined;
        setJoinedGroupMap(gMap);
      } else {
        setFollowingIds([]);
        setBlockedIds([]);
        setSavedPostIds([]);
        setNotifications([]);
        setLikedPostIds({});
        setJoinedGroupMap({});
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

  // Extract trending hashtags strictly from real published posts
  const trendingHashtags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      const matches = post.content.match(/#[\p{L}\p{N}_]{2,30}/gu);
      if (matches) {
        for (const tag of matches) {
          counts.set(tag, (counts.get(tag) || 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [posts]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (blockedIds.includes(post.authorId)) return false;
      if (activeView === 'saved' && !savedPostIds.includes(post.id)) return false;
      if (activeView === 'feed' && categoryFilter !== 'all' && post.category !== categoryFilter) {
        return false;
      }
      if (activeHashtag && !post.content.includes(activeHashtag)) return false;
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
  }, [posts, blockedIds, activeView, savedPostIds, categoryFilter, activeHashtag, searchQuery]);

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

  const unreadNotifsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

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
        videoUrl: postVideoUrl,
        locationTag: postLocation
      });
      setPostContent('');
      setPostImageUrl('');
      setPostVideoUrl('');
      setPostLocation('');
      await loadCommunityData();
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Unable to publish post');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      onOpenAuthModal();
      return;
    }
    if (!storyCaption.trim()) return;
    setComposerError(null);
    try {
      await firestoreService.createStory({
        profile,
        caption: storyCaption,
        imageUrl: storyImageUrl,
        accentTheme: storyTheme
      });
      setStoryCaption('');
      setStoryImageUrl('');
      setStoryComposerOpen(false);
      await loadCommunityData();
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Unable to publish story');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      onOpenAuthModal();
      return;
    }
    setComposerError(null);
    try {
      await firestoreService.createSocialGroup({
        profile,
        groupType,
        nameAr: groupNameAr,
        nameEn: groupNameEn,
        descriptionAr: groupDescAr,
        descriptionEn: groupDescEn,
        category: groupCat,
        city: groupCity,
        websiteUrl: groupWeb
      });
      setGroupNameAr('');
      setGroupNameEn('');
      setGroupDescAr('');
      setGroupDescEn('');
      setGroupWeb('');
      setGroupModalOpen(false);
      await loadCommunityData();
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Unable to create group');
    }
  };

  const handleToggleLike = async (post: CommunityPost) => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    const prev = Boolean(likedPostIds[post.id]);
    setLikedPostIds((m) => ({ ...m, [post.id]: !prev }));
    setPosts((arr) =>
      arr.map((p) =>
        p.id === post.id ? { ...p, likesCount: Math.max(0, p.likesCount + (prev ? -1 : 1)) } : p
      )
    );
    try {
      await firestoreService.togglePostLike(post.id, prev, {
        authorId: post.authorId,
        actorName: profile?.displayName || 'Member'
      });
    } catch {
      await loadCommunityData();
    }
  };

  const handleToggleSavePost = async (post: CommunityPost) => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    const currentlySaved = savedPostIds.includes(post.id);
    setSavedPostIds((prev) =>
      currentlySaved ? prev.filter((id) => id !== post.id) : [...prev, post.id]
    );
    try {
      await firestoreService.toggleSavePost(post.id, post.authorId, currentlySaved);
    } catch {
      await loadCommunityData();
    }
  };

  const handleOpenComments = (postId: string) => {
    setOpenCommentsPostId((prev) => (prev === postId ? null : postId));
  };

  const handleToggleFollow = async (targetUid: string) => {
    if (!user) {
      onOpenAuthModal();
      return;
    }
    const isCurrently = followingIds.includes(targetUid);
    await firestoreService.toggleFollowUser(
      targetUid,
      isCurrently,
      profile?.displayName || 'Member'
    );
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

  const storyGradient = (theme: CommunityStory['accentTheme']) => {
    if (theme === 'red') return 'from-[#C8102E] to-[#7D061A]';
    if (theme === 'gold') return 'from-[#C9A227] to-[#7B5D0E]';
    return 'from-[#0B1D3A] to-[#1A3B70]';
  };

  return (
    <section
      id="community"
      className="py-16 sm:py-20 bg-[#F4EFE4] dark:bg-[#08162E] border-b border-[#E5DEC9] dark:border-[#C59B27]/20 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <SectionKicker
              label={language === 'ar' ? 'شبكة مجتمع البحرين' : 'Bahrain Social Network'}
              icon={<Users className="w-4 h-4 shrink-0" />}
              align="start"
              className="mb-2.5"
            />
            <h2 className="text-3xl sm:text-4xl font-bold font-display text-[#0B1D3A] dark:text-[#F5F1E8] tracking-tight">
              {language === 'ar'
                ? 'تواصل مع مجتمع البحرين، القصص والمجموعات'
                : 'Bahrain Social · Stories, Groups & Direct Chat'}
            </h2>
            <KhaleejiDivider align="start" className="my-3.5" />
            <p className="text-sm sm:text-base text-[#3D4B63] dark:text-[#CBD5E1] max-w-2xl">
              {language === 'ar'
                ? 'شارك المنشورات والصور والفيديوهات والقصص اليومية، وانضم للمجموعات وصفحات الأعمال وتواصل عبر الرسائل الخاصة الآمنة.'
                : 'Share posts, photos, videos, and 24-hour stories, join groups and verified business pages, and connect via participant-locked private messages.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {onOpenOfficialMailbox && (
              <button
                type="button"
                onClick={() => onOpenOfficialMailbox('social', 'social_community')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold border border-[#E6C567]/40 transition-colors shadow-xs"
              >
                <Mail className="w-4 h-4 text-[#E6C567] shrink-0" />
                <span dir="ltr" className="font-mono">{OFFICIAL_INBOUND_EMAIL}</span>
              </button>
            )}
            <button
              onClick={onOpenAuthModal}
              className="min-h-[42px] px-4 py-2.5 rounded-xl bg-[#0B1D3A] dark:bg-[#10264C] border border-[#C59B27]/40 hover:bg-[#C8102E] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              {user
                ? language === 'ar'
                  ? `ملفي (${profile?.displayName || 'عضو'})`
                  : `My Profile (${profile?.displayName || 'Member'})`
                : language === 'ar'
                  ? 'تسجيل الدخول / حساب جديد'
                  : 'Sign In / Join'}
            </button>
            <button
              onClick={loadCommunityData}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center p-2.5 rounded-xl bg-[#FAF7F0] dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-[#0B1D3A] dark:text-[#E6C567] hover:border-[#C59B27]"
              aria-label="Refresh Community"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 24-Hour Bahrain Stories Strip */}
        <div className="bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl p-4 sm:p-5 border border-[#E5DEC9] dark:border-[#C59B27]/25 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0B1D3A] dark:text-[#E6C567] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#E6C567]" />
              <span>{language === 'ar' ? 'قصص اليوم في البحرين (24 ساعة)' : '24h Bahrain Stories'}</span>
            </span>
            <button
              onClick={() => (user ? setStoryComposerOpen(true) : onOpenAuthModal())}
              className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[#FDF2F4] dark:bg-[#10264C] border border-[#C8102E]/20 dark:border-[#C59B27]/25 text-[#C8102E] dark:text-[#E6C567] text-xs font-bold hover:opacity-90"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'أضف قصة' : 'Add Story'}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
            {stories.length === 0 ? (
              <p className="text-xs text-[#5A677D] dark:text-[#CBD5E1] py-2">
                {language === 'ar'
                  ? 'لا توجد قصص منشورة حالياً. كن أول من يشارك لحظة من البحرين!'
                  : 'No active 24h stories right now. Be the first to share a Bahrain moment!'}
              </p>
            ) : (
              stories.map((st) => (
                <button
                  key={st.id}
                  onClick={() => setViewingStory(st)}
                  className={`shrink-0 w-36 sm:w-40 min-h-[100px] rounded-2xl p-3 text-start text-white border border-[#E6C567]/30 bg-gradient-to-br ${storyGradient(
                    st.accentTheme
                  )} flex flex-col justify-between shadow-sm hover:scale-[1.02] transition-transform`}
                >
                  <div className="text-xs font-bold truncate opacity-95">{st.authorName}</div>
                  <div className="text-xs line-clamp-2 opacity-90 leading-snug">{st.caption}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Navigation Tabs & Search */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-[#FAF7F0] dark:bg-[#0B1C38] p-3.5 rounded-2xl border border-[#E5DEC9] dark:border-[#C59B27]/25 shadow-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C889C] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'ابحث في المنشورات أو #الوسوم أو الأعضاء أو المجموعات...'
                  : 'Search posts, #hashtags, members, or groups...'
              }
              className="w-full ps-10 pe-4 py-2 rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-base sm:text-sm text-[#0B1D3A] dark:text-[#F5F1E8] focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: 'feed', label: `${language === 'ar' ? 'المنشورات' : 'Feed'} (${posts.length})` },
              { id: 'saved', label: `${language === 'ar' ? 'المحفوظة' : 'Saved'} (${savedPostIds.length})`, icon: Bookmark },
              { id: 'groups', label: `${language === 'ar' ? 'المجموعات' : 'Groups'} (${groups.length})`, icon: Building2 },
              { id: 'messages', label: language === 'ar' ? 'الرسائل' : 'Messages', icon: MessageCircle },
              {
                id: 'notifications',
                label: `${language === 'ar' ? 'التنبيهات' : 'Alerts'}${unreadNotifsCount > 0 ? ` (${unreadNotifsCount})` : ''}`,
                icon: Bell
              },
              { id: 'members', label: `${language === 'ar' ? 'الأعضاء' : 'Members'} (${members.length})` }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveView(tab.id as typeof activeView)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    activeView === tab.id
                      ? 'bg-[#C8102E] text-white'
                      : 'bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/20 text-[#0B1D3A] dark:text-[#E2E8F0] hover:border-[#C59B27]'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Composer & Real Trending Hashtags */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white dark:bg-[#0B1C38] rounded-3xl p-6 border border-[#E5DEC9] dark:border-[#C59B27]/25 shadow-xs space-y-4">
              <h3 className="font-bold text-base text-[#0B1D3A] dark:text-[#F5F1E8]">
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
                      ? 'شارك تجربتك في البحرين واستخدم #الوسوم للتصنيف...'
                      : 'Share your Bahrain moment — add #hashtags like #Manama or #Bahrain...'
                  }
                  className="w-full p-3.5 rounded-2xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value as CommunityPostCategory)}
                    className="px-3 py-2.5 rounded-xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-sm font-medium text-stone-800 dark:text-slate-100"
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
                      className="w-full ps-8 pe-2.5 py-2.5 rounded-xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-sm text-stone-900 dark:text-white"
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
                    placeholder={language === 'ar' ? 'رابط صورة HTTPS (اختياري)' : 'Optional HTTPS image URL'}
                    className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-sm text-stone-900 dark:text-white"
                    dir="ltr"
                  />
                </div>

                <div className="relative">
                  <VideoIcon className="w-3.5 h-3.5 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="url"
                    maxLength={500}
                    value={postVideoUrl}
                    onChange={(e) => setPostVideoUrl(e.target.value)}
                    placeholder={
                      language === 'ar'
                        ? 'رابط فيديو YouTube أو MP4 (اختياري)'
                        : 'Optional YouTube or HTTPS MP4 video URL'
                    }
                    className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-sm text-stone-900 dark:text-white"
                    dir="ltr"
                  />
                </div>

                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2 leading-relaxed">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                  <span>
                    {language === 'ar'
                      ? 'قواعد المجتمع: يمنع نشر أرقام الهواتف أو البريد الشخصي في المنشورات العامة.'
                      : 'Community Rules: Sharing personal phone numbers or emails in public posts is prohibited.'}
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

            {/* Official Social Communication Receive-Only Email Card */}
            <div className="bg-gradient-to-br from-[#0B1D3A] via-[#0E2448] to-[#061124] rounded-3xl p-5 sm:p-6 border border-[#C59B27]/45 text-white shadow-md space-y-3.5 relative overflow-hidden">
              <div
                className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#C8102E] via-[#E6C567] to-[#C8102E]"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#E6C567] text-xs font-bold uppercase tracking-wider">
                  <Inbox className="w-4 h-4 shrink-0" />
                  <span>
                    {language === 'ar'
                      ? 'ميزة التواصل الاجتماعي الرسمي'
                      : 'Official Social Inbound Email'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#C8102E]/30 border border-[#C8102E]/60 text-[11px] font-bold text-[#FCA5A5] shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{language === 'ar' ? 'استقبال فقط' : 'Receive-Only'}</span>
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-between gap-2">
                <span dir="ltr" className="font-mono text-sm font-extrabold text-white truncate">
                  {OFFICIAL_INBOUND_EMAIL}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(OFFICIAL_INBOUND_EMAIL);
                      setCopiedOfficialEmail(true);
                      setTimeout(() => setCopiedOfficialEmail(false), 2000);
                    } catch {}
                  }}
                  className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-[#E6C567] transition-colors shrink-0"
                  title={language === 'ar' ? 'نسخ البريد' : 'Copy Email'}
                >
                  {copiedOfficialEmail ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                {language === 'ar'
                  ? 'تصل الرسائل والمبادرات الاجتماعية عبر هذا البريد المخصص للاستقبال فقط، حيث تمر بخوارزميات الفرز التلقائي والحماية من الرسائل المزعجة وتحديد الأولوية.'
                  : 'Designed strictly as a receive-only social inbox powered by automated triage, anti-spam scoring, and topic classification.'}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenOfficialMailbox && (
                  <button
                    type="button"
                    onClick={() => onOpenOfficialMailbox('social', 'social_community')}
                    className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'إرسال رسالة واردة' : 'Compose Inbound'}</span>
                  </button>
                )}
                <a
                  href={`mailto:${OFFICIAL_INBOUND_EMAIL}?subject=${encodeURIComponent(
                    language === 'ar' ? 'تواصل مجتمع البحرين' : 'Bahrain Social Contact'
                  )}`}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-[#E6C567]/35 text-[#E6C567] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Mailto</span>
                </a>
              </div>
            </div>

            {/* Dynamic Real Trending Hashtags (Only rendered when real hashtags exist in posts) */}
            {trendingHashtags.length > 0 && (
              <div className="bg-white dark:bg-[#0D1E3A] rounded-3xl p-5 border border-stone-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#0B1D3A] dark:text-[#E6C567] flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#E6C567]" />
                    <span>{language === 'ar' ? 'الوسوم النشطة الآن' : 'Trending Hashtags'}</span>
                  </h4>
                  {activeHashtag && (
                    <button
                      onClick={() => setActiveHashtag(null)}
                      className="text-[11px] font-bold text-[#C8102E] hover:underline"
                    >
                      {language === 'ar' ? 'إلغاء' : 'Clear'}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {trendingHashtags.map(([tag, count]) => (
                    <button
                      key={tag}
                      onClick={() => {
                        setActiveView('feed');
                        setActiveHashtag((prev) => (prev === tag ? null : tag));
                      }}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors ${
                        activeHashtag === tag
                          ? 'bg-[#C8102E] text-white'
                          : 'bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200 hover:bg-stone-200'
                      }`}
                    >
                      {tag} · {count}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Views */}
          <div className="lg:col-span-8 space-y-5">
            {activeView === 'messages' || activeView === 'notifications' ? (
              <SocialInboxPanel
                mode={activeView}
                members={members}
                initialRecipient={dmRecipient}
                notifications={notifications}
                onRefreshNotifications={loadNotifications}
                onOpenAuthModal={onOpenAuthModal}
              />
            ) : activeView === 'groups' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-white dark:bg-[#0B1C38] p-4 rounded-2xl border border-[#E5DEC9] dark:border-[#C59B27]/25">
                  <div>
                    <h3 className="font-bold text-sm text-[#0B1D3A] dark:text-[#F5F1E8]">
                      {language === 'ar'
                        ? 'المجموعات وصفحات الأعمال الرسمية'
                        : 'Bahrain Groups & Business Pages'}
                    </h3>
                    <p className="text-xs text-[#5A677D] dark:text-[#CBD5E1]">
                      {language === 'ar'
                        ? 'مجتمعات اهتمام وصفحات أنشطة تجارية موثقة'
                        : 'Interest communities and official commercial pages'}
                    </p>
                  </div>
                  <button
                    onClick={() => (user ? setGroupModalOpen(true) : onOpenAuthModal())}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'إنشاء مجموعة / صفحة' : 'Create Group / Page'}</span>
                  </button>
                </div>

                {groups.length === 0 ? (
                  <div className="bg-white dark:bg-[#0B1C38] rounded-3xl p-8 text-center border border-[#E5DEC9] dark:border-[#C59B27]/25 text-sm text-[#5A677D] dark:text-[#CBD5E1]">
                    {language === 'ar'
                      ? 'لا توجد مجموعات أو صفحات أعمال بعد. أنشئ أول مجموعة لمجتمع البحرين!'
                      : 'No groups or business pages yet. Create the first one!'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {groups.map((grp) => {
                      const isJoined = Boolean(joinedGroupMap[grp.id]);
                      return (
                        <div
                          key={grp.id}
                          className="khaleeji-card bg-white dark:bg-[#0B1C38] rounded-2xl p-5 border border-[#E5DEC9] dark:border-[#C59B27]/25 space-y-3 flex flex-col justify-between"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#9E7B16] dark:text-[#E6C567] text-xs font-bold uppercase tracking-wider">
                                {grp.groupType === 'business_page'
                                  ? language === 'ar'
                                    ? 'صفحة أعمال'
                                    : 'Business Page'
                                  : language === 'ar'
                                    ? 'مجموعة مجتمع'
                                    : 'Community Group'}
                              </span>
                              {grp.isVerified && (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 dark:text-sky-300">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{language === 'ar' ? 'موثقة' : 'Verified'}</span>
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-base text-[#0B1D3A] dark:text-[#F5F1E8]">
                              {language === 'ar' ? grp.nameAr : grp.nameEn}
                            </h4>
                            <p className="text-sm text-[#3D4B63] dark:text-[#CBD5E1] line-clamp-3">
                              {language === 'ar' ? grp.descriptionAr : grp.descriptionEn}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#E5DEC9]/80 dark:border-[#C59B27]/20 flex items-center justify-between">
                            <span className="text-xs text-[#5A677D] dark:text-slate-400 tabular-nums">
                              {grp.membersCount} {language === 'ar' ? 'عضو' : 'members'}
                            </span>
                            <button
                              onClick={async () => {
                                if (!user || !profile) {
                                  onOpenAuthModal();
                                  return;
                                }
                                await firestoreService.toggleJoinGroup(grp.id, profile, isJoined);
                                await loadCommunityData();
                              }}
                              className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                                isJoined
                                  ? 'bg-[#F4EFE4] dark:bg-[#10264C] text-[#0B1D3A] dark:text-[#F5F1E8]'
                                  : 'bg-[#C8102E] text-white'
                              }`}
                            >
                              {isJoined
                                ? language === 'ar'
                                  ? 'منضم ✓'
                                  : 'Joined ✓'
                                : language === 'ar'
                                  ? 'انضمام'
                                  : 'Join'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : activeView === 'feed' || activeView === 'saved' ? (
              <>
                {activeView === 'feed' && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {categories.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setCategoryFilter(c.id)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                          categoryFilter === c.id
                            ? 'bg-[#0B1D3A] dark:bg-[#E6C567] text-white dark:text-[#0B1D3A]'
                            : 'bg-white dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-[#0B1D3A] dark:text-[#E2E8F0] hover:border-[#C59B27]'
                        }`}
                      >
                        {language === 'ar' ? c.labelAr : c.labelEn}
                      </button>
                    ))}
                  </div>
                )}

                {visiblePosts.length === 0 ? (
                  <div className="bg-white dark:bg-[#0B1C38] rounded-3xl p-10 text-center border border-[#E5DEC9] dark:border-[#C59B27]/25 space-y-2">
                    <p className="text-base font-bold text-[#0B1D3A] dark:text-[#F5F1E8]">
                      {activeView === 'saved'
                        ? language === 'ar'
                          ? 'لم تقم بحفظ أي منشورات بعد.'
                          : 'You have no saved posts yet.'
                        : language === 'ar'
                          ? 'كن أول من يشارك تجربة أو نصيحة في مجتمع البحرين!'
                          : 'Be the first to share a story or travel tip in Bahrain Community!'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {visiblePosts.map((post) => {
                      const isLiked = Boolean(likedPostIds[post.id]);
                      const isSaved = savedPostIds.includes(post.id);
                      const isOwn = user?.uid === post.authorId;
                      const authorObj = members.find((m) => m.uid === post.authorId);
                      const isFollowingAuthor = followingIds.includes(post.authorId);
                      const ytEmbed = post.videoUrl ? getSafeYouTubeEmbed(post.videoUrl) : null;

                      return (
                        <article
                          key={post.id}
                          className="khaleeji-card bg-white dark:bg-[#0B1C38] rounded-3xl p-6 border border-[#E5DEC9] dark:border-[#C59B27]/25 shadow-xs space-y-4"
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
                                  className="w-11 h-11 rounded-2xl object-cover border border-stone-200 dark:border-slate-700"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-2xl bg-[#0B1D3A] dark:bg-[#173666] text-white flex items-center justify-center font-bold">
                                  {post.authorName.slice(0, 1).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-bold text-sm text-stone-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                                  <span>{post.authorName}</span>
                                  {authorObj?.isVerified && (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" />
                                  )}
                                  {authorObj?.accountType === 'business' && (
                                    <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 text-xs font-bold">
                                      {language === 'ar' ? 'أعمال' : 'Business'}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-stone-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                                  <span>@{post.authorHandle}</span>
                                  <span>·</span>
                                  <span>{formatPostDate(post.createdAt)}</span>
                                  {post.locationTag && (
                                    <>
                                      <span>·</span>
                                      <span className="text-[#C8102E] dark:text-[#E6C567] font-medium">
                                        {post.locationTag}
                                      </span>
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
                                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                                      isFollowingAuthor
                                        ? 'bg-stone-200 dark:bg-slate-700 text-stone-800 dark:text-white'
                                        : 'bg-[#FDF2F4] dark:bg-slate-800 text-[#C8102E] dark:text-[#E6C567] hover:bg-[#C8102E] hover:text-white'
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
                                    className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800"
                                    title={language === 'ar' ? 'إبلاغ' : 'Report'}
                                  >
                                    <Flag className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleToggleBlock(post.authorId)}
                                    className="p-1.5 rounded-lg text-stone-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800"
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
                          <p className="text-sm sm:text-base text-stone-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                            {post.content}
                          </p>

                          {post.imageUrl && (
                            <div className="rounded-2xl overflow-hidden bg-stone-100 dark:bg-slate-900 border border-stone-200 dark:border-slate-700 max-h-96">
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

                          {post.videoUrl && (
                            ytEmbed ? (
                              <div className="rounded-2xl overflow-hidden border border-stone-200 dark:border-slate-700 aspect-video bg-black">
                                <iframe
                                  src={ytEmbed}
                                  title={post.authorName}
                                  className="w-full h-full"
                                  allowFullScreen
                                  sandbox="allow-scripts allow-same-origin allow-presentation"
                                />
                              </div>
                            ) : post.videoUrl.startsWith('https://') &&
                              /\.(mp4|webm)(\?|$)/i.test(post.videoUrl) ? (
                              <video
                                controls
                                playsInline
                                preload="metadata"
                                src={post.videoUrl}
                                className="w-full max-h-80 rounded-2xl bg-black"
                              />
                            ) : (
                              <a
                                href={post.videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C8102E] dark:text-[#E6C567] underline"
                              >
                                <VideoIcon className="w-3.5 h-3.5" />
                                <span>{language === 'ar' ? 'مشاهدة الفيديو المرفق' : 'Watch attached video'}</span>
                              </a>
                            )
                          )}

                          {/* Actions Footer */}
                          <div className="pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs font-semibold text-stone-600 dark:text-slate-300">
                            <div className="flex items-center gap-2 sm:gap-3">
                              <button
                                onClick={() => handleToggleLike(post)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-colors ${
                                  isLiked
                                    ? 'bg-[#FDF2F4] dark:bg-rose-950/60 text-[#C8102E]'
                                    : 'hover:bg-stone-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#C8102E]' : ''}`} />
                                <span>{post.likesCount}</span>
                              </button>

                              <button
                                onClick={() => handleOpenComments(post.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <MessageSquare className="w-4 h-4" />
                                <span>
                                  {post.commentsCount} {language === 'ar' ? 'تعليق' : 'Comments'}
                                </span>
                              </button>

                              <button
                                onClick={() => handleToggleSavePost(post)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-colors ${
                                  isSaved
                                    ? 'bg-amber-50 dark:bg-amber-950/50 text-[#C9A227]'
                                    : 'hover:bg-stone-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#C9A227]' : ''}`} />
                                <span>{language === 'ar' ? (isSaved ? 'محفوظ' : 'حفظ') : isSaved ? 'Saved' : 'Save'}</span>
                              </button>
                            </div>

                            {onShare && (
                              <button
                                onClick={() =>
                                  onShare(
                                    `${post.authorName} · Discover Bahrain`,
                                    post.content.slice(0, 140)
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-slate-800"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                                <span>{language === 'ar' ? 'مشاركة' : 'Share'}</span>
                              </button>
                            )}
                          </div>

                          {/* Live Real-Time Comments & Nested Replies Drawer */}
                          {openCommentsPostId === post.id && (
                            <TargetCommentsPanel
                              targetType="post"
                              targetId={post.id}
                              targetOwnerUid={post.authorId}
                              onOpenAuthModal={onOpenAuthModal}
                              compact
                              onCountChange={(count) => {
                                setPosts((arr) =>
                                  arr.map((p) =>
                                    p.id === post.id && p.commentsCount !== count
                                      ? { ...p, commentsCount: count }
                                      : p
                                  )
                                );
                              }}
                            />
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
                  <div className="col-span-full bg-white dark:bg-[#0D1E3A] rounded-3xl p-8 text-center border border-stone-200 dark:border-slate-800 text-sm text-stone-500 dark:text-slate-400">
                    {language === 'ar' ? 'لا يوجد أعضاء مطابقون لبحثك.' : 'No members match your search.'}
                  </div>
                ) : (
                  filteredMembers.map((member) => {
                    const isMe = member.uid === user?.uid;
                    const isFollowing = followingIds.includes(member.uid);
                    return (
                      <div
                        key={member.uid}
                        className="bg-white dark:bg-[#0D1E3A] rounded-2xl p-4 border border-stone-200 dark:border-slate-800 flex items-center justify-between gap-3"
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
                            <div className="font-bold text-sm text-stone-900 dark:text-white truncate flex items-center gap-1">
                              <span>{member.displayName}</span>
                              {member.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />}
                              {member.accountVisibility === 'private' && (
                                <Lock className="w-3 h-3 text-stone-400 shrink-0" />
                              )}
                            </div>
                            <div className="text-xs text-stone-500 dark:text-slate-400 truncate">
                              @{member.handle}
                            </div>
                            <div className="text-xs text-stone-500 dark:text-slate-400">
                              {member.followersCount} {language === 'ar' ? 'متابع' : 'followers'}
                            </div>
                          </div>
                        </button>

                        {!isMe && user && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => {
                                setDmRecipient(member);
                                setActiveView('messages');
                              }}
                              className="p-2 rounded-xl bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200 hover:bg-[#0B1D3A] hover:text-white"
                              title={language === 'ar' ? 'رسالة خاصة' : 'Message'}
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                            {member.allowFollows !== false && (
                              <button
                                onClick={() => handleToggleFollow(member.uid)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 ${
                                  isFollowing
                                    ? 'bg-stone-200 dark:bg-slate-700 text-stone-800 dark:text-white'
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

      {/* Add 24h Story Modal */}
      {storyComposerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setStoryComposerOpen(false)}
        >
          <form
            onSubmit={handleCreateStory}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-stone-900 dark:text-white">
                {language === 'ar' ? 'إضافة قصة (24 ساعة)' : 'Share 24h Story'}
              </h3>
              <button
                type="button"
                onClick={() => setStoryComposerOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              required
              maxLength={300}
              rows={3}
              value={storyCaption}
              onChange={(e) => setStoryCaption(e.target.value)}
              placeholder={language === 'ar' ? 'نص القصة القصيرة...' : 'Your story caption...'}
              className="w-full p-3 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <input
              type="url"
              maxLength={500}
              value={storyImageUrl}
              onChange={(e) => setStoryImageUrl(e.target.value)}
              placeholder={language === 'ar' ? 'رابط صورة اختياري HTTPS' : 'Optional HTTPS image URL'}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              dir="ltr"
            />
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <span className="font-bold text-stone-700 dark:text-slate-300">
                {language === 'ar' ? 'اللون:' : 'Theme:'}
              </span>
              {(['navy', 'red', 'gold'] as const).map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => setStoryTheme(th)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg font-bold capitalize border ${
                    storyTheme === th
                      ? 'bg-[#0B1D3A] text-white border-[#C9A227]'
                      : 'bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-300 border-transparent'
                  }`}
                >
                  {th}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm"
            >
              {language === 'ar' ? 'نشر القصة' : 'Publish Story'}
            </button>
          </form>
        </div>
      )}

      {/* Story Viewer Modal */}
      {viewingStory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setViewingStory(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`max-w-md w-full rounded-3xl p-5 sm:p-6 text-white bg-gradient-to-br ${storyGradient(
              viewingStory.accentTheme
            )} shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto`}
          >
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm sm:text-base">{viewingStory.authorName}</div>
              <div className="flex items-center gap-2">
                {user?.uid === viewingStory.authorId && (
                  <button
                    onClick={async () => {
                      await firestoreService.deleteStory(viewingStory.id);
                      setViewingStory(null);
                      await loadCommunityData();
                    }}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/15 hover:bg-rose-600"
                    title="Delete Story"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setViewingStory(null)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {viewingStory.imageUrl && (
              <img
                src={viewingStory.imageUrl}
                alt={viewingStory.authorName}
                className="w-full max-h-72 object-cover rounded-2xl"
                referrerPolicy="no-referrer"
              />
            )}
            <p className="text-base font-semibold leading-relaxed">{viewingStory.caption}</p>
          </div>
        </div>
      )}

      {/* Create Social Group / Business Page Modal */}
      {groupModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs"
          onClick={() => setGroupModalOpen(false)}
        >
          <form
            onSubmit={handleCreateGroup}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-3 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-stone-900 dark:text-white">
                {language === 'ar' ? 'إنشاء مجموعة أو صفحة أعمال' : 'Create Group or Business Page'}
              </h3>
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              value={groupType}
              onChange={(e) => setGroupType(e.target.value as 'community' | 'business_page')}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm font-bold text-stone-900 dark:text-white"
            >
              <option value="community">
                {language === 'ar' ? 'مجموعة مجتمعية' : 'Community Group'}
              </option>
              <option value="business_page">
                {language === 'ar' ? 'صفحة أعمال' : 'Business Page'}
              </option>
            </select>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={groupNameAr}
                onChange={(e) => setGroupNameAr(e.target.value)}
                placeholder={language === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={groupNameEn}
                onChange={(e) => setGroupNameEn(e.target.value)}
                placeholder="English Name"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                dir="ltr"
              />
            </div>
            <textarea
              required
              minLength={5}
              maxLength={600}
              rows={2}
              value={groupDescAr}
              onChange={(e) => setGroupDescAr(e.target.value)}
              placeholder={language === 'ar' ? 'الوصف بالعربية (5 أحرف فأكثر)' : 'Arabic description'}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
            />
            <textarea
              required
              minLength={5}
              maxLength={600}
              rows={2}
              value={groupDescEn}
              onChange={(e) => setGroupDescEn(e.target.value)}
              placeholder="English description (min 5 chars)"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              dir="ltr"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={groupCat}
                onChange={(e) => setGroupCat(e.target.value)}
                placeholder="Category"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
              <input
                type="text"
                maxLength={60}
                value={groupCity}
                onChange={(e) => setGroupCity(e.target.value)}
                placeholder="City"
                className="px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              />
            </div>
            <input
              type="url"
              maxLength={400}
              value={groupWeb}
              onChange={(e) => setGroupWeb(e.target.value)}
              placeholder="Website URL (optional)"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
              dir="ltr"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm"
            >
              {language === 'ar' ? 'إنشاء ونشر' : 'Create & Publish'}
            </button>
          </form>
        </div>
      )}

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
          onStartDirectMessage={(target) => {
            setInspectedUser(null);
            setDmRecipient(target);
            setActiveView('messages');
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
            className="bg-white dark:bg-[#0D1E3A] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 dark:border-slate-700 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-stone-900 dark:text-white">
                {language === 'ar' ? 'الإبلاغ عن مخالفة' : 'Submit Moderation Report'}
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="p-1.5 rounded-full bg-stone-100 dark:bg-slate-800"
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
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">
                    {language === 'ar' ? 'سبب البلاغ' : 'Reason'}
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as typeof reportReason)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
                  >
                    <option value="privacy_doxxing">
                      {language === 'ar'
                        ? 'نشر بيانات اتصال خاصة دون موافقة'
                        : 'Sharing private contact info without consent'}
                    </option>
                    <option value="spam">
                      {language === 'ar' ? 'محتوى مزعج أو إعلاني' : 'Spam / Unsolicited ad'}
                    </option>
                    <option value="harassment">{language === 'ar' ? 'إساءة أو مضايقة' : 'Harassment'}</option>
                    <option value="misinformation">
                      {language === 'ar' ? 'معلومات مضللة' : 'Misinformation'}
                    </option>
                    <option value="other">{language === 'ar' ? 'أخرى' : 'Other'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">
                    {language === 'ar' ? 'تفاصيل إضافية (اختياري)' : 'Additional details (optional)'}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-sm text-stone-900 dark:text-white"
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
