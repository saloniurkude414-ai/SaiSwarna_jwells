(async () => {
  await SaiSwarna.ready;
  const { api, toast, escapeHtml, formatINR, formatDate, CATEGORY_LABELS, getUser } = SaiSwarna;

  const guard = document.getElementById('adm-guard');
  const appEl = document.getElementById('adm-app');
  const modal = document.getElementById('adm-modal');
  const modalBody = document.getElementById('adm-modal-body');

  const user = getUser();
  if (!user || user.role !== 'admin') {
    window.location.href = user ? '/admin/login?error=unauthorized' : '/admin/login';
    return;
  }

  guard.classList.add('hidden');
  appEl.classList.remove('hidden');
  document.getElementById('adm-user-email').textContent = user.email;

  const tempBanner = document.getElementById('adm-temp-pw-banner');
  if (user.must_change_password && tempBanner) {
    tempBanner.classList.remove('hidden');
    document.getElementById('adm-goto-pw-btn')?.addEventListener('click', () => {
      switchTab('settings');
      document.getElementById('pw-current')?.focus();
    });
  }

  document.getElementById('adm-logout-btn').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  });

  const openModal = (html) => {
    modalBody.innerHTML = html;
    modal.classList.remove('hidden');
  };
  const closeModal = () => modal.classList.add('hidden');
  document.getElementById('adm-modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Tab switching
  const tabs = Array.from(document.querySelectorAll('.adm-tab'));
  const panels = Array.from(document.querySelectorAll('.adm-panel'));
  function switchTab(name) {
    tabs.forEach((t) => {
      const active = t.getAttribute('data-tab') === name;
      t.className = `adm-tab px-4 py-2 text-xs uppercase tracking-[0.14em] font-semibold rounded-sm whitespace-nowrap transition-all ${
        active ? 'bg-maroon-800 text-gold-200' : 'text-ink-muted hover:bg-ivory-warm hover:text-maroon-900'
      }`;
    });
    panels.forEach((p) => p.classList.toggle('hidden', p.id !== `panel-${name}`));
    if (name === 'overview') loadOverview();
    if (name === 'products') loadProducts();
    if (name === 'orders') loadOrders();
    if (name === 'blogs') loadBlogs();
    if (name === 'enquiries') loadEnquiries();
    if (name === 'users') loadUsers();
    if (name === 'settings') loadSettings();
  }
  window.AdminSwitchTab = switchTab;
  tabs.forEach((t) => t.addEventListener('click', () => switchTab(t.getAttribute('data-tab'))));

  /* ---------------- OVERVIEW ---------------- */
  async function loadOverview() {
    try {
      const data = await api('/api/admin/stats');
      const s = data.stats;
      document.getElementById('adm-kpi-grid').innerHTML = [
        { label: 'Registered Customers', val: s.customers, sub: `${s.users} total accounts` },
        { label: 'Customer Orders', val: s.orders, sub: `${s.pendingOrders} pending confirmation` },
        { label: 'Est. Order Value', val: formatINR(s.orderValue || 0), sub: 'Active non-cancelled orders' },
        { label: 'Gold Products', val: s.products, sub: `${s.inStockProducts} in stock · ${s.newEnquiries} new enq.` }
      ]
        .map(
          (k) => `
          <div class="card-luxury p-5 bg-ivory-pure">
            <p class="text-[10.5px] uppercase tracking-[0.16em] text-gold-700 font-semibold">${k.label}</p>
            <p class="font-display text-3xl sm:text-4xl font-semibold text-maroon-900 mt-1 break-words">${k.val}</p>
            <p class="text-xs text-ink-soft mt-1">${k.sub}</p>
          </div>
        `
        )
        .join('');

      const recentOrdersEl = document.getElementById('adm-recent-orders');
      if (recentOrdersEl) {
        recentOrdersEl.innerHTML = (data.recentOrders || []).length
          ? data.recentOrders
              .map(
                (o) => `
                <div class="p-3.5 border border-ivory-border rounded-sm flex items-center justify-between gap-3">
                  <div class="min-w-0">
                    <p class="font-semibold text-maroon-900 truncate">${escapeHtml(o.order_number)} · ${escapeHtml(o.customer_name)}</p>
                    <p class="text-xs text-ink-soft truncate">${escapeHtml(o.product_name)} (×${o.quantity}) · ${formatINR(o.total_estimate)}</p>
                  </div>
                  <span class="px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-sm bg-gold-100 text-maroon-800 shrink-0">${escapeHtml(o.status)}</span>
                </div>
              `
              )
              .join('')
          : '<p class="text-xs text-ink-muted">No customer orders recorded yet.</p>';
      }

      document.getElementById('adm-recent-enquiries').innerHTML = data.recentEnquiries.length
        ? data.recentEnquiries
            .map(
              (eq) => `
              <div class="p-3.5 border border-ivory-border rounded-sm flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="font-semibold text-maroon-900 truncate">${escapeHtml(eq.name)} — ${escapeHtml(eq.subject)}</p>
                  <p class="text-xs text-ink-soft truncate">${escapeHtml(eq.product_name || eq.email)} · ${escapeHtml(formatDate(eq.created_at))}</p>
                </div>
                <span class="px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-sm bg-gold-100 text-maroon-800 shrink-0">${escapeHtml(eq.status.replace('_', ' '))}</span>
              </div>
            `
            )
            .join('')
        : '<p class="text-xs text-ink-muted">No enquiries yet.</p>';

      const maxCount = Math.max(1, ...data.categoryBreakdown.map((c) => c.count));
      document.getElementById('adm-cat-breakdown').innerHTML = data.categoryBreakdown
        .map(
          (c) => `
          <div>
            <div class="flex justify-between text-xs mb-1">
              <span class="font-medium text-maroon-900">${escapeHtml(CATEGORY_LABELS[c.category] || c.category)}</span>
              <span class="text-ink-soft">${c.count} items</span>
            </div>
            <div class="h-2 rounded-full bg-ivory-warm overflow-hidden">
              <div class="h-full bg-gradient-to-r from-maroon-800 to-gold-500 rounded-full" style="width:${Math.round((c.count / maxCount) * 100)}%"></div>
            </div>
          </div>
        `
        )
        .join('');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ---------------- PRODUCTS ---------------- */
  let cachedProducts = [];
  async function loadProducts() {
    const tbody = document.getElementById('adm-products-tbody');
    tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-8 text-center text-ink-muted">Loading gold products...</td></tr>';
    const data = await api('/api/admin/products');
    cachedProducts = data.products;
    tbody.innerHTML = cachedProducts
      .map(
        (p) => `
        <tr class="hover:bg-ivory/60">
          <td class="px-4 py-3">
            <div class="flex items-center gap-3">
              <img src="${escapeHtml(p.image_url)}" alt="" class="w-12 h-10 object-cover rounded-sm border border-ivory-border shrink-0" />
              <div class="min-w-0">
                <p class="font-semibold text-maroon-900 truncate max-w-[200px]">${escapeHtml(p.name)}</p>
                <p class="text-[11px] text-ink-soft">${escapeHtml(p.sku || '')}</p>
              </div>
            </div>
          </td>
          <td class="px-4 py-3 text-xs">${escapeHtml(CATEGORY_LABELS[p.category] || p.category)}</td>
          <td class="px-4 py-3 text-xs">${escapeHtml(p.purity)}<br/><span class="text-ink-soft">${Number(p.weight_grams).toFixed(1)} g</span></td>
          <td class="px-4 py-3">
            <div class="flex items-center gap-1.5">
              <input type="number" min="1" data-quick-price="${p.id}" value="${p.price_estimate}" class="w-28 rounded-sm border border-ivory-border bg-white px-2 py-1 text-xs font-semibold text-maroon-800 focus:border-gold-500 focus:outline-none" aria-label="Price estimate for ${escapeHtml(p.name)}" />
              <button type="button" data-save-price="${p.id}" class="text-[10px] uppercase tracking-wider font-semibold text-gold-800 hover:text-maroon-900 px-1.5 py-1 border border-gold-400/50 rounded-sm">Save</button>
            </div>
          </td>
          <td class="px-4 py-3 text-[10.5px] uppercase tracking-wider">
            <button type="button" data-toggle-stock="${p.id}" data-next-stock="${p.in_stock ? 0 : 1}" class="px-2.5 py-1 rounded-sm font-semibold transition-colors ${p.in_stock ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200' : 'bg-amber-100 text-amber-900 hover:bg-amber-200'}">${p.in_stock ? 'In Stock' : 'Made to Order'}</button>
            ${p.featured ? '<span class="ml-1 px-2 py-0.5 rounded-sm bg-gold-100 text-gold-900">★</span>' : ''}
          </td>
          <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
            <button type="button" data-edit-prod="${p.id}" class="text-xs font-semibold text-maroon-800 hover:underline">Edit</button>
            <button type="button" data-del-prod="${p.id}" class="text-xs font-semibold text-red-700 hover:underline">Delete</button>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('[data-save-price]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-save-price'));
        const input = tbody.querySelector(`[data-quick-price="${id}"]`);
        try {
          await api(`/api/admin/products/${id}/quick`, {
            method: 'PATCH',
            body: { price_estimate: Number(input.value) }
          });
          toast('Product price updated.');
          loadProducts();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
    tbody.querySelectorAll('[data-toggle-stock]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-toggle-stock'));
        const nextStock = Number(btn.getAttribute('data-next-stock'));
        try {
          await api(`/api/admin/products/${id}/quick`, {
            method: 'PATCH',
            body: { in_stock: Boolean(nextStock) }
          });
          toast('Product stock status updated.');
          loadProducts();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
    tbody.querySelectorAll('[data-edit-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = cachedProducts.find((x) => x.id === Number(btn.getAttribute('data-edit-prod')));
        if (prod) openProductForm(prod);
      });
    });
    tbody.querySelectorAll('[data-del-prod]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-del-prod'));
        if (!confirm('Delete this gold product permanently?')) return;
        try {
          await api(`/api/admin/products/${id}`, { method: 'DELETE' });
          toast('Gold product deleted.');
          loadProducts();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function openProductForm(p = null) {
    const isEdit = Boolean(p);
    openModal(`
      <h2 class="font-display text-3xl text-maroon-900 font-semibold mb-4">${isEdit ? 'Edit Gold Product' : 'Add New Gold Product'}</h2>
      <form id="prod-form" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Product Name *</label>
            <input id="pf-name" type="text" required class="input-royal" value="${escapeHtml(p?.name || '')}" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Gold Category *</label>
            <select id="pf-category" class="input-royal">
              ${Object.entries(CATEGORY_LABELS)
                .map(([k, lbl]) => `<option value="${k}" ${p?.category === k ? 'selected' : ''}>${lbl}</option>`)
                .join('')}
            </select>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Purity</label>
            <select id="pf-purity" class="input-royal">
              <option value="22K (916)" ${!p || p.purity === '22K (916)' ? 'selected' : ''}>22K (916)</option>
              <option value="18K (750)" ${p?.purity === '18K (750)' ? 'selected' : ''}>18K (750)</option>
              <option value="24K (999)" ${p?.purity === '24K (999)' ? 'selected' : ''}>24K (999)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Weight (grams) *</label>
            <input id="pf-weight" type="number" step="0.1" min="0.1" required class="input-royal" value="${p?.weight_grams || ''}" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Est. Price (INR) *</label>
            <input id="pf-price" type="number" min="1" required class="input-royal" value="${p?.price_estimate || ''}" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">SKU</label>
            <input id="pf-sku" type="text" class="input-royal" value="${escapeHtml(p?.sku || '')}" placeholder="Auto if blank" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Making Style</label>
            <input id="pf-style" type="text" class="input-royal" value="${escapeHtml(p?.making_style || 'Antique Handcrafted')}" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Badge</label>
            <input id="pf-badge" type="text" class="input-royal" value="${escapeHtml(p?.badge || '')}" placeholder="e.g. Bestseller" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Short Description *</label>
          <input id="pf-short" type="text" required class="input-royal" value="${escapeHtml(p?.short_description || '')}" />
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Full Description</label>
          <textarea id="pf-desc" rows="3" class="input-royal">${escapeHtml(p?.description || '')}</textarea>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Image URL *</label>
            <input id="pf-img" type="text" required class="input-royal" value="${escapeHtml(p?.image_url || '/images/prod-lakshmi-haar.webp')}" />
            <input id="pf-file" type="file" accept="image/png,image/jpeg,image/webp" class="mt-2 text-xs" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Image ALT Text (SEO)</label>
            <input id="pf-alt" type="text" class="input-royal" value="${escapeHtml(p?.image_alt || '')}" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Additional Product Angles (comma-separated URLs)</label>
          <input id="pf-gallery" type="text" class="input-royal" value="${escapeHtml((() => {
            if (!p?.gallery_images) return '';
            try { return (typeof p.gallery_images === 'string' ? JSON.parse(p.gallery_images) : p.gallery_images).join(', '); } catch { return ''; }
          })())}" placeholder="/images/angle1.webp, /images/angle2.webp" />
        </div>
        <div class="flex flex-wrap gap-6 pt-1 text-xs font-medium text-maroon-900">
          <label class="flex items-center gap-2 cursor-pointer"><input id="pf-featured" type="checkbox" class="accent-maroon-800" ${p?.featured ? 'checked' : ''} /> Featured on Home</label>
          <label class="flex items-center gap-2 cursor-pointer"><input id="pf-stock" type="checkbox" class="accent-maroon-800" ${!p || p.in_stock ? 'checked' : ''} /> In Showroom Stock</label>
        </div>
        <div class="flex justify-end gap-3 pt-3 border-t border-ivory-border">
          <button type="button" id="pf-cancel" class="btn-outline-maroon !py-2 !px-4">Cancel</button>
          <button type="submit" class="btn-maroon !py-2 !px-6">${isEdit ? 'Save Changes' : 'Create Product'}</button>
        </div>
      </form>
    `);

    document.getElementById('pf-cancel').addEventListener('click', closeModal);
    document.getElementById('pf-file').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await api('/api/admin/upload', { method: 'POST', body: { image: reader.result } });
          document.getElementById('pf-img').value = res.url;
          toast('Image uploaded successfully.');
        } catch (err) {
          toast(err.message, 'error');
        }
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('prod-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('pf-name').value.trim(),
        category: document.getElementById('pf-category').value,
        purity: document.getElementById('pf-purity').value,
        weight_grams: Number(document.getElementById('pf-weight').value),
        price_estimate: Number(document.getElementById('pf-price').value),
        sku: document.getElementById('pf-sku').value.trim(),
        making_style: document.getElementById('pf-style').value.trim(),
        badge: document.getElementById('pf-badge').value.trim(),
        short_description: document.getElementById('pf-short').value.trim(),
        description: document.getElementById('pf-desc').value.trim(),
        image_url: document.getElementById('pf-img').value.trim(),
        image_alt: document.getElementById('pf-alt').value.trim(),
        gallery_images: document.getElementById('pf-gallery').value.split(',').map((s) => s.trim()).filter(Boolean),
        featured: document.getElementById('pf-featured').checked,
        in_stock: document.getElementById('pf-stock').checked
      };
      try {
        if (isEdit) {
          await api(`/api/admin/products/${p.id}`, { method: 'PUT', body: payload });
          toast('Gold product updated.');
        } else {
          await api('/api/admin/products', { method: 'POST', body: payload });
          toast('Gold product created.');
        }
        closeModal();
        loadProducts();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }
  document.getElementById('btn-add-product').addEventListener('click', () => openProductForm(null));

  /* ---------------- CUSTOMER ORDERS ---------------- */
  let cachedOrders = [];
  async function loadOrders() {
    const statusFilter = document.getElementById('adm-order-filter').value;
    const tbody = document.getElementById('adm-orders-tbody');
    tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-8 text-center text-ink-muted">Loading customer orders...</td></tr>';
    const data = await api(`/api/admin/orders?status=${encodeURIComponent(statusFilter)}`);
    cachedOrders = data.orders;
    if (!cachedOrders.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-8 text-center text-ink-muted">No customer orders found for this status.</td></tr>';
      return;
    }
    tbody.innerHTML = cachedOrders
      .map(
        (o) => `
        <tr class="hover:bg-ivory/60">
          <td class="px-4 py-3 whitespace-nowrap">
            <p class="font-semibold text-maroon-900">${escapeHtml(o.order_number)}</p>
            <p class="text-[11px] text-ink-soft">${escapeHtml(formatDate(o.created_at))}</p>
          </td>
          <td class="px-4 py-3">
            <p class="font-semibold text-ink">${escapeHtml(o.customer_name)}</p>
            <p class="text-[11px] text-ink-soft">${escapeHtml(o.customer_email)}</p>
            ${o.customer_phone ? `<p class="text-[11px] text-ink-soft">${escapeHtml(o.customer_phone)}</p>` : ''}
          </td>
          <td class="px-4 py-3">
            <p class="font-medium text-maroon-900">${escapeHtml(o.product_name)} <span class="text-xs text-ink-soft">×${o.quantity}</span></p>
            <p class="text-[11px] text-ink-soft">${escapeHtml(o.purity)} · ${Number(o.weight_grams || 0).toFixed(1)} g</p>
          </td>
          <td class="px-4 py-3 font-semibold text-maroon-800 whitespace-nowrap">${formatINR(o.total_estimate)}</td>
          <td class="px-4 py-3">
            <select data-order-status="${o.id}" class="input-royal !w-auto !py-1.5 !px-2.5 text-xs">
              <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="confirmed" ${o.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
              <option value="crafting" ${o.status === 'crafting' ? 'selected' : ''}>Crafting</option>
              <option value="ready" ${o.status === 'ready' ? 'selected' : ''}>Ready for Pickup</option>
              <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Delivered</option>
              <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </td>
          <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
            <button type="button" data-view-order="${o.id}" class="text-xs font-semibold text-maroon-800 hover:underline">Details</button>
            <button type="button" data-del-order="${o.id}" class="text-xs font-semibold text-red-700 hover:underline">Delete</button>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await api(`/api/admin/orders/${sel.getAttribute('data-order-status')}`, {
            method: 'PUT',
            body: { status: sel.value }
          });
          toast('Order status updated.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
    tbody.querySelectorAll('[data-view-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const o = cachedOrders.find((x) => x.id === Number(btn.getAttribute('data-view-order')));
        if (!o) return;
        openModal(`
          <h2 class="font-display text-3xl text-maroon-900 font-semibold mb-1">Order ${escapeHtml(o.order_number)}</h2>
          <p class="text-xs text-ink-soft mb-4">Placed on ${escapeHtml(formatDate(o.created_at))}</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-4 bg-ivory p-4 rounded-sm border border-ivory-border">
            <div><span class="text-[10px] uppercase tracking-wider text-ink-soft block">Customer</span><strong>${escapeHtml(o.customer_name)}</strong><br/>${escapeHtml(o.customer_email)}<br/>${escapeHtml(o.customer_phone || '—')}</div>
            <div><span class="text-[10px] uppercase tracking-wider text-ink-soft block">Gold Item</span><strong>${escapeHtml(o.product_name)} ×${o.quantity}</strong><br/>${escapeHtml(o.purity)} · ${Number(o.weight_grams || 0).toFixed(1)} g<br/><strong class="text-maroon-800">${formatINR(o.total_estimate)}</strong></div>
          </div>
          <form id="edit-order-form" class="space-y-4">
            <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Status</label>
              <select id="eo-status" class="input-royal">
                <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="confirmed" ${o.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                <option value="crafting" ${o.status === 'crafting' ? 'selected' : ''}>Crafting</option>
                <option value="ready" ${o.status === 'ready' ? 'selected' : ''}>Ready for Pickup</option>
                <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
              </select>
            </div>
            <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Shipping / Pickup Address</label><input id="eo-addr" type="text" class="input-royal" value="${escapeHtml(o.shipping_address || '')}" /></div>
            <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Order Notes</label><textarea id="eo-notes" rows="3" class="input-royal">${escapeHtml(o.notes || '')}</textarea></div>
            <div class="flex justify-end gap-3 pt-2"><button type="submit" class="btn-maroon">Save Order Changes</button></div>
          </form>
        `);
        document.getElementById('edit-order-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api(`/api/admin/orders/${o.id}`, {
              method: 'PUT',
              body: {
                status: document.getElementById('eo-status').value,
                shipping_address: document.getElementById('eo-addr').value.trim(),
                notes: document.getElementById('eo-notes').value.trim()
              }
            });
            toast('Order updated.');
            closeModal();
            loadOrders();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
    });
    tbody.querySelectorAll('[data-del-order]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this customer order record?')) return;
        try {
          await api(`/api/admin/orders/${btn.getAttribute('data-del-order')}`, { method: 'DELETE' });
          toast('Order deleted.');
          loadOrders();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }
  document.getElementById('adm-order-filter').addEventListener('change', loadOrders);
  document.getElementById('btn-add-order').addEventListener('click', async () => {
    const prods = cachedProducts.length ? cachedProducts : (await api('/api/admin/products')).products;
    openModal(`
      <h2 class="font-display text-3xl text-maroon-900 font-semibold mb-4">Record Showroom Order</h2>
      <form id="new-order-form" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Customer Name *</label><input id="no-name" type="text" required class="input-royal" /></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Email *</label><input id="no-email" type="email" required class="input-royal" /></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Phone</label><input id="no-phone" type="tel" class="input-royal" /></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Quantity</label><input id="no-qty" type="number" min="1" value="1" class="input-royal" /></div>
        </div>
        <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Gold Product *</label>
          <select id="no-prod" class="input-royal">${prods.map((pr) => `<option value="${pr.id}">${escapeHtml(pr.name)} — ${formatINR(pr.price_estimate)}</option>`).join('')}</select>
        </div>
        <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Delivery / Pickup Address</label><input id="no-addr" type="text" class="input-royal" /></div>
        <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Notes</label><textarea id="no-notes" rows="2" class="input-royal"></textarea></div>
        <div class="flex justify-end gap-3 pt-2"><button type="submit" class="btn-gold">Save Order</button></div>
      </form>
    `);
    document.getElementById('new-order-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/orders', {
          method: 'POST',
          body: {
            customer_name: document.getElementById('no-name').value.trim(),
            customer_email: document.getElementById('no-email').value.trim(),
            customer_phone: document.getElementById('no-phone').value.trim(),
            quantity: Number(document.getElementById('no-qty').value) || 1,
            product_id: Number(document.getElementById('no-prod').value),
            shipping_address: document.getElementById('no-addr').value.trim(),
            notes: document.getElementById('no-notes').value.trim()
          }
        });
        toast('Customer order recorded.');
        closeModal();
        loadOrders();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  /* ---------------- BLOGS ---------------- */
  let cachedBlogs = [];
  async function loadBlogs() {
    const tbody = document.getElementById('adm-blogs-tbody');
    const data = await api('/api/admin/blogs');
    cachedBlogs = data.blogs;
    tbody.innerHTML = cachedBlogs
      .map(
        (b) => `
        <tr class="hover:bg-ivory/60">
          <td class="px-4 py-3">
            <a href="/blog/${escapeHtml(b.slug)}" target="_blank" class="font-semibold text-maroon-900 hover:underline">${escapeHtml(b.title)}</a>
            <p class="text-[11px] text-ink-soft">/blog/${escapeHtml(b.slug)}</p>
          </td>
          <td class="px-4 py-3 text-xs">${escapeHtml(b.category)}</td>
          <td class="px-4 py-3 text-xs text-ink-muted">${escapeHtml(b.author.split(',')[0])}</td>
          <td class="px-4 py-3 text-[10.5px] uppercase tracking-wider">
            <span class="px-2 py-0.5 rounded-sm ${b.published ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200 text-stone-700'}">${b.published ? 'Published' : 'Draft'}</span>
          </td>
          <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
            <button type="button" data-edit-blog="${b.id}" class="text-xs font-semibold text-maroon-800 hover:underline">Edit</button>
            <button type="button" data-del-blog="${b.id}" class="text-xs font-semibold text-red-700 hover:underline">Delete</button>
          </td>
        </tr>
      `
      )
      .join('');
    tbody.querySelectorAll('[data-edit-blog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = cachedBlogs.find((x) => x.id === Number(btn.getAttribute('data-edit-blog')));
        if (b) openBlogForm(b);
      });
    });
    tbody.querySelectorAll('[data-del-blog]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this blog article permanently?')) return;
        try {
          await api(`/api/admin/blogs/${btn.getAttribute('data-del-blog')}`, { method: 'DELETE' });
          toast('Blog article deleted.');
          loadBlogs();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function openBlogForm(b = null) {
    const isEdit = Boolean(b);
    openModal(`
      <h2 class="font-display text-3xl text-maroon-900 font-semibold mb-4">${isEdit ? 'Edit SEO Blog Article' : 'Write New SEO Blog'}</h2>
      <form id="blog-form" class="space-y-4">
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Article Title *</label>
          <input id="bf-title" type="text" required class="input-royal" value="${escapeHtml(b?.title || '')}" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Category</label>
            <input id="bf-cat" type="text" class="input-royal" value="${escapeHtml(b?.category || 'Gold Guide')}" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Author</label>
            <input id="bf-author" type="text" class="input-royal" value="${escapeHtml(b?.author || 'SaiSwarna Editorial')}" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Read Time</label>
            <input id="bf-read" type="text" class="input-royal" value="${escapeHtml(b?.read_time || '5 min read')}" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Excerpt *</label>
          <textarea id="bf-excerpt" rows="2" required class="input-royal">${escapeHtml(b?.excerpt || '')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Content (HTML Supported) *</label>
          <textarea id="bf-content" rows="7" required class="input-royal font-mono text-xs">${escapeHtml(b?.content || '<p>Write your pure gold insights here...</p>')}</textarea>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Image URL</label>
            <input id="bf-img" type="text" class="input-royal" value="${escapeHtml(b?.image_url || '/images/prod-lakshmi-haar.webp')}" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Image ALT Text</label>
            <input id="bf-alt" type="text" class="input-royal" value="${escapeHtml(b?.image_alt || '')}" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Meta Title (SEO)</label>
            <input id="bf-mtitle" type="text" class="input-royal" value="${escapeHtml(b?.meta_title || '')}" />
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Meta Keywords</label>
            <input id="bf-mkeys" type="text" class="input-royal" value="${escapeHtml(b?.meta_keywords || '')}" />
          </div>
        </div>
        <label class="flex items-center gap-2 text-xs font-medium text-maroon-900"><input id="bf-pub" type="checkbox" class="accent-maroon-800" ${!b || b.published ? 'checked' : ''} /> Published (visible publicly &amp; in sitemap.xml)</label>
        <div class="flex justify-end gap-3 pt-3 border-t border-ivory-border">
          <button type="button" id="bf-cancel" class="btn-outline-maroon !py-2 !px-4">Cancel</button>
          <button type="submit" class="btn-maroon !py-2 !px-6">${isEdit ? 'Update Blog' : 'Publish Blog'}</button>
        </div>
      </form>
    `);
    document.getElementById('bf-cancel').addEventListener('click', closeModal);
    document.getElementById('blog-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        title: document.getElementById('bf-title').value.trim(),
        category: document.getElementById('bf-cat').value.trim(),
        author: document.getElementById('bf-author').value.trim(),
        read_time: document.getElementById('bf-read').value.trim(),
        excerpt: document.getElementById('bf-excerpt').value.trim(),
        content: document.getElementById('bf-content').value.trim(),
        image_url: document.getElementById('bf-img').value.trim(),
        image_alt: document.getElementById('bf-alt').value.trim(),
        meta_title: document.getElementById('bf-mtitle').value.trim(),
        meta_keywords: document.getElementById('bf-mkeys').value.trim(),
        published: document.getElementById('bf-pub').checked
      };
      try {
        if (isEdit) {
          await api(`/api/admin/blogs/${b.id}`, { method: 'PUT', body: payload });
          toast('Blog article updated.');
        } else {
          await api('/api/admin/blogs', { method: 'POST', body: payload });
          toast('Blog article published.');
        }
        closeModal();
        loadBlogs();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }
  document.getElementById('btn-add-blog').addEventListener('click', () => openBlogForm(null));

  /* ---------------- ENQUIRIES ---------------- */
  async function loadEnquiries() {
    const statusFilter = document.getElementById('adm-enq-filter').value;
    const list = document.getElementById('adm-enquiries-list');
    const data = await api(`/api/admin/enquiries?status=${encodeURIComponent(statusFilter)}`);
    if (!data.enquiries.length) {
      list.innerHTML = '<div class="card-luxury p-8 text-center text-ink-muted">No enquiries found for this filter.</div>';
      return;
    }
    list.innerHTML = data.enquiries
      .map(
        (eq) => `
        <div class="card-luxury p-5 bg-ivory-pure space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 class="font-display text-2xl text-maroon-900 font-semibold">${escapeHtml(eq.subject)}</h3>
              <p class="text-xs text-ink-muted">${escapeHtml(eq.name)} · <a href="mailto:${escapeHtml(eq.email)}" class="underline">${escapeHtml(eq.email)}</a>${eq.phone ? ' · ' + escapeHtml(eq.phone) : ''} · ${escapeHtml(formatDate(eq.created_at))}</p>
              ${eq.product_name ? `<p class="text-xs text-gold-800 font-semibold mt-0.5">Product: ${escapeHtml(eq.product_name)}</p>` : ''}
            </div>
            <div class="flex items-center gap-2">
              <select data-enq-status="${eq.id}" class="input-royal !w-auto !py-1.5 !px-3 text-xs">
                <option value="new" ${eq.status === 'new' ? 'selected' : ''}>New</option>
                <option value="in_progress" ${eq.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                <option value="resolved" ${eq.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                <option value="closed" ${eq.status === 'closed' ? 'selected' : ''}>Closed</option>
              </select>
              <button type="button" data-del-enq="${eq.id}" class="text-xs font-semibold text-red-700 hover:underline px-2">Delete</button>
            </div>
          </div>
          <p class="text-sm text-ink bg-ivory/70 border border-ivory-border rounded-sm p-3.5">${escapeHtml(eq.message)}</p>
        </div>
      `
      )
      .join('');

    list.querySelectorAll('[data-enq-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await api(`/api/admin/enquiries/${sel.getAttribute('data-enq-status')}`, {
            method: 'PUT',
            body: { status: sel.value }
          });
          toast('Enquiry status updated.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
    list.querySelectorAll('[data-del-enq]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this enquiry?')) return;
        try {
          await api(`/api/admin/enquiries/${btn.getAttribute('data-del-enq')}`, { method: 'DELETE' });
          toast('Enquiry deleted.');
          loadEnquiries();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }
  document.getElementById('adm-enq-filter').addEventListener('change', loadEnquiries);

  /* ---------------- USERS / CUSTOMERS ---------------- */
  let cachedUsers = [];
  async function loadUsers() {
    const tbody = document.getElementById('adm-users-tbody');
    const data = await api('/api/admin/users');
    cachedUsers = data.users;
    tbody.innerHTML = cachedUsers
      .map(
        (u) => `
        <tr class="hover:bg-ivory/60">
          <td class="px-4 py-3">
            <p class="font-semibold text-maroon-900">${escapeHtml(u.name)}</p>
            <p class="text-[11px] text-ink-soft">${escapeHtml(u.email)}</p>
          </td>
          <td class="px-4 py-3 text-xs">${escapeHtml(u.phone || '—')}</td>
          <td class="px-4 py-3">
            <span class="px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-sm ${u.role === 'admin' ? 'bg-maroon-800 text-gold-200' : 'bg-ivory-warm text-ink-muted'}">${escapeHtml(u.role === 'admin' ? 'Admin' : 'Customer')}</span>
          </td>
          <td class="px-4 py-3 text-xs">${u.order_count || 0} orders / ${u.enquiry_count || 0} enq.</td>
          <td class="px-4 py-3 text-xs">${u.is_active ? '<span class="text-emerald-800 font-semibold">Active</span>' : '<span class="text-red-800 font-semibold">Disabled</span>'}</td>
          <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
            <button type="button" data-edit-user="${u.id}" class="text-xs font-semibold text-gold-800 hover:underline">Edit</button>
            ${u.id !== user.id
              ? `<button type="button" data-toggle-user="${u.id}" data-next="${u.is_active ? 0 : 1}" class="text-xs font-semibold text-maroon-800 hover:underline">${u.is_active ? 'Disable' : 'Enable'}</button>
                 <button type="button" data-del-user="${u.id}" class="text-xs font-semibold text-red-700 hover:underline">Delete</button>`
              : '<span class="text-[11px] text-ink-soft">(You)</span>'}
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('[data-edit-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const u = cachedUsers.find((x) => x.id === Number(btn.getAttribute('data-edit-user')));
        if (!u) return;
        const isSelf = u.id === user.id;
        openModal(`
          <h2 class="font-display text-3xl text-maroon-900 font-semibold mb-4">Manage Customer Information</h2>
          <form id="edit-user-form" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Full Name *</label><input id="eu-name" type="text" required class="input-royal" value="${escapeHtml(u.name)}" /></div>
              <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Phone</label><input id="eu-phone" type="tel" class="input-royal" value="${escapeHtml(u.phone || '')}" /></div>
            </div>
            <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Email *</label><input id="eu-email" type="email" required class="input-royal" value="${escapeHtml(u.email)}" /></div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Role</label>
                <select id="eu-role" class="input-royal" ${isSelf ? 'disabled' : ''}>
                  <option value="user" ${u.role === 'user' ? 'selected' : ''}>Customer</option>
                  <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                </select>
              </div>
              <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Reset Password (optional)</label><input id="eu-pass" type="password" minlength="6" placeholder="Leave blank to keep" class="input-royal" /></div>
            </div>
            <div class="flex justify-end gap-3 pt-2"><button type="submit" class="btn-maroon">Save Customer Details</button></div>
          </form>
        `);
        document.getElementById('edit-user-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const body = {
            name: document.getElementById('eu-name').value.trim(),
            email: document.getElementById('eu-email').value.trim(),
            phone: document.getElementById('eu-phone').value.trim(),
            role: isSelf ? u.role : document.getElementById('eu-role').value
          };
          const newPw = document.getElementById('eu-pass').value;
          if (newPw) body.password = newPw;
          try {
            await api(`/api/admin/users/${u.id}`, { method: 'PUT', body });
            toast('Customer information updated.');
            closeModal();
            loadUsers();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
    });

    tbody.querySelectorAll('[data-toggle-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/admin/users/${btn.getAttribute('data-toggle-user')}`, {
            method: 'PUT',
            body: { is_active: Number(btn.getAttribute('data-next')) }
          });
          toast('User status updated.');
          loadUsers();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
    tbody.querySelectorAll('[data-del-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this user account?')) return;
        try {
          await api(`/api/admin/users/${btn.getAttribute('data-del-user')}`, { method: 'DELETE' });
          toast('User deleted.');
          loadUsers();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  document.getElementById('btn-add-user').addEventListener('click', () => {
    openModal(`
      <h2 class="font-display text-3xl text-maroon-900 font-semibold mb-4">Create User Account</h2>
      <form id="new-user-form" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Full Name *</label><input id="uf-name" type="text" required class="input-royal" /></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Role</label><select id="uf-role" class="input-royal"><option value="user">Customer</option><option value="admin">Admin</option></select></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Email *</label><input id="uf-email" type="email" required class="input-royal" /></div>
          <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Phone</label><input id="uf-phone" type="tel" class="input-royal" /></div>
        </div>
        <div><label class="block text-xs font-semibold uppercase tracking-wider text-maroon-900 mb-1">Password *</label><input id="uf-pass" type="password" required minlength="6" class="input-royal" /></div>
        <div class="flex justify-end gap-3 pt-3"><button type="submit" class="btn-maroon">Create User</button></div>
      </form>
    `);
    document.getElementById('new-user-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/admin/users', {
          method: 'POST',
          body: {
            name: document.getElementById('uf-name').value.trim(),
            role: document.getElementById('uf-role').value,
            email: document.getElementById('uf-email').value.trim(),
            phone: document.getElementById('uf-phone').value.trim(),
            password: document.getElementById('uf-pass').value
          }
        });
        toast('User created.');
        closeModal();
        loadUsers();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  /* ---------------- SETTINGS ---------------- */
  async function loadSettings() {
    const data = await api('/api/admin/stats');
    const st = data.settings || {};
    document.getElementById('set-rate-24k').value = st.rate_24k || 8250;
    document.getElementById('set-rate-22k').value = st.rate_22k || 7565;
    document.getElementById('set-rate-18k').value = st.rate_18k || 6190;
    document.getElementById('set-phone').value = st.showroom_phone || '';
    document.getElementById('set-email').value = st.showroom_email || '';
    document.getElementById('set-address').value = st.showroom_address || '';
    document.getElementById('set-hours').value = st.showroom_hours || '';
  }

  document.getElementById('adm-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/settings', {
        method: 'PUT',
        body: {
          rate_24k: document.getElementById('set-rate-24k').value,
          rate_22k: document.getElementById('set-rate-22k').value,
          rate_18k: document.getElementById('set-rate-18k').value,
          showroom_phone: document.getElementById('set-phone').value.trim(),
          showroom_email: document.getElementById('set-email').value.trim(),
          showroom_address: document.getElementById('set-address').value.trim(),
          showroom_hours: document.getElementById('set-hours').value.trim()
        }
      });
      toast('Gold rates and showroom settings saved.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // Change Admin Password (bcrypt hashed on server, invalidates other sessions)
  document.getElementById('adm-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cur = document.getElementById('pw-current').value;
    const next = document.getElementById('pw-new').value;
    const confirmPw = document.getElementById('pw-confirm').value;
    if (next !== confirmPw) {
      toast('New password and confirmation do not match.', 'error');
      return;
    }
    try {
      const res = await api('/api/auth/change-password', {
        method: 'POST',
        body: { current_password: cur, new_password: next }
      });
      toast(res.message);
      tempBanner?.classList.add('hidden');
      e.target.reset();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  switchTab('overview');
})();
