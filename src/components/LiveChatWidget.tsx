import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquareText,
  X,
  Send,
  Plus,
  ShieldCheck,
  AlertCircle,
  Flag,
  CheckCircle2,
  LogIn
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService, extractTimestampMs } from '../services/firestoreService';
import { realtimeClient } from '../services/realtimeClient';
import type { LiveChatMessage, LiveChatSession } from '../types';

interface GuestMessage {
  id: string;
  sessionId: string;
  senderName: string;
  senderRole: 'user' | 'admin';
  text: string;
  createdAtISO: string;
}

interface GuestSession {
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
}

interface LiveChatWidgetProps {
  enabled?: boolean;
  isOpenExternal?: boolean;
  onOpenChange?: (open: boolean) => void;
  onOpenAuthModal?: () => void;
}

const GUEST_STORAGE_KEY = 'discover_bahrain_guest_live_chat_v1';

export const LiveChatWidget: React.FC<LiveChatWidgetProps> = ({
  enabled = true,
  isOpenExternal,
  onOpenChange,
  onOpenAuthModal
}) => {
  const { language } = useLanguage();
  const { user, profile, authReady } = useAuth();

  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = isOpenExternal !== undefined ? isOpenExternal : internalOpen;
  const setIsOpen = (val: boolean) => {
    if (onOpenChange) onOpenChange(val);
    else setInternalOpen(val);
  };

  // Signed-in persistent Firestore state
  const [memberSessions, setMemberSessions] = useState<LiveChatSession[]>([]);
  const [activeMemberSessionId, setActiveMemberSessionId] = useState<string | null>(null);
  const [memberMessages, setMemberMessages] = useState<LiveChatMessage[]>([]);
  const [creatingNewMemberChat, setCreatingNewMemberChat] = useState(false);

  // Guest WebSocket / REST gateway state
  const [guestSession, setGuestSession] = useState<GuestSession | null>(null);
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [guestMessages, setGuestMessages] = useState<GuestMessage[]>([]);

  // Composer inputs
  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reportNote, setReportNote] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Restore guest session if signed out
  useEffect(() => {
    if (!authReady || user) return;
    try {
      const raw = sessionStorage.getItem(GUEST_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { sessionId?: string; visitorToken?: string };
      if (!saved.sessionId || !saved.visitorToken) return;
      fetch(`/api/live-chat/session/${encodeURIComponent(saved.sessionId)}`, {
        headers: { 'x-visitor-token': saved.visitorToken }
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.session) {
            setGuestSession(data.session);
            setGuestToken(saved.visitorToken!);
            setGuestMessages(data.messages || []);
            realtimeClient.subscribeRoom(`live_chat:${data.session.id}`, saved.visitorToken);
          } else {
            sessionStorage.removeItem(GUEST_STORAGE_KEY);
          }
        })
        .catch(() => {});
    } catch {
      // Ignore storage error
    }
  }, [authReady, user]);

  // Listen to WebSocket updates for active guest chat
  useEffect(() => {
    if (user || !guestSession?.id) return;
    if (guestToken) {
      realtimeClient.subscribeRoom(`live_chat:${guestSession.id}`, guestToken);
    }
    const unsub = realtimeClient.addListener((evt) => {
      if (evt.event === 'live_chat:message' && evt.sessionId === guestSession.id) {
        const nextMsg = evt.message as GuestMessage | undefined;
        const nextSess = evt.session as GuestSession | undefined;
        if (nextSess) setGuestSession(nextSess);
        if (nextMsg) {
          setGuestMessages((prev) =>
            prev.some((m) => m.id === nextMsg.id) ? prev : [...prev, nextMsg]
          );
        }
      } else if (evt.event === 'live_chat:status') {
        const nextSess = evt.session as GuestSession | undefined;
        if (nextSess && nextSess.id === guestSession.id) {
          setGuestSession(nextSess);
        }
      }
    });
    return () => unsub();
  }, [user, guestSession?.id, guestToken]);

  // Signed-in persistent Firestore chat sessions subscription
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setMemberSessions([]);
      setActiveMemberSessionId(null);
      return;
    }
    const unsub = firestoreService.subscribeMyLiveChatSessions((sessions) => {
      setMemberSessions(sessions);
      setActiveMemberSessionId((prev) => {
        if (prev && sessions.some((s) => s.id === prev)) return prev;
        return sessions[0]?.id || null;
      });
    });
    return () => unsub();
  }, [authReady, user]);

  // Signed-in active session messages subscription
  useEffect(() => {
    if (!user || !activeMemberSessionId || creatingNewMemberChat) {
      setMemberMessages([]);
      return;
    }
    const unsub = firestoreService.subscribeLiveChatMessages(activeMemberSessionId, (msgs) => {
      setMemberMessages(msgs);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    });
    return () => unsub();
  }, [user, activeMemberSessionId, creatingNewMemberChat]);

  const activeMemberSession = memberSessions.find((s) => s.id === activeMemberSessionId) || null;

  useEffect(() => {
    if (isOpen && user && activeMemberSession && activeMemberSession.unreadByUser > 0) {
      firestoreService.markLiveChatSessionRead(activeMemberSession.id, 'user');
    }
  }, [isOpen, user, activeMemberSession]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  }, [isOpen, memberMessages.length, guestMessages.length]);

  if (!enabled) return null;

  const totalUnread = user
    ? memberSessions.reduce((acc, s) => acc + (s.unreadByUser || 0), 0)
    : 0;

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSending(true);
    try {
      if (user && user.emailVerified && profile) {
        const sessionId = await firestoreService.startLiveChatSession({
          topic: topic.trim() || (language === 'ar' ? 'استفسار مباشر' : 'Live Support'),
          visitorName: profile.displayName || user.email || 'Member',
          visitorEmail: user.email || undefined,
          initialMessage: messageInput
        });
        setActiveMemberSessionId(sessionId);
        setCreatingNewMemberChat(false);
        setTopic('');
        setMessageInput('');
      } else {
        const res = await fetch('/api/live-chat/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            visitorName: visitorName.trim(),
            visitorEmail: visitorEmail.trim() || undefined,
            topic: topic.trim() || (language === 'ar' ? 'محادثة زائر' : 'Visitor Chat'),
            initialMessage: messageInput.trim()
          })
        });
        const data = await res.json();
        if (!res.ok || !data?.session) {
          throw new Error(
            (language === 'ar' ? data?.errorAr : data?.error) ||
              data?.error ||
              'Failed to start live chat.'
          );
        }
        setGuestSession(data.session);
        setGuestToken(data.visitorToken);
        setGuestMessages(data.messages || []);
        sessionStorage.setItem(
          GUEST_STORAGE_KEY,
          JSON.stringify({ sessionId: data.session.id, visitorToken: data.visitorToken })
        );
        realtimeClient.subscribeRoom(`live_chat:${data.session.id}`, data.visitorToken);
        setMessageInput('');
        setTopic('');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : language === 'ar'
            ? 'تعذر بدء المحادثة المباشرة.'
            : 'Unable to start live chat.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = messageInput.trim();
    if (!text) return;
    setErrorMsg(null);
    setSending(true);
    try {
      if (user && user.emailVerified && profile && activeMemberSession) {
        await firestoreService.sendLiveChatMessage({
          sessionId: activeMemberSession.id,
          text,
          senderRole: 'user',
          senderName: profile.displayName
        });
        setMessageInput('');
      } else if (guestSession && guestToken) {
        const res = await fetch('/api/live-chat/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: guestSession.id,
            visitorToken: guestToken,
            text
          })
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error((language === 'ar' ? data?.errorAr : data?.error) || 'Send failed');
        }
        if (data.session) setGuestSession(data.session);
        if (data.message) {
          setGuestMessages((prev) =>
            prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]
          );
        }
        setMessageInput('');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleReportChat = async () => {
    if (!user || !activeMemberSession) return;
    await firestoreService.submitReport({
      targetType: 'live_chat',
      targetId: activeMemberSession.id,
      reason: 'other',
      details: `Live chat report on topic: ${activeMemberSession.topic}`
    });
    setReportNote(
      language === 'ar'
        ? 'تم إرسال البلاغ للمراجعة الإدارية.'
        : 'Report forwarded to moderation.'
    );
    setTimeout(() => setReportNote(null), 3000);
  };

  const showStartForm = user
    ? creatingNewMemberChat || !activeMemberSession
    : !guestSession;

  const activeStatus = user ? activeMemberSession?.status : guestSession?.status;
  const activeMessages = user ? memberMessages : guestMessages;

  return (
    <>
      {/* Floating Launcher (Opposite corner from AI Assistant to avoid mobile overlap) */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={language === 'ar' ? 'فتح المحادثة المباشرة' : 'Open Live Chat'}
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-30 inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:px-4 sm:h-[50px] rounded-2xl bg-[#0B1D3A] dark:bg-[#10264C] hover:bg-[#142D56] text-white shadow-xl border border-[#C59B27]/65 transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
      >
        <MessageSquareText className="w-5 h-5 text-[#E6C567] shrink-0" />
        <span className="hidden sm:inline text-xs sm:text-sm font-bold whitespace-nowrap">
          {language === 'ar' ? 'المحادثة المباشرة' : 'Live Chat'}
        </span>
        {totalUnread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-[#C8102E] text-white text-[11px] font-extrabold ring-2 ring-[#FAF7F0] dark:ring-[#061124] tabular-nums">
            {totalUnread}
          </span>
        )}
      </button>

      {/* Expandable Live Chat Drawer */}
      {isOpen && (
        <div className="fixed bottom-20 right-3 left-3 sm:left-auto sm:right-5 sm:w-[400px] z-50 bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl shadow-2xl border border-[#C59B27]/50 overflow-hidden flex flex-col max-h-[75dvh] animate-fade-in">
          {/* Header */}
          <div className="p-4 bg-[#0B1D3A] text-white border-b border-[#C59B27]/25 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#C8102E] text-white flex items-center justify-center border border-[#E6C567]/40 shrink-0">
                <MessageSquareText className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm truncate">
                  {language === 'ar' ? 'المحادثة المباشرة — اكتشف البحرين' : 'Discover Bahrain Live Chat'}
                </h4>
                <p className="text-[11px] text-[#E6C567] flex items-center gap-1 truncate">
                  <ShieldCheck className="w-3 h-3 shrink-0" />
                  <span>
                    {user
                      ? language === 'ar'
                        ? 'محادثة فورية محفوظة بحسابك'
                        : 'Persistent real-time member chat'
                      : language === 'ar'
                        ? 'قناة تواصل مباشرة مع الإدارة'
                        : 'Real-time WebSocket support'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {user && activeMemberSession && !creatingNewMemberChat && (
                <button
                  type="button"
                  onClick={() => setCreatingNewMemberChat(true)}
                  title={language === 'ar' ? 'محادثة جديدة' : 'New chat'}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#E6C567]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Live Chat"
                className="p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Signed-in Session Selector if multiple */}
          {user && memberSessions.length > 1 && !creatingNewMemberChat && (
            <div className="px-3 py-2 bg-[#F4EFE4] dark:bg-[#061124] border-b border-[#E5DEC9] dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              {memberSessions.slice(0, 6).map((sess) => (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => setActiveMemberSessionId(sess.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                    sess.id === activeMemberSessionId
                      ? 'bg-[#C8102E] text-white'
                      : 'bg-white dark:bg-[#0E2448] text-[#0B1D3A] dark:text-slate-200 border border-[#E5DEC9] dark:border-slate-700'
                  }`}
                >
                  {sess.topic.slice(0, 22)}
                  {sess.unreadByUser > 0 ? ` (${sess.unreadByUser})` : ''}
                </button>
              ))}
            </div>
          )}

          {/* Body */}
          <div className="p-4 overflow-y-auto flex-1 space-y-3">
            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {reportNote && (
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{reportNote}</span>
              </div>
            )}

            {showStartForm ? (
              <form onSubmit={handleStartChat} className="space-y-3">
                {creatingNewMemberChat && activeMemberSession && (
                  <button
                    type="button"
                    onClick={() => setCreatingNewMemberChat(false)}
                    className="text-xs font-bold text-[#C8102E] dark:text-[#E6C567] hover:underline"
                  >
                    ← {language === 'ar' ? 'العودة للمحادثة الحالية' : 'Back to current chat'}
                  </button>
                )}

                {!user && (
                  <>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      placeholder={language === 'ar' ? 'اسمك الكريم *' : 'Your name *'}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E5DEC9] dark:border-slate-700 bg-white dark:bg-[#061124] text-sm text-[#0B1D3A] dark:text-white"
                    />
                    <input
                      type="email"
                      maxLength={160}
                      dir="ltr"
                      value={visitorEmail}
                      onChange={(e) => setVisitorEmail(e.target.value)}
                      placeholder={language === 'ar' ? 'بريدك (اختياري للمتابعة)' : 'Email (optional)'}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E5DEC9] dark:border-slate-700 bg-white dark:bg-[#061124] text-sm text-[#0B1D3A] dark:text-white"
                    />
                  </>
                )}

                <input
                  type="text"
                  maxLength={120}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={language === 'ar' ? 'موضوع المحادثة (مثال: السياحة، إعلان، دعم)' : 'Topic (e.g., Tourism, Ads, Support)'}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E5DEC9] dark:border-slate-700 bg-white dark:bg-[#061124] text-sm text-[#0B1D3A] dark:text-white"
                />

                <textarea
                  required
                  rows={3}
                  maxLength={1200}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={
                    language === 'ar'
                      ? 'اكتب رسالتك لفريق اكتشف البحرين...'
                      : 'Write your message to Discover Bahrain Support...'
                  }
                  className="w-full p-3 rounded-xl border border-[#E5DEC9] dark:border-slate-700 bg-white dark:bg-[#061124] text-sm text-[#0B1D3A] dark:text-white resize-none"
                />

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full min-h-[42px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {sending
                      ? language === 'ar'
                        ? 'جاري البدء...'
                        : 'Connecting...'
                      : language === 'ar'
                        ? 'بدء المحادثة المباشرة'
                        : 'Start Live Chat'}
                  </span>
                </button>

                {!user && onOpenAuthModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onOpenAuthModal();
                    }}
                    className="w-full py-2 rounded-xl bg-[#F4EFE4] dark:bg-[#10264C] text-[#0B1D3A] dark:text-[#E6C567] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>
                      {language === 'ar'
                        ? 'أو سجّل الدخول لحفظ محادثاتك دائماً'
                        : 'Or Sign In to keep permanent chat history'}
                    </span>
                  </button>
                )}
              </form>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5DEC9] dark:border-slate-800 text-xs">
                  <span className="font-bold text-[#0B1D3A] dark:text-[#E6C567] truncate">
                    {user ? activeMemberSession?.topic : guestSession?.topic}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        activeStatus === 'closed'
                          ? 'bg-stone-200 dark:bg-slate-700 text-stone-700 dark:text-slate-200'
                          : activeStatus === 'active'
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                            : 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200'
                      }`}
                    >
                      {activeStatus || 'open'}
                    </span>
                    {user && activeMemberSession && (
                      <button
                        type="button"
                        onClick={handleReportChat}
                        title={language === 'ar' ? 'إبلاغ' : 'Report'}
                        className="p-1 rounded text-stone-400 hover:text-rose-600"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 min-h-[160px] max-h-64 overflow-y-auto pe-1">
                  {activeMessages.length === 0 ? (
                    <p className="text-xs text-stone-500 dark:text-slate-400 text-center py-6">
                      {language === 'ar'
                        ? 'تم استلام رسالتك وسيتم الرد عليك هنا مباشرة عند اتصال المشرف.'
                        : 'Connected. Admin replies will appear here in real time.'}
                    </p>
                  ) : (
                    activeMessages.map((msg) => {
                      const isUser = msg.senderRole === 'user';
                      const tsText =
                        'createdAtISO' in msg
                          ? msg.createdAtISO
                            ? new Date(msg.createdAtISO).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : ''
                          : extractTimestampMs(msg.createdAt)
                            ? new Date(extractTimestampMs(msg.createdAt)).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : '';

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                              isUser
                                ? 'bg-[#C8102E] text-white'
                                : 'bg-white dark:bg-[#13294B] border border-[#E5DEC9] dark:border-[#C59B27]/30 text-[#0B1D3A] dark:text-slate-100'
                            }`}
                          >
                            {!isUser && (
                              <div className="text-[11px] font-bold text-[#9E7B16] dark:text-[#E6C567] mb-0.5">
                                {msg.senderName}
                              </div>
                            )}
                            <p className="whitespace-pre-line">{msg.text}</p>
                            {tsText && (
                              <div
                                className={`text-[10px] mt-1 ${
                                  isUser ? 'text-white/75' : 'text-stone-400'
                                }`}
                              >
                                {tsText}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {activeStatus === 'closed' ? (
                  <div className="pt-2 border-t border-[#E5DEC9] dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span className="text-stone-500 dark:text-slate-400">
                      {language === 'ar'
                        ? 'أغلق المشرف هذه الجلسة.'
                        : 'This chat session is closed.'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (user) {
                          setCreatingNewMemberChat(true);
                        } else {
                          sessionStorage.removeItem(GUEST_STORAGE_KEY);
                          setGuestSession(null);
                          setGuestToken(null);
                          setGuestMessages([]);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0B1D3A] text-white font-bold"
                    >
                      {language === 'ar' ? 'جلسة جديدة' : 'New Chat'}
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendFollowUp}
                    className="flex gap-2 pt-2 border-t border-[#E5DEC9] dark:border-slate-800"
                  >
                    <input
                      type="text"
                      maxLength={1200}
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      placeholder={
                        language === 'ar' ? 'اكتب رسالتك...' : 'Type your message...'
                      }
                      className="flex-1 px-3 py-2 min-h-[40px] rounded-xl border border-[#E5DEC9] dark:border-slate-700 bg-white dark:bg-[#061124] text-xs sm:text-sm text-[#0B1D3A] dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={sending || !messageInput.trim()}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
