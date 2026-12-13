import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  ShieldCheck,
  Check,
  Edit2,
  Save,
  Newspaper,
  Rss,
  Megaphone,
  Building2,
  Flag,
  BarChart3,
  Landmark as LandmarkIcon,
  RefreshCw,
  Sparkles,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  AlertCircle,
  ExternalLink,
  Ban,
  CheckCircle2,
  Globe,
  BadgeCheck,
  CalendarDays,
  DollarSign,
  Users,
  Activity,
  Sliders,
  UserPlus,
  Crown,
  Inbox,
  Mail,
  Archive,
  ShieldAlert,
  MessageSquareText,
  Send,
  BellRing
} from 'lucide-react';
import { dataService } from '../services/dataService';
import { firestoreService, extractTimestampMs } from '../services/firestoreService';
import { realtimeClient } from '../services/realtimeClient';
import { OFFICIAL_INBOUND_EMAIL, type InboundTriageResult } from '../services/inboundMailCore';
import { DEFAULT_VERIFIED_RSS_SOURCES } from '../data/verifiedKnowledgeSummary';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  AdCampaign,
  AdminRole,
  AdminUserRecord,
  AnalyticsDailyRecord,
  BusinessSubscription,
  ContentStatus,
  DirectorySubmissionRecord,
  EventSubmission,
  InboundMailMessage,
  InboundMailReadStatus,
  InboundMailReply,
  InboundMailStatus,
  LiveChatMessage,
  LiveChatSession,
  LiveNewsCategory,
  ModerationReport,
  NewsItem,
  NewsSource,
  PlatformSettings,
  RevenueRecord,
  SocialGroup,
  UserPublicProfile
} from '../types';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataUpdated: () => void;
}

type AdminTab =
  | 'news'
  | 'mailbox'
  | 'livechat'
  | 'sources'
  | 'ads'
  | 'directory'
  | 'moderation'
  | 'analytics'
  | 'places';

export const AdminModal: React.FC<AdminModalProps> = ({ isOpen, onClose, onDataUpdated }) => {
  const { language, toggleLanguage, t } = useLanguage();
  const { user, isAdmin, authLoading, signInWithGoogle, getIdToken } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('news');

  const [loadingData, setLoadingData] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Firestore Admin Collections
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [newsSources, setNewsSources] = useState<NewsSource[]>([]);
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>([]);
  const [subscriptions, setSubscriptions] = useState<BusinessSubscription[]>([]);
  const [revenueRecords, setRevenueRecords] = useState<RevenueRecord[]>([]);
  const [submissions, setSubmissions] = useState<DirectorySubmissionRecord[]>([]);
  const [eventSubmissions, setEventSubmissions] = useState<EventSubmission[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [users, setUsers] = useState<UserPublicProfile[]>([]);
  const [socialGroups, setSocialGroups] = useState<SocialGroup[]>([]);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsDailyRecord[]>([]);
  const [inboundMail, setInboundMail] = useState<
    Array<InboundMailMessage & { source?: 'firestore' | 'gateway' }>
  >([]);
  const [mailboxFilter, setMailboxFilter] = useState<'all' | InboundMailStatus>('all');
  const [mailboxReadFilter, setMailboxReadFilter] = useState<'all' | InboundMailReadStatus | 'quarantined'>('all');
  const [selectedMailKey, setSelectedMailKey] = useState<string | null>(null);
  const [selectedMailReplies, setSelectedMailReplies] = useState<InboundMailReply[]>([]);
  const [adminMailReplyText, setAdminMailReplyText] = useState('');
  const [sendingMailReply, setSendingMailReply] = useState(false);

  // Live Chat Console State (Firestore Member Chats + WebSocket Guest Chats)
  const [memberLiveChats, setMemberLiveChats] = useState<LiveChatSession[]>([]);
  const [guestLiveChats, setGuestLiveChats] = useState<
    Array<{
      id: string;
      visitorName: string;
      visitorEmail?: string;
      topic: string;
      status: 'open' | 'active' | 'closed';
      unreadByAdmin: number;
      unreadByUser: number;
      lastMessage: string;
      lastSenderRole: 'user' | 'admin';
      createdAtISO: string;
      updatedAtISO: string;
    }>
  >([]);
  const [selectedChat, setSelectedChat] = useState<{ kind: 'member' | 'guest'; id: string } | null>(null);
  const [memberChatMsgs, setMemberChatMsgs] = useState<LiveChatMessage[]>([]);
  const [guestChatMsgs, setGuestChatMsgs] = useState<
    Array<{
      id: string;
      sessionId: string;
      senderName: string;
      senderRole: 'user' | 'admin';
      text: string;
      createdAtISO: string;
    }>
  >([]);
  const [adminChatReplyText, setAdminChatReplyText] = useState('');
  const [sendingChatReply, setSendingChatReply] = useState(false);

  // Live API Health, Alert Integrations & Global Platform Settings
  const [healthStatus, setHealthStatus] = useState<{
    ok: boolean;
    geminiConfigured: boolean;
    model: string;
    checkedAt: string;
  } | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [integrationsStatus, setIntegrationsStatus] = useState<{
    adminEmailConfigured: boolean;
    adminEmailTarget: string | null;
    emailProvider: string;
    whatsappConfigured: boolean;
  } | null>(null);
  const [testingIntegrations, setTestingIntegrations] = useState(false);

  const [settingsForm, setSettingsForm] = useState<Omit<PlatformSettings, 'updatedBy' | 'updatedAt'>>({
    defaultLanguage: 'ar',
    announcementAr: '',
    announcementEn: '',
    enableMarketplace: true,
    enableJobs: true,
    enableProperties: true,
    enableSocial: true,
    enableLiveChat: true,
    enableAdminEmailAlerts: true,
    enableAdminWhatsappAlerts: true
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Revenue Form
  const [revSourceType, setRevSourceType] = useState<'advertising' | 'subscription' | 'featured_listing' | 'partnership'>('advertising');
  const [revBusinessName, setRevBusinessName] = useState('');
  const [revAmountBhd, setRevAmountBhd] = useState('');
  const [revNotes, setRevNotes] = useState('');
  const [addingRevenue, setAddingRevenue] = useState(false);

  // Add Admin Form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>('moderator');
  const [addingAdmin, setAddingAdmin] = useState(false);

  // Gemini RSS Sync & AI Draft Summarizer
  const [syncingRss, setSyncingRss] = useState(false);
  const [summarizingAi, setSummarizingAi] = useState(false);
  const [manualSourceName, setManualSourceName] = useState('');
  const [manualSourceUrl, setManualSourceUrl] = useState('');
  const [manualPublishedDate, setManualPublishedDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [manualRawText, setManualRawText] = useState('');

  // Add Source Form
  const [newSrcNameAr, setNewSrcNameAr] = useState('');
  const [newSrcNameEn, setNewSrcNameEn] = useState('');
  const [newSrcUrl, setNewSrcUrl] = useState('');
  const [newSrcCat, setNewSrcCat] = useState<LiveNewsCategory>('tourism');

  // Legacy Museums / Landmarks local state
  const museums = dataService.getAllMuseums();
  const landmarks = dataService.getAllLandmarks();
  const [editingMuseumId, setEditingMuseumId] = useState<string | null>(null);
  const [editHoursAr, setEditHoursAr] = useState('');
  const [editHoursEn, setEditHoursEn] = useState('');

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 4500);
  };

  const checkApiHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setHealthStatus({
        ok: Boolean(res.ok && (data?.ok || data?.status === 'ok')),
        geminiConfigured: Boolean(data?.geminiConfigured),
        model: data?.model || 'gemini-4-hydrogen',
        checkedAt: new Date().toLocaleTimeString()
      });
    } catch {
      setHealthStatus({
        ok: false,
        geminiConfigured: false,
        model: 'unavailable',
        checkedAt: new Date().toLocaleTimeString()
      });
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [n, s, a, sub, rev, d, ev, r, u, grp, adm, an, cfg, mailDocs] = await Promise.all([
        firestoreService.listAllNewsAdmin(),
        firestoreService.listNewsSourcesAdmin(),
        firestoreService.listAllAdsAdmin(),
        firestoreService.listAllSubscriptionsAdmin(),
        firestoreService.listRevenueRecordsAdmin(),
        firestoreService.listDirectorySubmissionsAdmin(),
        firestoreService.listAllEventSubmissionsAdmin(),
        firestoreService.listReportsAdmin(),
        firestoreService.listAllUsersAdmin(),
        firestoreService.listSocialGroups(),
        firestoreService.listAdminsAdmin(),
        firestoreService.listAnalyticsDaily(),
        firestoreService.getGlobalPlatformSettings(),
        firestoreService.listAllInboundMailboxAdmin()
      ]);
      setNewsItems(n);
      setNewsSources(s);
      setAdCampaigns(a);
      setSubscriptions(sub);
      setRevenueRecords(rev);
      setSubmissions(d);
      setEventSubmissions(ev);
      setReports(r);
      setUsers(u);
      setSocialGroups(grp);
      setAdmins(adm);
      setAnalytics(an);

      // Merge Firestore persisted inbound mailbox with live Express intake buffer (dedup by ticketRef)
      const mergedMail = new Map<string, InboundMailMessage & { source?: 'firestore' | 'gateway' }>();
      for (const m of mailDocs) {
        mergedMail.set(m.ticketRef, { ...m, source: 'firestore' });
      }
      try {
        const token = await getIdToken();
        if (token) {
          const logRes = await fetch('/api/mailbox/intake-log', {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (logRes.ok) {
            const logData = await logRes.json();
            const items = (logData?.items || []) as InboundTriageResult[];
            for (const g of items) {
              if (!mergedMail.has(g.ticketRef)) {
                mergedMail.set(g.ticketRef, {
                  id: g.ticketRef,
                  toAddress: g.toAddress,
                  direction: g.direction,
                  ticketRef: g.ticketRef,
                  senderUid: 'gateway_guest',
                  senderName: g.senderName,
                  senderEmail: g.senderEmail,
                  subject: g.subject,
                  body: g.body,
                  channel: g.channel,
                  category: g.category,
                  priority: g.priority,
                  priorityScore: g.priorityScore,
                  spamScore: g.spamScore,
                  language: g.language,
                  dedupHash: g.dedupHash,
                  status: g.status,
                  source: 'gateway'
                });
              }
            }
          }
        }
      } catch {
        // Non-blocking fallback when serverless gateway has no session ring buffer
      }
      setInboundMail(Array.from(mergedMail.values()));

      if (cfg) {
        setSettingsForm({
          defaultLanguage: cfg.defaultLanguage || 'ar',
          announcementAr: cfg.announcementAr || '',
          announcementEn: cfg.announcementEn || '',
          enableMarketplace: cfg.enableMarketplace !== false,
          enableJobs: cfg.enableJobs !== false,
          enableProperties: cfg.enableProperties !== false,
          enableSocial: cfg.enableSocial !== false,
          enableLiveChat: cfg.enableLiveChat !== false,
          enableAdminEmailAlerts: cfg.enableAdminEmailAlerts !== false,
          enableAdminWhatsappAlerts: cfg.enableAdminWhatsappAlerts !== false
        });
      }

      // Load guest live chats & notification channel status from server
      try {
        const token = await getIdToken();
        if (token) {
          const [chatsRes, intRes] = await Promise.all([
            fetch('/api/admin/live-chats', { headers: { Authorization: `Bearer ${token}` } }),
            fetch('/api/integrations/status', { headers: { Authorization: `Bearer ${token}` } })
          ]);
          if (chatsRes.ok) {
            const cData = await chatsRes.json();
            if (Array.isArray(cData?.sessions)) setGuestLiveChats(cData.sessions);
          }
          if (intRes.ok) {
            setIntegrationsStatus(await intRes.json());
          }
        }
      } catch {
        // Non-blocking fallback
      }
    } catch (err) {
      notify(
        'err',
        err instanceof Error ? err.message : 'Failed to load admin records from Firestore.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, getIdToken]);

  useEffect(() => {
    if (isOpen && isAdmin) {
      loadAdminData();
      checkApiHealth();
    }
  }, [isOpen, isAdmin, loadAdminData, checkApiHealth]);

  // Real-time Firestore & WebSocket subscriptions while Admin Console is open
  useEffect(() => {
    if (!isOpen || !isAdmin) return;

    const unsubMail = firestoreService.subscribeAllInboundMailboxAdmin((mailDocs) => {
      setInboundMail((prev) => {
        const merged = new Map<string, InboundMailMessage & { source?: 'firestore' | 'gateway' }>();
        for (const m of prev) {
          if (m.source === 'gateway') merged.set(m.ticketRef, m);
        }
        for (const m of mailDocs) {
          merged.set(m.ticketRef, { ...m, source: 'firestore' });
        }
        return Array.from(merged.values());
      });
    });

    const unsubMemberChats = firestoreService.subscribeAllLiveChatSessionsAdmin(setMemberLiveChats);

    realtimeClient.sendAuthIfAvailable().then(() => {
      realtimeClient.subscribeRoom('admin_inbox');
    });

    const unsubWs = realtimeClient.addListener((evt) => {
      if (evt.event === 'mailbox:new' || evt.event === 'mailbox:refresh') {
        loadAdminData();
      } else if (evt.event === 'live_chat:new' && evt.session) {
        const s = evt.session as (typeof guestLiveChats)[number];
        setGuestLiveChats((prev) => [s, ...prev.filter((x) => x.id !== s.id)]);
      } else if (evt.event === 'live_chat:status' && evt.session) {
        const s = evt.session as (typeof guestLiveChats)[number];
        setGuestLiveChats((prev) => prev.map((x) => (x.id === s.id ? s : x)));
      } else if (evt.event === 'live_chat:message' && evt.session) {
        const s = evt.session as (typeof guestLiveChats)[number];
        setGuestLiveChats((prev) => [s, ...prev.filter((x) => x.id !== s.id)]);
        const m = evt.message as (typeof guestChatMsgs)[number] | undefined;
        if (m) {
          setGuestChatMsgs((prev) => {
            if (prev.some((x) => x.id === m.id)) return prev;
            if (selectedChat?.kind === 'guest' && selectedChat.id === s.id) {
              return [...prev, m];
            }
            return prev;
          });
        }
      } else if (evt.event === 'live_chat:refresh') {
        // Member Firestore live_chats onSnapshot already updates automatically
      }
    });

    return () => {
      unsubMail();
      unsubMemberChats();
      unsubWs();
    };
  }, [isOpen, isAdmin, loadAdminData, selectedChat]);

  // Subscribe to replies when an inbound Firestore ticket is expanded
  const selectedMail = inboundMail.find((m) => m.ticketRef === selectedMailKey) || null;
  useEffect(() => {
    if (!isOpen || !isAdmin || !selectedMail || selectedMail.source !== 'firestore') {
      setSelectedMailReplies([]);
      return;
    }
    if (!selectedMail.readStatus || selectedMail.readStatus === 'new') {
      firestoreService.markInboundMailReadAdmin(selectedMail.id).catch(() => {});
    }
    const unsub = firestoreService.subscribeInboundMailReplies(
      selectedMail.id,
      setSelectedMailReplies,
      () => setSelectedMailReplies([])
    );
    return () => unsub();
  }, [isOpen, isAdmin, selectedMail]);

  // Load messages for selected Live Chat session
  useEffect(() => {
    if (!isOpen || !isAdmin || !selectedChat) {
      setMemberChatMsgs([]);
      setGuestChatMsgs([]);
      return;
    }
    if (selectedChat.kind === 'member') {
      firestoreService.markLiveChatSessionRead(selectedChat.id, 'admin');
      const unsub = firestoreService.subscribeLiveChatMessages(selectedChat.id, setMemberChatMsgs);
      return () => unsub();
    } else {
      let active = true;
      getIdToken().then((token) => {
        if (!token || !active) return;
        fetch(`/api/live-chat/session/${encodeURIComponent(selectedChat.id)}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (active && Array.isArray(data?.messages)) {
              setGuestChatMsgs(data.messages);
            }
          })
          .catch(() => {});
      });
      return () => {
        active = false;
      };
    }
  }, [isOpen, isAdmin, selectedChat, getIdToken]);

  if (!isOpen) return null;

  // -------------------------------------------------------------------------
  // News & Gemini Actions
  // -------------------------------------------------------------------------
  const handleSyncRssWithGemini = async () => {
    setSyncingRss(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Authentication token unavailable.');

      const activeSources = newsSources
        .filter((s) => s.isActive)
        .map((s) => ({
          id: s.id,
          nameAr: s.nameAr,
          nameEn: s.nameEn,
          url: s.url,
          category: s.category
        }));

      const res = await fetch('/api/news/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          sources: activeSources.length > 0 ? activeSources : DEFAULT_VERIFIED_RSS_SOURCES
        })
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || `HTTP ${res.status}`);
      }

      const drafts: Array<{
        titleAr: string;
        titleEn: string;
        summaryAr: string;
        summaryEn: string;
        category: LiveNewsCategory;
        sourceName: string;
        sourceUrl: string;
        publishedDate: string;
      }> = payload.drafts || [];

      if (drafts.length === 0) {
        notify(
          'err',
          language === 'ar'
            ? 'لم يتم العثور على أخبار جديدة من المصادر النشطة.'
            : 'No new RSS articles retrieved from active feeds.'
        );
        return;
      }

      const existingUrls = new Set(newsItems.map((n) => n.sourceUrl));
      let savedCount = 0;
      for (const d of drafts) {
        if (existingUrls.has(d.sourceUrl)) continue;
        await firestoreService.createNewsItemAdmin({
          titleAr: d.titleAr,
          titleEn: d.titleEn,
          summaryAr: d.summaryAr,
          summaryEn: d.summaryEn,
          category: d.category || 'news',
          sourceName: d.sourceName,
          sourceUrl: d.sourceUrl,
          publishedDate: d.publishedDate,
          status: 'pending',
          showInTicker: false
        });
        savedCount++;
      }

      await loadAdminData();
      notify(
        'ok',
        language === 'ar'
          ? `تمت مزامنة وتلخيص ${savedCount} مسودة إخبارية للمراجعة الإدارية.`
          : `Synced & summarized ${savedCount} new pending drafts for admin review.`
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'RSS sync failed');
    } finally {
      setSyncingRss(false);
    }
  };

  const handleSummarizeManualNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSourceUrl.startsWith('https://') || manualRawText.trim().length < 10) {
      notify(
        'err',
        language === 'ar'
          ? 'يرجى إدخال رابط HTTPS موثق ونص خبر لا يقل عن 10 أحرف.'
          : 'Please enter a valid HTTPS source URL and source text.'
      );
      return;
    }
    setSummarizingAi(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/news/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          rawText: manualRawText,
          sourceName: manualSourceName || 'Verified Source',
          sourceUrl: manualSourceUrl,
          publishedDate: manualPublishedDate
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to summarize');

      await firestoreService.createNewsItemAdmin({
        titleAr: data.titleAr,
        titleEn: data.titleEn,
        summaryAr: data.summaryAr,
        summaryEn: data.summaryEn,
        category: data.category || 'news',
        sourceName: data.sourceName,
        sourceUrl: data.sourceUrl,
        publishedDate: data.publishedDate,
        status: 'pending',
        showInTicker: false
      });

      setManualRawText('');
      setManualSourceUrl('');
      setManualSourceName('');
      await loadAdminData();
      notify(
        'ok',
        language === 'ar'
          ? 'تم تلخيص الخبر بالذكاء الاصطناعي وحفظه بانتظار الاعتماد.'
          : 'Draft summarized with Gemini and queued for approval.'
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Summarization failed');
    } finally {
      setSummarizingAi(false);
    }
  };

  const handleSeedDefaultSources = async () => {
    try {
      const existingUrls = new Set(newsSources.map((s) => s.url));
      let added = 0;
      for (const s of DEFAULT_VERIFIED_RSS_SOURCES) {
        if (!existingUrls.has(s.url)) {
          await firestoreService.createNewsSourceAdmin({
            nameAr: s.nameAr,
            nameEn: s.nameEn,
            url: s.url,
            category: s.category
          });
          added++;
        }
      }
      await loadAdminData();
      notify(
        'ok',
        language === 'ar'
          ? `تمت إضافة ${added} مصادر RSS رسمية افتراضية.`
          : `Added ${added} default verified RSS sources.`
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to seed sources');
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSrcUrl.startsWith('https://') || !newSrcNameEn.trim()) {
      notify('err', language === 'ar' ? 'أدخل اسماً ورابط HTTPS صحيحاً.' : 'Enter valid name and HTTPS URL.');
      return;
    }
    try {
      await firestoreService.createNewsSourceAdmin({
        nameAr: newSrcNameAr.trim() || newSrcNameEn.trim(),
        nameEn: newSrcNameEn.trim(),
        url: newSrcUrl.trim(),
        category: newSrcCat
      });
      setNewSrcNameAr('');
      setNewSrcNameEn('');
      setNewSrcUrl('');
      await loadAdminData();
      notify('ok', language === 'ar' ? 'تمت إضافة المصدر بنجاح.' : 'RSS source added.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to add source');
    }
  };

  const handleAddRevenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revBusinessName.trim() || Number(revAmountBhd) <= 0) return;
    setAddingRevenue(true);
    try {
      await firestoreService.addRevenueRecordAdmin({
        sourceType: revSourceType,
        businessName: revBusinessName.trim(),
        amountBhd: Number(revAmountBhd),
        notes: revNotes.trim() || undefined
      });
      setRevBusinessName('');
      setRevAmountBhd('');
      setRevNotes('');
      await loadAdminData();
      notify('ok', language === 'ar' ? 'تم تسجيل المعاملة المالية الموثقة.' : 'Revenue record logged.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to record revenue');
    } finally {
      setAddingRevenue(false);
    }
  };

  const handleAddAdminRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    setAddingAdmin(true);
    try {
      await firestoreService.addAdminRoleAdmin(newAdminUid.trim(), newAdminEmail.trim(), newAdminRole);
      setNewAdminUid('');
      setNewAdminEmail('');
      await loadAdminData();
      notify('ok', language === 'ar' ? 'تمت إضافة صلاحية المشرف بنجاح.' : 'Admin role granted.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to add admin');
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleSaveGlobalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await firestoreService.saveGlobalPlatformSettingsAdmin(settingsForm);
      onDataUpdated();
      notify('ok', language === 'ar' ? 'تم حفظ إعدادات المنصة العامة.' : 'Global platform settings saved.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Failed to save platform settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportJsonBackup = async () => {
    try {
      const backup = await firestoreService.exportAdminBackupJson();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `discover-bahrain-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify('ok', language === 'ar' ? 'تم تنزيل النسخة الاحتياطية JSON بنجاح.' : 'JSON backup exported.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Backup export failed');
    }
  };

  const totalViews = analytics.reduce((acc, row) => acc + (row.pageViews || 0), 0);
  const totalTickerClicks = analytics.reduce((acc, row) => acc + (row.tickerClicks || 0), 0);
  const totalAiQueries = analytics.reduce((acc, row) => acc + (row.aiQueries || 0), 0);
  const totalCommunityActions = analytics.reduce((acc, row) => acc + (row.communityActions || 0), 0);
  const totalRevenueBhd = revenueRecords.reduce((acc, r) => acc + (Number(r.amountBhd) || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div className="w-full max-w-6xl bg-white dark:bg-[#0D2142] rounded-3xl shadow-2xl border border-stone-200 dark:border-white/10 overflow-hidden my-3 sm:my-4 flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#0B1D3A] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/40 shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold font-display truncate">
                {language === 'ar'
                  ? 'لوحة الإدارة العالمية — اكتشف البحرين'
                  : 'Global Admin Console — Discover Bahrain'}
              </h3>
              <p className="text-xs text-slate-300 truncate">
                {user?.email || (language === 'ar' ? 'التحقق من الصلاحيات مطلوب' : 'Administrator authentication required')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleLanguage}
              className="px-3 py-1.5 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1 transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
            </button>
            <button
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth & Role Gate */}
        {!user ? (
          <div className="p-10 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-stone-100 dark:bg-[#13294B] flex items-center justify-center">
              <Lock className="w-7 h-7 text-[#C8102E]" />
            </div>
            <h4 className="text-xl font-bold text-stone-900 dark:text-white">
              {language === 'ar' ? 'تسجيل دخول المشرف مطلوب' : 'Administrator Sign-In Required'}
            </h4>
            <p className="text-sm text-stone-600 dark:text-slate-300 max-w-md mx-auto">
              {language === 'ar'
                ? 'هذه اللوحة محمية بقواعد أمان Firestore ومخصصة لمشرفي المنصة المعتمدين فقط.'
                : 'This console is protected by Firestore security rules and restricted to verified platform administrators.'}
            </p>
            <button
              onClick={signInWithGoogle}
              disabled={authLoading}
              className="px-6 py-3 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-sm font-bold transition-colors"
            >
              {authLoading
                ? language === 'ar'
                  ? 'جاري التحقق...'
                  : 'Checking...'
                : language === 'ar'
                ? 'تسجيل الدخول بحساب Google المعتمد'
                : 'Sign In with Authorized Google Account'}
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="p-10 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center">
              <AlertCircle className="w-7 h-7 text-rose-600" />
            </div>
            <h4 className="text-xl font-bold text-stone-900 dark:text-white">
              {language === 'ar' ? 'غير مصرح بالوصول الإداري' : 'Access Denied — Not an Administrator'}
            </h4>
            <p className="text-sm text-stone-600 dark:text-slate-300 max-w-md mx-auto">
              {language === 'ar'
                ? `الحساب الحالي (${user.email}) ليس لديه صلاحيات مشرف في قاعدة البيانات.`
                : `Your current account (${user.email}) does not hold administrator privileges.`}
            </p>
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#0B1D3A] text-white text-sm font-bold"
            >
              {t('close')}
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-4 py-2.5 bg-stone-100 dark:bg-[#071327] border-b border-stone-200 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              {[
                {
                  id: 'news',
                  labelAr: `الأخبار (${newsItems.length})`,
                  labelEn: `News (${newsItems.length})`,
                  icon: <Newspaper className="w-3.5 h-3.5" />
                },
                {
                  id: 'mailbox',
                  labelAr: `البريد الوارد (${inboundMail.filter((m) => (m.readStatus || 'new') === 'new').length}/${inboundMail.length})`,
                  labelEn: `Inbox (${inboundMail.filter((m) => (m.readStatus || 'new') === 'new').length}/${inboundMail.length})`,
                  icon: <Inbox className="w-3.5 h-3.5" />
                },
                {
                  id: 'livechat',
                  labelAr: `المحادثة المباشرة (${memberLiveChats.length + guestLiveChats.length})`,
                  labelEn: `Live Chat (${memberLiveChats.length + guestLiveChats.length})`,
                  icon: <MessageSquareText className="w-3.5 h-3.5" />
                },
                {
                  id: 'sources',
                  labelAr: `المصادر (${newsSources.length})`,
                  labelEn: `Sources (${newsSources.length})`,
                  icon: <Rss className="w-3.5 h-3.5" />
                },
                {
                  id: 'ads',
                  labelAr: `الإعلانات والاشتراكات (${adCampaigns.length + subscriptions.length})`,
                  labelEn: `Ads & Revenue (${adCampaigns.length + subscriptions.length})`,
                  icon: <Megaphone className="w-3.5 h-3.5" />
                },
                {
                  id: 'directory',
                  labelAr: `الاعتمادات والفعاليات (${submissions.length + eventSubmissions.length})`,
                  labelEn: `Approvals (${submissions.length + eventSubmissions.length})`,
                  icon: <Building2 className="w-3.5 h-3.5" />
                },
                {
                  id: 'moderation',
                  labelAr: `المجتمع والصلاحيات (${reports.length})`,
                  labelEn: `Social & Roles (${reports.length})`,
                  icon: <Flag className="w-3.5 h-3.5" />
                },
                {
                  id: 'analytics',
                  labelAr: 'الإحصائيات والإعدادات',
                  labelEn: 'Analytics & Settings',
                  icon: <BarChart3 className="w-3.5 h-3.5" />
                },
                {
                  id: 'places',
                  labelAr: 'المعالم والمتاحف',
                  labelEn: 'Landmarks & Museums',
                  icon: <LandmarkIcon className="w-3.5 h-3.5" />
                }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as AdminTab)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-bold rounded-xl whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#C8102E] text-white shadow-xs'
                      : 'bg-white dark:bg-[#13294B] text-stone-700 dark:text-slate-200 hover:bg-stone-200 dark:hover:bg-[#1A3561]'
                  }`}
                >
                  {tab.icon}
                  <span>{language === 'ar' ? tab.labelAr : tab.labelEn}</span>
                </button>
              ))}
            </div>

            {/* Main Scroll Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 text-stone-900 dark:text-slate-100">
              {feedbackMsg && (
                <div
                  className={`p-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
                    feedbackMsg.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {feedbackMsg.type === 'ok' ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{feedbackMsg.text}</span>
                </div>
              )}

              {loadingData && (
                <div className="text-xs text-stone-500 dark:text-slate-300 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{language === 'ar' ? 'جاري تحديث بيانات الإدارة...' : 'Refreshing admin data...'}</span>
                </div>
              )}

              {/* TAB 1: LIVE NEWS & GEMINI SYNC */}
              {activeTab === 'news' && (
                <div className="space-y-6">
                  <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#13294B] border border-stone-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold">
                        {language === 'ar'
                          ? 'جلب وتلخيص الأخبار عبر Gemini من مصادر RSS الموثوقة'
                          : 'Fetch & Summarize Verified RSS Feeds with Gemini AI'}
                      </h4>
                      <p className="text-xs text-stone-500 dark:text-slate-300">
                        {language === 'ar'
                          ? 'تحفظ الأخبار الجديدة كمسودات (Pending) وتمر عبر موافقتك قبل الظهور في الشريط المباشر وبوابة الأخبار.'
                          : 'New RSS stories are saved as Pending drafts and require your approval before publishing.'}
                      </p>
                    </div>
                    <button
                      onClick={handleSyncRssWithGemini}
                      disabled={syncingRss}
                      className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1D3A] hover:bg-[#C8102E] text-white text-xs font-bold disabled:opacity-60 transition-colors"
                    >
                      {syncingRss ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                      )}
                      <span>
                        {syncingRss
                          ? language === 'ar'
                            ? 'جاري المزامنة...'
                            : 'Syncing...'
                          : language === 'ar'
                          ? 'مزامنة وتلخيص الآن'
                          : 'Sync & Summarize Feeds'}
                      </span>
                    </button>
                  </div>

                  {/* Manual Verified Summarizer */}
                  <form onSubmit={handleSummarizeManualNews} className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] space-y-3">
                    <h5 className="text-xs font-bold uppercase">
                      {language === 'ar' ? 'إضافة وصياغة خبر موثق يدوياً بالذكاء الاصطناعي' : 'Summarize & Translate Verified Source Manually'}
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={manualSourceName}
                        onChange={(e) => setManualSourceName(e.target.value)}
                        placeholder={language === 'ar' ? 'اسم الجهة أو المصدر' : 'Source Name (e.g. BTEA)'}
                        className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 dark:bg-[#0B1D3A]"
                      />
                      <input
                        type="url"
                        required
                        value={manualSourceUrl}
                        onChange={(e) => setManualSourceUrl(e.target.value)}
                        placeholder="https://..."
                        dir="ltr"
                        className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 dark:bg-[#0B1D3A]"
                      />
                      <input
                        type="date"
                        value={manualPublishedDate}
                        onChange={(e) => setManualPublishedDate(e.target.value)}
                        dir="ltr"
                        className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 dark:bg-[#0B1D3A]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={manualRawText}
                      onChange={(e) => setManualRawText(e.target.value)}
                      placeholder={language === 'ar' ? 'الصق نص البيان الرسمي أو الخبر هنا...' : 'Paste verified source text here...'}
                      className="w-full p-3 text-sm rounded-xl border border-stone-200 dark:border-white/10 dark:bg-[#0B1D3A]"
                    />
                    <button
                      type="submit"
                      disabled={summarizingAi}
                      className="px-4 py-2 min-h-[40px] rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {summarizingAi
                          ? language === 'ar'
                            ? 'جاري التلخيص...'
                            : 'Summarizing...'
                          : language === 'ar'
                          ? 'صياغة وترجمة وحفظ للمراجعة'
                          : 'Summarize & Save as Pending'}
                      </span>
                    </button>
                  </form>

                  {/* News Queue */}
                  <div className="space-y-3">
                    {newsItems.length === 0 ? (
                      <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400 text-center py-6">
                        {language === 'ar' ? 'لا توجد أخبار محفوظة بعد. استخدم زر المزامنة أعلاه.' : 'No news items stored yet.'}
                      </p>
                    ) : (
                      newsItems.map((item) => (
                        <div key={item.id} className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                item.status === 'published'
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                  : item.status === 'rejected'
                                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'
                              }`}
                            >
                              {item.status.toUpperCase()} · {item.category}
                            </span>
                            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-slate-300">
                              <span>{item.sourceName}</span>
                              <span>·</span>
                              <span dir="ltr">{item.publishedDate}</span>
                              {item.sourceUrl && (
                                <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 dark:text-blue-400 inline-flex items-center gap-0.5">
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                          <h5 className="font-bold text-sm sm:text-base">
                            {language === 'ar' ? item.titleAr : item.titleEn}
                          </h5>
                          <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                            {language === 'ar' ? item.summaryAr : item.summaryEn}
                          </p>
                          <div className="pt-2 flex flex-wrap items-center gap-2">
                            <button
                              onClick={async () => {
                                await firestoreService.updateNewsStatusAdmin(item.id, {
                                  status: 'published',
                                  showInTicker: true
                                });
                                await loadAdminData();
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                            >
                              {language === 'ar' ? 'اعتماد ونشر بالشريط' : 'Approve & Publish'}
                            </button>
                            <button
                              onClick={async () => {
                                await firestoreService.updateNewsStatusAdmin(item.id, {
                                  showInTicker: !item.showInTicker
                                });
                                await loadAdminData();
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-stone-100 dark:bg-white/10 text-stone-800 dark:text-white text-xs font-bold inline-flex items-center gap-1"
                            >
                              {item.showInTicker ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              <span>{item.showInTicker ? (language === 'ar' ? 'ظاهر بالشريط' : 'In Ticker') : (language === 'ar' ? 'مخفي من الشريط' : 'Hidden')}</span>
                            </button>
                            <button
                              onClick={async () => {
                                await firestoreService.updateNewsStatusAdmin(item.id, {
                                  status: 'rejected',
                                  showInTicker: false
                                });
                                await loadAdminData();
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 text-xs font-bold"
                            >
                              {language === 'ar' ? 'رفض' : 'Reject'}
                            </button>
                            <button
                              onClick={async () => {
                                await firestoreService.deleteNewsItemAdmin(item.id);
                                await loadAdminData();
                              }}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: RSS SOURCES */}
              {activeTab === 'sources' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-stone-600 dark:text-slate-300">
                      {language === 'ar'
                        ? 'إدارة روابط RSS المعتمدة لجلب الأخبار الحقيقية فقط (HTTPS).'
                        : 'Manage verified HTTPS RSS feeds used for news aggregation.'}
                    </p>
                    <button
                      onClick={handleSeedDefaultSources}
                      className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#0B1D3A] text-white text-xs font-bold"
                    >
                      {language === 'ar' ? '+ تفعيل المصادر الافتراضية الموثوقة' : '+ Seed Verified Default Feeds'}
                    </button>
                  </div>

                  <form onSubmit={handleAddSource} className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#13294B] grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      value={newSrcNameAr}
                      onChange={(e) => setNewSrcNameAr(e.target.value)}
                      placeholder={language === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}
                      className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A]"
                    />
                    <input
                      type="text"
                      required
                      value={newSrcNameEn}
                      onChange={(e) => setNewSrcNameEn(e.target.value)}
                      placeholder={language === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}
                      className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A]"
                    />
                    <input
                      type="url"
                      required
                      value={newSrcUrl}
                      onChange={(e) => setNewSrcUrl(e.target.value)}
                      placeholder="https://example.com/rss.xml"
                      dir="ltr"
                      className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A]"
                    />
                    <div className="flex gap-2">
                      <select
                        value={newSrcCat}
                        onChange={(e) => setNewSrcCat(e.target.value as LiveNewsCategory)}
                        className="flex-1 px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A]"
                      >
                        <option value="news">News</option>
                        <option value="tourism">Tourism</option>
                        <option value="events">Events</option>
                        <option value="offers">Offers</option>
                      </select>
                      <button type="submit" className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold transition-colors">
                        {language === 'ar' ? 'إضافة' : 'Add'}
                      </button>
                    </div>
                  </form>

                  <div className="divide-y divide-stone-100 dark:divide-white/10 border border-stone-200 dark:border-white/10 rounded-2xl overflow-hidden">
                    {newsSources.map((src) => (
                      <div key={src.id} className="p-4 bg-white dark:bg-[#13294B] flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <h5 className="font-bold text-sm">
                            {language === 'ar' ? src.nameAr : src.nameEn}
                          </h5>
                          <p className="text-xs text-stone-500 dark:text-slate-300 font-mono truncate max-w-md" dir="ltr">
                            {src.url}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={async () => {
                              await firestoreService.toggleNewsSourceAdmin(src.id, !src.isActive);
                              await loadAdminData();
                            }}
                            className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold ${
                              src.isActive
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                : 'bg-stone-100 dark:bg-white/10 text-stone-600 dark:text-slate-300'
                            }`}
                          >
                            {src.isActive ? (language === 'ar' ? 'نشط' : 'Active') : (language === 'ar' ? 'متوقف' : 'Paused')}
                          </button>
                          <button
                            onClick={async () => {
                              await firestoreService.deleteNewsSourceAdmin(src.id);
                              await loadAdminData();
                            }}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: PAID ADS, COMMERCIAL SUBSCRIPTIONS & REVENUE LEDGER */}
              {activeTab === 'ads' && (
                <div className="space-y-6">
                  {/* Revenue Ledger Summary & Add Entry */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0B1D3A] to-[#13294B] text-white space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D4AF37]">
                          <DollarSign className="w-4 h-4" />
                          <span>{language === 'ar' ? 'سجل الإيرادات الفعلية الموثقة' : 'Verified Commercial Revenue Ledger'}</span>
                        </div>
                        <p className="text-2xl font-black mt-1 tabular-nums" dir="ltr">
                          {totalRevenueBhd.toFixed(2)} BHD
                        </p>
                      </div>
                      <span className="text-xs text-slate-300">
                        {revenueRecords.length} {language === 'ar' ? 'معاملة مسجلة' : 'recorded entries'}
                      </span>
                    </div>

                    <form onSubmit={handleAddRevenue} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-white/10">
                      <select
                        value={revSourceType}
                        onChange={(e) => setRevSourceType(e.target.value as typeof revSourceType)}
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-white/10 border border-white/20 text-sm text-white"
                      >
                        <option value="advertising" className="text-stone-900">Advertising</option>
                        <option value="subscription" className="text-stone-900">Subscription</option>
                        <option value="featured_listing" className="text-stone-900">Featured Listing</option>
                        <option value="partnership" className="text-stone-900">Partnership</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={revBusinessName}
                        onChange={(e) => setRevBusinessName(e.target.value)}
                        placeholder={language === 'ar' ? 'اسم الشركة' : 'Business Name'}
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-slate-300"
                      />
                      <input
                        type="number"
                        required
                        min={1}
                        step="0.5"
                        value={revAmountBhd}
                        onChange={(e) => setRevAmountBhd(e.target.value)}
                        placeholder={language === 'ar' ? 'المبلغ (د.ب)' : 'Amount (BHD)'}
                        dir="ltr"
                        className="px-3 py-2 min-h-[40px] rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-slate-300"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={revNotes}
                          onChange={(e) => setRevNotes(e.target.value)}
                          placeholder={language === 'ar' ? 'رقم المرجع / ملاحظة' : 'Invoice / Notes'}
                          className="flex-1 px-3 py-2 min-h-[40px] rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-slate-300"
                        />
                        <button
                          type="submit"
                          disabled={addingRevenue}
                          className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#D4AF37] text-[#0B1D3A] text-xs font-bold shrink-0"
                        >
                          {language === 'ar' ? 'تسجيل' : 'Log'}
                        </button>
                      </div>
                    </form>

                    {revenueRecords.length > 0 && (
                      <div className="max-h-36 overflow-y-auto divide-y divide-white/10 text-xs">
                        {revenueRecords.map((rec) => (
                          <div key={rec.id} className="py-1.5 flex items-center justify-between gap-2">
                            <span>
                              <strong>{rec.businessName}</strong> · {rec.sourceType} {rec.notes ? `(${rec.notes})` : ''}
                            </span>
                            <span className="font-bold text-[#D4AF37] tabular-nums" dir="ltr">
                              {Number(rec.amountBhd).toFixed(2)} BHD
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Business Subscriptions */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <Crown className="w-4 h-4 text-[#C9A227]" />
                      <span>
                        {language === 'ar'
                          ? `اشتراكات الأعمال (${subscriptions.length})`
                          : `Commercial Subscriptions (${subscriptions.length})`}
                      </span>
                    </h4>
                    {subscriptions.length === 0 ? (
                      <p className="text-xs text-stone-500">
                        {language === 'ar' ? 'لا توجد طلبات اشتراك تجارية حالياً.' : 'No commercial subscription requests yet.'}
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {subscriptions.map((sub) => (
                          <div key={sub.id} className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h5 className="font-bold text-sm">{sub.businessName}</h5>
                                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#0B1D3A] text-[#D4AF37]">
                                  {sub.planTier.toUpperCase()} · {sub.billingCycle}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                    sub.status === 'active'
                                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                      : sub.status === 'cancelled'
                                      ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'
                                  }`}
                                >
                                  {sub.status.toUpperCase()}
                                </span>
                              </div>
                              <p className="text-xs text-stone-500 dark:text-slate-300 mt-1 tabular-nums" dir="ltr">
                                {sub.amountBhd} BHD
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                onClick={async () => {
                                  await firestoreService.updateSubscriptionStatusAdmin(sub.id, 'active');
                                  await loadAdminData();
                                }}
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                              >
                                {language === 'ar' ? 'تفعيل' : 'Activate'}
                              </button>
                              <button
                                onClick={async () => {
                                  await firestoreService.updateSubscriptionStatusAdmin(sub.id, 'cancelled');
                                  await loadAdminData();
                                }}
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 text-xs font-bold"
                              >
                                {language === 'ar' ? 'إلغاء' : 'Cancel'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Sponsored Ads */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold">
                      {language === 'ar' ? `حملات الإعلانات (${adCampaigns.length})` : `Ad Campaigns (${adCampaigns.length})`}
                    </h4>
                    {adCampaigns.length === 0 ? (
                      <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400 text-center py-4">
                        {language === 'ar' ? 'لا توجد طلبات إعلانات حالياً.' : 'No advertising campaigns submitted yet.'}
                      </p>
                    ) : (
                      adCampaigns.map((ad) => (
                        <div key={ad.id} className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-stone-500 dark:text-slate-300">
                              {ad.businessName} · {ad.placement}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                ad.status === 'approved'
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                  : ad.status === 'rejected'
                                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'
                              }`}
                            >
                              {ad.status.toUpperCase()}
                            </span>
                          </div>
                          <h5 className="font-bold text-sm sm:text-base">
                            {language === 'ar' ? ad.titleAr : ad.titleEn}
                          </h5>
                          <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                            {language === 'ar' ? ad.summaryAr : ad.summaryEn}
                          </p>
                          <div className="pt-2 flex flex-wrap items-center gap-2">
                            <button
                              onClick={async () => {
                                await firestoreService.updateAdStatusAdmin(ad.id, 'approved');
                                await loadAdminData();
                                onDataUpdated();
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                            >
                              {language === 'ar' ? 'اعتماد وتشغيل' : 'Approve & Activate'}
                            </button>
                            <button
                              onClick={async () => {
                                await firestoreService.updateAdStatusAdmin(ad.id, 'paused');
                                await loadAdminData();
                                onDataUpdated();
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-stone-100 dark:bg-white/10 text-stone-700 dark:text-slate-200 text-xs font-bold"
                            >
                              {language === 'ar' ? 'إيقاف مؤقت' : 'Pause'}
                            </button>
                            <button
                              onClick={async () => {
                                await firestoreService.updateAdStatusAdmin(ad.id, 'rejected');
                                await loadAdminData();
                              }}
                              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 text-xs font-bold"
                            >
                              {language === 'ar' ? 'رفض' : 'Reject'}
                            </button>
                            <button
                              onClick={async () => {
                                await firestoreService.deleteAdAdmin(ad.id);
                                await loadAdminData();
                              }}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: COMMERCIAL DIRECTORY & EVENT PROPOSALS APPROVALS */}
              {activeTab === 'directory' && (
                <div className="space-y-6">
                  {/* Directory Queue */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#C8102E]" />
                      <span>
                        {language === 'ar'
                          ? `طلبات الدليل التجاري (${submissions.length})`
                          : `Commercial Directory Submissions (${submissions.length})`}
                      </span>
                    </h4>
                    {submissions.length === 0 ? (
                      <p className="text-xs text-stone-500 text-center py-4">
                        {language === 'ar' ? 'لا توجد طلبات منشآت جديدة.' : 'No business directory submissions found.'}
                      </p>
                    ) : (
                      submissions.map((sub) => (
                        <div key={sub.id} className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h5 className="font-bold text-sm">{sub.businessName}</h5>
                              <span className="text-xs text-stone-500 dark:text-slate-300">
                                {sub.category} · {sub.city} {sub.area ? `(${sub.area})` : ''} · {sub.contactPerson}
                              </span>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                sub.status === 'approved'
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                  : sub.status === 'rejected'
                                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'
                              }`}
                            >
                              {sub.status.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">{sub.description}</p>
                          <div className="text-xs text-stone-500 dark:text-slate-300 flex flex-wrap gap-3" dir="ltr">
                            <span>📞 {sub.phone}</span>
                            <span>✉️ {sub.email}</span>
                          </div>
                          {sub.status === 'pending' && (
                            <div className="pt-2 flex flex-wrap gap-2">
                              <button
                                onClick={async () => {
                                  await firestoreService.approveSubmissionAdmin(sub, false);
                                  await loadAdminData();
                                  notify('ok', language === 'ar' ? 'تم اعتماد ونشر المنشأة في الدليل.' : 'Business approved & published.');
                                }}
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                              >
                                {language === 'ar' ? 'موافقة ونشر' : 'Approve & Publish'}
                              </button>
                              <button
                                onClick={async () => {
                                  await firestoreService.approveSubmissionAdmin(sub, true);
                                  await loadAdminData();
                                  notify('ok', language === 'ar' ? 'تم نشر المنشأة كمنشأة مميزة.' : 'Approved as Featured.');
                                }}
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
                              >
                                {language === 'ar' ? 'نشر كمميزة' : 'Approve Featured'}
                              </button>
                              <button
                                onClick={async () => {
                                  await firestoreService.rejectSubmissionAdmin(sub.id, 'Incomplete verification details');
                                  await loadAdminData();
                                }}
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 text-xs font-bold"
                              >
                                {language === 'ar' ? 'رفض' : 'Reject'}
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Event Submissions Queue */}
                  <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-white/10">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-[#C9A227]" />
                      <span>
                        {language === 'ar'
                          ? `مقترحات الفعاليات والمهرجانات (${eventSubmissions.length})`
                          : `Organizer Event Proposals (${eventSubmissions.length})`}
                      </span>
                    </h4>
                    {eventSubmissions.length === 0 ? (
                      <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400 text-center py-4">
                        {language === 'ar' ? 'لا توجد مقترحات فعاليات حالياً.' : 'No organizer event proposals submitted yet.'}
                      </p>
                    ) : (
                      eventSubmissions.map((ev) => (
                        <div key={ev.id} className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h5 className="font-bold text-sm sm:text-base">
                                {language === 'ar' ? ev.titleAr : ev.titleEn}
                              </h5>
                              <span className="text-xs text-stone-500 dark:text-slate-300">
                                {ev.organizerName} · {ev.dateISO} · {language === 'ar' ? ev.venueAr : ev.venueEn}
                              </span>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                ev.status === 'approved'
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                  : ev.status === 'rejected'
                                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'
                              }`}
                            >
                              {ev.status.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                            {language === 'ar' ? ev.descriptionAr : ev.descriptionEn}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {ev.status !== 'approved' && (
                              <button
                                onClick={async () => {
                                  await firestoreService.moderateEventSubmissionAdmin(ev.id, 'approved');
                                  await loadAdminData();
                                  onDataUpdated();
                                }}
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                              >
                                {language === 'ar' ? 'اعتماد ونشر' : 'Approve Event'}
                              </button>
                            )}
                            {ev.status !== 'rejected' && (
                              <button
                                onClick={async () => {
                                  await firestoreService.moderateEventSubmissionAdmin(ev.id, 'rejected');
                                  await loadAdminData();
                                }}
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 text-xs font-bold"
                              >
                                {language === 'ar' ? 'رفض' : 'Reject'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: COMMUNITY MODERATION, VERIFIED ACCOUNTS, GROUPS & ADMIN ROLES */}
              {activeTab === 'moderation' && (
                <div className="space-y-6">
                  {/* Reports */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold">
                      {language === 'ar' ? `بلاغات المجتمع (${reports.length})` : `Community Reports (${reports.length})`}
                    </h4>
                    {reports.length === 0 ? (
                      <p className="text-xs text-stone-500">{language === 'ar' ? 'لا توجد بلاغات مفتوحة.' : 'No reports submitted.'}</p>
                    ) : (
                      reports.map((rep) => {
                        const refMatch = rep.details?.match(/^\[ref:(post|news|ad):([^\]]+)\]/);
                        const refScope = refMatch?.[1] as 'post' | 'news' | 'ad' | undefined;
                        const refParentId = refMatch?.[2];
                        const isCommentRep =
                          rep.targetType === 'comment' ||
                          rep.targetType === 'news_comment' ||
                          rep.targetType === 'ad_comment';

                        return (
                          <div key={rep.id} className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-rose-600">
                                {rep.targetType.toUpperCase()} · {rep.reason}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-stone-100 dark:bg-white/10 font-bold">
                                {rep.status}
                              </span>
                            </div>
                            {rep.details && <p className="text-xs text-stone-600 dark:text-slate-300">{rep.details}</p>}
                            <div className="flex flex-wrap gap-2 pt-1">
                              {rep.targetType === 'post' && (
                                <button
                                  onClick={async () => {
                                    await firestoreService.setPostStatusAdmin(rep.targetId, 'removed');
                                    await firestoreService.updateReportStatusAdmin(rep.id, 'action_taken');
                                    await loadAdminData();
                                  }}
                                  className="px-3 py-1.5 min-h-[36px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                                >
                                  {language === 'ar' ? 'إزالة المنشور المخالف' : 'Remove Reported Post'}
                                </button>
                              )}
                              {isCommentRep && refScope && refParentId && (
                                <button
                                  onClick={async () => {
                                    if (refScope === 'post') {
                                      await firestoreService.moderatePostCommentAdmin(refParentId, rep.targetId, 'removed');
                                    } else {
                                      await firestoreService.moderateTargetCommentAdmin(refScope, refParentId, rep.targetId, 'removed');
                                    }
                                    await firestoreService.updateReportStatusAdmin(rep.id, 'action_taken');
                                    await loadAdminData();
                                  }}
                                  className="px-3 py-1.5 min-h-[36px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                                >
                                  {language === 'ar' ? 'إزالة التعليق المخالف' : 'Remove Comment'}
                                </button>
                              )}
                              {rep.targetType === 'live_chat' && (
                                <button
                                  onClick={async () => {
                                    await firestoreService.setLiveChatSessionStatusAdmin(rep.targetId, 'closed');
                                    await firestoreService.updateReportStatusAdmin(rep.id, 'action_taken');
                                    await loadAdminData();
                                  }}
                                  className="px-3 py-1.5 min-h-[36px] rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                                >
                                  {language === 'ar' ? 'إغلاق المحادثة المباشرة' : 'Close Chat Session'}
                                </button>
                              )}
                              <button
                                onClick={async () => {
                                  await firestoreService.updateReportStatusAdmin(rep.id, 'dismissed');
                                  await loadAdminData();
                                }}
                                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-stone-100 dark:bg-white/10 text-xs font-bold"
                              >
                                {language === 'ar' ? 'تجاهل البلاغ' : 'Dismiss'}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Verified Badges & Accounts */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#C9A227]" />
                      <span>
                        {language === 'ar' ? `حسابات الأعضاء والتوثيق (${users.length})` : `Members & Verification (${users.length})`}
                      </span>
                    </h4>
                    <div className="divide-y divide-stone-100 dark:divide-white/10 border border-stone-200 dark:border-white/10 rounded-2xl overflow-hidden">
                      {users.map((u) => (
                        <div key={u.uid} className="p-3.5 bg-white dark:bg-[#13294B] flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 font-bold">
                              <span>{u.displayName}</span>
                              {u.isVerified && <BadgeCheck className="w-4 h-4 text-[#D4AF37]" />}
                              {u.accountType && (
                                <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-white/10 text-xs">
                                  {u.accountType}
                                </span>
                              )}
                            </div>
                            <span className="text-stone-500 dark:text-slate-300" dir="ltr">
                              @{u.handle} · UID: {u.uid.slice(0, 10)}... · {u.postsCount} posts
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              onClick={async () => {
                                await firestoreService.setUserVerifiedAdmin(u.uid, !u.isVerified);
                                await loadAdminData();
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg font-bold ${
                                u.isVerified
                                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                                  : 'bg-stone-100 dark:bg-white/10 text-stone-700 dark:text-slate-200'
                              }`}
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>{u.isVerified ? (language === 'ar' ? 'موثق' : 'Verified') : (language === 'ar' ? 'توثيق' : 'Verify')}</span>
                            </button>
                            <button
                              onClick={async () => {
                                await firestoreService.setUserVerifiedAdmin(
                                  u.uid,
                                  true,
                                  u.accountType === 'official' ? 'personal' : 'official'
                                );
                                await loadAdminData();
                              }}
                              className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#0B1D3A] text-white font-bold"
                            >
                              {u.accountType === 'official'
                                ? language === 'ar'
                                  ? 'إلغاء رسمي'
                                  : 'Unset Official'
                                : language === 'ar'
                                ? 'حساب رسمي'
                                : 'Make Official'}
                            </button>
                            <button
                              onClick={async () => {
                                await firestoreService.setUserSuspensionAdmin(u.uid, !u.isSuspended);
                                await loadAdminData();
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg font-bold ${
                                u.isSuspended
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-200'
                                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200'
                              }`}
                            >
                              {u.isSuspended ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                              <span>
                                {u.isSuspended
                                  ? language === 'ar'
                                    ? 'إلغاء الإيقاف'
                                    : 'Unsuspend'
                                  : language === 'ar'
                                  ? 'إيقاف'
                                  : 'Suspend'}
                              </span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Social Groups & Business Pages Verification */}
                  {socialGroups.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold">
                        {language === 'ar'
                          ? `توثيق المجموعات وصفحات الأعمال (${socialGroups.length})`
                          : `Verify Social Groups & Business Pages (${socialGroups.length})`}
                      </h4>
                      <div className="divide-y divide-stone-100 dark:divide-white/10 border border-stone-200 dark:border-white/10 rounded-2xl overflow-hidden">
                        {socialGroups.map((grp) => (
                          <div key={grp.id} className="p-3.5 bg-white dark:bg-[#13294B] flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div>
                              <span className="font-bold">
                                {language === 'ar' ? grp.nameAr : grp.nameEn}
                              </span>
                              <span className="ms-2 text-stone-500 dark:text-slate-300">
                                ({grp.groupType}) · {grp.membersCount}
                              </span>
                            </div>
                            <button
                              onClick={async () => {
                                await firestoreService.setGroupVerifiedAdmin(grp.id, !grp.isVerified);
                                await loadAdminData();
                              }}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg font-bold ${
                                grp.isVerified
                                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                                  : 'bg-stone-100 dark:bg-white/10 text-stone-700 dark:text-slate-200'
                              }`}
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>{grp.isVerified ? (language === 'ar' ? 'صفحة موثقة' : 'Verified Page') : (language === 'ar' ? 'توثيق' : 'Verify')}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Admin Team & Role Assignments */}
                  <div className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#13294B] space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#C8102E]" />
                      <span>{language === 'ar' ? 'فريق الإدارة والصلاحيات' : 'Platform Admin Team & Roles'}</span>
                    </h4>
                    <form onSubmit={handleAddAdminRole} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <input
                        type="text"
                        required
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        placeholder="Firebase User UID"
                        dir="ltr"
                        className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A]"
                      />
                      <input
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="admin@email.com"
                        dir="ltr"
                        className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A]"
                      />
                      <select
                        value={newAdminRole}
                        onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}
                        className="px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#0B1D3A]"
                      >
                        <option value="moderator">Moderator</option>
                        <option value="editor">Editor</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                      <button
                        type="submit"
                        disabled={addingAdmin}
                        className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#0B1D3A] text-white text-xs font-bold"
                      >
                        {language === 'ar' ? 'إضافة مشرف' : 'Assign Role'}
                      </button>
                    </form>
                    {admins.length > 0 && (
                      <div className="divide-y divide-stone-200 dark:divide-white/10 text-xs">
                        {admins.map((adm) => (
                          <div key={adm.uid} className="py-2 flex items-center justify-between gap-2">
                            <span dir="ltr">
                              <strong>{adm.email}</strong> ({adm.role || 'super_admin'}) · {adm.uid}
                            </span>
                            {adm.uid !== user?.uid && (
                              <button
                                onClick={async () => {
                                  await firestoreService.removeAdminRoleAdmin(adm.uid);
                                  await loadAdminData();
                                }}
                                className="text-rose-600 font-bold hover:underline"
                              >
                                {language === 'ar' ? 'إزالة' : 'Remove'}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: ANALYTICS, API HEALTH, PLATFORM SETTINGS & BACKUP */}
              {activeTab === 'analytics' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#13294B] border border-stone-200 dark:border-white/10">
                      <span className="text-xs text-stone-500 dark:text-slate-300 block">{language === 'ar' ? 'مشاهدات الصفحة' : 'Page Views'}</span>
                      <span className="text-2xl font-black tabular-nums">{totalViews}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#13294B] border border-stone-200 dark:border-white/10">
                      <span className="text-xs text-stone-500 dark:text-slate-300 block">{language === 'ar' ? 'نقرات الشريط' : 'Ticker Clicks'}</span>
                      <span className="text-2xl font-black tabular-nums">{totalTickerClicks}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#13294B] border border-stone-200 dark:border-white/10">
                      <span className="text-xs text-stone-500 dark:text-slate-300 block">{language === 'ar' ? 'استفسارات Gemini' : 'AI Queries'}</span>
                      <span className="text-2xl font-black tabular-nums">{totalAiQueries}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#13294B] border border-stone-200 dark:border-white/10">
                      <span className="text-xs text-stone-500 dark:text-slate-300 block">{language === 'ar' ? 'تفاعلات المجتمع' : 'Community Actions'}</span>
                      <span className="text-2xl font-black tabular-nums">{totalCommunityActions}</span>
                    </div>
                  </div>

                  {/* Live API & Gemini Health */}
                  <div className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Activity className={`w-5 h-5 ${healthStatus?.ok ? 'text-emerald-500' : 'text-amber-500'}`} />
                      <div>
                        <h5 className="font-bold text-sm">
                          {language === 'ar' ? 'حالة الخادم ومفتاح Gemini API المباشر' : 'Server & Live Gemini API Health'}
                        </h5>
                        <p className="text-xs text-stone-500 dark:text-slate-300" dir="ltr">
                          {healthStatus
                            ? `Endpoint: ${healthStatus.ok ? 'ONLINE' : 'OFFLINE'} · Gemini Key: ${
                                healthStatus.geminiConfigured ? 'CONFIGURED' : 'MISSING'
                              } · Model: ${healthStatus.model} · Checked ${healthStatus.checkedAt}`
                            : 'Checking /api/health...'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={checkApiHealth}
                      disabled={checkingHealth}
                      className="px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-white/10 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
                      <span>{language === 'ar' ? 'فحص الآن' : 'Refresh Health'}</span>
                    </button>
                  </div>

                  {/* Global Platform Settings & Feature Toggles */}
                  <form onSubmit={handleSaveGlobalSettings} className="p-5 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] space-y-4">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <Sliders className="w-4 h-4 text-[#C9A227]" />
                      <span>{language === 'ar' ? 'إعدادات المنصة وإدارة الوحدات' : 'Global Platform Settings & Modules'}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'إعلان علوي عام بالعربية (اختياري)' : 'Global Announcement AR (optional)'}
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={settingsForm.announcementAr || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, announcementAr: e.target.value })}
                          placeholder={language === 'ar' ? 'اتركه فارغاً لإخفاء الشريط...' : 'Leave empty to hide...'}
                          className="w-full px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 dark:bg-[#0B1D3A]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5">
                          {language === 'ar' ? 'إعلان علوي عام بالإنجليزية (اختياري)' : 'Global Announcement EN (optional)'}
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          dir="ltr"
                          value={settingsForm.announcementEn || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, announcementEn: e.target.value })}
                          placeholder="Optional platform-wide banner..."
                          className="w-full px-3 py-2 min-h-[40px] text-sm rounded-xl border border-stone-200 dark:border-white/10 dark:bg-[#0B1D3A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      {[
                        { key: 'enableSocial', labelAr: 'تفعيل الشبكة الاجتماعية', labelEn: 'Enable Social' },
                        { key: 'enableMarketplace', labelAr: 'تفعيل سوق البحرين', labelEn: 'Enable Marketplace' },
                        { key: 'enableJobs', labelAr: 'تفعيل بوابة الوظائف', labelEn: 'Enable Jobs' },
                        { key: 'enableProperties', labelAr: 'تفعيل بوابة العقارات', labelEn: 'Enable Properties' },
                        { key: 'enableLiveChat', labelAr: 'تفعيل المحادثة المباشرة', labelEn: 'Enable Live Chat' },
                        { key: 'enableAdminEmailAlerts', labelAr: 'إشعار بريد الإدارة', labelEn: 'Admin Email Alerts' },
                        { key: 'enableAdminWhatsappAlerts', labelAr: 'إشعار واتساب الرسمي', labelEn: 'WhatsApp Cloud Alerts' }
                      ].map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center gap-2 p-3 min-h-[42px] rounded-xl bg-stone-50 dark:bg-[#0B1D3A] border border-stone-200 dark:border-white/10 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(settingsForm[item.key as keyof typeof settingsForm])}
                            onChange={(e) =>
                              setSettingsForm((prev) => ({ ...prev, [item.key]: e.target.checked }))
                            }
                            className="accent-[#C8102E]"
                          />
                          <span className="font-semibold">{language === 'ar' ? item.labelAr : item.labelEn}</span>
                        </label>
                      ))}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingSettings}
                        className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1D3A] hover:bg-[#C8102E] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'حفظ الإعدادات' : 'Save Platform Settings'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Official Email & WhatsApp Cloud Notification Channels */}
                  <div className="p-4 sm:p-5 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <BellRing className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567]" />
                        <span>
                          {language === 'ar'
                            ? 'قنوات تنبيه الإدارة الفورية (البريد + واتساب كلاود الرسمي)'
                            : 'Live Admin Alert Integrations (Email & WhatsApp Cloud API)'}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 dark:text-slate-300" dir="ltr">
                        {integrationsStatus
                          ? `Admin Email: ${
                              integrationsStatus.adminEmailConfigured
                                ? `${integrationsStatus.adminEmailTarget} (${integrationsStatus.emailProvider})`
                                : 'NOT CONFIGURED (.env)'
                            } · WhatsApp Cloud API: ${
                              integrationsStatus.whatsappConfigured ? 'CONFIGURED' : 'NOT CONFIGURED (.env)'
                            }`
                          : 'Loading integrations status...'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={testingIntegrations}
                      onClick={async () => {
                        setTestingIntegrations(true);
                        try {
                          const token = await getIdToken();
                          if (!token) throw new Error('Auth required');
                          const res = await fetch('/api/integrations/test', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify({ channel: 'both' })
                          });
                          const data = await res.json();
                          if (data?.integrations) setIntegrationsStatus(data.integrations);
                          notify(
                            'ok',
                            language === 'ar'
                              ? `نتيجة الاختبار — البريد: ${data?.result?.emailStatus} · واتساب: ${data?.result?.whatsappStatus}`
                              : `Test Result — Email: ${data?.result?.emailStatus} · WhatsApp: ${data?.result?.whatsappStatus}`
                          );
                        } catch (err) {
                          notify('err', err instanceof Error ? err.message : 'Test failed');
                        } finally {
                          setTestingIntegrations(false);
                        }
                      }}
                      className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'إرسال تنبيه تجريبي' : 'Send Test Alert'}</span>
                    </button>
                  </div>

                  {/* Full JSON Backup */}
                  <div className="p-5 rounded-2xl bg-[#0B1D3A] text-white flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h5 className="font-bold text-sm">
                        {language === 'ar' ? 'النسخ الاحتياطي الكامل لقاعدة البيانات (JSON Backup)' : 'Export Full Firestore Backup (JSON)'}
                      </h5>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        {language === 'ar'
                          ? 'تصدير جميع الأخبار والمصادر والإعلانات والدليل والسوق والوظائف والعقارات والمجتمع والفعاليات والإيرادات.'
                          : 'Downloads complete snapshot of all 14 platform collections.'}
                      </p>
                    </div>
                    <button
                      onClick={handleExportJsonBackup}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>{language === 'ar' ? 'تنزيل نسخة JSON' : 'Export JSON Backup'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 1B: RECEIVE-ONLY INBOUND MAILBOX WITH READ/REPLIED TRACKING & ADMIN REPLIES */}
              {activeTab === 'mailbox' && (() => {
                const countByRead = {
                  all: inboundMail.length,
                  new: inboundMail.filter(
                    (m) => m.status !== 'quarantined' && (m.readStatus || 'new') === 'new'
                  ).length,
                  read: inboundMail.filter((m) => m.status !== 'quarantined' && m.readStatus === 'read').length,
                  replied: inboundMail.filter((m) => m.status !== 'quarantined' && m.readStatus === 'replied').length,
                  quarantined: inboundMail.filter((m) => m.status === 'quarantined').length
                };
                const filteredMail = inboundMail.filter((m) => {
                  const statusOk = mailboxFilter === 'all' || m.status === mailboxFilter;
                  const effRead: InboundMailReadStatus | 'quarantined' =
                    m.status === 'quarantined' ? 'quarantined' : m.readStatus || 'new';
                  const readOk = mailboxReadFilter === 'all' || effRead === mailboxReadFilter;
                  return statusOk && readOk;
                });

                return (
                  <div className="space-y-5">
                    <div className="p-4 sm:p-5 rounded-2xl bg-[#0B1D3A] text-white border border-[#C59B27]/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[#E6C567] text-xs font-bold uppercase tracking-wider">
                            <Mail className="w-4 h-4 shrink-0" />
                            <span dir="ltr" className="font-mono">{OFFICIAL_INBOUND_EMAIL}</span>
                            <span className="px-2 py-0.5 rounded bg-[#C8102E] text-white text-[11px]">
                              {language === 'ar' ? 'استقبال فقط · رد إداري فوري' : 'Receive-Only · Admin Reply Thread'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">
                            {language === 'ar'
                              ? 'متابعة الرسائل الجديدة والمقروءة والتي تم الرد عليها، مع إرسال الردود مباشرة للمستخدمين.'
                              : 'Track New, Read, Replied, and Quarantined visitor messages with real-time reply threads.'}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-1.5 text-xs">
                          {(['all', 'received', 'triaged', 'quarantined', 'archived'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setMailboxFilter(st)}
                              className={`px-2.5 py-1 rounded-lg font-bold capitalize transition-colors ${
                                mailboxFilter === st
                                  ? 'bg-[#C8102E] text-white'
                                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Read / Replied State Summary Chips */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-white/10 text-xs">
                        {([
                          { id: 'all', ar: 'الكل', en: 'All', count: countByRead.all },
                          { id: 'new', ar: 'جديد', en: 'New', count: countByRead.new },
                          { id: 'read', ar: 'مقروء', en: 'Read', count: countByRead.read },
                          { id: 'replied', ar: 'تم الرد', en: 'Replied', count: countByRead.replied },
                          { id: 'quarantined', ar: 'محجور', en: 'Quarantined', count: countByRead.quarantined }
                        ] as const).map((pill) => (
                          <button
                            key={pill.id}
                            type="button"
                            onClick={() => setMailboxReadFilter(pill.id)}
                            className={`px-3 py-2 rounded-xl border text-start flex items-center justify-between transition-colors ${
                              mailboxReadFilter === pill.id
                                ? 'bg-[#E6C567] text-[#0B1D3A] border-[#E6C567] font-extrabold'
                                : 'bg-white/5 border-white/15 text-white hover:bg-white/10 font-bold'
                            }`}
                          >
                            <span>{language === 'ar' ? pill.ar : pill.en}</span>
                            <span className="tabular-nums">{pill.count}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredMail.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-stone-50 dark:bg-[#13294B] border border-stone-200 dark:border-white/10 text-center text-xs sm:text-sm text-stone-500 dark:text-slate-300">
                        {language === 'ar'
                          ? 'لا توجد رسائل واردة في هذا التصنيف حالياً.'
                          : 'No inbound messages in this filter.'}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredMail.map((msg) => {
                          const effRead: InboundMailReadStatus | 'quarantined' =
                            msg.status === 'quarantined' ? 'quarantined' : msg.readStatus || 'new';
                          const isOpenTicket = selectedMailKey === msg.ticketRef;

                          return (
                            <div
                              key={msg.ticketRef}
                              className="p-4 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span dir="ltr" className="font-mono font-bold px-2 py-0.5 rounded bg-[#0B1D3A] text-[#E6C567]">
                                    {msg.ticketRef}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full font-bold uppercase ${
                                      effRead === 'replied'
                                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                        : effRead === 'read'
                                          ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200'
                                          : effRead === 'quarantined'
                                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'
                                    }`}
                                  >
                                    {effRead}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-stone-100 dark:bg-white/10 font-bold">
                                    {msg.category}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-stone-100 dark:bg-white/10 font-mono">
                                    Spam: {msg.spamScore}/100
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setSelectedMailKey(isOpenTicket ? null : msg.ticketRef)}
                                  className="px-3 py-1 rounded-lg bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs font-bold"
                                >
                                  {isOpenTicket
                                    ? language === 'ar'
                                      ? 'إغلاق الرد'
                                      : 'Close Thread'
                                    : language === 'ar'
                                      ? `عرض والرد (${msg.repliesCount || 0})`
                                      : `Open & Reply (${msg.repliesCount || 0})`}
                                </button>
                              </div>

                              <div>
                                <h5 className="font-bold text-sm sm:text-base">{msg.subject}</h5>
                                <div className="text-xs text-stone-500 dark:text-slate-300 flex flex-wrap gap-2 mt-0.5">
                                  <span>{msg.senderName}</span>
                                  <span dir="ltr" className="font-mono">({msg.senderEmail})</span>
                                  <span>· {msg.channel}</span>
                                </div>
                              </div>

                              <p className="text-xs sm:text-sm text-stone-700 dark:text-slate-200 whitespace-pre-line bg-stone-50 dark:bg-[#0B1D3A] p-3 rounded-xl border border-stone-100 dark:border-white/5">
                                {msg.body}
                              </p>

                              {/* Inline Admin Reply Thread */}
                              {isOpenTicket && (
                                <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#0B1D3A] border border-[#C59B27]/35 space-y-3">
                                  {msg.source === 'firestore' && selectedMailReplies.length > 0 && (
                                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                                      {selectedMailReplies.map((rep) => (
                                        <div
                                          key={rep.id}
                                          className={`p-2.5 rounded-xl text-xs ${
                                            rep.senderRole === 'admin'
                                              ? 'bg-white dark:bg-[#13294B] border border-[#C59B27]/40'
                                              : 'bg-rose-50 dark:bg-[#1A3561] border border-[#C8102E]/30'
                                          }`}
                                        >
                                          <div className="font-bold text-[#0B1D3A] dark:text-[#E6C567] mb-0.5">
                                            {rep.senderName} ({rep.senderRole})
                                          </div>
                                          <p className="whitespace-pre-line">{rep.body}</p>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      maxLength={2000}
                                      value={adminMailReplyText}
                                      onChange={(e) => setAdminMailReplyText(e.target.value)}
                                      placeholder={
                                        language === 'ar'
                                          ? 'اكتب رد الإدارة الفوري على هذه الرسالة...'
                                          : 'Write an instant admin reply...'
                                      }
                                      className="flex-1 px-3 py-2 min-h-[40px] rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] text-xs sm:text-sm"
                                    />
                                    <button
                                      type="button"
                                      disabled={sendingMailReply || !adminMailReplyText.trim()}
                                      onClick={async () => {
                                        setSendingMailReply(true);
                                        try {
                                          const replyBody = adminMailReplyText.trim();
                                          if (msg.source === 'firestore') {
                                            await firestoreService.replyToInboundMail({
                                              messageId: msg.id,
                                              body: replyBody,
                                              senderName: user?.displayName || 'Discover Bahrain Admin',
                                              senderRole: 'admin',
                                              recipientUid: msg.senderUid,
                                              ticketRef: msg.ticketRef
                                            });
                                          } else {
                                            const token = await getIdToken();
                                            const res = await fetch('/api/admin/mailbox/reply', {
                                              method: 'POST',
                                              headers: {
                                                'Content-Type': 'application/json',
                                                Authorization: `Bearer ${token}`
                                              },
                                              body: JSON.stringify({
                                                ticketRef: msg.ticketRef,
                                                body: replyBody,
                                                senderName: user?.displayName || 'Discover Bahrain Admin'
                                              })
                                            });
                                            if (!res.ok) throw new Error('Failed to send reply');
                                          }
                                          setAdminMailReplyText('');
                                          notify('ok', language === 'ar' ? 'تم إرسال رد الإدارة بنجاح.' : 'Admin reply sent.');
                                        } catch (err) {
                                          notify('err', err instanceof Error ? err.message : 'Reply error');
                                        } finally {
                                          setSendingMailReply(false);
                                        }
                                      }}
                                      className="px-4 py-2 min-h-[40px] rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                                    >
                                      <Send className="w-3.5 h-3.5" />
                                      <span>{language === 'ar' ? 'رد الآن' : 'Send Reply'}</span>
                                    </button>
                                  </div>
                                </div>
                              )}

                              {msg.source === 'firestore' ? (
                                <div className="pt-1 flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await firestoreService.updateInboundMailStatusAdmin(msg.id, 'triaged');
                                      notify('ok', language === 'ar' ? 'تم تصنيف الرسالة كمفرزة.' : 'Marked as triaged.');
                                    }}
                                    className="px-3 py-1.5 min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{language === 'ar' ? 'تم الفرز' : 'Mark Triaged'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => firestoreService.updateInboundMailStatusAdmin(msg.id, 'archived')}
                                    className="px-3 py-1.5 min-h-[34px] rounded-lg bg-stone-100 dark:bg-white/10 text-stone-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1"
                                  >
                                    <Archive className="w-3.5 h-3.5" />
                                    <span>{language === 'ar' ? 'أرشفة' : 'Archive'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => firestoreService.updateInboundMailStatusAdmin(msg.id, 'quarantined')}
                                    className="px-3 py-1.5 min-h-[34px] rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 text-xs font-bold inline-flex items-center gap-1"
                                  >
                                    <ShieldAlert className="w-3.5 h-3.5" />
                                    <span>{language === 'ar' ? 'حجر أمني' : 'Quarantine'}</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="text-[11px] text-stone-500 dark:text-slate-400">
                                  {language === 'ar'
                                    ? 'محادثة بريد واردة من زائر (بث WebSocket مباشر).'
                                    : 'Guest visitor inbound ticket (live WebSocket gateway).'}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* TAB 1C: REAL-TIME LIVE CHAT CONSOLE */}
              {activeTab === 'livechat' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[420px]">
                  {/* Session List */}
                  <div className="md:col-span-5 rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0B1D3A] p-3 space-y-2.5 max-h-[520px] overflow-y-auto">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-[#E6C567] px-1">
                      {language === 'ar' ? 'جلسات المحادثة المباشرة' : 'Active Live Chat Sessions'}
                    </h4>

                    {memberLiveChats.length === 0 && guestLiveChats.length === 0 ? (
                      <p className="text-xs text-stone-500 dark:text-slate-400 text-center py-10">
                        {language === 'ar' ? 'لا توجد محادثات مباشرة حالياً.' : 'No live chat sessions yet.'}
                      </p>
                    ) : (
                      <>
                        {memberLiveChats.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedChat({ kind: 'member', id: s.id })}
                            className={`w-full p-3 rounded-xl text-start border transition-colors text-xs space-y-1 ${
                              selectedChat?.kind === 'member' && selectedChat.id === s.id
                                ? 'bg-[#0B1D3A] text-white border-[#E6C567]'
                                : 'bg-white dark:bg-[#13294B] border-stone-200 dark:border-white/10 hover:border-[#C59B27]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold truncate">{s.visitorName} (Member)</span>
                              {s.unreadByAdmin > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[#C8102E] text-white text-[10px] font-bold">
                                  {s.unreadByAdmin}
                                </span>
                              )}
                            </div>
                            <div className="font-semibold text-[11px] opacity-85 truncate">{s.topic}</div>
                            <div className="text-[11px] opacity-70 truncate">{s.lastMessage}</div>
                          </button>
                        ))}

                        {guestLiveChats.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedChat({ kind: 'guest', id: s.id })}
                            className={`w-full p-3 rounded-xl text-start border transition-colors text-xs space-y-1 ${
                              selectedChat?.kind === 'guest' && selectedChat.id === s.id
                                ? 'bg-[#0B1D3A] text-white border-[#E6C567]'
                                : 'bg-white dark:bg-[#13294B] border-stone-200 dark:border-white/10 hover:border-[#C59B27]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold truncate">{s.visitorName} (Guest)</span>
                              {s.unreadByAdmin > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[#C8102E] text-white text-[10px] font-bold">
                                  {s.unreadByAdmin}
                                </span>
                              )}
                            </div>
                            <div className="font-semibold text-[11px] opacity-85 truncate">{s.topic}</div>
                            <div className="text-[11px] opacity-70 truncate">{s.lastMessage}</div>
                          </button>
                        ))}
                      </>
                    )}
                  </div>

                  {/* Conversation Stream */}
                  <div className="md:col-span-7 rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#13294B] p-4 flex flex-col justify-between min-h-[420px]">
                    {selectedChat ? (() => {
                      const activeMemberSess =
                        selectedChat.kind === 'member'
                          ? memberLiveChats.find((s) => s.id === selectedChat.id)
                          : null;
                      const activeGuestSess =
                        selectedChat.kind === 'guest'
                          ? guestLiveChats.find((s) => s.id === selectedChat.id)
                          : null;
                      const sessStatus = activeMemberSess?.status || activeGuestSess?.status || 'open';
                      const msgs = selectedChat.kind === 'member' ? memberChatMsgs : guestChatMsgs;

                      return (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-white/10">
                            <div>
                              <h5 className="font-bold text-sm">
                                {activeMemberSess?.visitorName || activeGuestSess?.visitorName}
                              </h5>
                              <p className="text-xs text-stone-500 dark:text-slate-300">
                                {activeMemberSess?.topic || activeGuestSess?.topic} · {sessStatus.toUpperCase()}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                const nextStatus = sessStatus === 'closed' ? 'active' : 'closed';
                                if (selectedChat.kind === 'member') {
                                  await firestoreService.setLiveChatSessionStatusAdmin(selectedChat.id, nextStatus);
                                } else {
                                  const token = await getIdToken();
                                  await fetch(`/api/admin/live-chats/${encodeURIComponent(selectedChat.id)}/status`, {
                                    method: 'POST',
                                    headers: {
                                      'Content-Type': 'application/json',
                                      Authorization: `Bearer ${token}`
                                    },
                                    body: JSON.stringify({ status: nextStatus })
                                  });
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-white/10 text-xs font-bold"
                            >
                              {sessStatus === 'closed'
                                ? language === 'ar'
                                  ? 'إعادة فتح'
                                  : 'Reopen'
                                : language === 'ar'
                                  ? 'إغلاق الجلسة'
                                  : 'Close Chat'}
                            </button>
                          </div>

                          <div className="flex-1 overflow-y-auto py-3 space-y-2 max-h-72">
                            {msgs.map((m) => {
                              const isAdminSender = m.senderRole === 'admin';
                              const timeLabel =
                                'createdAtISO' in m
                                  ? m.createdAtISO
                                    ? new Date(m.createdAtISO).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })
                                    : ''
                                  : extractTimestampMs(m.createdAt)
                                    ? new Date(extractTimestampMs(m.createdAt)).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })
                                    : '';

                              return (
                                <div
                                  key={m.id}
                                  className={`flex ${isAdminSender ? 'justify-end' : 'justify-start'}`}
                                >
                                  <div
                                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm ${
                                      isAdminSender
                                        ? 'bg-[#C8102E] text-white'
                                        : 'bg-stone-100 dark:bg-[#0B1D3A] text-stone-900 dark:text-slate-100'
                                    }`}
                                  >
                                    <div className="text-[11px] font-bold opacity-80 mb-0.5">
                                      {m.senderName} {timeLabel ? `· ${timeLabel}` : ''}
                                    </div>
                                    <p className="whitespace-pre-line">{m.text}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!adminChatReplyText.trim()) return;
                              setSendingChatReply(true);
                              try {
                                const text = adminChatReplyText.trim();
                                if (selectedChat.kind === 'member' && activeMemberSess) {
                                  await firestoreService.sendLiveChatMessage({
                                    sessionId: activeMemberSess.id,
                                    text,
                                    senderRole: 'admin',
                                    senderName: user?.displayName || 'Discover Bahrain Support',
                                    notifyVisitorUid: activeMemberSess.visitorUid
                                  });
                                } else {
                                  const token = await getIdToken();
                                  const res = await fetch('/api/live-chat/message', {
                                    method: 'POST',
                                    headers: {
                                      'Content-Type': 'application/json',
                                      Authorization: `Bearer ${token}`
                                    },
                                    body: JSON.stringify({
                                      sessionId: selectedChat.id,
                                      text,
                                      senderName: user?.displayName || 'Discover Bahrain Support'
                                    })
                                  });
                                  const data = await res.json();
                                  if (data?.message) {
                                    setGuestChatMsgs((prev) =>
                                      prev.some((x) => x.id === data.message.id)
                                        ? prev
                                        : [...prev, data.message]
                                    );
                                  }
                                }
                                setAdminChatReplyText('');
                              } catch (err) {
                                notify('err', err instanceof Error ? err.message : 'Chat reply error');
                              } finally {
                                setSendingChatReply(false);
                              }
                            }}
                            className="flex gap-2 pt-3 border-t border-stone-100 dark:border-white/10"
                          >
                            <input
                              type="text"
                              maxLength={1200}
                              value={adminChatReplyText}
                              onChange={(e) => setAdminChatReplyText(e.target.value)}
                              placeholder={language === 'ar' ? 'اكتب ردك المباشر...' : 'Write live chat reply...'}
                              className="flex-1 px-3 py-2 min-h-[40px] rounded-xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0B1D3A] text-xs sm:text-sm"
                            />
                            <button
                              type="submit"
                              disabled={sendingChatReply || !adminChatReplyText.trim()}
                              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{language === 'ar' ? 'إرسال' : 'Send'}</span>
                            </button>
                          </form>
                        </>
                      );
                    })() : (
                      <div className="flex-1 flex items-center justify-center text-xs text-stone-400">
                        {language === 'ar'
                          ? 'اختر جلسة محادثة مباشرة من القائمة للرد عليها فوراً.'
                          : 'Select a live chat session from the left to respond in real time.'}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 7: EXISTING LANDMARKS & MUSEUMS HOURS */}
              {activeTab === 'places' && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-bold mb-3">
                      {language === 'ar' ? `ساعات عمل المتاحف (${museums.length})` : `Museums Working Hours (${museums.length})`}
                    </h4>
                    <div className="divide-y divide-stone-100 dark:divide-white/10 border border-stone-200 dark:border-white/10 rounded-2xl overflow-hidden">
                      {museums.map((m) => {
                        const isEditing = editingMuseumId === m.id;
                        return (
                          <div key={m.id} className="p-3.5 bg-white dark:bg-[#13294B] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <img src={m.image} alt={m.nameAr} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                              <div>
                                <h5 className="text-xs sm:text-sm font-bold">{language === 'ar' ? m.nameAr : m.nameEn}</h5>
                                <span className="text-xs text-stone-500 dark:text-slate-300">{language === 'ar' ? m.cityNameAr : m.cityNameEn}</span>
                              </div>
                            </div>
                            {isEditing ? (
                              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                                <input
                                  type="text"
                                  value={editHoursAr}
                                  onChange={(e) => setEditHoursAr(e.target.value)}
                                  className="text-sm px-2.5 py-1.5 min-h-[40px] w-full sm:w-auto rounded-lg border border-stone-300 dark:border-white/10 dark:bg-[#0B1D3A]"
                                />
                                <input
                                  type="text"
                                  value={editHoursEn}
                                  onChange={(e) => setEditHoursEn(e.target.value)}
                                  className="text-sm px-2.5 py-1.5 min-h-[40px] w-full sm:w-auto rounded-lg border border-stone-300 dark:border-white/10 dark:bg-[#0B1D3A]"
                                />
                                <button
                                  onClick={() => {
                                    dataService.updateMuseumHours(m.id, editHoursAr, editHoursEn);
                                    setEditingMuseumId(null);
                                    onDataUpdated();
                                    notify('ok', language === 'ar' ? 'تم تحديث ساعات المتحف.' : 'Museum hours updated.');
                                  }}
                                  className="px-3 py-1.5 min-h-[38px] bg-[#C8102E] hover:bg-[#A50D25] text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>{language === 'ar' ? 'حفظ' : 'Save'}</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-slate-300">
                                <span>{language === 'ar' ? m.hoursAr : m.hoursEn}</span>
                                <button
                                  onClick={() => {
                                    setEditingMuseumId(m.id);
                                    setEditHoursAr(m.hoursAr);
                                    setEditHoursEn(m.hoursEn);
                                  }}
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-stone-400 hover:text-stone-800 dark:hover:text-white rounded-lg"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold mb-3">
                      {language === 'ar' ? `حالة نشر المعالم (${landmarks.length})` : `Landmarks Status (${landmarks.length})`}
                    </h4>
                    <div className="divide-y divide-stone-100 dark:divide-white/10 border border-stone-200 dark:border-white/10 rounded-2xl overflow-hidden">
                      {landmarks.map((l) => (
                        <div key={l.id} className="p-3.5 bg-white dark:bg-[#13294B] flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <img src={l.image} alt={l.nameAr} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                            <div>
                              <h5 className="text-xs sm:text-sm font-bold">{language === 'ar' ? l.nameAr : l.nameEn}</h5>
                              <span className="text-xs text-stone-500 dark:text-slate-300">{language === 'ar' ? l.cityNameAr : l.cityNameEn}</span>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              const nextStatus: ContentStatus =
                                l.status === 'published' ? 'draft' : l.status === 'draft' ? 'archived' : 'published';
                              dataService.updateLandmarkStatus(l.id, nextStatus);
                              onDataUpdated();
                            }}
                            className="px-3 py-1.5 min-h-[36px] rounded-lg bg-stone-100 dark:bg-white/10 text-xs font-bold"
                          >
                            {l.status}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Footer */}
        <div className="p-4 bg-stone-50 dark:bg-[#071327] border-t border-stone-100 dark:border-white/10 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 min-h-[40px] text-xs sm:text-sm font-bold text-white bg-[#0B1D3A] dark:bg-[#C8102E] hover:opacity-90 rounded-xl transition-opacity"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
