(async () => {
  await SaiSwarna.ready;
  const { api, escapeHtml, formatINR, CATEGORY_LABELS, openEnquiryModal, openLightbox, applyImageFallbacks, productCardHtml, bindEnquiryButtons, initScrollReveal } = SaiSwarna;

  const slug = window.location.pathname.split('/').filter(Boolean)[1] || new URLSearchParams(window.location.search).get('slug');
  const container = document.getElementById('pd-container');

  if (!slug) {
    container.innerHTML = '<div class="card-luxury p-12 text-center"><h1 class="font-display text-3xl text-maroon-900">Ornament Not Found</h1><a href="/collections" class="btn-maroon mt-4">Browse Collections</a></div>';
    return;
  }

  try {
    const { product: p, related } = await api(`/api/products/${encodeURIComponent(slug)}`);
    const catLabel = CATEGORY_LABELS[p.category] || 'Gold Jewellery';
    document.getElementById('pd-crumb-cat').textContent = catLabel;
    document.getElementById('pd-crumb-cat').href = `/collections/${p.category}`;
    document.getElementById('pd-crumb-name').textContent = p.name;

    const angles = Array.isArray(p.gallery_images) && p.gallery_images.length ? p.gallery_images : [p.image_url];
    const lbItems = angles.map((src, i) => ({
      src,
      alt: `${p.image_alt || p.name} — Angle ${i + 1}`,
      caption: `${p.name} · View ${i + 1} of ${angles.length}`
    }));

    container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <!-- Multi-Angle Studio Photography & Hover-Pan Zoom -->
        <div class="lg:col-span-6 space-y-4">
          <div class="frame-royal bg-ivory-pure shadow-card">
            <div id="pd-zoom-stage" class="zoom-stage aspect-[4/3] rounded-sm bg-ivory">
              <img id="pd-main-img" src="${escapeHtml(angles[0])}" alt="${escapeHtml(p.image_alt || p.name)}" onerror="this.src='/assets/fallback-gold.svg'" class="w-full h-full object-cover" />
              ${p.badge ? `<span class="absolute top-4 left-4 bg-maroon-900/92 text-gold-200 border border-gold-400/55 px-3 py-1 text-[10.5px] uppercase tracking-[0.16em] rounded-sm pointer-events-none">${escapeHtml(p.badge)}</span>` : ''}
              <button type="button" id="pd-fullscreen-btn" class="absolute bottom-3 right-3 bg-maroon-950/85 text-gold-200 border border-gold-400/55 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] rounded-sm hover:bg-maroon-900 transition-colors">
                Fullscreen Zoom ⊕
              </button>
            </div>
          </div>

          <p class="text-[11px] text-ink-soft text-center">Hover over the photograph to inspect fine gold craftsmanship, or click fullscreen zoom.</p>

          <!-- Multiple Angle Thumbnails -->
          ${angles.length > 1 ? `
            <div id="pd-thumbs" class="grid grid-cols-3 sm:grid-cols-4 gap-3">
              ${angles
                .map(
                  (src, idx) => `
                  <button type="button" data-thumb-idx="${idx}" class="pd-thumb overflow-hidden rounded-sm border-2 ${idx === 0 ? 'border-gold-500 ring-2 ring-gold-300/40' : 'border-ivory-border hover:border-gold-400'} bg-ivory-warm aspect-[4/3] transition-all">
                    <img src="${escapeHtml(src)}" alt="${escapeHtml(p.name)} view ${idx + 1}" loading="lazy" onerror="this.src='/assets/fallback-gold.svg'" class="w-full h-full object-cover" />
                  </button>
                `
                )
                .join('')}
            </div>
          ` : ''}

          <div class="grid grid-cols-3 gap-3 pt-1 text-center">
            <div class="bg-ivory-pure border border-ivory-border rounded-sm p-3">
              <span class="block text-[10px] uppercase tracking-[0.16em] text-ink-soft">Certification</span>
              <span class="block font-semibold text-xs text-maroon-900 mt-0.5">BIS HUID 916</span>
            </div>
            <div class="bg-ivory-pure border border-ivory-border rounded-sm p-3">
              <span class="block text-[10px] uppercase tracking-[0.16em] text-ink-soft">Metal</span>
              <span class="block font-semibold text-xs text-maroon-900 mt-0.5">Pure Solid Gold</span>
            </div>
            <div class="bg-ivory-pure border border-ivory-border rounded-sm p-3">
              <span class="block text-[10px] uppercase tracking-[0.16em] text-ink-soft">Availability</span>
              <span class="block font-semibold text-xs ${p.in_stock ? 'text-emerald-800' : 'text-amber-800'} mt-0.5">${p.in_stock ? 'In Showroom' : 'Made to Order'}</span>
            </div>
          </div>
        </div>

        <!-- Details -->
        <div class="lg:col-span-6 space-y-6">
          <div>
            <p class="text-[11px] uppercase tracking-[0.26em] text-gold-700 font-semibold">${escapeHtml(catLabel)} · SKU ${escapeHtml(p.sku || 'SS-' + p.id)}</p>
            <h1 class="font-display text-4xl sm:text-5xl text-maroon-900 font-semibold mt-2 leading-tight">${escapeHtml(p.name)}</h1>
            <p class="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">${escapeHtml(p.short_description)}</p>
          </div>

          <div class="bg-ivory-warm/85 border border-gold-400/50 rounded-sm p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span class="block text-[10.5px] uppercase tracking-[0.18em] text-ink-soft">Indicative Showroom Estimate</span>
              <span class="font-display text-4xl font-semibold text-maroon-800">${formatINR(p.price_estimate)}</span>
              <span class="block text-[11px] text-ink-muted mt-0.5">Final value calculated at live gold rate + making &amp; GST.</span>
            </div>
            <div class="text-right">
              <span class="inline-block bg-maroon-800 text-gold-200 px-3 py-1.5 rounded-sm text-xs font-semibold uppercase tracking-[0.14em]">${escapeHtml(p.purity)}</span>
            </div>
          </div>

          <!-- Specifications -->
          <div class="border border-ivory-border rounded-sm overflow-hidden bg-ivory-pure">
            <div class="grid grid-cols-2 divide-x divide-y divide-ivory-border text-sm">
              <div class="p-4">
                <span class="block text-[10px] uppercase tracking-[0.16em] text-ink-soft">Gold Purity</span>
                <span class="font-semibold text-maroon-900">${escapeHtml(p.purity)}</span>
              </div>
              <div class="p-4">
                <span class="block text-[10px] uppercase tracking-[0.16em] text-ink-soft">Approx. Net Weight</span>
                <span class="font-semibold text-maroon-900">${Number(p.weight_grams).toFixed(2)} grams</span>
              </div>
              <div class="p-4">
                <span class="block text-[10px] uppercase tracking-[0.16em] text-ink-soft">Craftsmanship</span>
                <span class="font-semibold text-maroon-900">${escapeHtml(p.making_style)}</span>
              </div>
              <div class="p-4">
                <span class="block text-[10px] uppercase tracking-[0.16em] text-ink-soft">Composition</span>
                <span class="font-semibold text-maroon-900">100% Pure Gold</span>
              </div>
            </div>
          </div>

          <div class="space-y-2">
            <h2 class="font-display text-2xl text-maroon-900 font-semibold">Artisan Notes</h2>
            <p class="text-sm text-ink-muted leading-7">${escapeHtml(p.description)}</p>
          </div>

          <div class="flex flex-wrap gap-3 pt-2">
            <button type="button" id="pd-enquire-btn" class="btn-gold gold-shimmer flex-1 min-w-[200px]">Enquire About This Piece</button>
            <a href="/contact" class="btn-maroon flex-1 min-w-[180px]">Book Private Viewing</a>
          </div>
        </div>
      </div>
    `;

    // Interactive hover-pan zoom + multi-angle thumbnails + fullscreen lightbox
    let activeIdx = 0;
    const stage = document.getElementById('pd-zoom-stage');
    const mainImg = document.getElementById('pd-main-img');

    stage.addEventListener('mouseenter', () => stage.classList.add('is-zoomed'));
    stage.addEventListener('mouseleave', () => {
      stage.classList.remove('is-zoomed');
      mainImg.style.transformOrigin = 'center center';
    });
    stage.addEventListener('mousemove', (e) => {
      if (!stage.classList.contains('is-zoomed')) return;
      const rect = stage.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      mainImg.style.transformOrigin = `${x}% ${y}%`;
    });
    stage.addEventListener('click', (e) => {
      if (e.target.closest('#pd-fullscreen-btn')) return;
      openLightbox(lbItems, activeIdx);
    });
    document.getElementById('pd-fullscreen-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openLightbox(lbItems, activeIdx);
    });

    container.querySelectorAll('.pd-thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeIdx = Number(btn.getAttribute('data-thumb-idx'));
        mainImg.src = angles[activeIdx];
        mainImg.alt = `${p.image_alt || p.name} — Angle ${activeIdx + 1}`;
        container.querySelectorAll('.pd-thumb').forEach((b, i) => {
          b.className = `pd-thumb overflow-hidden rounded-sm border-2 ${i === activeIdx ? 'border-gold-500 ring-2 ring-gold-300/40' : 'border-ivory-border hover:border-gold-400'} bg-ivory-warm aspect-[4/3] transition-all`;
        });
      });
    });

    document.getElementById('pd-enquire-btn')?.addEventListener('click', () => {
      openEnquiryModal({ productId: p.id, productName: p.name });
    });

    applyImageFallbacks(container);

    if (related && related.length) {
      document.getElementById('pd-related-section').classList.remove('hidden');
      document.getElementById('pd-related-all').href = `/collections/${p.category}`;
      const rGrid = document.getElementById('pd-related-grid');
      rGrid.innerHTML = related.map(productCardHtml).join('');
      bindEnquiryButtons(rGrid);
      applyImageFallbacks(rGrid);
      initScrollReveal();
    }
  } catch (err) {
    container.innerHTML = `<div class="card-luxury p-12 text-center space-y-3"><h1 class="font-display text-3xl text-maroon-900">Gold Piece Unavailable</h1><p class="text-sm text-ink-muted">${escapeHtml(err.message)}</p><a href="/collections" class="btn-maroon inline-flex">Return to Gold Collections</a></div>`;
  }
})();
