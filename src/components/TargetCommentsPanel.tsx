import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Send,
  Reply,
  Trash2,
  Flag,
  Ban,
  X,
  AlertCircle,
  CheckCircle2,
  CornerDownRight
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService, extractTimestampMs } from '../services/firestoreService';
import { realtimeClient } from '../services/realtimeClient';
import type { EngagementComment, ModerationTargetType, PostComment } from '../types';

type GenericComment = (PostComment | EngagementComment) & {
  parentId?: string;
  replyToName?: string;
};

interface TargetCommentsPanelProps {
  targetType: 'post' | 'news' | 'ad';
  targetId: string;
  targetOwnerUid?: string;
  onOpenAuthModal?: () => void;
  onCountChange?: (count: number) => void;
  compact?: boolean;
}

export const TargetCommentsPanel: React.FC<TargetCommentsPanelProps> = ({
  targetType,
  targetId,
  targetOwnerUid,
  onOpenAuthModal,
  onCountChange,
  compact = false
}) => {
  const { language } = useLanguage();
  const { user, profile, isAdmin, signInWithGoogle } = useAuth();

  const [comments, setComments] = useState<GenericComment[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    authorName: string;
    authorId: string;
  } | null>(null);

  const [reportingComment, setReportingComment] = useState<GenericComment | null>(null);
  const [reportReason, setReportReason] = useState<
    'spam' | 'privacy_doxxing' | 'harassment' | 'misinformation' | 'other'
  >('spam');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    if (!targetId) return;
    setLoading(true);
    let unsub: () => void = () => {};

    if (targetType === 'post') {
      unsub = firestoreService.subscribePostComments(
        targetId,
        (list) => {
          setComments(list);
          setLoading(false);
          onCountChange?.(list.length);
        },
        () => setLoading(false)
      );
    } else {
      unsub = firestoreService.subscribeTargetComments(
        targetType,
        targetId,
        (list) => {
          setComments(list);
          setLoading(false);
          onCountChange?.(list.length);
        },
        () => setLoading(false)
      );
    }

    realtimeClient.subscribeRoom(`comments:${targetType}:${targetId}`);

    return () => {
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetType, targetId]);

  useEffect(() => {
    if (!user) {
      setBlockedIds([]);
      return;
    }
    firestoreService
      .listMyBlockedIds()
      .then(setBlockedIds)
      .catch(() => setBlockedIds([]));
  }, [user]);

  const visibleComments = useMemo(
    () => comments.filter((c) => !blockedIds.includes(c.authorId)),
    [comments, blockedIds]
  );

  const { topLevel, repliesByParent } = useMemo(() => {
    const idSet = new Set(visibleComments.map((c) => c.id));
    const roots: GenericComment[] = [];
    const childMap = new Map<string, GenericComment[]>();

    for (const c of visibleComments) {
      if (c.parentId && idSet.has(c.parentId)) {
        const list = childMap.get(c.parentId) || [];
        list.push(c);
        childMap.set(c.parentId, list);
      } else {
        roots.push(c);
      }
    }
    return { topLevel: roots, repliesByParent: childMap };
  }, [visibleComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) {
      if (onOpenAuthModal) onOpenAuthModal();
      else signInWithGoogle();
      return;
    }
    const text = inputText.trim();
    if (!text) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      if (targetType === 'post') {
        await firestoreService.addPostComment(targetId, profile, text, targetOwnerUid, {
          parentId: replyTarget?.id,
          replyToName: replyTarget?.authorName,
          parentAuthorId: replyTarget?.authorId
        });
      } else {
        await firestoreService.addTargetComment({
          targetType,
          targetId,
          profile,
          content: text,
          parentId: replyTarget?.id,
          replyToName: replyTarget?.authorName,
          parentAuthorId: replyTarget?.authorId,
          targetOwnerUid
        });
      }
      setInputText('');
      setReplyTarget(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : language === 'ar'
            ? 'تعذر نشر التعليق.'
            : 'Unable to publish comment.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (comment: GenericComment) => {
    setErrorMsg(null);
    try {
      if (targetType === 'post') {
        if (isAdmin && user?.uid !== comment.authorId) {
          await firestoreService.moderatePostCommentAdmin(targetId, comment.id, 'removed');
        } else {
          await firestoreService.deletePostComment(targetId, comment.id, true);
        }
      } else {
        if (isAdmin && user?.uid !== comment.authorId) {
          await firestoreService.moderateTargetCommentAdmin(
            targetType,
            targetId,
            comment.id,
            'removed'
          );
        } else {
          await firestoreService.deleteTargetComment(targetType, targetId, comment.id);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove comment.');
    }
  };

  const handleBlock = async (authorId: string) => {
    if (!user || authorId === user.uid) return;
    try {
      await firestoreService.toggleBlockUser(authorId, false);
      setBlockedIds((prev) => (prev.includes(authorId) ? prev : [...prev, authorId]));
      setStatusMsg(
        language === 'ar'
          ? 'تم حظر المستخدم وإخفاء تعليقاته.'
          : 'User blocked and their comments hidden.'
      );
      setTimeout(() => setStatusMsg(null), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Block failed');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingComment || !user) return;
    const moderationType: ModerationTargetType =
      targetType === 'news'
        ? 'news_comment'
        : targetType === 'ad'
          ? 'ad_comment'
          : 'comment';
    try {
      await firestoreService.submitReport({
        targetType: moderationType,
        targetId: reportingComment.id,
        targetAuthorId: reportingComment.authorId,
        reason: reportReason,
        details: `[ref:${targetType}:${targetId}] ${reportDetails.trim()}`.slice(0, 600)
      });
      setReportingComment(null);
      setReportDetails('');
      setStatusMsg(
        language === 'ar'
          ? 'تم إرسال البلاغ للإدارة للمراجعة.'
          : 'Comment reported to moderators.'
      );
      setTimeout(() => setStatusMsg(null), 3200);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Report failed');
    }
  };

  const formatTime = (ts: unknown) => {
    const ms = extractTimestampMs(ts);
    if (!ms) return language === 'ar' ? 'الآن' : 'Just now';
    return new Date(ms).toLocaleDateString(language === 'ar' ? 'ar-BH' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderCommentCard = (comment: GenericComment, isReply = false) => {
    const isOwn = user?.uid === comment.authorId;
    const canDelete = isOwn || isAdmin;

    return (
      <div
        key={comment.id}
        className={`rounded-2xl border p-3 text-xs sm:text-sm space-y-1.5 ${
          isReply
            ? 'ms-5 sm:ms-7 bg-[#FAF7F0] dark:bg-[#0B1C38] border-[#E5DEC9]/90 dark:border-[#C59B27]/20'
            : 'bg-white dark:bg-[#0D1E3A] border-stone-200/80 dark:border-slate-700'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {comment.authorPhotoURL ? (
              <img
                src={comment.authorPhotoURL}
                alt={comment.authorName}
                className="w-7 h-7 rounded-lg object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-7 h-7 rounded-lg bg-[#0B1D3A] dark:bg-[#173666] text-white flex items-center justify-center text-xs font-bold shrink-0">
                {comment.authorName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-bold text-xs sm:text-sm text-[#0B1D3A] dark:text-white flex items-center gap-1.5 flex-wrap">
                <span className="truncate">{comment.authorName}</span>
                {comment.replyToName && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C8102E] dark:text-[#E6C567]">
                    <CornerDownRight className="w-3 h-3" />
                    <span>{comment.replyToName}</span>
                  </span>
                )}
              </div>
              <div className="text-[11px] text-stone-500 dark:text-slate-400">
                {formatTime(comment.createdAt)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                setReplyTarget({
                  id: isReply && comment.parentId ? comment.parentId : comment.id,
                  authorName: comment.authorName,
                  authorId: comment.authorId
                })
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-[#0B1D3A] dark:text-[#E6C567] hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Reply className="w-3 h-3" />
              <span>{language === 'ar' ? 'رد' : 'Reply'}</span>
            </button>

            {user && !isOwn && (
              <>
                <button
                  type="button"
                  onClick={() => setReportingComment(comment)}
                  title={language === 'ar' ? 'إبلاغ' : 'Report'}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800"
                >
                  <Flag className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleBlock(comment.authorId)}
                  title={language === 'ar' ? 'حظر المستخدم' : 'Block user'}
                  className="p-1.5 rounded-lg text-stone-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  <Ban className="w-3 h-3" />
                </button>
              </>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={() => handleDelete(comment)}
                title={language === 'ar' ? 'حذف' : 'Delete'}
                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-stone-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
          {comment.content}
        </p>
      </div>
    );
  };

  return (
    <div
      className={`${
        compact
          ? 'pt-3 border-t border-stone-200/80 dark:border-slate-700 space-y-3 bg-stone-50/70 dark:bg-[#091730] p-3.5 sm:p-4 rounded-2xl'
          : 'pt-4 border-t border-[#E5DEC9] dark:border-[#C59B27]/25 space-y-3.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B1D3A] dark:text-[#E6C567]">
          <MessageSquare className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567]" />
          <span>
            {language === 'ar'
              ? `التعليقات والردود (${visibleComments.length})`
              : `Comments & Replies (${visibleComments.length})`}
          </span>
        </div>
      </div>

      {statusMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-stone-500 dark:text-slate-400 py-2">
          {language === 'ar' ? 'جاري تحميل التعليقات...' : 'Loading comments...'}
        </p>
      ) : topLevel.length === 0 ? (
        <p className="text-xs text-stone-500 dark:text-slate-400 py-1">
          {language === 'ar'
            ? 'لا توجد تعليقات بعد. شارك رأيك أو سؤالك هنا.'
            : 'No comments yet. Be the first to join the discussion.'}
        </p>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pe-1">
          {topLevel.map((root) => (
            <div key={root.id} className="space-y-2">
              {renderCommentCard(root, false)}
              {(repliesByParent.get(root.id) || []).map((rep) => renderCommentCard(rep, true))}
            </div>
          ))}
        </div>
      )}

      {/* Inline Report Mini-Form */}
      {reportingComment && (
        <form
          onSubmit={handleReportSubmit}
          className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 space-y-2 text-xs"
        >
          <div className="flex items-center justify-between font-bold text-rose-800 dark:text-rose-200">
            <span>
              {language === 'ar'
                ? `إبلاغ عن تعليق ${reportingComment.authorName}`
                : `Report comment by ${reportingComment.authorName}`}
            </span>
            <button type="button" onClick={() => setReportingComment(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value as typeof reportReason)}
              className="px-2.5 py-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-[#0B1C38] text-xs"
            >
              <option value="spam">{language === 'ar' ? 'سبام / إعلان مزعج' : 'Spam'}</option>
              <option value="harassment">{language === 'ar' ? 'إساءة أو مضايقة' : 'Harassment'}</option>
              <option value="privacy_doxxing">
                {language === 'ar' ? 'نشر بيانات اتصال خاصة' : 'Private contact info'}
              </option>
              <option value="misinformation">{language === 'ar' ? 'معلومات مضللة' : 'Misinformation'}</option>
              <option value="other">{language === 'ar' ? 'أخرى' : 'Other'}</option>
            </select>
            <input
              type="text"
              maxLength={200}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder={language === 'ar' ? 'سبب مختصر (اختياري)' : 'Optional note'}
              className="px-2.5 py-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-[#0B1C38] text-xs"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#C8102E] text-white font-bold text-xs"
          >
            {language === 'ar' ? 'إرسال البلاغ للإدارة' : 'Submit Report'}
          </button>
        </form>
      )}

      {/* Composer */}
      {user ? (
        profile?.isSuspended ? (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {language === 'ar'
              ? 'التعليق غير متاح لهذا الحساب بسبب تقييد إداري.'
              : 'Commenting is restricted on this account.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2">
            {replyTarget && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#FDF2F4] dark:bg-[#10264C] border border-[#C8102E]/25 dark:border-[#C59B27]/35 text-xs">
                <span className="font-bold text-[#C8102E] dark:text-[#E6C567]">
                  {language === 'ar'
                    ? `جاري الرد على ${replyTarget.authorName}`
                    : `Replying to ${replyTarget.authorName}`}
                </span>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="text-stone-500 hover:text-stone-900 dark:hover:text-white"
                  aria-label="Cancel reply"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={800}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  replyTarget
                    ? language === 'ar'
                      ? `اكتب ردك على ${replyTarget.authorName}...`
                      : `Write a reply to ${replyTarget.authorName}...`
                    : language === 'ar'
                      ? 'أضف تعليقك هنا (فوري)...'
                      : 'Write a live comment...'
                }
                className="flex-1 px-3.5 py-2 min-h-[40px] rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#061124] text-xs sm:text-sm text-[#0B1D3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
              />
              <button
                type="submit"
                disabled={submitting || !inputText.trim()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0B1D3A] dark:bg-[#C8102E] hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'إرسال' : 'Post'}</span>
              </button>
            </div>
          </form>
        )
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F4EFE4] dark:bg-[#061124] border border-[#E5DEC9] dark:border-[#C59B27]/25 text-xs">
          <span className="text-[#3D4B63] dark:text-slate-300">
            {language === 'ar'
              ? 'سجّل الدخول للمشاركة بالتعليقات والردود الفورية.'
              : 'Sign in to post comments and replies in real time.'}
          </span>
          <button
            type="button"
            onClick={() => (onOpenAuthModal ? onOpenAuthModal() : signInWithGoogle())}
            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#C8102E] text-white font-bold"
          >
            {language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
          </button>
        </div>
      )}
    </div>
  );
};
