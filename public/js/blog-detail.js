(async () => {
  await SaiSwarna.ready;
  const { api, escapeHtml, formatDate } = SaiSwarna;

  const slug = window.location.pathname.split('/').filter(Boolean)[1] || new URLSearchParams(window.location.search).get('slug');
  const host = document.getElementById('bd-article');

  if (!slug) {
    host.innerHTML = '<div class="card-luxury p-10 text-center"><h1 class="font-display text-3xl text-maroon-900">Article Not Found</h1><a href="/blogs" class="btn-maroon mt-4">Back to Journal</a></div>';
    return;
  }

  try {
    const { blog: b, recent } = await api(`/api/blogs/${encodeURIComponent(slug)}`);
    document.getElementById('bd-crumb-title').textContent = b.title;

    host.innerHTML = `
      <header class="space-y-4">
        <span class="inline-block bg-maroon-800 text-gold-200 px-3 py-1 text-[10.5px] uppercase tracking-[0.18em] rounded-sm">${escapeHtml(b.category)}</span>
        <h1 class="font-display text-4xl sm:text-5xl text-maroon-900 font-semibold leading-tight">${escapeHtml(b.title)}</h1>
        <p class="text-base text-ink-muted leading-relaxed">${escapeHtml(b.excerpt)}</p>
        <div class="flex flex-wrap items-center gap-3 text-xs text-ink-soft pt-2 border-t border-ivory-border">
          <span>By <strong class="text-maroon-900">${escapeHtml(b.author)}</strong></span>
          <span>·</span>
          <span>${escapeHtml(formatDate(b.created_at))}</span>
          <span>·</span>
          <span>${escapeHtml(b.read_time)}</span>
        </div>
      </header>

      <div class="card-luxury p-2 bg-ivory-pure">
        <img src="${escapeHtml(b.image_url)}" alt="${escapeHtml(b.image_alt || b.title)}" class="w-full aspect-[16/9] object-cover rounded-sm" />
      </div>

      <div class="card-luxury p-6 sm:p-10 bg-ivory-pure blog-prose">
        ${b.content}
      </div>

      <div class="maroon-damask text-ivory p-8 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p class="text-[10.5px] uppercase tracking-[0.22em] text-gold-300">Exclusively 22K &amp; 18K Gold</p>
          <h3 class="font-display text-3xl text-ivory">Explore BIS Hallmarked Designs</h3>
        </div>
        <a href="/collections" class="btn-gold shrink-0">Shop Gold Collections</a>
      </div>
    `;

    if (recent && recent.length) {
      document.getElementById('bd-recent-section').classList.remove('hidden');
      document.getElementById('bd-recent-grid').innerHTML = recent
        .map(
          (r) => `
          <a href="/blog/${escapeHtml(r.slug)}" class="card-luxury group overflow-hidden flex flex-col">
            <div class="image-zoom-wrap aspect-[16/10]">
              <img src="${escapeHtml(r.image_url)}" alt="${escapeHtml(r.image_alt || r.title)}" loading="lazy" class="w-full h-full object-cover" />
            </div>
            <div class="p-4">
              <span class="text-[10px] uppercase tracking-[0.16em] text-gold-700 font-semibold">${escapeHtml(r.category)}</span>
              <h3 class="font-display text-xl text-maroon-900 mt-1 group-hover:text-maroon-700 leading-snug">${escapeHtml(r.title)}</h3>
            </div>
          </a>
        `
        )
        .join('');
    }
  } catch (err) {
    host.innerHTML = `<div class="card-luxury p-10 text-center space-y-3"><h1 class="font-display text-3xl text-maroon-900">Article Unavailable</h1><p class="text-sm text-ink-muted">${escapeHtml(err.message)}</p><a href="/blogs" class="btn-maroon inline-flex">All Journal Articles</a></div>`;
  }
})();
