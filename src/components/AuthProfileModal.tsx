import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  LogOut,
  Shield,
  Lock,
  Save,
  UserPlus,
  UserCheck,
  Ban,
  Flag,
  MapPin,
  AlertCircle,
  CheckCircle2,
  MessageCircle
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { CommunityPost, UserPublicProfile } from '../types';

interface AuthProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  inspectingProfile?: UserPublicProfile | null;
  inspectingPosts?: CommunityPost[];
  isFollowingInspected?: boolean;
  isBlockedInspected?: boolean;
  onToggleFollow?: (uid: string) => Promise<void>;
  onToggleBlock?: (uid: string) => Promise<void>;
  onReportUser?: (uid: string) => void;
  onStartDirectMessage?: (profile: UserPublicProfile) => void;
}

export const AuthProfileModal: React.FC<AuthProfileModalProps> = ({
  isOpen,
  onClose,
  inspectingProfile,
  inspectingPosts = [],
  isFollowingInspected = false,
  isBlockedInspected = false,
  onToggleFollow,
  onToggleBlock,
  onReportUser,
  onStartDirectMessage
}) => {
  const { language, setLanguage } = useLanguage();
  const {
    user,
    profile,
    isAdmin,
    authLoading,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    logout,
    updateMyProfile
  } = useAuth();

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupName, setSignupName] = useState('');

  // Editable Profile State
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [city, setCity] = useState('');
  const [showCity, setShowCity] = useState(true);
  const [allowFollows, setAllowFollows] = useState(true);
  const [accountVisibility, setAccountVisibility] = useState<'public' | 'private'>('public');
  const [accountType, setAccountType] = useState<'personal' | 'business'>('personal');
  const [prefLang, setPrefLang] = useState<'ar' | 'en'>(language);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setHandle(profile.handle || '');
      setBio(profile.bio || '');
      setPhotoURL(profile.photoURL || '');
      setCity(profile.city || '');
      setShowCity(profile.showCity ?? true);
      setAllowFollows(profile.allowFollows ?? true);
      setAccountVisibility(profile.accountVisibility === 'private' ? 'private' : 'public');
      setAccountType(profile.accountType === 'business' ? 'business' : 'personal');
    }
  }, [profile]);

  if (!isOpen) return null;

  const isViewingOther = Boolean(inspectingProfile && inspectingProfile.uid !== user?.uid);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    if (authMode === 'signup') {
      const res = await signUpWithEmail(email, password, signupName);
      if (res) onClose();
    } else {
      const res = await signInWithEmail(email, password);
      if (res) onClose();
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setLocalError(null);
    setSaveMessage(null);
    try {
      await updateMyProfile({
        displayName,
        handle,
        bio,
        photoURL,
        city,
        showCity,
        allowFollows,
        accountVisibility,
        accountType,
        preferredLanguage: prefLang
      });
      setLanguage(prefLang);
      setSaveMessage(language === 'ar' ? 'تم حفظ الملف الشخصي بنجاح' : 'Profile saved successfully');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 dark:bg-black/80 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0B1D3A] rounded-3xl max-w-xl w-full p-5 sm:p-8 shadow-2xl border border-stone-200 dark:border-slate-700 my-auto max-h-[92dvh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FDF2F4] dark:bg-[#C8102E]/20 text-[#C8102E] dark:text-[#FF8A9D] flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold font-display text-stone-900 dark:text-white truncate">
                {isViewingOther
                  ? inspectingProfile?.displayName
                  : user
                    ? language === 'ar'
                      ? 'الملف الشخصي والخصوصية'
                      : 'Profile & Privacy Settings'
                    : language === 'ar'
                      ? 'حساب مجتمع البحرين'
                      : 'Bahrain Community Account'}
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400 truncate">
                {isViewingOther
                  ? `@${inspectingProfile?.handle}`
                  : language === 'ar'
                    ? 'بيانات التواصل الحساسة محمية ولا تُعرض للعامة'
                    : 'Private contact data is protected and never shown publicly'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-600 dark:text-slate-300 transition-colors shrink-0"
            aria-label={language === 'ar' ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode 1: Inspecting Another Member */}
        {isViewingOther && inspectingProfile && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50 dark:bg-[#091730] p-4 rounded-2xl border border-stone-200 dark:border-slate-700">
              <div className="flex items-center gap-3 min-w-0">
                {inspectingProfile.photoURL ? (
                  <img
                    src={inspectingProfile.photoURL}
                    alt={inspectingProfile.displayName}
                    className="w-14 h-14 rounded-2xl object-cover border border-stone-200 dark:border-slate-700 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#C8102E] text-white flex items-center justify-center text-xl font-bold shrink-0">
                    {inspectingProfile.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-bold text-stone-900 dark:text-white truncate">{inspectingProfile.displayName}</h3>
                  <p className="text-xs text-stone-500 dark:text-slate-400 truncate">@{inspectingProfile.handle}</p>
                  {inspectingProfile.showCity !== false && inspectingProfile.city && (
                    <p className="text-xs text-stone-600 dark:text-slate-300 flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-[#C8102E] dark:text-[#FF8A9D] shrink-0" />
                      <span>{inspectingProfile.city}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 text-center text-xs">
                <div>
                  <div className="font-bold text-base text-stone-900 dark:text-white tabular-nums">{inspectingProfile.postsCount}</div>
                  <div className="text-stone-500 dark:text-slate-400">{language === 'ar' ? 'منشور' : 'Posts'}</div>
                </div>
                <div>
                  <div className="font-bold text-base text-stone-900 dark:text-white tabular-nums">{inspectingProfile.followersCount}</div>
                  <div className="text-stone-500 dark:text-slate-400">{language === 'ar' ? 'متابع' : 'Followers'}</div>
                </div>
                <div>
                  <div className="font-bold text-base text-stone-900 dark:text-white tabular-nums">{inspectingProfile.followingCount}</div>
                  <div className="text-stone-500 dark:text-slate-400">{language === 'ar' ? 'يتابع' : 'Following'}</div>
                </div>
              </div>
            </div>

            {inspectingProfile.bio && (
              <p className="text-sm text-stone-700 dark:text-slate-200 leading-relaxed bg-white dark:bg-[#091730] border border-stone-200 dark:border-slate-700 p-3.5 rounded-xl">
                {inspectingProfile.bio}
              </p>
            )}

            {user && (
              <div className="flex flex-wrap items-center gap-2">
                {inspectingProfile.allowFollows !== false && onToggleFollow && (
                  <button
                    type="button"
                    onClick={() => onToggleFollow(inspectingProfile.uid)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                      isFollowingInspected
                        ? 'bg-stone-200 dark:bg-slate-700 text-stone-900 dark:text-white hover:bg-stone-300 dark:hover:bg-slate-600'
                        : 'bg-[#C8102E] text-white hover:bg-[#A50D25]'
                    }`}
                  >
                    {isFollowingInspected ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                    <span>
                      {isFollowingInspected
                        ? language === 'ar'
                          ? 'إلغاء المتابعة'
                          : 'Following'
                        : language === 'ar'
                          ? 'متابعة العضو'
                          : 'Follow'}
                    </span>
                  </button>
                )}

                {onStartDirectMessage && (
                  <button
                    type="button"
                    onClick={() => onStartDirectMessage(inspectingProfile)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0B1D3A] dark:bg-[#10264C] hover:bg-[#122B54] dark:hover:bg-[#163466] text-white border border-transparent dark:border-slate-600 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'رسالة خاصة' : 'Message'}</span>
                  </button>
                )}

                {onToggleBlock && (
                  <button
                    type="button"
                    onClick={() => onToggleBlock(inspectingProfile.uid)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 transition-colors"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>
                      {isBlockedInspected
                        ? language === 'ar'
                          ? 'إلغاء الحظر'
                          : 'Unblock'
                        : language === 'ar'
                          ? 'حظر العضو'
                          : 'Block User'}
                    </span>
                  </button>
                )}

                {onReportUser && (
                  <button
                    type="button"
                    onClick={() => onReportUser(inspectingProfile.uid)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 transition-colors"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'إبلاغ عن الحساب' : 'Report Account'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-stone-100 dark:border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                {language === 'ar' ? 'أحدث المنشورات' : 'Recent Posts'}
              </h4>
              {inspectingPosts.length === 0 ? (
                <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                  {language === 'ar' ? 'لا توجد منشورات منشورة بعد.' : 'No published posts yet.'}
                </p>
              ) : (
                inspectingPosts.slice(0, 5).map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-stone-50 dark:bg-[#091730] border border-stone-200/80 dark:border-slate-700 text-xs sm:text-sm text-stone-700 dark:text-slate-200">
                    <p className="line-clamp-3 leading-relaxed">{p.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Mode 2: Not Logged In -> Sign In / Sign Up */}
        {!isViewingOther && !user && (
          <div className="space-y-4">
            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={async () => {
                const res = await signInWithGoogle();
                if (res) onClose();
              }}
              disabled={authLoading}
              className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-stone-900 dark:bg-[#10264C] hover:bg-stone-800 dark:hover:bg-[#163466] border border-transparent dark:border-slate-600 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <span>
                {language === 'ar' ? 'تسجيل الدخول / إنشاء حساب عبر Google' : 'Continue with Google'}
              </span>
            </button>

            <div className="relative flex py-2 items-center">
              <div className="grow border-t border-stone-200 dark:border-slate-700" />
              <span className="shrink mx-3 text-xs font-semibold text-stone-500 dark:text-slate-400">
                {language === 'ar' ? 'أو بالبريد الإلكتروني' : 'OR WITH EMAIL'}
              </span>
              <div className="grow border-t border-stone-200 dark:border-slate-700" />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 min-h-[40px] py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                  authMode === 'login' ? 'bg-[#C8102E] text-white' : 'bg-stone-100 dark:bg-[#091730] text-stone-700 dark:text-slate-300'
                }`}
              >
                {language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`flex-1 min-h-[40px] py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                  authMode === 'signup' ? 'bg-[#C8102E] text-white' : 'bg-stone-100 dark:bg-[#091730] text-stone-700 dark:text-slate-300'
                }`}
              >
                {language === 'ar' ? 'إنشاء حساب جديد' : 'Create Account'}
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 mb-1">
                    {language === 'ar' ? 'اسم العرض' : 'Display Name'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 mb-1">
                  {language === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-stone-700 dark:text-slate-200 mb-1">
                  {language === 'ar' ? 'كلمة المرور' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm transition-colors disabled:opacity-60"
              >
                {authMode === 'signup'
                  ? language === 'ar'
                    ? 'تسجيل الحساب'
                    : 'Create Account'
                  : language === 'ar'
                    ? 'دخول'
                    : 'Sign In'}
              </button>
            </form>
          </div>
        )}

        {/* Mode 3: Logged In Self Profile & Privacy */}
        {!isViewingOther && user && profile && (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 dark:bg-[#091730] p-3.5 rounded-2xl border border-stone-200 dark:border-slate-700">
              <div className="flex items-center gap-3 min-w-0">
                {profile.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-[#C8102E] text-white flex items-center justify-center font-bold text-lg shrink-0">
                    {profile.displayName.slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-stone-900 dark:text-white truncate">{profile.displayName}</span>
                    {profile.isVerified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200 text-xs font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{language === 'ar' ? 'موثق' : 'Verified'}</span>
                      </span>
                    )}
                    {isAdmin && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
                        <Shield className="w-3 h-3" />
                        <span>Admin</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    @{profile.handle} · {profile.followersCount}{' '}
                    {language === 'ar' ? 'متابع' : 'followers'} · {profile.postsCount}{' '}
                    {language === 'ar' ? 'منشور' : 'posts'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  onClose();
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0B1D3A] border border-stone-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-700 dark:hover:text-rose-300 text-xs font-semibold text-stone-700 dark:text-slate-200 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'خروج' : 'Sign Out'}</span>
              </button>
            </div>

            {saveMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{saveMessage}</span>
              </div>
            )}
            {localError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{localError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-200 mb-1">
                  {language === 'ar' ? 'اسم العرض' : 'Display Name'}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-200 mb-1">
                  {language === 'ar' ? 'اسم المستخدم (أحرف إنجليزية وأرقام فقط)' : 'Handle (a-z, 0-9, _)'}
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={32}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-slate-200 mb-1">
                {language === 'ar' ? 'نبذة تعريفية اختيارية (حتى 280 حرف)' : 'Optional Bio (max 280 chars)'}
              </label>
              <textarea
                rows={2}
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-200 mb-1">
                  {language === 'ar' ? 'رابط الصورة الشخصية (اختياري)' : 'Avatar URL (Optional)'}
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  placeholder="https://..."
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-200 mb-1">
                  {language === 'ar' ? 'المدينة' : 'City'}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#091730] text-stone-900 dark:text-white text-sm"
                />
              </div>
            </div>

            {/* Privacy & Account Settings */}
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#091730] border border-stone-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800 dark:text-white">
                <Lock className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#FF8A9D]" />
                <span>{language === 'ar' ? 'الخصوصية ونوع الحساب' : 'Privacy & Account Type'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center justify-between text-xs text-stone-700 dark:text-slate-200 bg-white dark:bg-[#0B1D3A] px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700">
                  <span>{language === 'ar' ? 'ظهور الملف' : 'Profile Visibility'}</span>
                  <select
                    value={accountVisibility}
                    onChange={(e) => setAccountVisibility(e.target.value as 'public' | 'private')}
                    className="min-h-[34px] px-2 py-1 rounded-lg border border-stone-200 dark:border-slate-600 bg-white dark:bg-[#10264C] text-stone-900 dark:text-white text-xs font-semibold"
                  >
                    <option value="public">{language === 'ar' ? 'عام' : 'Public'}</option>
                    <option value="private">{language === 'ar' ? 'خاص' : 'Private'}</option>
                  </select>
                </div>
                <div className="flex items-center justify-between text-xs text-stone-700 dark:text-slate-200 bg-white dark:bg-[#0B1D3A] px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700">
                  <span>{language === 'ar' ? 'نوع الحساب' : 'Account Type'}</span>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as 'personal' | 'business')}
                    className="min-h-[34px] px-2 py-1 rounded-lg border border-stone-200 dark:border-slate-600 bg-white dark:bg-[#10264C] text-stone-900 dark:text-white text-xs font-semibold"
                  >
                    <option value="personal">{language === 'ar' ? 'شخصي' : 'Personal'}</option>
                    <option value="business">{language === 'ar' ? 'تجاري / أعمال' : 'Business'}</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center justify-between text-xs sm:text-sm text-stone-700 dark:text-slate-200 cursor-pointer py-1">
                <span>{language === 'ar' ? 'إظهار المدينة في الملف العام' : 'Show city on public profile'}</span>
                <input
                  type="checkbox"
                  checked={showCity}
                  onChange={(e) => setShowCity(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#C8102E]"
                />
              </label>
              <label className="flex items-center justify-between text-xs sm:text-sm text-stone-700 dark:text-slate-200 cursor-pointer py-1">
                <span>{language === 'ar' ? 'السماح للأعضاء بمتابعتي' : 'Allow members to follow me'}</span>
                <input
                  type="checkbox"
                  checked={allowFollows}
                  onChange={(e) => setAllowFollows(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#C8102E]"
                />
              </label>
              <div className="flex items-center justify-between text-xs sm:text-sm text-stone-700 dark:text-slate-200 pt-1">
                <span>{language === 'ar' ? 'لغة التفضيل المحفوظة' : 'Preferred Language'}</span>
                <select
                  value={prefLang}
                  onChange={(e) => setPrefLang(e.target.value as 'ar' | 'en')}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-stone-200 dark:border-slate-600 bg-white dark:bg-[#10264C] text-stone-900 dark:text-white text-xs font-semibold"
                >
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? '...' : language === 'ar' ? 'حفظ التغييرات' : 'Save Profile'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
