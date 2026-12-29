const express = require('express');
const db = require('../db/database');
const { ALLOWED_CATEGORIES, CATEGORY_LABELS } = require('../middleware/validate');
const {
  getBaseUrl,
  renderHtmlWithSeo,
  buildJewelryStoreJsonLd,
  buildBreadcrumbJsonLd
} = require('../utils/seo');

const router = express.Router();

// Home Page
router.get('/', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const html = renderHtmlWithSeo('index.html', req, {
    canonicalPath: '/',
    title: 'SaiSwarna Jewellers | Exclusive 22K BIS Hallmarked Gold Jewellery',
    description:
      'Step into SaiSwarna Jewellers — an exclusive Indian gold jewellery house offering handcrafted 22K BIS hallmarked necklaces, chains, jhumkas, bangles, rings, mangalsutra, and royal bridal gold sets.',
    keywords:
      'saiswarna jewellers, pure gold jewellery, 22k bis hallmarked gold, indian gold necklaces, bridal gold sets, gold bangles, gold jhumkas, gold mangalsutra, gold chains, gold rings',
    image: '/images/hero-bridal-model.webp',
    jsonLd: [
      buildJewelryStoreJsonLd(baseUrl),
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'SaiSwarna Jewellers',
        url: baseUrl,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${baseUrl}/collections?q={search_term_string}`,
          'query-input': 'required name=search_term_string'
        }
      }
    ]
  });
  res.send(html);
});

// About Us Page
router.get(['/about', '/about-us'], (req, res) => {
  const baseUrl = getBaseUrl(req);
  const html = renderHtmlWithSeo('about.html', req, {
    canonicalPath: '/about',
    title: 'About Us | Heritage & Craftsmanship | SaiSwarna Jewellers',
    description:
      'Discover the heritage of SaiSwarna Jewellers — dedicated exclusively to pure 22K and 18K BIS hallmarked gold jewellery, traditional temple nakshi artisans, and transparent hallmarking.',
    keywords:
      'about saiswarna jewellers, indian gold heritage, temple gold artisans, bis hallmarked gold showroom, nakshi gold craftsmanship',
    image: '/images/craft-soldering.webp',
    jsonLd: [
      buildJewelryStoreJsonLd(baseUrl),
      buildBreadcrumbJsonLd(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'About Us', path: '/about' }
      ])
    ]
  });
  res.send(html);
});

// Collections Listing Page (and clean category URLs)
router.get(['/collections', '/collections/:category'], (req, res) => {
  const baseUrl = getBaseUrl(req);
  const rawCat = String(req.params.category || req.query.category || '').toLowerCase();
  const isValidCat = ALLOWED_CATEGORIES.includes(rawCat);
  const catLabel = isValidCat ? CATEGORY_LABELS[rawCat] : 'Gold Collections';
  const canonicalPath = isValidCat ? `/collections/${rawCat}` : '/collections';

  const catDescriptions = {
    necklaces: 'Explore handcrafted 22K BIS hallmarked gold necklaces including temple haars, kasu malas, and royal chokers in pure yellow gold.',
    chains: 'Shop solid 22K yellow gold rope chains, box link chains, and everyday heritage chains with BIS HUID certification.',
    earrings: 'Discover traditional 22K gold jhumkas, chandbali earrings, and bell drop gold earrings crafted purely in solid gold.',
    bangles: 'Browse sculpted 22K gold bangles, Padma Nakshi bridal kadas, and filigree bangle sets crafted for heirloom elegance.',
    rings: 'Explore embossed lotus, peacock, and classic carved 22K gold rings for women and men crafted solely in solid gold.',
    mangalsutra: 'Shop sacred 22K gold vati and lotus medallion mangalsutras crafted with classic black beads and pure yellow gold.',
    bridal: 'Discover royal 22K pure gold bridal jewellery sets, layered rani haars, chokers, and complete wedding trousseaus.'
  };

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Gold Collections', path: '/collections' }
  ];
  if (isValidCat) breadcrumbs.push({ name: catLabel, path: canonicalPath });

  const html = renderHtmlWithSeo('collections.html', req, {
    canonicalPath,
    title: isValidCat
      ? `${catLabel} | 22K Pure Gold | SaiSwarna Jewellers`
      : 'Gold Collections | Necklaces, Chains, Bangles & Bridal | SaiSwarna Jewellers',
    description: isValidCat
      ? catDescriptions[rawCat]
      : 'Browse SaiSwarna Jewellers’ exclusive catalog of 22K BIS hallmarked gold necklaces, chains, earrings, bangles, rings, mangalsutra, and bridal jewellery.',
    keywords: isValidCat
      ? `${catLabel.toLowerCase()}, 22k ${rawCat}, bis hallmarked gold ${rawCat}, indian gold jewellery`
      : 'gold collections, 22k gold necklaces, gold chains, gold earrings, gold bangles, gold rings, gold mangalsutra, bridal gold jewellery',
    image: isValidCat
      ? ({
          necklaces: '/images/prod-lakshmi-haar.webp',
          chains: '/images/prod-kalinga-chain.webp',
          earrings: '/images/prod-mayura-jhumka.webp',
          bangles: '/images/gal-bangles-stack.webp',
          rings: '/images/prod-aishwarya-ring.webp',
          mangalsutra: '/images/prod-shubh-mangalsutra.webp',
          bridal: '/images/bridal-banner-2.webp'
        }[rawCat] || '/images/prod-lakshmi-haar.webp')
      : '/images/prod-lakshmi-haar.webp',
    jsonLd: [buildBreadcrumbJsonLd(baseUrl, breadcrumbs)]
  });
  res.send(html);
});

// Single Product Detail Page with rich Product JSON-LD
router.get('/product/:slug', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const product = db.get(`SELECT * FROM products WHERE slug = ?`, [req.params.slug]);

  if (!product) {
    const html = renderHtmlWithSeo('product.html', req, {
      canonicalPath: req.path,
      title: 'Gold Ornament Not Found | SaiSwarna Jewellers',
      description: 'Explore our full collection of 22K BIS hallmarked gold jewellery.',
      robots: 'noindex, follow'
    });
    return res.status(404).send(html);
  }

  const catLabel = CATEGORY_LABELS[product.category] || 'Gold Jewellery';
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: [product.image_url.startsWith('http') ? product.image_url : `${baseUrl}${product.image_url}`],
    description: product.short_description,
    sku: product.sku || `SS-${product.id}`,
    material: `${product.purity} Solid Yellow Gold`,
    category: catLabel,
    brand: {
      '@type': 'Brand',
      name: 'SaiSwarna Jewellers'
    },
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/product/${product.slug}`,
      priceCurrency: 'INR',
      price: product.price_estimate,
      availability: product.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder'
    }
  };

  const html = renderHtmlWithSeo('product.html', req, {
    canonicalPath: `/product/${product.slug}`,
    title: product.meta_title || `${product.name} | ${catLabel} | SaiSwarna Jewellers`,
    description: product.meta_description || product.short_description,
    keywords: `${product.name.toLowerCase()}, ${catLabel.toLowerCase()}, ${product.purity}, ${product.making_style}, saiswarna jewellers`,
    image: product.image_url,
    ogType: 'product',
    jsonLd: [
      productJsonLd,
      buildBreadcrumbJsonLd(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Gold Collections', path: '/collections' },
        { name: catLabel, path: `/collections/${product.category}` },
        { name: product.name, path: `/product/${product.slug}` }
      ])
    ]
  });
  return res.send(html);
});

// Blogs Listing Page
router.get('/blogs', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const html = renderHtmlWithSeo('blogs.html', req, {
    canonicalPath: '/blogs',
    title: 'Gold Jewellery Journal & Buying Guides | SaiSwarna Jewellers',
    description:
      'Read expert guides on 22K vs 24K gold purity, BIS hallmark HUID verification, Indian bridal gold trousseaus, temple nakshi craft, gold bangle sizing, and jewellery care.',
    keywords:
      'gold jewellery blog, 22k vs 24k gold guide, bis hallmark huid, bridal gold trousseau guide, temple gold craft, gold bangle size chart',
    image: '/images/prod-rajwada-kasu.webp',
    jsonLd: [
      buildBreadcrumbJsonLd(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Blogs', path: '/blogs' }
      ])
    ]
  });
  res.send(html);
});

// Individual Blog Article Page with BlogPosting JSON-LD
router.get('/blog/:slug', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const blog = db.get(`SELECT * FROM blogs WHERE slug = ? AND published = 1`, [req.params.slug]);

  if (!blog) {
    const html = renderHtmlWithSeo('blog.html', req, {
      canonicalPath: req.path,
      title: 'Article Not Found | SaiSwarna Jewellers',
      description: 'Read our gold jewellery buying guides and heritage stories.',
      robots: 'noindex, follow'
    });
    return res.status(404).send(html);
  }

  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: blog.title,
    description: blog.meta_description || blog.excerpt,
    image: blog.image_url.startsWith('http') ? blog.image_url : `${baseUrl}${blog.image_url}`,
    author: {
      '@type': 'Person',
      name: blog.author
    },
    publisher: {
      '@type': 'Organization',
      name: 'SaiSwarna Jewellers',
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/assets/logo-mark.svg`
      }
    },
    datePublished: blog.created_at,
    dateModified: blog.updated_at || blog.created_at,
    mainEntityOfPage: `${baseUrl}/blog/${blog.slug}`
  };

  const html = renderHtmlWithSeo('blog.html', req, {
    canonicalPath: `/blog/${blog.slug}`,
    title: blog.meta_title || `${blog.title} | SaiSwarna Jewellers`,
    description: blog.meta_description || blog.excerpt,
    keywords: blog.meta_keywords || 'gold jewellery, 22k gold, saiswarna jewellers',
    image: blog.image_url,
    ogType: 'article',
    jsonLd: [
      blogJsonLd,
      buildBreadcrumbJsonLd(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Blogs', path: '/blogs' },
        { name: blog.title, path: `/blog/${blog.slug}` }
      ])
    ]
  });
  return res.send(html);
});

// Contact Page
router.get('/contact', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const html = renderHtmlWithSeo('contact.html', req, {
    canonicalPath: '/contact',
    title: 'Contact & Private Bridal Appointments | SaiSwarna Jewellers',
    description:
      'Visit our flagship SaiSwarna Jewellers gold showroom, book a private bridal gold consultation, or submit an enquiry for custom 22K gold ornaments.',
    keywords: 'contact saiswarna jewellers, gold showroom appointment, bridal gold consultation, gold jewellery enquiry',
    image: '/images/showroom-main.webp',
    jsonLd: [
      buildJewelryStoreJsonLd(baseUrl),
      buildBreadcrumbJsonLd(baseUrl, [
        { name: 'Home', path: '/' },
        { name: 'Contact', path: '/contact' }
      ])
    ]
  });
  res.send(html);
});

// Auth pages (noindex for privacy/SEO best practices)
router.get(['/login', '/register'], (req, res) => {
  const isRegister = req.path === '/register';
  const html = renderHtmlWithSeo('login.html', req, {
    canonicalPath: isRegister ? '/register' : '/login',
    title: isRegister ? 'Create Account | SaiSwarna Jewellers' : 'Sign In | SaiSwarna Jewellers',
    description: 'Sign in or create your SaiSwarna Jewellers account to track gold jewellery enquiries and appointments.',
    robots: 'noindex, nofollow'
  });
  res.send(html);
});

router.get('/account', (req, res) => {
  const html = renderHtmlWithSeo('account.html', req, {
    canonicalPath: '/account',
    title: 'My Account | SaiSwarna Jewellers',
    description: 'Manage your SaiSwarna Jewellers profile and gold enquiry history.',
    robots: 'noindex, nofollow'
  });
  res.send(html);
});

router.get('/admin/login', (req, res) => {
  // If already signed in as admin, go straight to dashboard
  if (req.user && req.user.role === 'admin') {
    return res.redirect(302, '/admin');
  }
  const html = renderHtmlWithSeo('admin-login.html', req, {
    canonicalPath: '/admin/login',
    title: 'Admin Sign In | SaiSwarna Jewellers',
    description: 'Authorized administrator sign-in portal for SaiSwarna Jewellers.',
    robots: 'noindex, nofollow'
  });
  return res.send(html);
});

router.get('/admin', (req, res) => {
  // Strict server-side route protection: customers & guests are redirected to /admin/login
  if (!req.user) {
    return res.redirect(302, '/admin/login');
  }
  if (req.user.role !== 'admin') {
    return res.redirect(302, '/admin/login?error=unauthorized');
  }
  const html = renderHtmlWithSeo('admin.html', req, {
    canonicalPath: '/admin',
    title: 'Admin Dashboard | SaiSwarna Jewellers',
    description: 'Administrative console for SaiSwarna Jewellers.',
    robots: 'noindex, nofollow'
  });
  return res.send(html);
});

// Legal & Compliance Pages
const legalPages = [
  {
    route: '/terms',
    file: 'terms.html',
    title: 'Terms and Conditions | SaiSwarna Jewellers',
    description: 'Read the Terms and Conditions governing enquiries, pricing estimates, gold purity standards, and use of the SaiSwarna Jewellers website.'
  },
  {
    route: '/privacy',
    file: 'privacy.html',
    title: 'Privacy Policy | SaiSwarna Jewellers',
    description: 'Learn how SaiSwarna Jewellers collects, protects, and uses your personal information in connection with customer accounts and gold jewellery enquiries.'
  },
  {
    route: '/cookies',
    file: 'cookies.html',
    title: 'Cookie Policy | SaiSwarna Jewellers',
    description: 'Detailed explanation of essential, analytics, and preference cookies used by SaiSwarna Jewellers and how to manage your consent.'
  },
  {
    route: '/gdpr',
    file: 'gdpr.html',
    title: 'GDPR Compliance | SaiSwarna Jewellers',
    description: 'Understand your data protection rights under GDPR, lawful processing bases, retention schedules, and how to submit a data request at SaiSwarna Jewellers.'
  }
];

for (const page of legalPages) {
  router.get(page.route, (req, res) => {
    const baseUrl = getBaseUrl(req);
    const html = renderHtmlWithSeo(page.file, req, {
      canonicalPath: page.route,
      title: page.title,
      description: page.description,
      keywords: `saiswarna jewellers ${page.route.slice(1)}, legal, compliance, gold showroom policy`,
      jsonLd: [
        buildBreadcrumbJsonLd(baseUrl, [
          { name: 'Home', path: '/' },
          { name: page.title.split(' | ')[0], path: page.route }
        ])
      ]
    });
    res.send(html);
  });
}

// Dynamic sitemap.xml (includes all static routes, categories, live products, live blogs)
router.get('/sitemap.xml', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const today = new Date().toISOString().split('T')[0];

  const staticPaths = [
    { path: '/', priority: '1.0', changefreq: 'daily' },
    { path: '/about', priority: '0.8', changefreq: 'monthly' },
    { path: '/collections', priority: '0.9', changefreq: 'daily' },
    { path: '/blogs', priority: '0.8', changefreq: 'weekly' },
    { path: '/contact', priority: '0.8', changefreq: 'monthly' },
    { path: '/terms', priority: '0.3', changefreq: 'yearly' },
    { path: '/privacy', priority: '0.3', changefreq: 'yearly' },
    { path: '/cookies', priority: '0.3', changefreq: 'yearly' },
    { path: '/gdpr', priority: '0.3', changefreq: 'yearly' }
  ];

  const categoryUrls = ALLOWED_CATEGORIES.map((c) => ({
    path: `/collections/${c}`,
    priority: '0.85',
    changefreq: 'weekly',
    lastmod: today
  }));

  const productUrls = db.all(`SELECT slug, updated_at FROM products ORDER BY id DESC`).map((p) => ({
    path: `/product/${p.slug}`,
    priority: '0.8',
    changefreq: 'weekly',
    lastmod: (p.updated_at || today).split(' ')[0].split('T')[0]
  }));

  const blogUrls = db
    .all(`SELECT slug, updated_at FROM blogs WHERE published = 1 ORDER BY id DESC`)
    .map((b) => ({
      path: `/blog/${b.slug}`,
      priority: '0.75',
      changefreq: 'monthly',
      lastmod: (b.updated_at || today).split(' ')[0].split('T')[0]
    }));

  const allUrls = [
    ...staticPaths.map((u) => ({ ...u, lastmod: today })),
    ...categoryUrls,
    ...productUrls,
    ...blogUrls
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${baseUrl}${u.path}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  res.header('Content-Type', 'application/xml; charset=utf-8');
  res.send(xml);
});

// Dynamic robots.txt
router.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const txt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /account
Disallow: /api/admin/
Disallow: /login
Disallow: /register

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
  res.header('Content-Type', 'text/plain; charset=utf-8');
  res.send(txt);
});

module.exports = router;
