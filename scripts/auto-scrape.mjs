import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';

const require = createRequire(import.meta.url);
const { scrapeAllSources } = require('./scraper-core.cjs');

// Load .env locally when run from CLI without CI env vars
function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadLocalEnv();

const supabaseUrl =
  process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error(
    'Missing Supabase credentials. Set SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY (or .env).'
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  console.log('Scraping live student opportunities...');
  const { items, sourcesUsed } = await scrapeAllSources();
  console.log(`Fetched ${items.length} candidates from: ${sourcesUsed.join(', ')}`);

  if (items.length === 0) {
    console.log('No candidates fetched. Exiting cleanly.');
    return;
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('opportunities')
    .select('title, apply_url');

  if (fetchErr) {
    console.error('Failed reading existing rows:', fetchErr.message);
    process.exit(1);
  }

  const existingUrls = new Set(
    (existing ?? []).map((r) => String(r.apply_url).trim().toLowerCase().replace(/\/+$/, ''))
  );
  const existingTitles = new Set(
    (existing ?? []).map((r) => String(r.title).trim().toLowerCase().replace(/\s+/g, ' '))
  );

  const newRows = [];
  for (const item of items) {
    const u = item.apply_url.trim().toLowerCase().replace(/\/+$/, '');
    const t = item.title.trim().toLowerCase().replace(/\s+/g, ' ');
    if (existingUrls.has(u) || existingTitles.has(t)) continue;
    existingUrls.add(u);
    existingTitles.add(t);
    newRows.push(item);
  }

  if (newRows.length === 0) {
    console.log('Database is already up to date (0 new opportunities).');
    return;
  }

  const { error: insertErr } = await supabase.from('opportunities').insert(newRows);
  if (insertErr) {
    // Retry without `source` column if table hasn't added it yet
    const basicRows = newRows.map(({ source: _s, ...rest }) => rest);
    const retry = await supabase.from('opportunities').insert(basicRows);
    if (retry.error) {
      console.error('Insert failed:', retry.error.message);
      process.exit(1);
    }
  }

  console.log(`Inserted ${newRows.length} new opportunities into Supabase!`);
}

main();
