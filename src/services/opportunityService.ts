import AsyncStorage from '@react-native-async-storage/async-storage';
import { SEED_OPPORTUNITIES } from '../data/seedOpportunities';
import {
  AlertPreferences,
  BackendHealthResult,
  DataSource,
  NewOpportunityInput,
  Opportunity,
} from '../types/opportunity';
import { getActiveSupabaseClient } from './supabaseClient';

const STORAGE_KEYS = {
  CUSTOM_OPPS: '@opphub_custom_opportunities',
  SAVED_IDS: '@opphub_saved_ids',
  ALERT_PREFS: '@opphub_alert_prefs',
  API_URL: '@opphub_api_base_url',
};

const REQUEST_TIMEOUT_MS = 4000;

export async function getApiBaseUrl(): Promise<string> {
  const saved = await AsyncStorage.getItem(STORAGE_KEYS.API_URL);
  return saved?.trim() ?? '';
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const normalized = normalizeApiUrl(url);
  if (!normalized) {
    await AsyncStorage.removeItem(STORAGE_KEYS.API_URL);
    return '';
  }
  await AsyncStorage.setItem(STORAGE_KEYS.API_URL, normalized);
  return normalized;
}

function normalizeApiUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `http://${trimmed}`;
  return withScheme.endsWith('/api') ? withScheme : `${withScheme}/api`;
}

async function fetchWithTimeout(url: string, options: RequestInit = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function testBackendConnection(
  rawUrl: string
): Promise<BackendHealthResult> {
  const apiUrl = normalizeApiUrl(rawUrl);
  if (!apiUrl) {
    return { ok: false, message: 'Enter a Flask server URL first.' };
  }

  try {
    const res = await fetchWithTimeout(`${apiUrl}/stats`);
    if (!res.ok) {
      return {
        ok: false,
        message: `Server responded with status ${res.status}`,
      };
    }
    const json = await res.json();
    if (!json?.success) {
      return { ok: false, message: 'Unexpected API response format.' };
    }
    return {
      ok: true,
      totalOpportunities: json.total_opportunities,
      totalCategories: json.total_categories,
      message: `Connected! ${json.total_opportunities} opportunities across ${json.total_categories} categories.`,
    };
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError';
    return {
      ok: false,
      message: isAbort
        ? 'Timed out. Check PC LAN IP & make sure Flask runs with host="0.0.0.0".'
        : 'Cannot reach server. Ensure phone and PC share Wi-Fi or use a tunnel.',
    };
  }
}

function mapRowToOpportunity(row: any): Opportunity {
  return {
    id: String(row.id),
    category: String(row.category).toLowerCase() as Opportunity['category'],
    tag: row.tag ?? 'General',
    title: row.title,
    organization: row.organization,
    eligibility: row.eligibility || undefined,
    amount: row.amount || undefined,
    deadline: row.deadline || undefined,
    details: row.details || undefined,
    apply_url: row.apply_url,
    created_at: row.created_at,
  };
}

export async function loadOpportunities(): Promise<{
  items: Opportunity[];
  source: DataSource;
}> {
  // 1. Try Supabase if configured
  const supabase = await getActiveSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*')
        .order('id', { ascending: false });

      if (!error && Array.isArray(data)) {
        return {
          items: data.map(mapRowToOpportunity),
          source: 'supabase',
        };
      }
    } catch {
      // Fall back to Flask or local seed data
    }
  }

  // 2. Try optional Flask backend
  const apiUrl = await getApiBaseUrl();
  if (apiUrl) {
    try {
      const res = await fetchWithTimeout(`${apiUrl}/opportunities`);
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        return {
          items: json.data.map(mapRowToOpportunity),
          source: 'remote',
        };
      }
    } catch {
      // Fall back smoothly to local dataset
    }
  }

  // 3. Offline seed + custom AsyncStorage items
  const customRaw = await AsyncStorage.getItem(STORAGE_KEYS.CUSTOM_OPPS);
  const customItems: Opportunity[] = customRaw ? JSON.parse(customRaw) : [];

  return {
    items: [...customItems, ...SEED_OPPORTUNITIES],
    source: 'local',
  };
}

export async function addOpportunity(
  input: NewOpportunityInput
): Promise<{ item: Opportunity; syncedTarget: DataSource }> {
  // 1. Try Supabase
  const supabase = await getActiveSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .insert({
          category: input.category,
          tag: input.tag,
          title: input.title,
          organization: input.organization,
          eligibility: input.eligibility ?? '',
          amount: input.amount ?? '',
          deadline: input.deadline ?? '',
          details: input.details ?? '',
          apply_url: input.apply_url,
        })
        .select()
        .single();

      if (!error && data) {
        return {
          item: mapRowToOpportunity(data),
          syncedTarget: 'supabase',
        };
      }
    } catch {
      // Fall through to Flask or local storage
    }
  }

  // 2. Try Flask API
  const apiUrl = await getApiBaseUrl();
  if (apiUrl) {
    try {
      const res = await fetchWithTimeout(`${apiUrl}/opportunities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (json?.success) {
        return {
          item: {
            ...input,
            id: String(json.id ?? Date.now()),
            created_at: new Date().toISOString(),
          },
          syncedTarget: 'remote',
        };
      }
    } catch {
      // Save locally if backend is offline
    }
  }

  // 3. Save locally
  const newItem: Opportunity = {
    ...input,
    id: `custom-${Date.now()}`,
    created_at: new Date().toISOString(),
    isCustom: true,
  };

  const existingRaw = await AsyncStorage.getItem(STORAGE_KEYS.CUSTOM_OPPS);
  const existing: Opportunity[] = existingRaw ? JSON.parse(existingRaw) : [];
  await AsyncStorage.setItem(
    STORAGE_KEYS.CUSTOM_OPPS,
    JSON.stringify([newItem, ...existing])
  );

  return { item: newItem, syncedTarget: 'local' };
}

export async function getSavedIds(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.SAVED_IDS);
  return raw ? JSON.parse(raw) : [];
}

export async function toggleSavedId(id: string): Promise<string[]> {
  const current = await getSavedIds();
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [id, ...current];
  await AsyncStorage.setItem(STORAGE_KEYS.SAVED_IDS, JSON.stringify(next));
  return next;
}

export async function getAlertPreferences(): Promise<AlertPreferences | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.ALERT_PREFS);
  return raw ? JSON.parse(raw) : null;
}

export async function saveAlertPreferences(
  prefs: AlertPreferences
): Promise<{ syncedTarget: DataSource }> {
  const payload: AlertPreferences = {
    ...prefs,
    updated_at: new Date().toISOString(),
  };

  await AsyncStorage.setItem(STORAGE_KEYS.ALERT_PREFS, JSON.stringify(payload));

  // 1. Try Supabase subscribers table
  const supabase = await getActiveSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase.from('subscribers').upsert(
        {
          email: prefs.email,
          fields_of_interest: prefs.fields.join(', '),
          notification_type: prefs.notification_type,
        },
        { onConflict: 'email' }
      );
      if (!error) {
        return { syncedTarget: 'supabase' };
      }
    } catch {
      // Fall back to Flask or local
    }
  }

  // 2. Try Flask API
  const apiUrl = await getApiBaseUrl();
  if (apiUrl) {
    try {
      const res = await fetchWithTimeout(`${apiUrl}/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: prefs.email,
          fields: prefs.fields.join(', '),
          notification_type: prefs.notification_type,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        return { syncedTarget: 'remote' };
      }
    } catch {
      // Local preference saved as fallback
    }
  }

  return { syncedTarget: 'local' };
}
