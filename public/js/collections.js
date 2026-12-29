(async () => {
  await SaiSwarna.ready;
  const { api, escapeHtml, CATEGORY_LABELS, productCardHtml, bindEnquiryButtons, initScrollReveal } = SaiSwarna;

  const grid = document.getElementById('col-products-grid');
  const emptyState = document.getElementById('col-empty-state');
  const countLabel = document.getElementById('col-count-label');
  const searchInput = document.getElementById('col-search');
  const puritySelect = document.getElementById('col-purity');
  const sortSelect = document.getElementById('col-sort');
  const pageTitle = document.getElementById('col-page-title');
  const chips = Array.from(document.querySelectorAll('.cat-chip'));

  // Determine initial category from path (/collections/necklaces) or query (?category=...)
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const urlParams = new URLSearchParams(window.location.search);
  let activeCategory = 'all';
  if (pathParts.length >= 2 && CATEGORY_LABELS[pathParts[1]]) {
    activeCategory = pathParts[1];
  } else if (urlParams.get('category') && CATEGORY_LABELS[urlParams.get('category')]) {
    activeCategory = urlParams.get('category');
  }
  if (urlParams.get('q')) {
    searchInput.value = urlParams.get('q');
  }

  function updateChipStyles() {
    chips.forEach((chip) => {
      const cat = chip.getAttribute('data-cat');
      const isActive = cat === activeCategory;
      chip.className = `cat-chip px-4 py-1.5 rounded-sm text-[11px] uppercase tracking-[0.14em] font-semibold border whitespace-nowrap transition-all ${
        isActive
          ? 'bg-maroon-800 text-gold-200 border-maroon-800 shadow-sm'
          : 'bg-ivory-pure text-ink-muted border-ivory-border hover:border-gold-500 hover:text-maroon-800'
      }`;
    });
    pageTitle.textContent = activeCategory === 'all' ? 'Our Gold Collections' : CATEGORY_LABELS[activeCategory];
  }

  async function loadProducts() {
    grid.innerHTML = '<div class="col-span-full text-center py-12 text-ink-muted">Curating pure gold pieces...</div>';
    emptyState.classList.add('hidden');
    const params = new URLSearchParams();
    if (activeCategory && activeCategory !== 'all') params.set('category', activeCategory);
    if (puritySelect.value && puritySelect.value !== 'all') params.set('purity', puritySelect.value);
    if (sortSelect.value) params.set('sort', sortSelect.value);
    if (searchInput.value.trim()) params.set('q', searchInput.value.trim());

    try {
      const data = await api(`/api/products?${params.toString()}`);
      countLabel.textContent = `Showing ${data.products.length} BIS Hallmarked gold creation${data.products.length === 1 ? '' : 's'}`;
      if (!data.products.length) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
      }
      grid.innerHTML = data.products.map(productCardHtml).join('');
      bindEnquiryButtons(grid);
      initScrollReveal();
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full text-center py-10 text-red-800">${escapeHtml(err.message)}</div>`;
    }
  }

  function syncUrl() {
    const base = activeCategory === 'all' ? '/collections' : `/collections/${activeCategory}`;
    const q = searchInput.value.trim();
    const target = q ? `${base}?q=${encodeURIComponent(q)}` : base;
    window.history.replaceState({}, '', target);
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      activeCategory = chip.getAttribute('data-cat');
      updateChipStyles();
      syncUrl();
      loadProducts();
    });
  });

  let debounceTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      syncUrl();
      loadProducts();
    }, 260);
  });

  puritySelect.addEventListener('change', loadProducts);
  sortSelect.addEventListener('change', loadProducts);

  const resetAll = () => {
    activeCategory = 'all';
    searchInput.value = '';
    puritySelect.value = 'all';
    sortSelect.value = 'featured';
    updateChipStyles();
    syncUrl();
    loadProducts();
  };
  document.getElementById('col-reset-btn')?.addEventListener('click', resetAll);
  document.getElementById('col-empty-reset')?.addEventListener('click', resetAll);

  updateChipStyles();
  loadProducts();
})();
