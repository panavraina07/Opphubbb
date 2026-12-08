import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AutoSyncStatus,
  CategoryKey,
  NewOpportunityInput,
  Opportunity,
} from '../types/opportunity';
import { getActiveSupabaseClient } from './supabaseClient';

const AUTO_SYNC_KEY = '@opphub_auto_sync_status';
const CUSTOM_OPPS_KEY = '@opphub_custom_opportunities';
const AUTO_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FETCH_TIMEOUT_MS = 9000;

const DEFAULT_SYNC_STATUS: AutoSyncStatus = {
  enabled: true,
  lastSyncedAt: null,
  lastAddedCount: 0,
  lastSourceSummary: 'Not synced yet',
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatReadableDate(isoOrRaw?: string): string {
  if (!isoOrRaw) return '';
  const parsed = new Date(isoOrRaw);
  if (Number.isNaN(parsed.getTime())) return isoOrRaw.trim();
  return `${parsed.getDate()} ${MONTH_NAMES[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

function stripHtml(text?: string): string {
  if (!text) return '';
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDevpostDeadline(period?: string): string {
  if (!period) return '';
  // Example: "Oct 27 - Dec 22, 2026" or "Nov 01 - Jan 15, 2027"
  const parts = period.split('-');
  const endPart = (parts[parts.length - 1] ?? '').trim();
  const yearMatch = period.match(/(\d{4})/);
  const candidate = /\d{4}/.test(endPart)
    ? endPart
    : yearMatch
    ? `${endPart}, ${yearMatch[1]}`
    : endPart;
  return formatReadableDate(candidate) || period;
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json, application/xml, text/xml, */*',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export interface ScrapedCandidate extends NewOpportunityInput {
  source: string;
}

async function scrapeUnstopCategory(
  unstopType: 'scholarships' | 'internships' | 'hackathons' | 'workshops' | 'competitions',
  category: CategoryKey,
  limit = 6
): Promise<ScrapedCandidate[]> {
  const url = `https://unstop.com/api/public/opportunity/search-result?opportunity=${unstopType}&per_page=${limit}&oppstatus=open`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) return [];
  const json = await res.json();
  const rows: any[] = json?.data?.data ?? [];

  return rows
    .filter((row) => row?.title && row?.public_url)
    .map((row) => {
      const endRaw = row?.regnRequirements?.end_regn_dt || row?.end_date;
      const deadline = formatReadableDate(endRaw);
      const eligibleFilters: string[] = (row?.filters ?? [])
        .filter((f: any) => f?.type === 'eligible' && f?.name)
        .map((f: any) => f.name);

      let amount = '';
      if (row?.jobDetail?.min_salary || row?.jobDetail?.max_salary) {
        const min = row.jobDetail.min_salary;
        const max = row.jobDetail.max_salary;
        const payIn = row.jobDetail.pay_in ? `/${row.jobDetail.pay_in}` : '';
        amount =
          min && max && min !== max
            ? `₹${Number(min).toLocaleString('en-IN')} – ₹${Number(max).toLocaleString('en-IN')}${payIn}`
            : `₹${Number(max || min).toLocaleString('en-IN')}${payIn}`;
      } else if (Array.isArray(row?.prizes) && row.prizes.length > 0) {
        const cash = row.prizes.find((p: any) => p?.cash);
        if (cash?.cash) {
          amount = `₹${Number(cash.cash).toLocaleString('en-IN')} Prize`;
        } else {
          amount = 'Certificates & Prizes';
        }
      }

      const cleanUrl = String(row.public_url).startsWith('http')
        ? String(row.public_url)
        : `https://unstop.com/${String(row.public_url).replace(/^\/+/, '')}`;

      const tag =
        row?.tags?.[0]?.name ||
        row?.subtype ||
        (category === 'internship' ? 'Internship' : 'Live');

      return {
        category,
        tag: String(tag).slice(0, 26),
        title: stripHtml(row.title),
        organization: stripHtml(row?.organisation?.name) || 'Unstop Partner',
        eligibility: eligibleFilters.slice(0, 3).join(', ') || 'College Students',
        amount: amount || undefined,
        deadline: deadline || 'Open',
        details: 'Auto-discovered from Unstop',
        apply_url: cleanUrl,
        source: 'unstop',
      };
    });
}

async function scrapeDevpostHackathons(): Promise<ScrapedCandidate[]> {
  const url =
    'https://devpost.com/api/hackathons?open_to[]=public&status[]=upcoming&status[]=open';
  const res = await fetchWithTimeout(url);
  if (!res.ok) return [];
  const json = await res.json();
  const rows: any[] = (json?.hackathons ?? []).slice(0, 6);

  return rows
    .filter((row) => row?.title && row?.url)
    .map((row) => ({
      category: 'hackathon' as const,
      tag: row?.themes?.[0]?.name || 'Global Tech',
      title: stripHtml(row.title),
      organization: stripHtml(row.organization_name) || 'Devpost',
      eligibility: row?.displayed_location?.location || 'Open Worldwide',
      amount: stripHtml(row.prize_amount) || 'Prizes & Swag',
      deadline: parseDevpostDeadline(row.submission_period_dates) || 'Open',
      details: `${row.registrations_count ?? 0}+ participants · Devpost`,
      apply_url: String(row.url),
      source: 'devpost',
    }));
}

async function scrapeIndiaSchemesRss(): Promise<ScrapedCandidate[]> {
  const url =
    'https://news.google.com/rss/search?q=India+scholarship+scheme+students+apply+2026+OR+2027&hl=en-IN&gl=IN&ceid=IN:en';
  const res = await fetchWithTimeout(url);
  if (!res.ok) return [];
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5);

  const results: ScrapedCandidate[] = [];
  for (const match of items) {
    const block = match[1];
    const titleRaw = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)?.[1];
    const linkRaw = block.match(/<link>(.*?)<\/link>/)?.[1];
    const sourceRaw = block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1];
    const pubDate = block.match(/<pubDate>(.*?)<\/pubDate>/)?.[1];

    if (!titleRaw || !linkRaw) continue;
    const cleanTitle = stripHtml(titleRaw).replace(/\s+-\s+[^-]+$/, '').trim();
    const isGovt = /\b(govt|government|national|sc|obc|ebc|ministry|state|pm)\b/i.test(
      cleanTitle
    );

    results.push({
      category: isGovt ? 'government' : 'scholarship',
      tag: isGovt ? 'Govt. Update' : 'Scholarship News',
      title: cleanTitle,
      organization: stripHtml(sourceRaw) || 'Education News Feed',
      eligibility: 'Indian Students (Check official notice)',
      deadline: 'Open for 2026–27',
      details: pubDate
        ? `Published ${formatReadableDate(pubDate)} · Auto-discovered`
        : 'Auto-discovered from news feed',
      apply_url: linkRaw.trim(),
      source: 'rss',
    });
  }

  return results;
}

/**
 * Fetches live opportunities across all public sources.
 * On Web, calls the serverless /api/scrape proxy first to avoid browser CORS blocks.
 */
export async function fetchLiveMarketOpportunities(): Promise<{
  candidates: ScrapedCandidate[];
  sourcesUsed: string[];
}> {
  if (Platform.OS === 'web') {
    try {
      const res = await fetchWithTimeout('/api/scrape');
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.items)) {
          return {
            candidates: json.items,
            sourcesUsed: json.sourcesUsed ?? ['Unstop', 'Devpost', 'News RSS'],
          };
        }
      }
    } catch {
      // If running locally via expo start --web without Vercel, try direct or return empty
    }
  }

  const settled = await Promise.allSettled([
    scrapeUnstopCategory('scholarships', 'scholarship', 5),
    scrapeUnstopCategory('internships', 'internship', 6),
    scrapeUnstopCategory('hackathons', 'hackathon', 5),
    scrapeUnstopCategory('workshops', 'workshop', 4),
    scrapeUnstopCategory('competitions', 'competition', 4),
    scrapeDevpostHackathons(),
    scrapeIndiaSchemesRss(),
  ]);

  const candidates: ScrapedCandidate[] = [];
  const sourceSet = new Set<string>();

  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      for (const item of res.value) {
        candidates.push(item);
        sourceSet.add(item.source);
      }
    }
  }

  return {
    candidates,
    sourcesUsed: Array.from(sourceSet),
  };
}

export async function getAutoSyncStatus(): Promise<AutoSyncStatus> {
  try {
    const raw = await AsyncStorage.getItem(AUTO_SYNC_KEY);
    if (!raw) return DEFAULT_SYNC_STATUS;
    return { ...DEFAULT_SYNC_STATUS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SYNC_STATUS;
  }
}

export async function setAutoSyncEnabled(
  enabled: boolean
): Promise<AutoSyncStatus> {
  const current = await getAutoSyncStatus();
  const next = { ...current, enabled };
  await AsyncStorage.setItem(AUTO_SYNC_KEY, JSON.stringify(next));
  return next;
}

export async function shouldRunAutoSync(): Promise<boolean> {
  const status = await getAutoSyncStatus();
  if (!status.enabled) return false;
  if (!status.lastSyncedAt) return true;
  const elapsed = Date.now() - new Date(status.lastSyncedAt).getTime();
  return elapsed >= AUTO_SYNC_INTERVAL_MS;
}

function normalizeUrlKey(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, '');
}

function normalizeTitleKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Scrapes live opportunities, deduplicates against existing items, and persists new ones
 * to Supabase (or local AsyncStorage when offline).
 */
export async function runAutoScrapeSync(
  existingItems: Opportunity[]
): Promise<{
  addedCount: number;
  totalFetched: number;
  status: AutoSyncStatus;
  target: 'supabase' | 'local';
}> {
  const { candidates, sourcesUsed } = await fetchLiveMarketOpportunities();
  const existingUrls = new Set(
    existingItems.map((item) => normalizeUrlKey(item.apply_url))
  );
  const existingTitles = new Set(
    existingItems.map((item) => normalizeTitleKey(item.title))
  );

  const uniqueNew: ScrapedCandidate[] = [];
  for (const item of candidates) {
    const urlKey = normalizeUrlKey(item.apply_url);
    const titleKey = normalizeTitleKey(item.title);
    if (!urlKey || !titleKey) continue;
    if (existingUrls.has(urlKey) || existingTitles.has(titleKey)) continue;
    existingUrls.add(urlKey);
    existingTitles.add(titleKey);
    uniqueNew.push(item);
  }

  let target: 'supabase' | 'local' = 'local';
  let insertedCount = 0;

  const supabase = await getActiveSupabaseClient();
  if (supabase && uniqueNew.length > 0) {
    // Try inserting with source column; fall back without source if column wasn't migrated yet
    const rowsWithSource = uniqueNew.map((item) => ({
      category: item.category,
      tag: item.tag,
      title: item.title,
      organization: item.organization,
      eligibility: item.eligibility ?? '',
      amount: item.amount ?? '',
      deadline: item.deadline ?? '',
      details: item.details ?? '',
      apply_url: item.apply_url,
      source: item.source,
    }));

    const { error } = await supabase.from('opportunities').insert(rowsWithSource);
    if (!error) {
      target = 'supabase';
      insertedCount = rowsWithSource.length;
    } else {
      // Retry without `source` column for compatibility with initial schema
      const rowsBasic = rowsWithSource.map(({ source: _s, ...rest }) => rest);
      const retry = await supabase.from('opportunities').insert(rowsBasic);
      if (!retry.error) {
        target = 'supabase';
        insertedCount = rowsBasic.length;
      }
    }
  } else if (supabase) {
    target = 'supabase';
  }

  // Fallback to local storage if Supabase wasn't used
  if (target === 'local' && uniqueNew.length > 0) {
    const localNew: Opportunity[] = uniqueNew.map((item, idx) => ({
      ...item,
      id: `scraped-${Date.now()}-${idx}`,
      created_at: new Date().toISOString(),
    }));
    const raw = await AsyncStorage.getItem(CUSTOM_OPPS_KEY);
    const existingLocal: Opportunity[] = raw ? JSON.parse(raw) : [];
    await AsyncStorage.setItem(
      CUSTOM_OPPS_KEY,
      JSON.stringify([...localNew, ...existingLocal])
    );
    insertedCount = localNew.length;
  }

  const prev = await getAutoSyncStatus();
  const nextStatus: AutoSyncStatus = {
    enabled: prev.enabled,
    lastSyncedAt: new Date().toISOString(),
    lastAddedCount: insertedCount,
    lastSourceSummary:
      sourcesUsed.length > 0
        ? `Sources: ${sourcesUsed.join(', ')}`
        : 'No external sources reachable right now',
  };
  await AsyncStorage.setItem(AUTO_SYNC_KEY, JSON.stringify(nextStatus));

  return {
    addedCount: insertedCount,
    totalFetched: candidates.length,
    status: nextStatus,
    target,
  };
}
