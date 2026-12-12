import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { UserPublicProfile } from '../types';

const FOUNDER_ADMIN_EMAIL = 'mekoogk@gmail.com';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserPublicProfile | null;
  isAdmin: boolean;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<User | null>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateMyProfile: (updates: {
    displayName: string;
    handle: string;
    bio?: string;
    photoURL?: string;
    city?: string;
    showCity?: boolean;
    allowFollows?: boolean;
    accountVisibility?: 'public' | 'private';
    accountType?: 'personal' | 'business';
    preferredLanguage?: 'ar' | 'en';
  }) => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function sanitizeHandle(raw: string, fallbackUid: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
  if (cleaned.length >= 3) return cleaned;
  return `member_${fallbackUid.slice(0, 8).toLowerCase().replace(/[^a-z0-9]/g, '0')}`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const ensureUserProfileAndRole = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const userDocRef = doc(db, 'users', uid);
    const privateDocRef = doc(db, 'users', uid, 'private', 'info');

    try {
      const snap = await getDoc(userDocRef);
      if (snap.exists()) {
        setProfile({ uid, ...(snap.data() as Omit<UserPublicProfile, 'uid'>) });
      } else if (firebaseUser.emailVerified) {
        const displayName = (firebaseUser.displayName || 'عضو اكتشف البحرين').trim().slice(0, 60) || 'Member';
        const emailPrefix = firebaseUser.email?.split('@')[0] || 'bahrain';
        const handle = sanitizeHandle(emailPrefix, uid);
        const batch = writeBatch(db);
        const publicPayload: Record<string, unknown> = {
          uid,
          displayName: displayName.length >= 2 ? displayName : 'Member',
          handle,
          bio: '',
          city: 'Manama',
          showCity: true,
          allowFollows: true,
          isSuspended: false,
          followersCount: 0,
          followingCount: 0,
          postsCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        if (firebaseUser.photoURL && firebaseUser.photoURL.length <= 500) {
          publicPayload.photoURL = firebaseUser.photoURL;
        }
        batch.set(userDocRef, publicPayload);
        batch.set(privateDocRef, {
          uid,
          email: (firebaseUser.email || '').slice(0, 160),
          preferredLanguage: document.documentElement.lang === 'en' ? 'en' : 'ar',
          updatedAt: serverTimestamp()
        });
        await batch.commit();
        const createdSnap = await getDoc(userDocRef);
        if (createdSnap.exists()) {
          setProfile({ uid, ...(createdSnap.data() as Omit<UserPublicProfile, 'uid'>) });
        }
      }

      // Check Admin privileges
      if (firebaseUser.email === FOUNDER_ADMIN_EMAIL && firebaseUser.emailVerified) {
        const adminRef = doc(db, 'admins', uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid,
            email: firebaseUser.email,
            createdAt: serverTimestamp()
          });
        }
        setIsAdmin(true);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', uid));
          setIsAdmin(adminSnap.exists());
        } catch {
          setIsAdmin(false);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          await ensureUserProfileAndRole(currentUser);
        } catch (err) {
          console.error('Profile initialization error:', err);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [ensureUserProfileAndRole]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (snap.exists()) {
        setProfile({ uid: auth.currentUser.uid, ...(snap.data() as Omit<UserPublicProfile, 'uid'>) });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${auth.currentUser.uid}`);
    }
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('تم إغلاق نافذة تسجيل الدخول / Sign-in popup closed.');
      } else {
        setAuthError(msg);
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<User | null> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return cred.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'تسجيل الدخول بالبريد الإلكتروني غير مفعل في مشروع Firebase حالياً. استخدم الدخول بحساب Google أو فعّل Email/Password في Firebase Console.'
        );
      } else {
        setAuthError(msg);
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<User | null> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 60) });
      }
      return cred.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'إنشاء الحساب بالبريد الإلكتروني غير مفعل في مشروع Firebase حالياً. استخدم الدخول بحساب Google بنقرة واحدة أو فعّل Email/Password في Firebase Console.'
        );
      } else {
        setAuthError(msg);
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async () => {
    setAuthLoading(true);
    try {
      await signOut(auth);
      setProfile(null);
      setIsAdmin(false);
    } finally {
      setAuthLoading(false);
    }
  };

  const updateMyProfile = async (updates: {
    displayName: string;
    handle: string;
    bio?: string;
    photoURL?: string;
    city?: string;
    showCity?: boolean;
    allowFollows?: boolean;
    accountVisibility?: 'public' | 'private';
    accountType?: 'personal' | 'business';
    preferredLanguage?: 'ar' | 'en';
  }) => {
    if (!auth.currentUser) throw new Error('Not authenticated');
    const uid = auth.currentUser.uid;
    const cleanName = updates.displayName.trim().slice(0, 60);
    if (cleanName.length < 2) throw new Error('Display name must be at least 2 characters.');
    const cleanHandle = sanitizeHandle(updates.handle, uid);

    try {
      const userRef = doc(db, 'users', uid);
      const payload: Record<string, unknown> = {
        displayName: cleanName,
        handle: cleanHandle,
        bio: (updates.bio || '').trim().slice(0, 280),
        city: (updates.city || '').trim().slice(0, 60),
        showCity: updates.showCity ?? true,
        allowFollows: updates.allowFollows ?? true,
        accountVisibility: updates.accountVisibility === 'private' ? 'private' : 'public',
        accountType: updates.accountType === 'business' ? 'business' : 'personal',
        updatedAt: serverTimestamp()
      };
      if (updates.photoURL !== undefined) {
        payload.photoURL = updates.photoURL.trim().slice(0, 500);
      }
      await updateDoc(userRef, payload);

      if (updates.preferredLanguage) {
        await setDoc(
          doc(db, 'users', uid, 'private', 'info'),
          {
            uid,
            email: (auth.currentUser.email || '').slice(0, 160),
            preferredLanguage: updates.preferredLanguage,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
      }
      await refreshProfile();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const getIdToken = async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        isAdmin,
        authLoading,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        logout,
        refreshProfile,
        updateMyProfile,
        getIdToken
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
