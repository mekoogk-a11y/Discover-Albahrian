import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Phone,
  Send,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Inbox,
  Sparkles,
  AlertCircle,
  ExternalLink,
  LogIn,
  MessageSquare,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService, extractTimestampMs } from '../services/firestoreService';
import { realtimeClient } from '../services/realtimeClient';
import {
  OFFICIAL_INBOUND_EMAIL,
  type InboundTriageResult
} from '../services/inboundMailCore';
import type {
  InboundMailCategory,
  InboundMailChannel,
  InboundMailMessage,
  InboundMailReply
} from '../types';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialChannel?: InboundMailChannel;
  initialCategory?: InboundMailCategory;
}

const CATEGORY_LABELS: Record<InboundMailCategory, { ar: string; en: string }> = {
  social_community: { ar: 'التواصل الاجتماعي والمجتمع', en: 'Social & Community' },
  tourism: { ar: 'السياحة والمعالم', en: 'Tourism & Attractions' },
  business: { ar: 'الأعمال والاستثمار', en: 'Business & Investment' },
  media_press: { ar: 'الإعلام والأخبار', en: 'Media & Press' },
  support: { ar: 'الدعم والخصوصية', en: 'Support & Privacy' },
  general: { ar: 'رسالة عامة', en: 'General Inquiry' }
};

const PRIORITY_LABELS: Record<'high' | 'normal' | 'low', { ar: string; en: string }> = {
  high: { ar: 'أولوية قصوى', en: 'High Priority' },
  normal: { ar: 'أولوية قياسية', en: 'Normal Priority' },
  low: { ar: 'أولوية منخفضة', en: 'Low Priority' }
};

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  initialChannel = 'social',
  initialCategory = 'social_community'
}) => {
  const { language, t } = useLanguage();
  const { user, profile, signInWithGoogle } = useAuth();

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [preferredCategory, setPreferredCategory] =
    useState<InboundMailCategory>(initialCategory);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    triage: InboundTriageResult;
    savedToCloud: boolean;
    visitorToken?: string;
    emailAlertStatus?: string;
    whatsappAlertStatus?: string;
  } | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [mySentMessages, setMySentMessages] = useState<InboundMailMessage[]>([]);
  const [expandedMessageId, setExpandedMessageId] = useState<string | null>(null);
  const [threadReplies, setThreadReplies] = useState<InboundMailReply[]>([]);
  const [followUpInput, setFollowUpInput] = useState('');
  const [sendingFollowUp, setSendingFollowUp] = useState(false);

  // Guest ticket WS replies for active receipt
  const [guestReplies, setGuestReplies] = useState<
    Array<{ id: string; senderName: string; senderRole: 'admin'; body: string; createdAtISO: string }>
  >([]);

  useEffect(() => {
    if (!isOpen) return;
    setPreferredCategory(initialCategory);
    if (profile?.displayName && !senderName) {
      setSenderName(profile.displayName);
    }
    if (user?.email && !senderEmail) {
      setSenderEmail(user.email);
    }
    if (user && user.emailVerified) {
      const unsub = firestoreService.subscribeMyInboundMailbox(
        setMySentMessages,
        () => setMySentMessages([])
      );
      return () => unsub();
    } else {
      setMySentMessages([]);
    }
  }, [isOpen, initialCategory, user, profile, senderName, senderEmail]);

  useEffect(() => {
    if (!isOpen || !user || !expandedMessageId) {
      setThreadReplies([]);
      return;
    }
    const unsub = firestoreService.subscribeInboundMailReplies(
      expandedMessageId,
      setThreadReplies,
      () => setThreadReplies([])
    );
    return () => unsub();
  }, [isOpen, user, expandedMessageId]);

  useEffect(() => {
    if (!isOpen || !receipt?.triage?.ticketRef || !receipt.visitorToken) return;
    const ticketRef = receipt.triage.ticketRef;
    const visitorToken = receipt.visitorToken;
    realtimeClient.subscribeRoom(`mailbox:${ticketRef}`, visitorToken);

    fetch(`/api/mailbox/thread/${encodeURIComponent(ticketRef)}`, {
      headers: { 'x-visitor-token': visitorToken }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.replies)) setGuestReplies(data.replies);
      })
      .catch(() => {});

    const unsub = realtimeClient.addListener((evt) => {
      if (evt.event === 'mailbox:reply' && evt.ticketRef === ticketRef && evt.reply) {
        const rep = evt.reply as {
          id: string;
          senderName: string;
          senderRole: 'admin';
          body: string;
          createdAtISO: string;
        };
        setGuestReplies((prev) => (prev.some((r) => r.id === rep.id) ? prev : [...prev, rep]));
      }
    });
    return () => unsub();
  }, [isOpen, receipt?.triage?.ticketRef, receipt?.visitorToken]);

  if (!isOpen) return null;

  const whatsappDisplay = '+24919980435';
  const whatsappClean = '249919980435';
  const whatsappUrl = `https://wa.me/${whatsappClean}?text=${encodeURIComponent(
    language === 'ar'
      ? 'السلام عليكم، تواصل بخصوص منصة اكتشف البحرين'
      : 'Hello, contact regarding Discover Bahrain'
  )}`;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_INBOUND_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/mailbox/receive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName,
          senderEmail,
          subject,
          body,
          channel: initialChannel,
          preferredCategory
        })
      });

      const payload = await response.json();
      if (!response.ok || !payload?.triage) {
        throw new Error(
          (language === 'ar' ? payload?.errorAr : payload?.errorEn) ||
            payload?.error ||
            (language === 'ar'
              ? 'تعذر استلام الرسالة عبر info@discoverbahren.com.'
              : 'Unable to deliver message to info@discoverbahren.com.')
        );
      }

      const triage = payload.triage as InboundTriageResult;
      const alertMeta = {
        emailAlertStatus: payload.emailAlertStatus as 'sent' | 'not_configured' | 'skipped' | 'failed' | undefined,
        whatsappAlertStatus: payload.whatsappAlertStatus as 'sent' | 'not_configured' | 'skipped' | 'failed' | undefined
      };
      let savedToCloud = false;

      if (user && user.emailVerified) {
        try {
          await firestoreService.persistInboundMailboxMessage(triage, alertMeta);
          savedToCloud = true;
        } catch {
          // Server intake succeeded even if optional cloud archive write fell back
        }
      }

      setGuestReplies([]);
      setReceipt({
        triage,
        savedToCloud,
        visitorToken: payload.visitorToken,
        emailAlertStatus: payload.emailAlertStatus,
        whatsappAlertStatus: payload.whatsappAlertStatus
      });
      setSubject('');
      setBody('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : language === 'ar'
            ? 'حدث خطأ أثناء معالجة الرسالة الواردة.'
            : 'Failed to process inbound message.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendVisitorFollowUp = async (msg: InboundMailMessage) => {
    if (!user || !followUpInput.trim()) return;
    setSendingFollowUp(true);
    setErrorMsg(null);
    try {
      await firestoreService.replyToInboundMail({
        messageId: msg.id,
        body: followUpInput,
        senderName: profile?.displayName || msg.senderName,
        senderRole: 'visitor',
        ticketRef: msg.ticketRef
      });
      setFollowUpInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to post follow-up.');
    } finally {
      setSendingFollowUp(false);
    }
  };

  const handleReset = () => {
    setReceipt(null);
    setGuestReplies([]);
    setErrorMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061124]/80 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl shadow-2xl border border-[#C59B27]/45 overflow-hidden my-auto flex flex-col max-h-[92dvh]"
      >
        {/* Top Bahraini Royal Header */}
        <div className="p-4 sm:p-6 border-b border-[#E5DEC9] dark:border-[#C59B27]/20 flex items-center justify-between gap-3 bg-[#0B1D3A] text-white shrink-0 relative">
          <div
            className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#C8102E] via-[#E6C567] to-[#C8102E]"
            aria-hidden="true"
          />
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#C8102E] text-white flex items-center justify-center border border-[#E6C567]/50 shrink-0">
              <Inbox className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold font-display truncate">
                {language === 'ar'
                  ? 'صندوق التواصل الاجتماعي الرسمي'
                  : 'Official Social Inbound Mailbox'}
              </h3>
              <p className="text-xs text-[#E6C567] font-mono truncate" dir="ltr">
                {OFFICIAL_INBOUND_EMAIL} ·{' '}
                {language === 'ar' ? 'استقبال فقط' : 'Receive-Only'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* Official Receive-Only Address Banner */}
          <div className="p-4 rounded-2xl bg-[#F4EFE4] dark:bg-[#061124] border border-[#C59B27]/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567] shrink-0" />
                <span
                  dir="ltr"
                  className="font-mono text-sm sm:text-base font-extrabold text-[#0B1D3A] dark:text-white truncate"
                >
                  {OFFICIAL_INBOUND_EMAIL}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#C8102E]/10 dark:bg-[#C8102E]/25 text-[#C8102E] dark:text-[#FCA5A5] text-xs font-bold border border-[#C8102E]/25">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {language === 'ar' ? 'بريد استقبال فقط' : 'Receive-Only Mailbox'}
                </span>
              </span>
            </div>

            <p className="text-xs text-[#3D4B63] dark:text-slate-300 leading-relaxed">
              {language === 'ar'
                ? 'هذا العنوان هو القناة الرسمية للتواصل الاجتماعي في منصة اكتشف البحرين ومصمم لاستقبال الرسائل فقط. تعمل خوارزميات الاستقبال على التنقية من الرسائل المزعجة وتصنيف الرسالة وتحديد أولويتها فورياً.'
                : 'This address serves as Discover Bahrain’s official social communication gateway, strictly engineered for receiving incoming messages via automated sanitization, spam-scoring, and priority triage algorithms.'}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAddress}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0E2448] border border-[#E5DEC9] dark:border-[#C59B27]/30 text-xs font-bold text-[#0B1D3A] dark:text-white hover:border-[#C59B27] transition-colors"
              >
                {copiedEmail ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#C59B27]" />
                )}
                <span>
                  {copiedEmail
                    ? language === 'ar'
                      ? 'تم نسخ البريد'
                      : 'Copied'
                    : language === 'ar'
                      ? 'نسخ العنوان'
                      : 'Copy Email'}
                </span>
              </button>

              <a
                href={`mailto:${OFFICIAL_INBOUND_EMAIL}?subject=${encodeURIComponent(
                  language === 'ar'
                    ? 'رسالة عبر التواصل الاجتماعي - اكتشف البحرين'
                    : 'Social Inquiry - Discover Bahrain'
                )}`}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B1D3A] dark:bg-[#10264C] text-white text-xs font-bold hover:bg-[#C8102E] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#E6C567]" />
                <span>
                  {language === 'ar' ? 'فتح تطبيق البريد' : 'Open Mail App'}
                </span>
              </a>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span dir="ltr">{whatsappDisplay}</span>
              </a>
            </div>
          </div>

          {receipt ? (
            <div className="p-5 sm:p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-base text-emerald-900 dark:text-emerald-100">
                    {receipt.triage.status === 'quarantined'
                      ? language === 'ar'
                        ? 'تم استلام الرسالة وإحالتها للفحص الأمني'
                        : 'Message Received & Flagged for Security Review'
                      : language === 'ar'
                        ? 'تم استقبال رسالتك عبر info@discoverbahren.com'
                        : 'Message Delivered to info@discoverbahren.com'}
                  </h4>
                  <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 leading-relaxed">
                    {language === 'ar'
                      ? 'عولجت الرسالة بخوارزميات الاستقبال والتصنيف التلقائي وهي متاحة الآن في صندوق الوارد الإداري.'
                      : 'Your message has passed automated receiving, anti-spam, and triage classification algorithms.'}
                  </p>
                </div>
              </div>

              {/* Algorithmic Triage Receipt */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-white dark:bg-[#0B1C38] border border-emerald-200/70 dark:border-[#C59B27]/25">
                  <span className="text-stone-500 dark:text-slate-400 block mb-0.5">
                    {language === 'ar' ? 'رقم التذكرة' : 'Ticket Ref'}
                  </span>
                  <span dir="ltr" className="font-mono font-bold text-[#0B1D3A] dark:text-white">
                    {receipt.triage.ticketRef}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-[#0B1C38] border border-emerald-200/70 dark:border-[#C59B27]/25">
                  <span className="text-stone-500 dark:text-slate-400 block mb-0.5">
                    {language === 'ar' ? 'التصنيف التلقائي' : 'Auto Category'}
                  </span>
                  <span className="font-bold text-[#0B1D3A] dark:text-[#E6C567]">
                    {CATEGORY_LABELS[receipt.triage.category][language]}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-[#0B1C38] border border-emerald-200/70 dark:border-[#C59B27]/25">
                  <span className="text-stone-500 dark:text-slate-400 block mb-0.5">
                    {language === 'ar' ? 'الأولوية' : 'Priority'}
                  </span>
                  <span className="font-bold text-[#0B1D3A] dark:text-white">
                    {PRIORITY_LABELS[receipt.triage.priority][language]} ({receipt.triage.priorityScore})
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-[#0B1C38] border border-emerald-200/70 dark:border-[#C59B27]/25">
                  <span className="text-stone-500 dark:text-slate-400 block mb-0.5">
                    {language === 'ar' ? 'مؤشر الأمان' : 'Spam Score'}
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {receipt.triage.spamScore}/100
                  </span>
                </div>
              </div>

              {(receipt.emailAlertStatus === 'sent' || receipt.whatsappAlertStatus === 'sent') && (
                <div className="p-2.5 rounded-xl bg-white/85 dark:bg-[#0B1C38] border border-emerald-200 dark:border-[#C59B27]/30 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {language === 'ar'
                      ? 'تم إرسال إشعار فوري للإدارة عبر القنوات المفعلة.'
                      : 'Instant notification dispatched to the admin team.'}
                  </span>
                </div>
              )}

              {guestReplies.length > 0 && (
                <div className="p-3 rounded-xl bg-white dark:bg-[#0B1C38] border border-[#C59B27]/35 space-y-2">
                  <div className="text-xs font-bold text-[#0B1D3A] dark:text-[#E6C567]">
                    {language === 'ar' ? 'ردود الإدارة الفورية' : 'Live Admin Replies'}
                  </div>
                  {guestReplies.map((r) => (
                    <div key={r.id} className="p-2.5 rounded-lg bg-[#F4EFE4] dark:bg-[#10264C] text-xs space-y-1">
                      <div className="font-bold text-[#C8102E] dark:text-[#E6C567]">{r.senderName}</div>
                      <p className="text-[#0B1D3A] dark:text-slate-100 whitespace-pre-line">{r.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {!receipt.savedToCloud && !user && (
                <div className="p-3 rounded-xl bg-white/80 dark:bg-[#0B1C38] border border-[#C59B27]/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-stone-700 dark:text-slate-300">
                    {language === 'ar'
                      ? 'سجّل الدخول لحفظ سجل رسائلك الواردة في حسابك.'
                      : 'Sign in with Google to save your inbound message history.'}
                  </span>
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1D3A] text-white font-bold"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleReset}
                className="w-full min-h-[42px] py-2.5 rounded-xl bg-[#0B1D3A] hover:bg-[#C8102E] text-white text-xs sm:text-sm font-bold transition-colors"
              >
                {language === 'ar' ? 'إرسال رسالة جديدة' : 'Send Another Inbound Message'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0B1D3A] dark:text-slate-200 mb-1.5">
                    {language === 'ar' ? 'الاسم الكامل' : 'Your Name'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder={language === 'ar' ? 'أدخل اسمك' : 'Enter your full name'}
                    className="w-full min-h-[44px] text-sm px-3.5 py-2.5 rounded-xl border border-[#E5DEC9] dark:border-[#C59B27]/30 bg-white dark:bg-[#061124] text-[#0B1D3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B1D3A] dark:text-slate-200 mb-1.5">
                    {language === 'ar' ? 'بريدك الإلكتروني' : 'Your Email'}
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    dir="ltr"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] text-sm px-3.5 py-2.5 rounded-xl border border-[#E5DEC9] dark:border-[#C59B27]/30 bg-white dark:bg-[#061124] text-[#0B1D3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#0B1D3A] dark:text-slate-200 mb-1.5">
                    {language === 'ar' ? 'عنوان الرسالة' : 'Subject'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={160}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={
                      language === 'ar'
                        ? 'موضوع الرسالة الاجتماعية أو الاستفسار'
                        : 'Social inquiry or topic subject'
                    }
                    className="w-full min-h-[44px] text-sm px-3.5 py-2.5 rounded-xl border border-[#E5DEC9] dark:border-[#C59B27]/30 bg-white dark:bg-[#061124] text-[#0B1D3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B1D3A] dark:text-slate-200 mb-1.5">
                    {language === 'ar' ? 'تصنيف الاستقبال المفضل' : 'Topic Hint'}
                  </label>
                  <select
                    value={preferredCategory}
                    onChange={(e) => setPreferredCategory(e.target.value as InboundMailCategory)}
                    className="w-full min-h-[44px] text-sm px-3.5 py-2.5 rounded-xl border border-[#E5DEC9] dark:border-[#C59B27]/30 bg-white dark:bg-[#061124] text-[#0B1D3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  >
                    {(Object.keys(CATEGORY_LABELS) as InboundMailCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat][language]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B1D3A] dark:text-slate-200 mb-1.5">
                  {language === 'ar' ? 'نص الرسالة الواردة' : 'Message Content'}
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={3000}
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={
                    language === 'ar'
                      ? 'اكتب رسالتك لتصل مباشرة إلى info@discoverbahren.com...'
                      : 'Write your message for direct inbound delivery to info@discoverbahren.com...'
                  }
                  className="w-full text-sm p-3.5 rounded-xl border border-[#E5DEC9] dark:border-[#C59B27]/30 bg-white dark:bg-[#061124] text-[#0B1D3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8102E] resize-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-[#F4EFE4] dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/20 text-xs text-[#3D4B63] dark:text-slate-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C59B27] shrink-0" />
                <span>
                  {language === 'ar'
                    ? 'تتم معالجة الرسائل الواردة آلياً عبر خوارزميات الفحص الأمني، التصنيف الذكي، وتقدير الأولوية.'
                    : 'Messages are automatically routed through anti-spam scoring, topic classification, and priority triage.'}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] py-3 bg-[#C8102E] hover:bg-[#A50D25] disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitting
                    ? language === 'ar'
                      ? 'جاري الفرز والاستقبال...'
                      : 'Processing Inbound Message...'
                    : language === 'ar'
                      ? `إرسال إلى ${OFFICIAL_INBOUND_EMAIL}`
                      : `Deliver to ${OFFICIAL_INBOUND_EMAIL}`}
                </span>
              </button>
            </form>
          )}

          {/* Signed-in user's personal submitted inbound log with interactive reply threads */}
          {mySentMessages.length > 0 && (
            <div className="pt-4 border-t border-[#E5DEC9] dark:border-[#C59B27]/20 space-y-2.5">
              <h4 className="text-xs font-bold text-[#0B1D3A] dark:text-[#E6C567] uppercase tracking-wider">
                {language === 'ar'
                  ? `رسائلك المستلمة وردود الإدارة (${mySentMessages.length})`
                  : `Your Inbound Tickets & Admin Replies (${mySentMessages.length})`}
              </h4>
              <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
                {mySentMessages.slice(0, 8).map((item) => {
                  const isExpanded = expandedMessageId === item.id;
                  const readBadge = item.readStatus || (item.status === 'quarantined' ? 'quarantined' : 'new');
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-white dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 overflow-hidden text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedMessageId(isExpanded ? null : item.id)}
                        className="w-full p-3 flex items-center justify-between gap-2 text-start hover:bg-stone-50 dark:hover:bg-[#0E2448] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#0B1D3A] dark:text-white truncate">
                            {item.subject}
                          </div>
                          <div dir="ltr" className="text-[11px] font-mono text-stone-500 dark:text-slate-400">
                            {item.ticketRef} · {CATEGORY_LABELS[item.category][language]}
                            {item.repliesCount ? ` · ${item.repliesCount} replies` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold uppercase ${
                              readBadge === 'replied'
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                : readBadge === 'read'
                                  ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200'
                                  : readBadge === 'quarantined'
                                    ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                                    : 'bg-[#F4EFE4] dark:bg-[#10264C] text-[#0B1D3A] dark:text-[#E6C567]'
                            }`}
                          >
                            {readBadge}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-stone-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-stone-400" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="p-3 pt-0 border-t border-[#E5DEC9]/60 dark:border-slate-800 space-y-2.5 bg-stone-50/70 dark:bg-[#091730]">
                          <p className="text-xs text-stone-700 dark:text-slate-200 whitespace-pre-line pt-2.5">
                            {item.body}
                          </p>

                          {threadReplies.length > 0 && (
                            <div className="space-y-1.5 pt-2 border-t border-stone-200/70 dark:border-slate-800">
                              <div className="text-[11px] font-bold text-[#9E7B16] dark:text-[#E6C567] flex items-center gap-1">
                                <MessageSquare className="w-3 h-3" />
                                <span>{language === 'ar' ? 'سجل الردود' : 'Reply Thread'}</span>
                              </div>
                              {threadReplies.map((rep) => (
                                <div
                                  key={rep.id}
                                  className={`p-2.5 rounded-xl text-xs ${
                                    rep.senderRole === 'admin'
                                      ? 'bg-white dark:bg-[#10264C] border border-[#C59B27]/40'
                                      : 'bg-[#FDF2F4] dark:bg-[#173666] border border-[#C8102E]/25'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 mb-0.5">
                                    <span className="font-bold text-[#0B1D3A] dark:text-[#E6C567]">
                                      {rep.senderName}{' '}
                                      {rep.senderRole === 'admin'
                                        ? language === 'ar'
                                          ? '(الإدارة)'
                                          : '(Admin)'
                                        : ''}
                                    </span>
                                    <span className="text-[10px] text-stone-400">
                                      {extractTimestampMs(rep.createdAt)
                                        ? new Date(extractTimestampMs(rep.createdAt)).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit'
                                          })
                                        : ''}
                                    </span>
                                  </div>
                                  <p className="text-stone-800 dark:text-slate-100 whitespace-pre-line">
                                    {rep.body}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex gap-2 pt-1">
                            <input
                              type="text"
                              maxLength={2000}
                              value={followUpInput}
                              onChange={(e) => setFollowUpInput(e.target.value)}
                              placeholder={
                                language === 'ar' ? 'أضف متابعة على الرسالة...' : 'Add a follow-up reply...'
                              }
                              className="flex-1 px-3 py-2 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#061124] text-xs text-[#0B1D3A] dark:text-white"
                            />
                            <button
                              type="button"
                              disabled={sendingFollowUp || !followUpInput.trim()}
                              onClick={() => handleSendVisitorFollowUp(item)}
                              className="px-3 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-bold disabled:opacity-50"
                            >
                              {language === 'ar' ? 'إرسال' : 'Reply'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
