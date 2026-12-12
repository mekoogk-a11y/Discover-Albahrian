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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 my-auto max-h-[90vh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FDF2F4] text-[#C8102E] flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-display text-stone-900">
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
              <p className="text-xs text-stone-500">
                {isViewingOther
                  ? `@${inspectingProfile?.handle}`
                  : language === 'ar'
                    ? 'بيانات التواصل الحساسة محمية ولا تُعرض للعامة'
                    : 'Private contact data is protected and never shown publicly'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode 1: Inspecting Another Member */}
        {isViewingOther && inspectingProfile && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50 p-4 rounded-2xl border border-stone-200">
              <div className="flex items-center gap-3">
                {inspectingProfile.photoURL ? (
                  <img
                    src={inspectingProfile.photoURL}
                    alt={inspectingProfile.displayName}
                    className="w-14 h-14 rounded-2xl object-cover border border-stone-200"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#C8102E] text-white flex items-center justify-center text-xl font-bold">
                    {inspectingProfile.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-stone-900">{inspectingProfile.displayName}</h3>
                  <p className="text-xs text-stone-500">@{inspectingProfile.handle}</p>
                  {inspectingProfile.showCity !== false && inspectingProfile.city && (
                    <p className="text-xs text-stone-600 flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-[#C8102E]" />
                      <span>{inspectingProfile.city}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 text-center text-xs">
                <div>
                  <div className="font-bold text-base text-stone-900">{inspectingProfile.postsCount}</div>
                  <div className="text-stone-500">{language === 'ar' ? 'منشور' : 'Posts'}</div>
                </div>
                <div>
                  <div className="font-bold text-base text-stone-900">{inspectingProfile.followersCount}</div>
                  <div className="text-stone-500">{language === 'ar' ? 'متابع' : 'Followers'}</div>
                </div>
                <div>
                  <div className="font-bold text-base text-stone-900">{inspectingProfile.followingCount}</div>
                  <div className="text-stone-500">{language === 'ar' ? 'يتابع' : 'Following'}</div>
                </div>
              </div>
            </div>

            {inspectingProfile.bio && (
              <p className="text-sm text-stone-700 leading-relaxed bg-white border border-stone-200 p-3.5 rounded-xl">
                {inspectingProfile.bio}
              </p>
            )}

            {user && (
              <div className="flex flex-wrap items-center gap-2">
                {inspectingProfile.allowFollows !== false && onToggleFollow && (
                  <button
                    onClick={() => onToggleFollow(inspectingProfile.uid)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                      isFollowingInspected
                        ? 'bg-stone-200 text-stone-900 hover:bg-stone-300'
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
                    onClick={() => onStartDirectMessage(inspectingProfile)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0B1D3A] hover:bg-[#122B54] text-white"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'رسالة خاصة' : 'Message'}</span>
                  </button>
                )}

                {onToggleBlock && (
                  <button
                    onClick={() => onToggleBlock(inspectingProfile.uid)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700"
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
                    onClick={() => onReportUser(inspectingProfile.uid)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'إبلاغ عن الحساب' : 'Report Account'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-stone-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {language === 'ar' ? 'أحدث المنشورات' : 'Recent Posts'}
              </h4>
              {inspectingPosts.length === 0 ? (
                <p className="text-xs text-stone-500">
                  {language === 'ar' ? 'لا توجد منشورات منشورة بعد.' : 'No published posts yet.'}
                </p>
              ) : (
                inspectingPosts.slice(0, 5).map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 text-xs text-stone-700">
                    <p className="line-clamp-3">{p.content}</p>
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
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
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
              className="w-full py-3 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <span>
                {language === 'ar' ? 'تسجيل الدخول / إنشاء حساب عبر Google' : 'Continue with Google'}
              </span>
            </button>

            <div className="relative flex py-2 items-center">
              <div className="grow border-t border-stone-200" />
              <span className="shrink mx-3 text-[11px] font-semibold text-stone-400">
                {language === 'ar' ? 'أو بالبريد الإلكتروني' : 'OR WITH EMAIL'}
              </span>
              <div className="grow border-t border-stone-200" />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold ${
                  authMode === 'login' ? 'bg-[#C8102E] text-white' : 'bg-stone-100 text-stone-700'
                }`}
              >
                {language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold ${
                  authMode === 'signup' ? 'bg-[#C8102E] text-white' : 'bg-stone-100 text-stone-700'
                }`}
              >
                {language === 'ar' ? 'إنشاء حساب جديد' : 'Create Account'}
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    {language === 'ar' ? 'اسم العرض' : 'Display Name'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {language === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {language === 'ar' ? 'كلمة المرور' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm transition-colors disabled:opacity-60"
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
            <div className="flex items-center justify-between bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
              <div className="flex items-center gap-3">
                {profile.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    className="w-12 h-12 rounded-xl object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-[#C8102E] text-white flex items-center justify-center font-bold text-lg">
                    {profile.displayName.slice(0, 1)}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-stone-900">{profile.displayName}</span>
                    {profile.isVerified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{language === 'ar' ? 'موثق' : 'Verified'}</span>
                      </span>
                    )}
                    {isAdmin && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        <Shield className="w-3 h-3" />
                        <span>Admin</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500">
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
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-stone-200 hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-stone-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'خروج' : 'Sign Out'}</span>
              </button>
            </div>

            {saveMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{saveMessage}</span>
              </div>
            )}
            {localError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{localError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {language === 'ar' ? 'اسم العرض' : 'Display Name'}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {language === 'ar' ? 'اسم المستخدم (أحرف إنجليزية وأرقام فقط)' : 'Handle (a-z, 0-9, _)'}
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={32}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {language === 'ar' ? 'نبذة تعريفية اختيارية (حتى 280 حرف)' : 'Optional Bio (max 280 chars)'}
              </label>
              <textarea
                rows={2}
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {language === 'ar' ? 'رابط الصورة الشخصية (اختياري)' : 'Avatar URL (Optional)'}
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  {language === 'ar' ? 'المدينة' : 'City'}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
            </div>

            {/* Privacy & Account Settings */}
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
                <Lock className="w-3.5 h-3.5 text-[#C8102E]" />
                <span>{language === 'ar' ? 'الخصوصية ونوع الحساب' : 'Privacy & Account Type'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center justify-between text-xs text-stone-700 bg-white px-2.5 py-2 rounded-xl border border-stone-200">
                  <span>{language === 'ar' ? 'ظهور الملف' : 'Profile Visibility'}</span>
                  <select
                    value={accountVisibility}
                    onChange={(e) => setAccountVisibility(e.target.value as 'public' | 'private')}
                    className="px-2 py-1 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                  >
                    <option value="public">{language === 'ar' ? 'عام' : 'Public'}</option>
                    <option value="private">{language === 'ar' ? 'خاص' : 'Private'}</option>
                  </select>
                </div>
                <div className="flex items-center justify-between text-xs text-stone-700 bg-white px-2.5 py-2 rounded-xl border border-stone-200">
                  <span>{language === 'ar' ? 'نوع الحساب' : 'Account Type'}</span>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as 'personal' | 'business')}
                    className="px-2 py-1 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                  >
                    <option value="personal">{language === 'ar' ? 'شخصي' : 'Personal'}</option>
                    <option value="business">{language === 'ar' ? 'تجاري / أعمال' : 'Business'}</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center justify-between text-xs text-stone-700 cursor-pointer">
                <span>{language === 'ar' ? 'إظهار المدينة في الملف العام' : 'Show city on public profile'}</span>
                <input
                  type="checkbox"
                  checked={showCity}
                  onChange={(e) => setShowCity(e.target.checked)}
                  className="rounded text-[#C8102E]"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-stone-700 cursor-pointer">
                <span>{language === 'ar' ? 'السماح للأعضاء بمتابعتي' : 'Allow members to follow me'}</span>
                <input
                  type="checkbox"
                  checked={allowFollows}
                  onChange={(e) => setAllowFollows(e.target.checked)}
                  className="rounded text-[#C8102E]"
                />
              </label>
              <div className="flex items-center justify-between text-xs text-stone-700">
                <span>{language === 'ar' ? 'لغة التفضيل المحفوظة' : 'Preferred Language'}</span>
                <select
                  value={prefLang}
                  onChange={(e) => setPrefLang(e.target.value as 'ar' | 'en')}
                  className="px-2 py-1 rounded-lg border border-stone-200 bg-white text-xs"
                >
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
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
