(async () => {
  await SaiSwarna.ready;
  const { api, escapeHtml, formatDate, productCardHtml, bindEnquiryButtons, openEnquiryModal, openLightbox, applyImageFallbacks, initScrollReveal } = SaiSwarna;

  document.getElementById('hero-enquire-btn')?.addEventListener('click', () => {
    openEnquiryModal({ subject: 'Private Bridal Gold Viewing Request' });
  });
  document.getElementById('cta-enquire-btn')?.addEventListener('click', () => {
    openEnquiryModal({ subject: 'Private Showroom Consultation' });
  });

  // Curated Editorial Gold Jewellery Gallery with Click-to-Zoom Lightbox
  const GALLERY_ITEMS = [
    { src: '/images/gal-bangles-stack.webp', caption: 'Antique Carved 22K Gold Bangles Stack', alt: 'Close-up stack of antique carved 22K pure gold bangles in warm light' },
    { src: '/images/gal-jhumka-bali.webp', caption: 'Royal Heritage Gold Jhumka Hoops', alt: 'Traditional 22K yellow gold jhumka hoops on deep red silk' },
    { src: '/images/gal-bangles-henna.webp', caption: 'Bridal Mehndi & Stacked Gold Bangles', alt: 'Indian bridal hands adorned with henna and stacked gold bangles' },
    { src: '/images/gal-pendant-lotus.webp', caption: 'Granulated Lotus Gold Pendant Beads', alt: 'Hand-granulated solid gold lotus pendant ornaments' },
    { src: '/images/gal-mangal-guj.webp', caption: 'Auspicious Gold Mangalsutra Ceremony', alt: 'Close-up of traditional Indian wedding mangalsutra ritual in gold' },
    { src: '/images/gal-gold-showcase.webp', caption: 'Curated Gold Bangles & Rings Vault', alt: 'Showroom showcase displaying yellow gold bangles and sculpted rings' },
    { src: '/images/gal-bridal-collar.webp', caption: 'Heritage Medallion Gold Collar', alt: 'Ornate sculpted 22K pure gold heritage collar necklace' },
    { src: '/images/gal-bangles-shimmer.webp', caption: 'Faceted High-Polish 22K Bangles', alt: 'Shimmering faceted 22K solid gold bangles reflecting warm light' }
  ];

  const galleryGrid = document.getElementById('ss-gallery-grid');
  if (galleryGrid) {
    galleryGrid.innerHTML = GALLERY_ITEMS.map(
      (item, idx) => `
      <button type="button" data-gal-idx="${idx}" class="group relative aspect-[4/3] overflow-hidden rounded-sm border border-gold-500/30 bg-maroon-900 text-left focus:outline-none focus:ring-2 focus:ring-gold-400 gold-shimmer reveal">
        <img src="${item.src}" alt="${escapeHtml(item.alt)}" loading="lazy" onerror="this.src='/assets/fallback-gold.svg'" class="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
        <div class="absolute inset-0 bg-gradient-to-t from-maroon-950/90 via-maroon-950/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <span class="text-[10px] uppercase tracking-[0.2em] text-gold-300 font-semibold">Zoom View ⊕</span>
          <span class="font-display text-lg text-ivory leading-snug mt-0.5">${escapeHtml(item.caption)}</span>
        </div>
      </button>
    `
    ).join('');
    galleryGrid.querySelectorAll('[data-gal-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLightbox(GALLERY_ITEMS, Number(btn.getAttribute('data-gal-idx')));
      });
    });
  }

  // Load featured bestseller products
  const prodGrid = document.getElementById('featured-products-grid');
  try {
    const data = await api('/api/products?featured=1&limit=6');
    if (data.products.length) {
      prodGrid.innerHTML = data.products.map(productCardHtml).join('');
      bindEnquiryButtons(prodGrid);
      applyImageFallbacks(prodGrid);
    } else {
      prodGrid.innerHTML = '<p class="col-span-full text-center text-ink-muted">Featured gold ornaments coming soon.</p>';
    }
  } catch (err) {
    prodGrid.innerHTML = `<p class="col-span-full text-center text-red-800">${escapeHtml(err.message)}</p>`;
  }

  // Load latest 3 blogs
  const blogGrid = document.getElementById('latest-blogs-grid');
  try {
    const data = await api('/api/blogs?limit=3');
    if (data.blogs.length) {
      blogGrid.innerHTML = data.blogs
        .map(
          (b) => `
          <article class="card-luxury group overflow-hidden flex flex-col reveal">
            <a href="/blog/${escapeHtml(b.slug)}" class="image-zoom-wrap gold-shimmer aspect-[16/10] block">
              <img src="${escapeHtml(b.image_url)}" alt="${escapeHtml(b.image_alt || b.title)}" loading="lazy" onerror="this.src='/assets/fallback-gold.svg'" class="w-full h-full object-cover" />
              <span class="absolute top-3 left-3 bg-maroon-900/90 text-gold-200 border border-gold-400/45 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] rounded-sm">${escapeHtml(b.category)}</span>
            </a>
            <div class="p-6 flex-1 flex flex-col">
              <p class="text-[11px] uppercase tracking-[0.14em] text-ink-soft">${escapeHtml(formatDate(b.created_at))} · ${escapeHtml(b.read_time)}</p>
              <a href="/blog/${escapeHtml(b.slug)}" class="mt-2 font-display text-2xl leading-snug text-maroon-900 group-hover:text-maroon-700 transition-colors">${escapeHtml(b.title)}</a>
              <p class="mt-2 text-xs leading-relaxed text-ink-muted line-clamp-3 flex-1">${escapeHtml(b.excerpt)}</p>
              <a href="/blog/${escapeHtml(b.slug)}" class="mt-4 pt-3 border-t border-ivory-border inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] font-semibold text-maroon-800 group-hover:text-gold-700 transition-colors">Read Guide →</a>
            </div>
          </article>
        `
        )
        .join('');
      applyImageFallbacks(blogGrid);
    }
  } catch (err) {
    blogGrid.innerHTML = `<p class="col-span-full text-center text-red-800">${escapeHtml(err.message)}</p>`;
  }

  initScrollReveal();
})();
