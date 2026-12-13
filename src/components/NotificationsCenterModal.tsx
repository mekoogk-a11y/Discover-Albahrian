import React from 'react';
import {
  Bell,
  X,
  CheckCheck,
  Trash2,
  Heart,
  MessageCircle,
  MessageSquareText,
  UserPlus,
  Mail,
  Inbox,
  ShieldAlert,
  LogIn
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { firestoreService, extractTimestampMs } from '../services/firestoreService';
import type { NotificationType, UserNotification } from '../types';

interface NotificationsCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: UserNotification[];
  onOpenAuthModal: () => void;
  onNavigateTarget?: (section?: string, targetId?: string) => void;
}

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'admin_reply':
      return <Inbox className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567]" />;
    case 'live_chat':
      return <MessageSquareText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case 'like':
      return <Heart className="w-4 h-4 text-[#C8102E]" />;
    case 'follow':
      return <UserPlus className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
    case 'message':
      return <Mail className="w-4 h-4 text-[#0B1D3A] dark:text-[#E6C567]" />;
    case 'application':
    case 'inquiry':
      return <ShieldAlert className="w-4 h-4 text-amber-600" />;
    case 'comment':
    case 'reply':
      return <MessageCircle className="w-4 h-4 text-[#C8102E] dark:text-[#E6C567]" />;
    case 'system':
    default:
      return <Bell className="w-4 h-4 text-[#C59B27]" />;
  }
}

export const NotificationsCenterModal: React.FC<NotificationsCenterModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onOpenAuthModal,
  onNavigateTarget
}) => {
  const { language, t } = useLanguage();
  const { user } = useAuth();

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061124]/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FAF7F0] dark:bg-[#0B1C38] rounded-3xl shadow-2xl border border-[#C59B27]/45 overflow-hidden flex flex-col max-h-[88dvh]"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#0B1D3A] text-white border-b border-[#C59B27]/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#C8102E] text-white flex items-center justify-center border border-[#E6C567]/50 shrink-0">
              <Bell className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base truncate">
                {language === 'ar' ? 'مركز الإشعارات الفورية' : 'Real-Time Notifications Center'}
              </h3>
              <p className="text-xs text-[#E6C567] tabular-nums">
                {unreadCount > 0
                  ? language === 'ar'
                    ? `${unreadCount} إشعارات غير مقروءة`
                    : `${unreadCount} unread notifications`
                  : language === 'ar'
                    ? 'جميع الإشعارات مقروءة'
                    : 'All caught up'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {user && unreadCount > 0 && (
              <button
                type="button"
                onClick={() => firestoreService.markAllNotificationsRead(notifications)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#E6C567]" />
                <span className="hidden sm:inline">
                  {language === 'ar' ? 'قراءة الكل' : 'Mark all'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-full text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-2.5">
          {!user ? (
            <div className="py-10 text-center space-y-3">
              <Bell className="w-10 h-10 mx-auto text-[#C59B27] opacity-75" />
              <h4 className="font-bold text-sm text-[#0B1D3A] dark:text-white">
                {language === 'ar'
                  ? 'سجّل الدخول لتلقي الإشعارات الفورية'
                  : 'Sign in to receive real-time alerts'}
              </h4>
              <p className="text-xs text-[#5A677D] dark:text-slate-300 max-w-xs mx-auto leading-relaxed">
                {language === 'ar'
                  ? 'تظهر هنا الردود على رسائلك وتحديثات المحادثة المباشرة والتعليقات والمتابعون الجدد.'
                  : 'Get instant alerts for admin replies, live chat updates, comment replies, and new followers.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuthModal();
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C8102E] text-white text-xs font-bold"
              >
                <LogIn className="w-4 h-4" />
                <span>{language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}</span>
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Bell className="w-9 h-9 mx-auto text-stone-400 opacity-60" />
              <p className="text-sm font-bold text-[#0B1D3A] dark:text-white">
                {language === 'ar' ? 'لا توجد إشعارات حتى الآن' : 'No notifications yet'}
              </p>
              <p className="text-xs text-[#5A677D] dark:text-slate-400">
                {language === 'ar'
                  ? 'عند وصول رد من الإدارة أو تفاعل جديد على منشوراتك سيصل هنا فوراً.'
                  : 'Admin replies, live chat messages, and community interactions appear here live.'}
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-2xl border transition-colors flex items-start justify-between gap-3 ${
                  n.isRead
                    ? 'bg-white/75 dark:bg-[#061124]/60 border-[#E5DEC9] dark:border-slate-800'
                    : 'bg-[#FDF2F4] dark:bg-[#13294B] border-[#C8102E]/35 dark:border-[#C59B27]/50'
                }`}
              >
                <button
                  type="button"
                  onClick={async () => {
                    if (!n.isRead) {
                      await firestoreService.markNotificationRead(n.id);
                    }
                    if (onNavigateTarget) {
                      onNavigateTarget(n.targetSection, n.targetId);
                      onClose();
                    }
                  }}
                  className="flex-1 flex items-start gap-3 text-start min-w-0"
                >
                  <div className="w-8 h-8 rounded-xl bg-white dark:bg-[#0B1C38] border border-[#E5DEC9] dark:border-[#C59B27]/25 flex items-center justify-center shrink-0 mt-0.5">
                    {getNotificationIcon(n.type)}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs sm:text-sm font-bold text-[#0B1D3A] dark:text-white leading-snug">
                      {language === 'ar' ? n.titleAr : n.titleEn}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-slate-400">
                      {extractTimestampMs(n.createdAt)
                        ? new Date(extractTimestampMs(n.createdAt)).toLocaleString(
                            language === 'ar' ? 'ar-BH' : 'en-US',
                            { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                          )
                        : language === 'ar'
                          ? 'الآن'
                          : 'Just now'}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#C8102E]" />}
                  <button
                    type="button"
                    onClick={() => firestoreService.deleteNotification(n.id)}
                    aria-label={language === 'ar' ? 'حذف الإشعار' : 'Delete notification'}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
