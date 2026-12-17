/* ==========================================================================
   MAHA PANCHALOHA — Category-Wise Collection Page Controller
   Zero Clutter · Filter Buttons · Option Selection · Add to Cart & Buy Now
   ========================================================================== */

(function () {
  'use strict';

  const CART_KEY = 'mp_cart_v1';
  let storeData = window.MahaStore.load();
  let currency = 'INR';
  let activeCategory = 'all';
  let modalProduct = null;

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCart(nextCart) {
    cart = nextCart;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch { /* ignore */ }
  }

  let cart = loadCart();

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  function getVisibleProducts() {
    return (storeData.products || []).filter((p) => p.visible !== false);
  }

  function getCategoryLabel(catId) {
    const found = (storeData.categories || []).find((c) => c.id === catId);
    return found ? found.name : catId;
  }

  function formatPrice(item) {
    return currency === 'INR'
      ? '₹' + Number(item.inr || 0).toLocaleString('en-IN')
      : '$' + Number(item.usd || 0).toLocaleString('en-US');
  }

  function formatAmount(inr, usd) {
    return currency === 'INR'
      ? '₹' + Number(inr || 0).toLocaleString('en-IN')
      : '$' + Number(usd || 0).toLocaleString('en-US');
  }

  let toastTimer;
  function showToast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function applySitePhotos() {
    if (storeData.sitePhotos?.brandLogo) {
      $$('.js-brand-logo').forEach((img) => { img.src = storeData.sitePhotos.brandLogo; });
    }
  }
  applySitePhotos();

  // Option choices tailored to category
  function getOptionsForCategory(catId) {
    if (catId === 'rings') {
      return ['Ring Size: Standard Adjustable', 'Ring Size: Small (14–16)', 'Ring Size: Large (18–22)'];
    }
    if (catId === 'bangles') {
      return ['Bangle Size: 2.4 (Small)', 'Bangle Size: 2.6 (Medium)', 'Bangle Size: 2.8 (Large)'];
    }
    return ['Finish: Royal 24K Gold Glow', 'Finish: Antique Temple Polish', 'Finish: Gift Box Edition'];
  }

  // --- Filter Bar ---
  function renderFilterBar() {
    const bar = $('#catFilterBar');
    const cats = storeData.categories || [];
    if (activeCategory !== 'all' && !cats.some((c) => c.id === activeCategory)) {
      activeCategory = 'all';
    }

    bar.innerHTML = [
      `<button type="button" class="filter-pill ${activeCategory === 'all' ? 'active' : ''}" data-cat="all">All Categories</button>`,
      ...cats.map((c) => `<button type="button" class="filter-pill ${activeCategory === c.id ? 'active' : ''}" data-cat="${c.id}">${c.name}</button>`),
    ].join('');

    bar.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        renderFilterBar();
        renderCategorySections();
      });
    });
  }

  // --- Category-Wise Item Sections ---
  function renderCategorySections() {
    const wrap = $('#categorySections');
    const visible = getVisibleProducts();
    const cats = storeData.categories || [];

    const targetCats = activeCategory === 'all'
      ? cats
      : cats.filter((c) => c.id === activeCategory);

    // Include any product whose category isn't in categories list as safety fallback
    const htmlBlocks = targetCats.map((cat) => {
      const items = visible.filter((p) => p.category === cat.id);
      if (!items.length) return '';

      return `
        <section class="cat-group" aria-label="${cat.name}">
          <div class="cat-group-head">
            <h1 class="cat-group-title">${cat.name}</h1>
            <span class="cat-group-count">${items.length} Item${items.length > 1 ? 's' : ''}</span>
          </div>

          <div class="cat-grid">
            ${items.map((item) => {
              const opts = getOptionsForCategory(item.category);
              return `
                <article class="cat-card" data-id="${item.id}">
                  <div class="cat-card-media" data-zoom="${item.id}">
                    <img src="${item.image}" alt="${item.title}" loading="lazy" />
                    <button type="button" class="jewel-loupe-chip" data-zoom="${item.id}">Zoom</button>
                  </div>

                  <div>
                    <div class="jewel-meta">
                      <span class="jewel-cat">${cat.name}</span>
                      <span class="jewel-tag">${item.tag || 'Crafted'}</span>
                    </div>
                    <h2 class="cat-card-title">${item.title}</h2>
                    <p class="cat-card-desc">${item.subtitle}</p>
                  </div>

                  <div class="cat-card-price">${formatPrice(item)}</div>

                  <div>
                    <select class="cat-option-select" data-option-for="${item.id}" aria-label="Select option for ${item.title}">
                      ${opts.map((o) => `<option value="${o}">${o}</option>`).join('')}
                    </select>
                  </div>

                  <div class="cat-card-actions">
                    <button type="button" class="cat-btn-cart" data-add="${item.id}">Add to Cart</button>
                    <button type="button" class="cat-btn-buy" data-buy="${item.id}">Buy Now</button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }).filter(Boolean).join('');

    wrap.innerHTML = htmlBlocks || `<p style="text-align:center;color:var(--champagne);padding:48px 16px;">No jewellery items in this category yet.</p>`;

    wrap.querySelectorAll('[data-zoom]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openLoupeModal(el.dataset.zoom);
      });
    });

    wrap.querySelectorAll('[data-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.add;
        const opt = wrap.querySelector(`[data-option-for="${id}"]`)?.value || '';
        addToCart(id, opt);
      });
    });

    wrap.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.buy;
        const opt = wrap.querySelector(`[data-option-for="${id}"]`)?.value || '';
        addToCart(id, opt, true);
      });
    });
  }

  // --- Loupe Modal ---
  const backdrop = $('#backdrop');
  const quickModal = $('#quickModal');
  const loupeStage = $('#loupeStage');
  const loupeLens = $('#loupeLens');

  function setModalPhoto(src, alt) {
    $('#modalPhoto').src = src;
    $('#modalPhoto').alt = alt;
    loupeLens.style.backgroundImage = `url('${src}')`;
  }

  function openLoupeModal(id) {
    const item = getVisibleProducts().find((p) => p.id === id);
    if (!item) return;
    modalProduct = item;

    $('#modalCategory').textContent = getCategoryLabel(item.category);
    $('#modalTitle').textContent = item.title;
    $('#modalDesc').textContent = item.subtitle;
    $('#modalPrice').textContent = formatPrice(item);

    const opts = getOptionsForCategory(item.category);
    $('#modalOptionSelect').innerHTML = opts.map((o) => `<option value="${o}">${o}</option>`).join('');

    const photos = Array.isArray(item.gallery) && item.gallery.length ? item.gallery : [item.image];
    setModalPhoto(photos[0], item.title);

    const thumbs = $('#loupeGalleryThumbs');
    thumbs.innerHTML = photos.length > 1
      ? photos.map((src, idx) => `
          <button type="button" class="loupe-thumb-btn ${idx === 0 ? 'active' : ''}" data-photo="${src}">
            <img src="${src}" alt="" />
          </button>
        `).join('')
      : '';

    thumbs.querySelectorAll('.loupe-thumb-btn').forEach((b) => {
      b.addEventListener('click', () => {
        thumbs.querySelectorAll('.loupe-thumb-btn').forEach((t) => t.classList.toggle('active', t === b));
        setModalPhoto(b.dataset.photo, item.title);
      });
    });

    backdrop.classList.add('open');
    quickModal.classList.add('open');
  }

  function updateLoupeAt(clientX, clientY) {
    const r = loupeStage.getBoundingClientRect();
    const x = Math.max(0, Math.min(r.width, clientX - r.left));
    const y = Math.max(0, Math.min(r.height, clientY - r.top));
    const zoom = 2.4;
    loupeLens.style.left = `${x}px`;
    loupeLens.style.top = `${y}px`;
    loupeLens.style.backgroundSize = `${r.width * zoom}px ${r.height * zoom}px`;
    loupeLens.style.backgroundPosition = `${(x / r.width) * 100}% ${(y / r.height) * 100}%`;
  }

  loupeStage?.addEventListener('pointermove', (e) => updateLoupeAt(e.clientX, e.clientY));
  loupeStage?.addEventListener('touchstart', (e) => {
    loupeStage.classList.add('loupe-active');
    updateLoupeAt(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  loupeStage?.addEventListener('touchmove', (e) => updateLoupeAt(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  loupeStage?.addEventListener('touchend', () => loupeStage.classList.remove('loupe-active'));

  function closeOverlays() {
    backdrop.classList.remove('open');
    quickModal.classList.remove('open');
    $('#bagDrawer').classList.remove('open');
  }

  $('#modalAddBtn').addEventListener('click', () => {
    if (!modalProduct) return;
    addToCart(modalProduct.id, $('#modalOptionSelect').value, false);
    closeOverlays();
  });

  $('#modalBuyNowBtn').addEventListener('click', () => {
    if (!modalProduct) return;
    const id = modalProduct.id;
    const opt = $('#modalOptionSelect').value;
    closeOverlays();
    addToCart(id, opt, true);
  });

  $('#closeModalBtn').addEventListener('click', closeOverlays);
  backdrop.addEventListener('click', closeOverlays);

  // --- Cart & Buy Now ---
  function addToCart(id, optionLabel = '', openCheckout = false) {
    const item = getVisibleProducts().find((p) => p.id === id);
    if (!item) return;
    const key = `${id}__${optionLabel}`;
    const next = [...cart];
    const existing = next.find((c) => c.key === key || (c.id === id && !c.option && !optionLabel));
    if (existing) {
      existing.qty += 1;
    } else {
      next.push({
        key,
        id: item.id,
        title: item.title,
        image: item.image,
        inr: item.inr,
        usd: item.usd,
        option: optionLabel,
        qty: 1,
      });
    }
    saveCart(next);
    renderCart();
    if (openCheckout) {
      openBag();
      $('#orderName')?.focus();
    } else {
      showToast(`Added "${item.title}" to cart`);
    }
  }

  function updateQty(key, delta) {
    let next = [...cart];
    const entry = next.find((c) => (c.key || c.id) === key);
    if (!entry) return;
    entry.qty += delta;
    if (entry.qty <= 0) {
      next = next.filter((c) => (c.key || c.id) !== key);
    }
    saveCart(next);
    renderCart();
  }

  function renderCart() {
    const count = cart.reduce((s, c) => s + c.qty, 0);
    $('#bagCount').textContent = String(count);

    const container = $('#bagItems');
    if (!cart.length) {
      container.innerHTML = `
        <div style="text-align:center;padding:42px 14px;color:var(--champagne);">
          <p style="font-family:var(--font-display);font-size:1.45rem;color:var(--ivory);margin-bottom:8px;">Your cart is empty</p>
          <p style="font-size:0.9rem;">Pick any jewel and tap Add to Cart or Buy Now.</p>
        </div>
      `;
      $('#bagTotal').textContent = formatAmount(0, 0);
      return;
    }

    container.innerHTML = cart.map((item) => {
      const k = item.key || item.id;
      return `
        <div class="bag-item">
          <img src="${item.image}" alt="${item.title}" />
          <div>
            <strong style="display:block;font-family:var(--font-display);font-size:1.12rem;color:var(--ivory);">${item.title}</strong>
            ${item.option ? `<small style="display:block;color:var(--champagne);font-size:0.74rem;">${item.option}</small>` : ''}
            <span style="font-size:0.86rem;color:var(--gold-leaf);">${formatPrice(item)}</span>
            <div class="bag-qty">
              <button type="button" class="qty-btn" data-qty="${k}" data-delta="-1" aria-label="Decrease">-</button>
              <span style="font-size:0.9rem;font-weight:600;">${item.qty}</span>
              <button type="button" class="qty-btn" data-qty="${k}" data-delta="1" aria-label="Increase">+</button>
            </div>
          </div>
          <button type="button" class="qty-btn" data-qty="${k}" data-delta="-999" aria-label="Remove">&times;</button>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-qty]').forEach((btn) => {
      btn.addEventListener('click', () => updateQty(btn.dataset.qty, Number(btn.dataset.delta)));
    });

    const totalInr = cart.reduce((s, c) => s + Number(c.inr || 0) * c.qty, 0);
    const totalUsd = cart.reduce((s, c) => s + Number(c.usd || 0) * c.qty, 0);
    $('#bagTotal').textContent = formatAmount(totalInr, totalUsd);
  }

  function openBag() {
    backdrop.classList.add('open');
    $('#bagDrawer').classList.add('open');
  }

  $('#openBagBtn').addEventListener('click', openBag);
  $('#closeBagBtn').addEventListener('click', closeOverlays);

  $('#currencyToggle').addEventListener('click', () => {
    currency = currency === 'INR' ? 'USD' : 'INR';
    $('#currencyToggle').textContent = currency === 'INR' ? '₹ INR' : '$ USD';
    renderCategorySections();
    renderCart();
    if (modalProduct) $('#modalPrice').textContent = formatPrice(modalProduct);
  });

  $('#checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!cart.length) {
      showToast('Add a jewellery item first');
      return;
    }
    const totalInr = cart.reduce((s, c) => s + Number(c.inr || 0) * c.qty, 0);
    const totalUsd = cart.reduce((s, c) => s + Number(c.usd || 0) * c.qty, 0);
    const noteText = $('#orderNote').value.trim();
    const optionSummary = cart
      .filter((c) => c.option)
      .map((c) => `${c.title}: ${c.option}`)
      .join(' | ');

    const savedOrder = window.MahaStore.addOrder({
      customerName: $('#orderName').value,
      phone: $('#orderPhone').value,
      address: $('#orderAddress').value,
      note: [optionSummary, noteText].filter(Boolean).join(' — '),
      items: cart,
      totalInr,
      totalUsd,
    });

    saveCart([]);
    $('#checkoutForm').reset();
    renderCart();
    closeOverlays();
    showToast(`Order ${savedOrder.id} confirmed! Thank you, ${savedOrder.customerName}.`);
  });

  function syncFromStore() {
    storeData = window.MahaStore.load();
    applySitePhotos();
    renderFilterBar();
    renderCategorySections();
  }

  // Live sync if Admin updates slots/categories/photos
  window.addEventListener('storage', (e) => {
    if (e.key === window.MahaStore.STORAGE_KEY) syncFromStore();
    if (e.key === CART_KEY) {
      cart = loadCart();
      renderCart();
    }
  });
  window.addEventListener('mp-store-updated', syncFromStore);
  window.addEventListener('focus', () => window.MahaStore.pullCloudSync());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) window.MahaStore.pullCloudSync();
  });
  setInterval(() => window.MahaStore.pullCloudSync(), 3000);

  renderFilterBar();
  renderCategorySections();
  renderCart();
  window.MahaStore.pullCloudSync();
})();
