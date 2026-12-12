import React, { useEffect, useState, useRef } from 'react';
import {
  MessageCircle,
  Bell,
  Send,
  CheckCheck,
  User as UserIcon,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService, extractTimestampMs } from '../services/firestoreService';
import {
  DirectMessage,
  DirectMessageThread,
  UserNotification,
  UserPublicProfile
} from '../types';

interface SocialInboxPanelProps {
  mode: 'messages' | 'notifications';
  members: UserPublicProfile[];
  initialRecipient?: UserPublicProfile | null;
  notifications: UserNotification[];
  onRefreshNotifications: () => Promise<void>;
  onOpenAuthModal: () => void;
}

export const SocialInboxPanel: React.FC<SocialInboxPanelProps> = ({
  mode,
  members,
  initialRecipient,
  notifications,
  onRefreshNotifications,
  onOpenAuthModal
}) => {
  const { language } = useLanguage();
  const { user, profile, authReady } = useAuth();

  const [threads, setThreads] = useState<DirectMessageThread[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<UserPublicProfile | null>(
    initialRecipient || null
  );
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialRecipient && initialRecipient.uid !== user?.uid) {
      setSelectedPartner(initialRecipient);
    }
  }, [initialRecipient, user?.uid]);

  const loadThreads = async () => {
    if (!user) return;
    setLoadingThreads(true);
    try {
      const list = await firestoreService.listMyDmThreads();
      setThreads(list);
    } catch {
      setThreads([]);
    } finally {
      setLoadingThreads(false);
    }
  };

  useEffect(() => {
    if (authReady && user && mode === 'messages') {
      loadThreads();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, mode]);

  const activeThreadId =
    user && selectedPartner
      ? firestoreService.makeDmThreadId(user.uid, selectedPartner.uid)
      : null;

  useEffect(() => {
    if (!authReady || !user || !activeThreadId || mode !== 'messages') {
      setMessages([]);
      return;
    }
    // Ensure thread exists before listening if no thread record yet
    const threadExists = threads.some((t) => t.id === activeThreadId);
    if (!threadExists) {
      setMessages([]);
      return;
    }

    const unsub = firestoreService.subscribeDmMessages(
      activeThreadId,
      (list) => {
        setMessages(list);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      },
      () => {
        setMessages([]);
      }
    );
    return () => unsub();
  }, [authReady, user, activeThreadId, mode, threads]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      onOpenAuthModal();
      return;
    }
    if (!selectedPartner || !msgText.trim()) return;
    setSending(true);
    setErrorMsg(null);
    try {
      await firestoreService.sendDirectMessage({
        myProfile: profile,
        targetProfile: selectedPartner,
        text: msgText
      });
      setMsgText('');
      await loadThreads();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message');
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-white dark:bg-[#0D1E3A] rounded-3xl p-8 text-center border border-stone-200 dark:border-slate-800 space-y-3">
        <p className="text-sm font-bold text-stone-800 dark:text-slate-100">
          {language === 'ar'
            ? 'سجّل الدخول للوصول إلى الرسائل الخاصة والتنبيهات.'
            : 'Sign in to access private direct messages and notifications.'}
        </p>
        <button
          onClick={onOpenAuthModal}
          className="px-5 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white text-xs font-bold"
        >
          {language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
        </button>
      </div>
    );
  }

  if (mode === 'notifications') {
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return (
      <div className="bg-white dark:bg-[#0D1E3A] rounded-3xl p-6 border border-stone-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-stone-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567]" />
            <h3 className="font-bold text-sm text-stone-900 dark:text-white">
              {language === 'ar' ? 'التنبيهات الخاصة بك' : 'Your Notifications'} ({unreadCount}{' '}
              {language === 'ar' ? 'غير مقروء' : 'unread'})
            </h3>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={async () => {
                await firestoreService.markAllNotificationsRead(notifications);
                await onRefreshNotifications();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 text-xs font-bold text-stone-800 dark:text-slate-200"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'تحديد الكل كمقروء' : 'Mark all read'}</span>
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-xs text-stone-500 dark:text-slate-400 py-6 text-center">
            {language === 'ar' ? 'لا توجد تنبيهات جديدة حالياً.' : 'No notifications yet.'}
          </p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={async () => {
                  if (!n.isRead) {
                    await firestoreService.markNotificationRead(n.id);
                    await onRefreshNotifications();
                  }
                }}
                className={`p-3.5 rounded-2xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  n.isRead
                    ? 'bg-stone-50/70 dark:bg-slate-900/40 border-stone-200/70 dark:border-slate-800'
                    : 'bg-[#FDF2F4] dark:bg-[#142D56] border-[#C8102E]/30 dark:border-[#C9A227]/40'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-stone-900 dark:text-white">
                    {language === 'ar' ? n.titleAr : n.titleEn}
                  </p>
                  <span className="text-xs text-stone-500 dark:text-slate-400">
                    {extractTimestampMs(n.createdAt)
                      ? new Date(extractTimestampMs(n.createdAt)).toLocaleString(
                          language === 'ar' ? 'ar-BH' : 'en-US'
                        )
                      : ''}
                  </span>
                </div>
                {!n.isRead && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C8102E] shrink-0" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const otherMembers = members.filter((m) => m.uid !== user.uid);

  return (
    <div className="bg-white dark:bg-[#0D1E3A] rounded-3xl border border-stone-200 dark:border-slate-800 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[420px]">
      {/* Left Conversation List */}
      <div className="md:col-span-5 border-b md:border-b-0 md:border-e border-stone-200 dark:border-slate-800 p-4 space-y-3 bg-stone-50/60 dark:bg-[#091730]">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-xs uppercase tracking-wider text-stone-600 dark:text-slate-300 flex items-center gap-1.5">
            <MessageCircle className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#E6C567]" />
            <span>{language === 'ar' ? 'المحادثات الخاصة' : 'Private Threads'}</span>
          </h3>
          {loadingThreads && <Loader2 className="w-3.5 h-3.5 animate-spin text-stone-400" />}
        </div>

        {/* Start New Chat Selector */}
        <select
          value={selectedPartner?.uid || ''}
          onChange={(e) => {
            const target = otherMembers.find((m) => m.uid === e.target.value) || null;
            setSelectedPartner(target);
          }}
          className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#0E2448] text-xs font-semibold text-stone-800 dark:text-slate-100"
        >
          <option value="">
            {language === 'ar' ? '+ بدء محادثة مع عضو...' : '+ Start chat with member...'}
          </option>
          {otherMembers.map((m) => (
            <option key={m.uid} value={m.uid}>
              {m.displayName} (@{m.handle})
            </option>
          ))}
        </select>

        <div className="space-y-1.5 max-h-72 overflow-y-auto">
          {threads.length === 0 ? (
            <p className="text-xs text-stone-500 dark:text-slate-400 py-4 text-center">
              {language === 'ar'
                ? 'لا توجد محادثات بعد. اختر عضواً من القائمة أعلاه للبدء.'
                : 'No messages yet. Pick a member above to start.'}
            </p>
          ) : (
            threads.map((t) => {
              const partnerUid = t.uidA === user.uid ? t.uidB : t.uidA;
              const partnerName = t.uidA === user.uid ? t.nameB : t.nameA;
              const isSelected = selectedPartner?.uid === partnerUid;
              const partnerProfile = otherMembers.find((m) => m.uid === partnerUid) || {
                uid: partnerUid,
                displayName: partnerName,
                handle: 'member',
                isSuspended: false,
                followersCount: 0,
                followingCount: 0,
                postsCount: 0
              };

              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedPartner(partnerProfile)}
                  className={`w-full p-2.5 rounded-xl text-start transition-colors flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-[#0B1D3A] text-white dark:bg-[#173666]'
                      : 'bg-white dark:bg-[#0D1E3A] hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-800 dark:text-slate-200 border border-stone-200/70 dark:border-slate-800'
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-[#C8102E] text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {partnerName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-bold truncate">{partnerName}</div>
                    <div
                      className={`text-xs truncate ${
                        isSelected ? 'text-slate-200' : 'text-stone-500 dark:text-slate-400'
                      }`}
                    >
                      {t.lastMessage}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Chat Stream */}
      <div className="md:col-span-7 flex flex-col justify-between p-4 bg-white dark:bg-[#0D1E3A]">
        {selectedPartner ? (
          <>
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567]" />
                <div>
                  <div className="text-sm font-bold text-stone-900 dark:text-white">
                    {selectedPartner.displayName}
                  </div>
                  <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {language === 'ar'
                        ? 'محادثة خاصة محمية للمشاركين فقط'
                        : 'Participant-locked private conversation'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-2.5 max-h-72">
              {messages.length === 0 ? (
                <p className="text-sm text-stone-500 dark:text-slate-400 text-center py-8">
                  {language === 'ar'
                    ? `ابدأ المحادثة مع ${selectedPartner.displayName}`
                    : `Start chatting with ${selectedPartner.displayName}`}
                </p>
              ) : (
                messages.map((m) => {
                  const isMine = m.senderId === user.uid;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                          isMine
                            ? 'bg-[#C8102E] text-white'
                            : 'bg-stone-100 dark:bg-slate-800 text-stone-900 dark:text-slate-100'
                        }`}
                      >
                        <p>{m.text}</p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-600 mb-2">{errorMsg}</p>
            )}

            <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t border-stone-100 dark:border-slate-800">
              <input
                type="text"
                maxLength={1200}
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder={
                  language === 'ar' ? 'اكتب رسالتك الخاصة...' : 'Write a private message...'
                }
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
              />
              <button
                type="submit"
                disabled={sending || !msgText.trim()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] hover:opacity-90 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'إرسال' : 'Send'}</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-stone-400 space-y-2">
            <MessageCircle className="w-8 h-8 opacity-50" />
            <p className="text-xs font-semibold">
              {language === 'ar'
                ? 'اختر محادثة من القائمة أو ابدأ محادثة جديدة'
                : 'Select a conversation or start a new chat'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
