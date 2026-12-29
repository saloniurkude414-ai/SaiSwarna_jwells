const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const { escapeHtml } = require('../middleware/validate');

function getBaseUrl(req) {
  if (env.SITE_URL) return env.SITE_URL;
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  const host = req.get('host') || `localhost:${env.PORT}`;
  return `${proto}://${host}`;
}

function renderHtmlWithSeo(filename, req, seo = {}) {
  const filePath = path.join(env.ROOT_DIR, 'public', filename);
  let html = fs.readFileSync(filePath, 'utf8');

  const baseUrl = getBaseUrl(req);
  const canonicalPath = seo.canonicalPath !== undefined ? seo.canonicalPath : req.path;
  const canonicalUrl = `${baseUrl}${canonicalPath === '/' ? '/' : canonicalPath.replace(/\/+$/, '')}`;

  const title = seo.title || 'SaiSwarna Jewellers | Exclusive 22K BIS Hallmarked Gold Jewellery';
  const description =
    seo.description ||
    'Discover exquisite 22K BIS hallmarked gold necklaces, chains, earrings, bangles, rings, mangalsutra, and royal bridal gold jewellery at SaiSwarna Jewellers.';
  const keywords =
    seo.keywords ||
    'gold jewellery, 22k gold jewellery, bis hallmarked gold, indian gold necklaces, gold bangles, gold jhumkas, gold mangalsutra, bridal gold jewellery, saiswarna jewellers';
  const ogImage = seo.image
    ? seo.image.startsWith('http')
      ? seo.image
      : `${baseUrl}${seo.image}`
    : `${baseUrl}/images/hero-bridal-model.webp`;
  const robots = seo.robots || 'index, follow';

  const seoHeadBlock = `
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="keywords" content="${escapeHtml(keywords)}" />
  <meta name="robots" content="${escapeHtml(robots)}" />
  <meta name="author" content="SaiSwarna Jewellers" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:site_name" content="SaiSwarna Jewellers" />
  <meta property="og:type" content="${escapeHtml(seo.ogType || 'website')}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  <meta name="theme-color" content="#32070E" />
  <meta name="msvalidate.01" content="SAISWARNA-BING-VERIFICATION-PLACEHOLDER" />
  ${seo.jsonLd ? `<script type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c')}</script>` : ''}`;

  if (html.includes('<!--SEO_META-->')) {
    html = html.replace('<!--SEO_META-->', seoHeadBlock);
  }
  return html;
}

function buildJewelryStoreJsonLd(baseUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'JewelryStore',
    name: 'SaiSwarna Jewellers',
    url: baseUrl,
    logo: `${baseUrl}/assets/logo-mark.svg`,
    image: `${baseUrl}/images/hero-bridal-model.webp`,
    description:
      'Exclusive royal Indian showroom specializing solely in 22K and 18K BIS Hallmarked gold necklaces, chains, earrings, bangles, rings, mangalsutras, and bridal gold jewellery.',
    telephone: '+91-22-4890-9160',
    email: 'concierge@saiswarnajewellers.com',
    priceRange: '₹₹₹',
    currenciesAccepted: 'INR',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '108 Heritage Arcade, Zaveri Heritage Marg',
      addressLocality: 'Mumbai',
      addressRegion: 'Maharashtra',
      postalCode: '400002',
      addressCountry: 'IN'
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '10:30',
        closes: '20:30'
      }
    ]
  };
}

function buildBreadcrumbJsonLd(baseUrl, items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${baseUrl}${item.path}`
    }))
  };
}

module.exports = {
  getBaseUrl,
  renderHtmlWithSeo,
  buildJewelryStoreJsonLd,
  buildBreadcrumbJsonLd
};
