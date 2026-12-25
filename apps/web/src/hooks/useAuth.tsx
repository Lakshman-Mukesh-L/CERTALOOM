import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getProfile, signOut as serviceSignOut } from '@certaloom/services';
import type { Profile } from '@certaloom/shared';
import { supabase } from '../lib/supabase';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  /** True when the session ended without the user signing out (expired or revoked). */
  sessionEnded: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionEnded, setSessionEnded] = useState(false);
  const signingOut = useRef(false);

  const loadProfile = async (userId: string) => {
    try {
      const data = await getProfile(supabase, userId);
      setProfile(data);
    } catch {
      setProfile(null);
    }
  };

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .catch(() => ({ data: { session: null } }))
      .then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        loadProfile(data.session.user.id).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        setSessionEnded(false);
        void loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
        // A sign-out we did not ask for means the refresh token expired or was revoked.
        if (event === 'SIGNED_OUT' && !signingOut.current) setSessionEnded(true);
        signingOut.current = false;
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (user) await loadProfile(user.id);
  };

  const signOut = async () => {
    signingOut.current = true;
    setSessionEnded(false);
    try {
      await serviceSignOut(supabase);
    } catch {
      // Offline: the local session (and the desktop keychain entry) is still cleared below.
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, sessionEnded, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
