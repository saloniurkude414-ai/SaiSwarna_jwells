/* SaiSwarna Jewellers — Shared UI, Auth, Cookie Consent, Enquiry Modal & Animations */

window.SaiSwarna = (() => {
  const CATEGORY_LABELS = {
    necklaces: 'Gold Necklaces',
    chains: 'Gold Chains',
    earrings: 'Gold Earrings',
    bangles: 'Gold Bangles',
    rings: 'Gold Rings',
    mangalsutra: 'Gold Mangalsutra',
    bridal: 'Bridal Jewellery'
  };

  let currentUser = null;
  let publicSettings = {};

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(value) {
    const num = Number(value) || 0;
    return '₹' + Math.round(num).toLocaleString('en-IN');
  }

  function formatDate(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr.includes('T') ? isoStr : isoStr.replace(' ', 'T') + 'Z');
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  async function api(url, options = {}) {
    const opts = {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    };
    if (opts.body && typeof opts.body !== 'string') {
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  /* Toast Notification */
  function toast(message, type = 'success') {
    let wrap = document.getElementById('ss-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'ss-toast-wrap';
      wrap.className = 'fixed top-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    const bg = type === 'error'
      ? 'bg-red-950 border-red-400/60 text-red-50'
      : 'bg-maroon-900 border-gold-400/70 text-gold-100';
    el.className = `pointer-events-auto border px-4 py-3 rounded-sm shadow-royal text-sm flex items-start gap-3 animate-modal-in ${bg}`;
    el.innerHTML = `
      <span class="mt-0.5 shrink-0 text-gold-400">${type === 'error' ? '✕' : '✦'}</span>
      <span class="leading-snug">${escapeHtml(message)}</span>
    `;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(12px)';
      el.style.transition = 'all 0.3s ease';
      setTimeout(() => el.remove(), 320);
    }, 3800);
  }

  /* Build Shared Header */
  function renderHeader() {
    const headerHost = document.getElementById('site-header');
    if (!headerHost) return;
    const path = window.location.pathname;
    const navItems = [
      { href: '/', label: 'Home', match: (p) => p === '/' },
      { href: '/collections', label: 'Collections', match: (p) => p.startsWith('/collections') || p.startsWith('/product') },
      { href: '/about', label: 'About Us', match: (p) => p.startsWith('/about') },
      { href: '/blogs', label: 'Journal', match: (p) => p.startsWith('/blog') },
      { href: '/contact', label: 'Contact', match: (p) => p.startsWith('/contact') }
    ];

    const r24 = formatINR(publicSettings.rate_24k || 8250);
    const r22 = formatINR(publicSettings.rate_22k || 7565);
    const r18 = formatINR(publicSettings.rate_18k || 6190);

    headerHost.innerHTML = `
      <!-- Top Gold Purity & Rate Strip -->
      <div class="bg-maroon-950 text-gold-200/90 border-b border-gold-500/20 text-[11px] tracking-[0.14em] uppercase">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-4 overflow-x-auto whitespace-nowrap">
            <span class="inline-flex items-center gap-1.5 text-gold-300 font-medium">
              <span class="w-1.5 h-1.5 rounded-full bg-gold-400"></span>
              BIS 916 Hallmarked Pure Gold Only
            </span>
            <span class="hidden sm:inline text-gold-500/40">|</span>
            <span class="hidden sm:inline">24K: <strong class="text-gold-100" id="ss-rate-24k">${r24}</strong>/g</span>
            <span class="text-gold-500/40">|</span>
            <span>22K (916): <strong class="text-gold-100" id="ss-rate-22k">${r22}</strong>/g</span>
            <span class="hidden md:inline text-gold-500/40">|</span>
            <span class="hidden md:inline">18K: <strong class="text-gold-100" id="ss-rate-18k">${r18}</strong>/g</span>
          </div>
          <div class="hidden lg:flex items-center gap-4 text-gold-200/80">
            <a href="/contact" class="hover:text-gold-300 transition-colors">Book Private Viewing</a>
          </div>
        </div>
      </div>

      <!-- Main Navigation -->
      <header class="sticky top-0 z-40 header-glass border-b border-gold-500/25 shadow-md">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <a href="/" class="flex items-center gap-3 shrink-0 group" aria-label="SaiSwarna Jewellers Home">
            <img src="/assets/logo-mark.svg" alt="SaiSwarna Jewellers Lotus Gold Emblem" class="w-12 h-12 transition-transform duration-500 group-hover:scale-105" width="48" height="48" />
            <div class="leading-none">
              <span class="block font-display text-2xl sm:text-[1.7rem] font-semibold tracking-[0.06em] text-gold-gradient">SaiSwarna</span>
              <span class="block text-[9.5px] uppercase tracking-[0.38em] text-gold-200/85 mt-0.5 pl-0.5">Jewellers</span>
            </div>
          </a>

          <nav class="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
            ${navItems
              .map((item) => {
                const active = item.match(path);
                return `<a href="${item.href}" class="relative text-xs uppercase tracking-[0.18em] font-medium py-1 transition-colors ${
                  active ? 'text-gold-300' : 'text-ivory/85 hover:text-gold-200'
                }">
                  ${item.label}
                  ${active ? '<span class="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-gradient-to-r from-transparent via-gold-400 to-transparent"></span>' : ''}
                </a>`;
              })
              .join('')}
          </nav>

          <div class="flex items-center gap-2.5 sm:gap-3">
            <button type="button" data-open-enquiry class="hidden sm:inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-gold-200 border border-gold-400/45 px-3.5 py-2 rounded-sm hover:bg-gold-500/15 transition-colors">
              Enquire
            </button>
            <div id="ss-auth-slot" class="flex items-center gap-2">
              <a href="/login" class="btn-gold !py-2 !px-4 !text-[11px]">Sign In</a>
            </div>
            <button id="ss-mobile-toggle" type="button" class="lg:hidden p-2 text-gold-200 hover:text-gold-100 border border-gold-500/30 rounded-sm" aria-label="Toggle Menu" aria-expanded="false">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Mobile Drawer -->
        <div id="ss-mobile-menu" class="hidden lg:hidden border-t border-gold-500/20 bg-maroon-950/98 px-5 py-5 space-y-3">
          ${navItems
            .map(
              (item) => `<a href="${item.href}" class="block py-2 text-sm uppercase tracking-[0.18em] border-b border-gold-500/10 ${
                item.match(path) ? 'text-gold-300 font-semibold' : 'text-ivory/85'
              }">${item.label}</a>`
            )
            .join('')}
          <div class="pt-3 flex flex-wrap gap-2">
            <button type="button" data-open-enquiry class="btn-outline-gold flex-1 !py-2.5 !text-[11px]">Gold Enquiry</button>
            <a href="/collections" class="btn-gold flex-1 !py-2.5 !text-[11px]">Browse Gold</a>
          </div>
          <div id="ss-mobile-auth-slot" class="pt-2 flex flex-wrap gap-2"></div>
        </div>
      </header>
    `;

    const toggleBtn = document.getElementById('ss-mobile-toggle');
    const mobileMenu = document.getElementById('ss-mobile-menu');
    toggleBtn?.addEventListener('click', () => {
      const expanded = mobileMenu.classList.toggle('hidden');
      toggleBtn.setAttribute('aria-expanded', String(!expanded));
    });

    headerHost.querySelectorAll('[data-open-enquiry]').forEach((btn) => {
      btn.addEventListener('click', () => openEnquiryModal());
    });
  }

  function updateAuthUI() {
    const slot = document.getElementById('ss-auth-slot');
    const mobileSlot = document.getElementById('ss-mobile-auth-slot');
    if (!slot) return;

    if (currentUser) {
      const isAdmin = currentUser.role === 'admin';
      const firstName = escapeHtml(currentUser.name.split(' ')[0]);
      slot.innerHTML = `
        ${isAdmin ? `<a href="/admin" class="hidden sm:inline-flex items-center gap-1 rounded-sm bg-gold-500/20 border border-gold-400/50 px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-gold-200 hover:bg-gold-500/30 transition-colors">Admin</a>` : ''}
        <a href="${isAdmin ? '/admin' : '/account'}" class="inline-flex items-center gap-2 rounded-sm border border-gold-400/35 px-3 py-2 text-xs text-ivory/90 hover:border-gold-300 transition-colors" title="Account">
          <span class="w-5 h-5 rounded-full bg-gold-500 text-maroon-950 font-bold text-[10px] inline-flex items-center justify-center">${firstName.charAt(0).toUpperCase()}</span>
          <span class="hidden md:inline max-w-[90px] truncate">${firstName}</span>
        </a>
        <button type="button" id="ss-logout-btn" class="hidden sm:inline-flex text-[11px] uppercase tracking-[0.14em] text-gold-200/75 hover:text-gold-100 px-2 py-2 transition-colors">Logout</button>
      `;
      if (mobileSlot) {
        mobileSlot.innerHTML = `
          <a href="${isAdmin ? '/admin' : '/account'}" class="text-xs text-gold-200 underline underline-offset-4">${isAdmin ? 'Admin Dashboard' : 'My Account'} (${firstName})</a>
          <button type="button" id="ss-mobile-logout-btn" class="text-xs text-ivory/75 ml-auto">Logout</button>
        `;
      }
      const doLogout = async () => {
        try {
          await api('/api/auth/logout', { method: 'POST' });
          toast('Signed out safely.');
          setTimeout(() => (window.location.href = '/'), 400);
        } catch (e) {
          toast(e.message, 'error');
        }
      };
      document.getElementById('ss-logout-btn')?.addEventListener('click', doLogout);
      document.getElementById('ss-mobile-logout-btn')?.addEventListener('click', doLogout);
    } else {
      slot.innerHTML = `<a href="/login" class="btn-gold !py-2 !px-4 !text-[11px]">Sign In</a>`;
      if (mobileSlot) {
        mobileSlot.innerHTML = `<a href="/login" class="text-xs text-gold-200 underline underline-offset-4">Sign In / Create Account</a>`;
      }
    }
  }

  /* Build Shared Footer */
  function renderFooter() {
    const footerHost = document.getElementById('site-footer');
    if (!footerHost) return;
    const year = new Date().getFullYear();
    const phone = escapeHtml(publicSettings.showroom_phone || '+91 22 4890 9160');
    const email = escapeHtml(publicSettings.showroom_email || 'concierge@saiswarnajewellers.com');
    const addr = escapeHtml(publicSettings.showroom_address || '108 Heritage Arcade, Zaveri Heritage Marg, Mumbai 400002');
    const hours = escapeHtml(publicSettings.showroom_hours || 'Mon – Sun: 10:30 AM – 8:30 PM IST');

    footerHost.innerHTML = `
      <footer class="maroon-damask text-ivory/85 border-t border-gold-500/35">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-gold-500/20">
            <!-- Brand -->
            <div class="space-y-4">
              <a href="/" class="inline-flex items-center gap-3">
                <img src="/assets/logo-mark.svg" alt="SaiSwarna Jewellers Logo" class="w-12 h-12" width="48" height="48" />
                <div>
                  <span class="block font-display text-2xl font-semibold tracking-wider text-gold-gradient leading-none">SaiSwarna</span>
                  <span class="block text-[9px] uppercase tracking-[0.38em] text-gold-200/80 mt-1">Jewellers</span>
                </div>
              </a>
              <p class="text-sm leading-relaxed text-ivory/70">
                Dedicated exclusively to pure 22K and 18K BIS Hallmarked gold jewellery. Royal Indian craftsmanship forged solely in radiant yellow gold—timeless heirlooms for every generation.
              </p>
              <div class="inline-flex items-center gap-2 rounded-sm border border-gold-500/35 bg-maroon-950/60 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-gold-200">
                ✦ Pure Gold Only · BIS HUID Certified
              </div>
            </div>

            <!-- Gold Collections -->
            <div>
              <h3 class="font-display text-xl text-gold-300 mb-4 tracking-wide">Gold Collections</h3>
              <ul class="space-y-2.5 text-sm text-ivory/75">
                <li><a href="/collections/necklaces" class="hover:text-gold-200 transition-colors">Gold Necklaces &amp; Haars</a></li>
                <li><a href="/collections/chains" class="hover:text-gold-200 transition-colors">22K Gold Chains</a></li>
                <li><a href="/collections/earrings" class="hover:text-gold-200 transition-colors">Gold Earrings &amp; Jhumkas</a></li>
                <li><a href="/collections/bangles" class="hover:text-gold-200 transition-colors">Gold Bangles &amp; Kadas</a></li>
                <li><a href="/collections/rings" class="hover:text-gold-200 transition-colors">Gold Rings</a></li>
                <li><a href="/collections/mangalsutra" class="hover:text-gold-200 transition-colors">Gold Mangalsutra</a></li>
                <li><a href="/collections/bridal" class="hover:text-gold-200 transition-colors">Bridal Gold Jewellery</a></li>
              </ul>
            </div>

            <!-- Explore & Legal -->
            <div>
              <h3 class="font-display text-xl text-gold-300 mb-4 tracking-wide">Maison &amp; Policies</h3>
              <ul class="space-y-2.5 text-sm text-ivory/75">
                <li><a href="/about" class="hover:text-gold-200 transition-colors">About SaiSwarna</a></li>
                <li><a href="/blogs" class="hover:text-gold-200 transition-colors">Gold Journal &amp; Guides</a></li>
                <li><a href="/contact" class="hover:text-gold-200 transition-colors">Contact &amp; Appointments</a></li>
                <li><a href="/terms" class="hover:text-gold-200 transition-colors">Terms &amp; Conditions</a></li>
                <li><a href="/privacy" class="hover:text-gold-200 transition-colors">Privacy Policy</a></li>
                <li><a href="/cookies" class="hover:text-gold-200 transition-colors">Cookie Policy</a></li>
                <li><a href="/gdpr" class="hover:text-gold-200 transition-colors">GDPR Compliance</a></li>
              </ul>
            </div>

            <!-- Contact -->
            <div>
              <h3 class="font-display text-xl text-gold-300 mb-4 tracking-wide">Flagship Showroom</h3>
              <ul class="space-y-3 text-sm text-ivory/75 leading-relaxed">
                <li id="ss-footer-addr">${addr}</li>
                <li><a href="tel:${phone.replace(/[^+\d]/g, '')}" class="hover:text-gold-200 transition-colors" id="ss-footer-phone">${phone}</a></li>
                <li><a href="mailto:${email}" class="hover:text-gold-200 transition-colors" id="ss-footer-email">${email}</a></li>
                <li class="text-gold-200/85 text-xs uppercase tracking-[0.12em] pt-1" id="ss-footer-hours">${hours}</li>
              </ul>
            </div>
          </div>

          <div class="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/60">
            <p>&copy; ${year} SaiSwarna Jewellers. All rights reserved. Exclusively 22K &amp; 18K BIS Hallmarked Gold.</p>
            <div class="flex flex-wrap items-center gap-4">
              <button type="button" id="ss-open-cookie-prefs" class="underline underline-offset-4 hover:text-gold-200 transition-colors">Cookie Preferences</button>
              <a href="/sitemap.xml" class="hover:text-gold-200 transition-colors">Sitemap</a>
              <a href="/login" class="hover:text-gold-200 transition-colors">Customer Login</a>
              <a href="/admin/login" class="inline-flex items-center gap-1 rounded-sm border border-gold-400/40 bg-maroon-950/60 px-2.5 py-1 text-[11px] text-gold-200 hover:bg-gold-500/20 hover:text-gold-100 transition-colors">Admin Login</a>
            </div>
          </div>
        </div>
      </footer>
    `;

    document.getElementById('ss-open-cookie-prefs')?.addEventListener('click', () => showCookieBanner(true));
  }

  /* Global Product / General Enquiry Modal */
  function ensureEnquiryModal() {
    if (document.getElementById('ss-enquiry-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'ss-enquiry-modal';
    modal.className = 'hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-maroon-950/75 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="relative w-full max-w-lg bg-ivory-pure border border-gold-400/60 rounded-sm shadow-royal p-6 sm:p-8 animate-modal-in max-h-[92vh] overflow-y-auto">
        <button type="button" id="ss-enquiry-close" aria-label="Close modal" class="absolute top-4 right-4 text-ink-muted hover:text-maroon-800 text-xl leading-none p-1">✕</button>
        <div class="text-center mb-6">
          <p class="text-[11px] uppercase tracking-[0.26em] text-gold-700 font-semibold">Private Gold Concierge</p>
          <h2 class="font-display text-3xl text-maroon-800 mt-1">Submit an Enquiry</h2>
          <p class="text-xs text-ink-muted mt-1" id="ss-enquiry-product-label"></p>
        </div>
        <form id="ss-enquiry-form" class="space-y-4">
          <input type="hidden" id="ss-enq-product-id" value="" />
          <input type="hidden" id="ss-enq-product-name" value="" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-medium uppercase tracking-wider text-maroon-900 mb-1">Full Name *</label>
              <input id="ss-enq-name" type="text" required class="input-royal" placeholder="Your full name" />
            </div>
            <div>
              <label class="block text-xs font-medium uppercase tracking-wider text-maroon-900 mb-1">Phone Number</label>
              <input id="ss-enq-phone" type="tel" class="input-royal" placeholder="+91 98XXX XXXXX" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium uppercase tracking-wider text-maroon-900 mb-1">Email Address *</label>
            <input id="ss-enq-email" type="email" required class="input-royal" placeholder="you@example.com" />
          </div>
          <div>
            <label class="block text-xs font-medium uppercase tracking-wider text-maroon-900 mb-1">Subject</label>
            <input id="ss-enq-subject" type="text" class="input-royal" value="Gold Jewellery Enquiry" />
          </div>
          <div>
            <label class="block text-xs font-medium uppercase tracking-wider text-maroon-900 mb-1">Message *</label>
            <textarea id="ss-enq-message" rows="3" required class="input-royal" placeholder="Share preferred gold weight, size, bridal date, or appointment request..."></textarea>
          </div>
          <button type="submit" id="ss-enq-submit" class="btn-maroon w-full">Send Enquiry</button>
          <p class="text-[11px] text-center text-ink-soft">By submitting, you agree to our <a href="/privacy" class="underline hover:text-maroon-800">Privacy Policy</a>.</p>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => modal.classList.add('hidden');
    document.getElementById('ss-enquiry-close')?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.getElementById('ss-enquiry-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('ss-enq-submit');
      btn.disabled = true;
      btn.textContent = 'Sending...';
      try {
        const res = await api('/api/enquiries', {
          method: 'POST',
          body: {
            name: document.getElementById('ss-enq-name').value.trim(),
            phone: document.getElementById('ss-enq-phone').value.trim(),
            email: document.getElementById('ss-enq-email').value.trim(),
            subject: document.getElementById('ss-enq-subject').value.trim(),
            product_id: document.getElementById('ss-enq-product-id').value || null,
            product_name: document.getElementById('ss-enq-product-name').value || '',
            message: document.getElementById('ss-enq-message').value.trim()
          }
        });
        toast(res.message);
        e.target.reset();
        closeModal();
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Send Enquiry';
      }
    });
  }

  function openEnquiryModal({ productId = '', productName = '', subject = '' } = {}) {
    ensureEnquiryModal();
    const modal = document.getElementById('ss-enquiry-modal');
    document.getElementById('ss-enq-product-id').value = productId || '';
    document.getElementById('ss-enq-product-name').value = productName || '';
    document.getElementById('ss-enq-subject').value = subject || (productName ? `Enquiry: ${productName}` : 'Gold Jewellery Enquiry');
    const lbl = document.getElementById('ss-enquiry-product-label');
    lbl.textContent = productName ? `Regarding: ${productName}` : 'Our gold specialists respond within 2 business hours.';
    if (currentUser) {
      if (!document.getElementById('ss-enq-name').value) document.getElementById('ss-enq-name').value = currentUser.name || '';
      if (!document.getElementById('ss-enq-email').value) document.getElementById('ss-enq-email').value = currentUser.email || '';
      if (!document.getElementById('ss-enq-phone').value) document.getElementById('ss-enq-phone').value = currentUser.phone || '';
    }
    modal.classList.remove('hidden');
  }

  /* GDPR Cookie Consent Banner & Customize Panel */
  const CONSENT_KEY = 'ss_cookie_consent_v1';

  function getSavedConsent() {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveConsent(prefs) {
    const record = {
      necessary: true,
      analytics: Boolean(prefs.analytics),
      preferences: Boolean(prefs.preferences),
      timestamp: new Date().toISOString()
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
    } catch (_) {
      // ignore storage errors
    }
    document.cookie = `ss_consent=${encodeURIComponent(JSON.stringify(record))}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
    document.getElementById('ss-cookie-banner')?.remove();
    document.getElementById('ss-cookie-modal')?.remove();
    toast('Cookie preferences saved.');
  }

  function openCookieCustomize() {
    const existing = getSavedConsent() || { analytics: false, preferences: false };
    document.getElementById('ss-cookie-modal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'ss-cookie-modal';
    modal.className = 'fixed inset-0 z-[90] flex items-center justify-center p-4 bg-maroon-950/75 backdrop-blur-sm';
    modal.innerHTML = `
      <div class="w-full max-w-lg bg-ivory-pure border border-gold-400/60 rounded-sm shadow-royal p-6 sm:p-7 animate-modal-in">
        <div class="flex items-start justify-between gap-4 mb-4">
          <div>
            <p class="text-[10px] uppercase tracking-[0.22em] text-gold-700 font-semibold">GDPR Privacy Controls</p>
            <h2 class="font-display text-3xl text-maroon-800">Customize Cookie Consent</h2>
          </div>
          <button type="button" id="ss-cookie-modal-close" class="text-ink-muted hover:text-maroon-800 text-lg">✕</button>
        </div>
        <p class="text-xs leading-relaxed text-ink-muted mb-5">Manage which cookies SaiSwarna Jewellers may store on your device. Read our <a href="/cookies" class="underline text-maroon-800">Cookie Policy</a> and <a href="/gdpr" class="underline text-maroon-800">GDPR Compliance</a> statement.</p>
        <div class="space-y-3 mb-6">
          <label class="flex items-start justify-between gap-4 p-3.5 rounded-sm border border-ivory-border bg-ivory-warm/70">
            <div>
              <span class="block text-sm font-semibold text-maroon-900">Strictly Necessary Cookies</span>
              <span class="block text-xs text-ink-muted mt-0.5">Required for secure authentication sessions, CSRF safety, and core navigation.</span>
            </div>
            <span class="text-[10px] uppercase tracking-wider font-semibold text-gold-800 bg-gold-100 px-2 py-1 rounded-sm shrink-0">Always On</span>
          </label>
          <label class="flex items-start justify-between gap-4 p-3.5 rounded-sm border border-ivory-border bg-white cursor-pointer">
            <div>
              <span class="block text-sm font-semibold text-maroon-900">Analytics Cookies</span>
              <span class="block text-xs text-ink-muted mt-0.5">Help us understand which gold jewellery collections and guides visitors enjoy most.</span>
            </div>
            <input type="checkbox" id="ss-ck-analytics" class="mt-1 h-4 w-4 accent-maroon-800" ${existing.analytics ? 'checked' : ''} />
          </label>
          <label class="flex items-start justify-between gap-4 p-3.5 rounded-sm border border-ivory-border bg-white cursor-pointer">
            <div>
              <span class="block text-sm font-semibold text-maroon-900">Preference Cookies</span>
              <span class="block text-xs text-ink-muted mt-0.5">Remember your preferred filters, purity view, and showroom display choices.</span>
            </div>
            <input type="checkbox" id="ss-ck-preferences" class="mt-1 h-4 w-4 accent-maroon-800" ${existing.preferences ? 'checked' : ''} />
          </label>
        </div>
        <div class="flex flex-wrap gap-2.5 justify-end">
          <button type="button" id="ss-ck-reject-all" class="btn-outline-maroon !py-2.5 !px-4">Reject All</button>
          <button type="button" id="ss-ck-save" class="btn-maroon !py-2.5 !px-5">Save Preferences</button>
          <button type="button" id="ss-ck-accept-all" class="btn-gold !py-2.5 !px-5">Accept All</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('ss-cookie-modal-close')?.addEventListener('click', () => modal.remove());
    document.getElementById('ss-ck-reject-all')?.addEventListener('click', () => saveConsent({ analytics: false, preferences: false }));
    document.getElementById('ss-ck-accept-all')?.addEventListener('click', () => saveConsent({ analytics: true, preferences: true }));
    document.getElementById('ss-ck-save')?.addEventListener('click', () => {
      saveConsent({
        analytics: document.getElementById('ss-ck-analytics').checked,
        preferences: document.getElementById('ss-ck-preferences').checked
      });
    });
  }

  function showCookieBanner(force = false) {
    if (!force && getSavedConsent()) return;
    if (force) {
      openCookieCustomize();
      return;
    }
    document.getElementById('ss-cookie-banner')?.remove();
    const banner = document.createElement('div');
    banner.id = 'ss-cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Cookie Consent');
    banner.className = 'fixed bottom-4 left-4 right-4 sm:left-6 sm:right-6 z-[80] max-w-5xl mx-auto bg-maroon-950/95 border border-gold-400/50 text-ivory rounded-sm shadow-royal p-5 sm:p-6 backdrop-blur-md animate-modal-in';
    banner.innerHTML = `
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="space-y-1 max-w-2xl">
          <p class="text-[10px] uppercase tracking-[0.22em] text-gold-300 font-semibold">Your Privacy Matters</p>
          <p class="text-xs sm:text-sm text-ivory/85 leading-relaxed">
            SaiSwarna Jewellers uses essential cookies for secure login and site functionality, plus optional cookies to refine your showroom experience. See our <a href="/cookies" class="underline text-gold-200 hover:text-gold-100">Cookie Policy</a> and <a href="/gdpr" class="underline text-gold-200 hover:text-gold-100">GDPR</a> notice.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" id="ss-banner-customize" class="px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] border border-gold-400/50 text-gold-200 rounded-sm hover:bg-gold-500/15 transition-colors">Customize</button>
          <button type="button" id="ss-banner-reject" class="px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] border border-ivory/30 text-ivory/85 rounded-sm hover:bg-white/10 transition-colors">Reject</button>
          <button type="button" id="ss-banner-accept" class="btn-gold !py-2 !px-4 !text-[11px]">Accept All</button>
        </div>
      </div>
    `;
    document.body.appendChild(banner);
    document.getElementById('ss-banner-accept')?.addEventListener('click', () => saveConsent({ analytics: true, preferences: true }));
    document.getElementById('ss-banner-reject')?.addEventListener('click', () => saveConsent({ analytics: false, preferences: false }));
    document.getElementById('ss-banner-customize')?.addEventListener('click', openCookieCustomize);
  }

  /* Scroll Reveal Observer */
  function initScrollReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    els.forEach((el) => observer.observe(el));
  }

  /* Global Image Fallback Handler */
  const FALLBACK_IMG = '/assets/fallback-gold.svg';

  function bindImageFallback(img) {
    if (!img || img.dataset.fbBound) return;
    img.dataset.fbBound = '1';
    img.addEventListener('error', () => {
      if (img.src.endsWith(FALLBACK_IMG)) return;
      img.src = FALLBACK_IMG;
      img.classList.add('object-cover');
    });
  }

  function applyImageFallbacks(root = document) {
    root.querySelectorAll('img').forEach(bindImageFallback);
  }

  /* Luxury Fullscreen Lightbox Zoom Viewer */
  function openLightbox(items, startIndex = 0) {
    if (!items || !items.length) return;
    let idx = Math.max(0, Math.min(startIndex, items.length - 1));
    let zoomed = false;

    document.getElementById('ss-lightbox')?.remove();
    const lb = document.createElement('div');
    lb.id = 'ss-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.className = 'fixed inset-0 z-[110] bg-maroon-950/95 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8 animate-modal-in';
    lb.innerHTML = `
      <div class="w-full max-w-6xl flex items-center justify-between text-ivory mb-4 gap-4">
        <div class="min-w-0">
          <p id="ss-lb-count" class="text-[10.5px] uppercase tracking-[0.22em] text-gold-300 font-semibold"></p>
          <p id="ss-lb-caption" class="font-display text-xl sm:text-2xl text-ivory truncate"></p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" id="ss-lb-zoom" class="px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] border border-gold-400/50 text-gold-200 rounded-sm hover:bg-gold-500/20">Zoom +</button>
          <button type="button" id="ss-lb-close" aria-label="Close gallery" class="w-9 h-9 border border-gold-400/50 text-gold-100 rounded-sm hover:bg-gold-500/20 text-lg leading-none">✕</button>
        </div>
      </div>
      <div class="relative w-full max-w-5xl flex-1 flex items-center justify-center overflow-hidden min-h-0">
        ${items.length > 1 ? `<button type="button" id="ss-lb-prev" aria-label="Previous image" class="absolute left-2 sm:left-4 z-10 w-11 h-11 rounded-full bg-maroon-900/85 border border-gold-400/60 text-gold-200 hover:bg-gold-500 hover:text-maroon-950 transition-colors text-xl">‹</button>` : ''}
        <div class="w-full h-full flex items-center justify-center overflow-auto">
          <img id="ss-lb-img" src="" alt="" onerror="this.src='/assets/fallback-gold.svg'" class="max-h-[75vh] max-w-full object-contain rounded-sm border border-gold-500/30 shadow-royal transition-transform duration-300 cursor-zoom-in" />
        </div>
        ${items.length > 1 ? `<button type="button" id="ss-lb-next" aria-label="Next image" class="absolute right-2 sm:right-4 z-10 w-11 h-11 rounded-full bg-maroon-900/85 border border-gold-400/60 text-gold-200 hover:bg-gold-500 hover:text-maroon-950 transition-colors text-xl">›</button>` : ''}
      </div>
    `;
    document.body.appendChild(lb);

    const imgEl = document.getElementById('ss-lb-img');
    const capEl = document.getElementById('ss-lb-caption');
    const cntEl = document.getElementById('ss-lb-count');
    const zoomBtn = document.getElementById('ss-lb-zoom');

    function setZoom(next) {
      zoomed = next;
      imgEl.style.transform = zoomed ? 'scale(1.85)' : 'scale(1)';
      imgEl.style.cursor = zoomed ? 'zoom-out' : 'zoom-in';
      zoomBtn.textContent = zoomed ? 'Reset Zoom' : 'Zoom +';
    }

    function render() {
      const it = items[idx];
      const src = typeof it === 'string' ? it : it.src;
      const alt = typeof it === 'string' ? 'SaiSwarna pure gold jewellery' : (it.alt || it.caption || 'SaiSwarna gold ornament');
      const cap = typeof it === 'string' ? '' : (it.caption || it.alt || '');
      imgEl.src = src;
      imgEl.alt = alt;
      capEl.textContent = cap;
      cntEl.textContent = items.length > 1 ? `${idx + 1} / ${items.length} · SaiSwarna Showcase` : 'SaiSwarna Showcase';
      setZoom(false);
    }

    const close = () => {
      document.removeEventListener('keydown', onKey);
      lb.remove();
    };
    const prev = () => { idx = (idx - 1 + items.length) % items.length; render(); };
    const next = () => { idx = (idx + 1) % items.length; render(); };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (items.length > 1 && e.key === 'ArrowLeft') prev();
      if (items.length > 1 && e.key === 'ArrowRight') next();
    };

    document.getElementById('ss-lb-close').addEventListener('click', close);
    document.getElementById('ss-lb-prev')?.addEventListener('click', prev);
    document.getElementById('ss-lb-next')?.addEventListener('click', next);
    zoomBtn.addEventListener('click', () => setZoom(!zoomed));
    imgEl.addEventListener('click', () => setZoom(!zoomed));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', onKey);
    render();
  }

  /* Render Product Card HTML */
  function productCardHtml(p) {
    const catLabel = CATEGORY_LABELS[p.category] || 'Gold Jewellery';
    return `
      <article class="card-luxury group flex flex-col overflow-hidden reveal">
        <a href="/product/${escapeHtml(p.slug)}" class="image-zoom-wrap gold-shimmer aspect-[4/3] block bg-ivory-warm border-b border-ivory-border/70">
          <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.image_alt || p.name)}" loading="lazy" onerror="this.src='/assets/fallback-gold.svg'" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-maroon-950/45 via-transparent to-transparent opacity-45 group-hover:opacity-25 transition-opacity"></div>
          ${p.badge ? `<span class="absolute top-3 left-3 bg-maroon-900/92 text-gold-200 border border-gold-400/55 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] rounded-sm shadow-sm">${escapeHtml(p.badge)}</span>` : ''}
          <span class="absolute bottom-3 right-3 bg-ivory-pure/95 text-maroon-900 border border-gold-400/35 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] rounded-sm shadow-sm">${escapeHtml(p.purity)}</span>
        </a>
        <div class="p-5 flex-1 flex flex-col bg-ivory-pure">
          <p class="text-[10.5px] uppercase tracking-[0.2em] text-gold-700 font-semibold">${escapeHtml(catLabel)}</p>
          <a href="/product/${escapeHtml(p.slug)}" class="mt-1 font-display text-[1.45rem] leading-snug text-maroon-900 group-hover:text-maroon-700 transition-colors">${escapeHtml(p.name)}</a>
          <p class="mt-1.5 text-xs text-ink-muted line-clamp-2 flex-1">${escapeHtml(p.short_description)}</p>
          <div class="mt-4 pt-3.5 border-t border-ivory-border flex items-end justify-between gap-2">
            <div>
              <span class="block text-[10px] uppercase tracking-[0.14em] text-ink-soft">Est. ${Number(p.weight_grams).toFixed(1)} g Pure Gold</span>
              <span class="block font-display text-2xl font-semibold text-maroon-800 leading-tight">${formatINR(p.price_estimate)}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <a href="/product/${escapeHtml(p.slug)}" class="px-2.5 py-2 text-[10px] uppercase tracking-[0.14em] font-semibold rounded-sm border border-maroon-800/30 text-maroon-800 hover:border-maroon-800 transition-colors">View</a>
              <button type="button" data-enquire-id="${p.id}" data-enquire-name="${escapeHtml(p.name)}" class="px-3 py-2 text-[10px] uppercase tracking-[0.14em] font-semibold rounded-sm bg-maroon-800 text-gold-100 hover:bg-maroon-900 transition-colors">Enquire</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function bindEnquiryButtons(root = document) {
    root.querySelectorAll('[data-enquire-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openEnquiryModal({
          productId: btn.getAttribute('data-enquire-id'),
          productName: btn.getAttribute('data-enquire-name')
        });
      });
    });
  }

  async function init() {
    renderHeader();
    renderFooter();
    initScrollReveal();
    applyImageFallbacks();
    showCookieBanner(false);

    // Fetch public gold rates & auth state in parallel
    try {
      const [settingsRes, authRes] = await Promise.all([
        api('/api/settings/public').catch(() => ({ settings: {} })),
        api('/api/auth/me').catch(() => ({ authenticated: false, user: null }))
      ]);
      publicSettings = settingsRes.settings || {};
      currentUser = authRes.user || null;

      // Update rate ticker & footer info if loaded
      if (publicSettings.rate_24k) {
        const el = document.getElementById('ss-rate-24k');
        if (el) el.textContent = formatINR(publicSettings.rate_24k);
      }
      if (publicSettings.rate_22k) {
        const el = document.getElementById('ss-rate-22k');
        if (el) el.textContent = formatINR(publicSettings.rate_22k);
      }
      if (publicSettings.rate_18k) {
        const el = document.getElementById('ss-rate-18k');
        if (el) el.textContent = formatINR(publicSettings.rate_18k);
      }
      const fAddr = document.getElementById('ss-footer-addr');
      if (fAddr && publicSettings.showroom_address) fAddr.textContent = publicSettings.showroom_address;
      const fPhone = document.getElementById('ss-footer-phone');
      if (fPhone && publicSettings.showroom_phone) {
        fPhone.textContent = publicSettings.showroom_phone;
        fPhone.href = `tel:${publicSettings.showroom_phone.replace(/[^+\d]/g, '')}`;
      }
      const fEmail = document.getElementById('ss-footer-email');
      if (fEmail && publicSettings.showroom_email) {
        fEmail.textContent = publicSettings.showroom_email;
        fEmail.href = `mailto:${publicSettings.showroom_email}`;
      }
      const fHours = document.getElementById('ss-footer-hours');
      if (fHours && publicSettings.showroom_hours) fHours.textContent = publicSettings.showroom_hours;

      updateAuthUI();
    } catch (_) {
      // non-fatal
    }
  }

  return {
    CATEGORY_LABELS,
    escapeHtml,
    formatINR,
    formatDate,
    api,
    toast,
    openEnquiryModal,
    openLightbox,
    applyImageFallbacks,
    showCookieBanner,
    initScrollReveal,
    productCardHtml,
    bindEnquiryButtons,
    getUser: () => currentUser,
    getSettings: () => publicSettings,
    ready: init()
  };
})();
