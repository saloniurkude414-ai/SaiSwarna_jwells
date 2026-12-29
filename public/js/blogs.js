(async () => {
  await SaiSwarna.ready;
  const { api, escapeHtml, formatDate, initScrollReveal } = SaiSwarna;

  const grid = document.getElementById('blogs-grid');
  const catWrap = document.getElementById('blog-categories');
  const searchInput = document.getElementById('blog-search');
  let activeCat = 'all';

  async function loadBlogs() {
    const params = new URLSearchParams();
    if (activeCat !== 'all') params.set('category', activeCat);
    if (searchInput.value.trim()) params.set('q', searchInput.value.trim());

    try {
      const data = await api(`/api/blogs?${params.toString()}`);

      if (!catWrap.dataset.ready) {
        catWrap.dataset.ready = '1';
        const cats = ['all', ...(data.categories || [])];
        catWrap.innerHTML = cats
          .map(
            (c) => `<button type="button" data-blog-cat="${escapeHtml(c)}" class="blog-cat-btn px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] font-semibold rounded-sm border transition-all">${
              c === 'all' ? 'All Topics' : escapeHtml(c)
            }</button>`
          )
          .join('');
        catWrap.querySelectorAll('.blog-cat-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeCat = btn.getAttribute('data-blog-cat');
            updateCatStyles();
            loadBlogs();
          });
        });
        updateCatStyles();
      }

      if (!data.blogs.length) {
        grid.innerHTML = '<div class="col-span-full card-luxury p-10 text-center text-ink-muted">No articles matched your search.</div>';
        return;
      }

      grid.innerHTML = data.blogs
        .map(
          (b) => `
          <article class="card-luxury group overflow-hidden flex flex-col reveal">
            <a href="/blog/${escapeHtml(b.slug)}" class="image-zoom-wrap aspect-[16/10] block">
              <img src="${escapeHtml(b.image_url)}" alt="${escapeHtml(b.image_alt || b.title)}" loading="lazy" class="w-full h-full object-cover" />
              <span class="absolute top-3 left-3 bg-maroon-900/90 text-gold-200 border border-gold-400/50 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] rounded-sm">${escapeHtml(b.category)}</span>
            </a>
            <div class="p-6 flex-1 flex flex-col">
              <p class="text-[11px] uppercase tracking-[0.14em] text-ink-soft">${escapeHtml(formatDate(b.created_at))} · ${escapeHtml(b.read_time)}</p>
              <a href="/blog/${escapeHtml(b.slug)}" class="mt-2 font-display text-2xl leading-snug text-maroon-900 group-hover:text-maroon-700 transition-colors">${escapeHtml(b.title)}</a>
              <p class="mt-2 text-xs leading-relaxed text-ink-muted line-clamp-3 flex-1">${escapeHtml(b.excerpt)}</p>
              <div class="mt-5 pt-3 border-t border-ivory-border flex items-center justify-between text-[11px]">
                <span class="text-ink-soft truncate max-w-[160px]">${escapeHtml(b.author.split(',')[0])}</span>
                <a href="/blog/${escapeHtml(b.slug)}" class="uppercase tracking-[0.16em] font-semibold text-maroon-800 group-hover:text-gold-700">Read →</a>
              </div>
            </div>
          </article>
        `
        )
        .join('');
      initScrollReveal();
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full text-center text-red-800">${escapeHtml(err.message)}</div>`;
    }
  }

  function updateCatStyles() {
    catWrap.querySelectorAll('.blog-cat-btn').forEach((btn) => {
      const active = btn.getAttribute('data-blog-cat') === activeCat;
      btn.className = `blog-cat-btn px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] font-semibold rounded-sm border transition-all ${
        active
          ? 'bg-maroon-800 text-gold-200 border-maroon-800'
          : 'bg-ivory-pure text-ink-muted border-ivory-border hover:border-gold-500'
      }`;
    });
  }

  let timer;
  searchInput.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(loadBlogs, 250);
  });

  loadBlogs();
})();
