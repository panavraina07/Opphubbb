const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatReadableDate(isoOrRaw) {
  if (!isoOrRaw) return '';
  const parsed = new Date(isoOrRaw);
  if (Number.isNaN(parsed.getTime())) return String(isoOrRaw).trim();
  return `${parsed.getDate()} ${MONTH_NAMES[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

function stripHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseDevpostDeadline(period) {
  if (!period) return '';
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

async function fetchWithTimeout(url, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'OpportunityHubBot/1.0',
        Accept: 'application/json, application/xml, text/xml, */*',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function scrapeUnstopCategory(unstopType, category, limit = 6) {
  const url = `https://unstop.com/api/public/opportunity/search-result?opportunity=${unstopType}&per_page=${limit}&oppstatus=open`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) return [];
  const json = await res.json();
  const rows = json?.data?.data ?? [];

  return rows
    .filter((row) => row?.title && row?.public_url)
    .map((row) => {
      const endRaw = row?.regnRequirements?.end_regn_dt || row?.end_date;
      const deadline = formatReadableDate(endRaw);
      const eligibleFilters = (row?.filters ?? [])
        .filter((f) => f?.type === 'eligible' && f?.name)
        .map((f) => f.name);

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
        const cash = row.prizes.find((p) => p?.cash);
        amount = cash?.cash
          ? `₹${Number(cash.cash).toLocaleString('en-IN')} Prize`
          : 'Certificates & Prizes';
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
        amount: amount || '',
        deadline: deadline || 'Open',
        details: 'Auto-discovered from Unstop',
        apply_url: cleanUrl,
        source: 'unstop',
      };
    });
}

async function scrapeDevpostHackathons() {
  const url =
    'https://devpost.com/api/hackathons?open_to[]=public&status[]=upcoming&status[]=open';
  const res = await fetchWithTimeout(url);
  if (!res.ok) return [];
  const json = await res.json();
  const rows = (json?.hackathons ?? []).slice(0, 6);

  return rows
    .filter((row) => row?.title && row?.url)
    .map((row) => ({
      category: 'hackathon',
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

async function scrapeIndiaSchemesRss() {
  const url =
    'https://news.google.com/rss/search?q=India+scholarship+scheme+students+apply+2026+OR+2027&hl=en-IN&gl=IN&ceid=IN:en';
  const res = await fetchWithTimeout(url);
  if (!res.ok) return [];
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5);

  const results = [];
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
      amount: '',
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

async function scrapeAllSources() {
  const settled = await Promise.allSettled([
    scrapeUnstopCategory('scholarships', 'scholarship', 5),
    scrapeUnstopCategory('internships', 'internship', 6),
    scrapeUnstopCategory('hackathons', 'hackathon', 5),
    scrapeUnstopCategory('workshops', 'workshop', 4),
    scrapeUnstopCategory('competitions', 'competition', 4),
    scrapeDevpostHackathons(),
    scrapeIndiaSchemesRss(),
  ]);

  const items = [];
  const sourcesUsed = new Set();

  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.length > 0) {
      for (const item of res.value) {
        items.push(item);
        sourcesUsed.add(item.source);
      }
    }
  }

  return { items, sourcesUsed: Array.from(sourcesUsed) };
}

module.exports = { scrapeAllSources };
