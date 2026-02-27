import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Profile, UserRole } from '../types/auth';
import { supabase, hasSupabase } from '../lib/supabase';

interface AuthContextType {
  session: { user: { id: string; email: string } } | null;
  user: { id: string; email: string } | null;
  profile: Profile | null;
  role: UserRole | null;
  loading: boolean;
  signIn: (email: string, password: string, role?: UserRole) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    role: UserRole,
    extra?: Partial<Profile>
  ) => Promise<{ error: Error | null; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

const STORAGE_KEY = '@campuscur_mock_session';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function dbProfileToProfile(row: any): Profile {
  return {
    id: row.id,
    email: row.email ?? '',
    full_name: row.full_name ?? null,
    role: (row.role ?? 'student') as UserRole,
    avatar_url: row.avatar_url ?? null,
    created_at: row.created_at ?? new Date().toISOString(),
    updated_at: row.updated_at ?? new Date().toISOString(),
    student_id: row.student_id ?? undefined,
    staff_id: row.staff_id ?? undefined,
    admin_id: row.admin_id ?? undefined,
    phone: row.phone ?? undefined,
    department: row.department ?? undefined,
    course: row.course ?? undefined,
    designation: row.designation ?? undefined,
    year: row.year ?? undefined,
    section: row.section ?? undefined,
    face_encoding: Array.isArray(row.face_encoding) ? row.face_encoding : row.face_encoding ?? undefined,
    office_latitude: row.office_latitude ?? undefined,
    office_longitude: row.office_longitude ?? undefined,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<{ user: { id: string; email: string } } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const user = session?.user ?? null;

  const loadProfile = async (userId: string, userEmail: string) => {
    if (!supabase) return null;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error || !data) return null;
    return dbProfileToProfile(data);
  };

  const loadSupabaseSession = async () => {
    if (!supabase || !hasSupabase) return;
    try {
      const { data: { session: s } } = await supabase.auth.getSession();
      if (s?.user) {
        const p = await loadProfile(s.user.id, s.user.email ?? '');
        setSession({ user: { id: s.user.id, email: s.user.email ?? '' } });
        setProfile(p ?? null);
      } else {
        setSession(null);
        setProfile(null);
      }
    } catch {
      setSession(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const loadMockSession = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const { session: s, profile: p } = JSON.parse(stored);
        setSession(s);
        setProfile(p);
      } else {
        setSession(null);
        setProfile(null);
      }
    } catch {
      setSession(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const loadSession = async () => {
    if (hasSupabase) await loadSupabaseSession();
    else await loadMockSession();
  };

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => {
    if (!supabase || !hasSupabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, s) => {
      if (event === 'SIGNED_OUT') {
        setSession(null);
        setProfile(null);
      } else if (s?.user) {
        const p = await loadProfile(s.user.id, s.user.email ?? '');
        setSession({ user: { id: s.user.id, email: s.user.email ?? '' } });
        setProfile(p ?? null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const saveMockSession = async (s: typeof session, p: Profile | null) => {
    if (s && p) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ session: s, profile: p }));
    } else {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
  };

  const signIn = async (
    email: string,
    password: string,
    role: UserRole = 'student',
    extra?: Partial<Profile>
  ): Promise<{ error: Error | null }> => {
    if (hasSupabase && supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { error };
        if (data.user) {
          const p = await loadProfile(data.user.id, data.user.email ?? '');
          setSession({ user: { id: data.user.id, email: data.user.email ?? '' } });
          setProfile(p ?? null);
        }
        return { error: null };
      } catch (e: any) {
        return { error: e ?? new Error('Sign in failed') };
      }
    }
    const userId = `mock-${Date.now()}`;
    const s = { user: { id: userId, email } };
    const p: Profile = {
      id: userId,
      email,
      full_name: extra?.full_name ?? email.split('@')[0],
      role,
      avatar_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...extra,
    };
    setSession(s);
    setProfile(p);
    await saveMockSession(s, p);
    return { error: null };
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    role: UserRole,
    extra?: Partial<Profile>
  ): Promise<{ error: Error | null }> => {
    if (hasSupabase && supabase) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              role,
              student_id: extra?.student_id,
              staff_id: extra?.staff_id,
              department: extra?.department,
              course: extra?.course,
              designation: extra?.designation,
              phone: extra?.phone,
              year: extra?.year,
              section: extra?.section,
              face_encoding: extra?.face_encoding ?? null,
            },
          },
        });
        if (error) return { error };
        if (data.user) {
          const profileData: Record<string, any> = {
            full_name: fullName,
            student_id: extra?.student_id,
            staff_id: extra?.staff_id,
            department: extra?.department,
            course: extra?.course,
            designation: extra?.designation,
            phone: extra?.phone,
            year: extra?.year,
            section: extra?.section,
            face_encoding: extra?.face_encoding ?? null,
          };
          Object.keys(profileData).forEach((k) => {
            if (profileData[k] == null || profileData[k] === '') delete profileData[k];
          });
          // Include face_encoding even if other extended fields are empty
          if (extra?.face_encoding && Array.isArray(extra.face_encoding)) {
            profileData.face_encoding = extra.face_encoding;
          }
          if (Object.keys(profileData).length > 0) {
            // Trigger creates profile async; retry update so face_encoding is saved
            const updateProfileRow = async () => {
              const { error } = await supabase.from('profiles').update(profileData).eq('id', data.user.id);
              return !error;
            };
            let updated = await updateProfileRow();
            if (!updated) {
              await new Promise((r) => setTimeout(r, 500));
              updated = await updateProfileRow();
            }
            if (!updated) {
              await new Promise((r) => setTimeout(r, 800));
              await updateProfileRow();
            }
          }
          if (data.session) {
            const p = await loadProfile(data.user.id, data.user.email ?? '');
            setSession({ user: { id: data.user.id, email: data.user.email ?? '' } });
            setProfile(p ?? null);
            return { error: null };
          }
          // No session = email confirmation required (Supabase)
          return { error: null, needsEmailConfirmation: true };
        }
        return { error: null };
      } catch (e: any) {
        return { error: e ?? new Error('Sign up failed') };
      }
    }
    return signIn(email, password, role, { full_name: fullName, ...extra });
  };

  const signOut = async () => {
    if (hasSupabase && supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
  };

  const refreshProfile = async () => {
    if (user && hasSupabase && supabase) {
      const p = await loadProfile(user.id, user.email);
      if (p) setProfile(p);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!profile) return;
    const updated = { ...profile, ...updates, updated_at: new Date().toISOString() };
    setProfile(updated);
    if (hasSupabase && supabase && user) {
      const db: Record<string, any> = {
        full_name: updated.full_name,
        avatar_url: updated.avatar_url,
        student_id: updated.student_id ?? null,
        staff_id: updated.staff_id ?? null,
        admin_id: updated.admin_id ?? null,
        phone: updated.phone ?? null,
        department: updated.department ?? null,
        course: updated.course ?? null,
        designation: updated.designation ?? null,
        year: updated.year ?? null,
        section: updated.section ?? null,
        face_encoding: updated.face_encoding ?? null,
        office_latitude: updated.office_latitude ?? null,
        office_longitude: updated.office_longitude ?? null,
      };
      await supabase.from('profiles').update(db).eq('id', user.id);
    } else {
      await saveMockSession(session, updated);
    }
  };

  const value: AuthContextType = {
    session,
    user,
    profile,
    role: profile?.role ?? null,
    loading,
    signIn,
    signUp,
    signOut,
    refreshProfile,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
