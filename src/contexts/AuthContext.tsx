
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';

import {
  addDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';

import { auth, googleProvider, db } from '../config/firebase';
import { authorizedUsers } from '../data/au.ts';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';

import { session, sha256Hex } from '../utils/helpers';

interface User {
  email: string;
  displayName?: string;
  photoURL?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isSecondFactorVerified: boolean;
  login: (user: User) => void;
  logout: () => void;
  verifySecondFactor: (password: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSecondFactorVerified, setIsSecondFactorVerified] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? '',
          photoURL: firebaseUser.photoURL ?? '',
        });
      } else {
        setUser(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const firebaseUser = result.user;

    const userData = {
      email: firebaseUser.email ?? '',
      displayName: firebaseUser.displayName ?? '',
      photoURL: firebaseUser.photoURL ?? '',
    };

    setUser(userData);
    session.set('user', userData);
    session.set('secondFactor', false);
    setIsSecondFactorVerified(false);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setIsSecondFactorVerified(false);
    session.remove('secondFactor');
  }, []);

  const verifySecondFactor = useCallback(async (password: string): Promise<boolean> => {
    const firebaseUser = auth.currentUser;

    if (!user?.email || !firebaseUser?.uid) {
      setIsSecondFactorVerified(false);
      session.set('secondFactor', false);
      return false;
    }

    const currentEmail = user.email.trim().toLowerCase();
    const hash = await sha256Hex(password);

    // Buscar la cuenta autorizada que corresponde al Google conectado.
    const ownEntry = Object.entries(authorizedUsers).find(
      ([email]) => email.trim().toLowerCase() === currentEmail
    );

    // Buscar a quién pertenece la contraseña ingresada.
    const matchedEntry = Object.entries(authorizedUsers).find(
  ([, entry]) => entry.passwordHash === hash
);

const credentialOwnerEmail = matchedEntry
  ? matchedEntry[0].trim().toLowerCase()
  : null;

    let outcome:
      | 'success'
      | 'wrong_password'
      | 'other_user_password'
      | 'unauthorized';

    if (!ownEntry || !ownEntry[1].active) {
      outcome = matchedEntry ? 'other_user_password' : 'unauthorized';
    } else if (!matchedEntry) {
      outcome = 'wrong_password';
    } else if (
      matchedEntry[0].trim().toLowerCase() === currentEmail
    ) {
      outcome = 'success';
    } else {
      outcome = 'other_user_password';
    }

    // Registrar el intento. Nunca guardar la contraseña ni su hash.
    try {
      await addDoc(collection(db, 'loginAttempts'), {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? user.email,
        credentialOwnerEmail,
        outcome,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('No se pudo registrar el intento de acceso:', error);
    }

    if (outcome === 'success') {
      setIsSecondFactorVerified(true);
      session.set('secondFactor', true);
      return true;
    }

    setIsSecondFactorVerified(false);
    session.set('secondFactor', false);
    return false;
  }, [user]);

  const value: AuthContextType = {
    user,
    loading,
    isAuthenticated: !!user && isSecondFactorVerified,
    isSecondFactorVerified,
    login,
    logout,
    verifySecondFactor,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
