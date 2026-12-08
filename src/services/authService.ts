import { Platform } from 'react-native';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Session, User } from '@supabase/supabase-js';
import { getActiveSupabaseClient } from './supabaseClient';

WebBrowser.maybeCompleteAuthSession();

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
}

export function extractUserSummary(user: User | null): AuthUserSummary | null {
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? '',
    fullName:
      meta.full_name ||
      meta.name ||
      (user.email ? user.email.split('@')[0] : 'Student'),
    avatarUrl: meta.avatar_url || meta.picture,
  };
}

export function getGoogleRedirectUri(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.location.origin;
  }
  return makeRedirectUri({
    scheme: 'opportunityhub',
    path: 'auth/callback',
  });
}

function parseParamsFromUrl(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const queryPart = url.split('?')[1]?.split('#')[0];
  const hashPart = url.split('#')[1];

  for (const part of [queryPart, hashPart]) {
    if (!part) continue;
    for (const pair of part.split('&')) {
      const eq = pair.indexOf('=');
      if (eq === -1) continue;
      const key = decodeURIComponent(pair.slice(0, eq));
      const val = decodeURIComponent(pair.slice(eq + 1));
      params[key] = val;
    }
  }
  return params;
}

/**
 * Signs in with Google via Supabase OAuth.
 * Works on Expo Go (iOS & Android via WebBrowser) and Web (Vercel redirect).
 */
export async function signInWithGoogle(): Promise<{
  session: Session | null;
  error?: string;
}> {
  const supabase = await getActiveSupabaseClient();
  if (!supabase) {
    return {
      session: null,
      error: 'Supabase is not configured. Check your .env credentials.',
    };
  }

  const redirectTo = getGoogleRedirectUri();

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) return { session: null, error: error.message };
    return { session: null };
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error || !data?.url) {
    return {
      session: null,
      error: error?.message || 'Could not start Google Sign-In.',
    };
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success' || !result.url) {
    return {
      session: null,
      error:
        result.type === 'cancel' || result.type === 'dismiss'
          ? 'Google sign-in was cancelled.'
          : 'Google sign-in did not complete.',
    };
  }

  const params = parseParamsFromUrl(result.url);

  if (params.error_description || params.error) {
    return {
      session: null,
      error: params.error_description || params.error,
    };
  }

  if (params.code) {
    const exchanged = await supabase.auth.exchangeCodeForSession(params.code);
    if (exchanged.error) {
      return { session: null, error: exchanged.error.message };
    }
    return { session: exchanged.data.session };
  }

  if (params.access_token && params.refresh_token) {
    const setRes = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (setRes.error) {
      return { session: null, error: setRes.error.message };
    }
    return { session: setRes.data.session };
  }

  return {
    session: null,
    error: `No session returned. Ensure "${redirectTo}" is added to Supabase Redirect URLs.`,
  };
}

export async function signOutUser(): Promise<void> {
  const supabase = await getActiveSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
}
