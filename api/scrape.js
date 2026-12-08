const { scrapeAllSources } = require('../scripts/scraper-core.cjs');

/**
 * Vercel Serverless Function (/api/scrape)
 * Enables the hosted Web/PWA version to fetch fresh opportunities without browser CORS blocks.
 */
module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');

  try {
    const result = await scrapeAllSources();
    res.status(200).json({
      success: true,
      count: result.items.length,
      sourcesUsed: result.sourcesUsed,
      items: result.items,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err?.message || 'Scraper failed',
    });
  }
};
