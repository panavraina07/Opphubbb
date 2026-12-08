import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SEED_OPPORTUNITIES } from '../data/seedOpportunities';
import { BackendHealthResult, SupabaseConfig } from '../types/opportunity';

const SUPABASE_CONFIG_KEY = '@opphub_supabase_config';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

function getEnvConfig(): SupabaseConfig {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const anonKey =
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.EXPO_PUBLIC_SUPABASE_KEY?.trim() ||
    '';
  return { url, anonKey };
}

export async function getSupabaseConfig(): Promise<SupabaseConfig> {
  try {
    const raw = await AsyncStorage.getItem(SUPABASE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      if (parsed.url?.trim() && parsed.anonKey?.trim()) {
        return {
          url: parsed.url.trim().replace(/\/+$/, ''),
          anonKey: parsed.anonKey.trim(),
        };
      }
    }
  } catch {
    // Fall back to .env config
  }
  return getEnvConfig();
}

export async function saveSupabaseConfig(
  config: SupabaseConfig
): Promise<SupabaseConfig> {
  const cleaned: SupabaseConfig = {
    url: config.url.trim().replace(/\/+$/, ''),
    anonKey: config.anonKey.trim(),
  };

  if (!cleaned.url || !cleaned.anonKey) {
    await AsyncStorage.removeItem(SUPABASE_CONFIG_KEY);
    cachedClient = null;
    cachedSignature = '';
    return getEnvConfig();
  }

  await AsyncStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(cleaned));
  cachedClient = null;
  cachedSignature = '';
  return cleaned;
}

export function buildSupabaseClient(config: SupabaseConfig): SupabaseClient | null {
  if (!config.url || !config.anonKey) return null;
  const sig = `${config.url}::${config.anonKey}`;
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }

  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
    },
  });
  cachedSignature = sig;
  return cachedClient;
}

export async function getActiveSupabaseClient(): Promise<SupabaseClient | null> {
  const config = await getSupabaseConfig();
  return buildSupabaseClient(config);
}

export async function testSupabaseConnection(
  config: SupabaseConfig
): Promise<BackendHealthResult> {
  const url = config.url.trim().replace(/\/+$/, '');
  const anonKey = config.anonKey.trim();

  if (!url || !anonKey) {
    return {
      ok: false,
      message: 'Enter both your Supabase Project URL and Anon Key.',
    };
  }

  try {
    const client = buildSupabaseClient({ url, anonKey });
    if (!client) {
      return { ok: false, message: 'Invalid Supabase configuration.' };
    }

    const { count, error } = await client
      .from('opportunities')
      .select('id', { count: 'exact' })
      .limit(1);

    if (error) {
      return {
        ok: false,
        message: `Supabase error: ${error.message || error.code || 'Unauthorized'}`,
      };
    }

    return {
      ok: true,
      totalOpportunities: count ?? 0,
      message: `Connected to Supabase! Found ${count ?? 0} opportunities.`,
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message ?? 'Could not connect to Supabase.',
    };
  }
}

export async function seedSupabaseOpportunities(): Promise<{
  ok: boolean;
  inserted: number;
  message: string;
}> {
  const client = await getActiveSupabaseClient();
  if (!client) {
    return { ok: false, inserted: 0, message: 'Connect Supabase first.' };
  }

  const rows = SEED_OPPORTUNITIES.map((item) => ({
    category: item.category,
    tag: item.tag,
    title: item.title,
    organization: item.organization,
    eligibility: item.eligibility ?? '',
    amount: item.amount ?? '',
    deadline: item.deadline ?? '',
    details: item.details ?? '',
    apply_url: item.apply_url,
  }));

  const { error } = await client.from('opportunities').insert(rows);
  if (error) {
    return {
      ok: false,
      inserted: 0,
      message: `Seed failed: ${error.message}`,
    };
  }

  return {
    ok: true,
    inserted: rows.length,
    message: `Seeded ${rows.length} starter opportunities to Supabase!`,
  };
}
