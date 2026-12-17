/* ==========================================================================
   MAHA PANCHALOHA JEWELLERY — Live Synchronized Storefront Logic
   Reads Categories, Product Slots, Multi-Photo Galleries & Site Photos from
   MahaStore, and saves real Customer Orders + Queries/Complaints instantly.
   ========================================================================== */

(function () {
  'use strict';

  const METALS = [
    {
      id: 'gold', num: '1', name: 'Gold', coinClass: 'coin-gold', short: 'Royal Shine',
      title: '1. Gold — Royal Yellow Shine',
      desc: 'Gives that rich, warm sunshine gold look that makes every ring and necklace glow in real life.',
      power: 'Warmth & Royal Beauty'
    },
    {
      id: 'silver', num: '2', name: 'Silver', coinClass: 'coin-silver', short: 'Cool & Smooth',
      title: '2. Silver — Cool & Gentle',
      desc: 'Makes the metal smooth like silk and keeps it cool and comfortable on your skin all day.',
      power: 'Skin Comfort & Polish'
    },
    {
      id: 'copper', num: '3', name: 'Copper', coinClass: 'coin-copper', short: 'Strong Core',
      title: '3. Copper — Built to Last',
      desc: 'Adds deep warm strength so your bangles and rings stay tough and never bend easily.',
      power: 'Lasting Strength'
    },
    {
      id: 'brass', num: '4', name: 'Brass', coinClass: 'coin-brass', short: 'Sun Sparkle',
      title: '4. Brass — Bright Sparkle',
      desc: 'Helps catch light on every carved lotus petal so the jewellery sparkles across the room.',
      power: 'Bright Golden Sparkle'
    },
    {
      id: 'iron', num: '5', name: 'Iron', coinClass: 'coin-iron', short: 'Pure Balance',
      title: '5. Iron — Ancient Protection',
      desc: 'A tiny sacred touch that completes the five-metal blend and keeps the alloy timeless.',
      power: 'Timeless Harmony'
    }
  ];

  const CART_KEY = 'mp_cart_v1';
  let storeData = window.MahaStore.load();
  let currency = 'INR';
  let activeFilter = 'all';
  let carouselIndex = 1;
  let currentHeroIdx = 0;
  let cart = (() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  })();
  let modalProduct = null;
  let inquiryType = 'Message';

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch { /* ignore */ }
  }

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  function getVisibleProducts() {
    return (storeData.products || []).filter((p) => p.visible !== false);
  }

  function getCategoryLabel(catId) {
    const found = (storeData.categories || []).find((c) => c.id === catId);
    return found ? found.name : catId;
  }

  const formatPrice = (item) =>
    currency === 'INR'
      ? '₹' + Number(item.inr || 0).toLocaleString('en-IN')
      : '$' + Number(item.usd || 0).toLocaleString('en-US');

  const formatAmount = (inr, usd) =>
    currency === 'INR'
      ? '₹' + Number(inr || 0).toLocaleString('en-IN')
      : '$' + Number(usd || 0).toLocaleString('en-US');

  let toastTimer;
  function showToast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // Apply Site & Brand Photos managed via Admin Portal
  function applySitePhotos() {
    const sp = storeData.sitePhotos || {};
    if (sp.brandLogo) {
      $$('.js-brand-logo').forEach((img) => { img.src = sp.brandLogo; });
    }
    if (sp.velvetCurtain) {
      document.documentElement.style.setProperty('--curtain-img', `url('${sp.velvetCurtain}')`);
    }
    if (sp.craftAtelier && $('#craftAtelierImg')) {
      $('#craftAtelierImg').src = sp.craftAtelier;
    }
  }

  // ========================================================================
  // 1. VELVET CURTAIN -> GRAND POSTER -> ZOOM OUT
  // ========================================================================
  const curtainStage = $('#curtainStage');
  let curtainTriggered = false;
  let posterTimers = [];

  function clearCurtainTimers() {
    posterTimers.forEach((id) => clearTimeout(id));
    posterTimers = [];
  }

  function triggerCurtainSequence() {
    if (curtainTriggered) return;
    curtainTriggered = true;
    curtainStage.classList.add('curtain-open');
    posterTimers.push(setTimeout(() => curtainStage.classList.add('poster-active'), 260));
    posterTimers.push(setTimeout(() => curtainStage.classList.add('poster-zoomout'), 1850));
    posterTimers.push(setTimeout(() => {
      curtainStage.classList.add('is-done');
      document.body.classList.remove('curtain-locked');
    }, 2650));
  }

  function resetCurtainSequence() {
    clearCurtainTimers();
    curtainTriggered = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.add('curtain-locked');
    curtainStage.classList.remove('curtain-open', 'poster-active', 'poster-zoomout', 'is-done');
  }

  if (curtainStage) {
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach((evt) => {
      curtainStage.addEventListener(evt, triggerCurtainSequence, { passive: true });
    });
    window.addEventListener('wheel', () => { if (!curtainTriggered) triggerCurtainSequence(); }, { passive: true });
    window.addEventListener('touchmove', () => { if (!curtainTriggered) triggerCurtainSequence(); }, { passive: true });
  }

  $('#replayCurtainBtn')?.addEventListener('click', resetCurtainSequence);

  // ========================================================================
  // 2. CHANGEABLE VELVET BACKDROP THEME
  // ========================================================================
  $$('#themeSwitcherBar .theme-dot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.theme;
      document.body.dataset.theme = theme;
      $$('#themeSwitcherBar .theme-dot-btn').forEach((b) => b.classList.toggle('active', b === btn));
      if (typeof window.setAtmosphereTheme === 'function') window.setAtmosphereTheme(theme);
      showToast(`Backdrop changed to ${btn.textContent.trim()}`);
    });
  });

  // ========================================================================
  // 3. HERO 3D ARCH + DYNAMIC HERO SWITCHER
  // ========================================================================
  const heroArch = $('#heroArchFrame');
  if (heroArch) {
    heroArch.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = heroArch.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      heroArch.style.setProperty('--hx', `${px * 100}%`);
      heroArch.style.setProperty('--hy', `${py * 100}%`);
      heroArch.style.transform = `rotateX(${(0.5 - py) * 11}deg) rotateY(${(px - 0.5) * 12}deg)`;
    });
    heroArch.addEventListener('pointerleave', () => {
      heroArch.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  function getHeroFeaturedList() {
    const visible = getVisibleProducts();
    const featured = visible.filter((p) => p.featuredInHero);
    return (featured.length >= 2 ? featured : visible).slice(0, 4);
  }

  function renderHeroThumbSwitcher() {
    const list = getHeroFeaturedList();
    const wrap = $('#heroThumbSwitcher');
    if (!wrap || !list.length) return;
    if (currentHeroIdx >= list.length) currentHeroIdx = 0;

    wrap.innerHTML = list.map((item, idx) => `
      <button type="button" class="hero-thumb-btn ${idx === currentHeroIdx ? 'active' : ''}" data-hero-index="${idx}">
        <img src="${item.image}" alt="" />
        <span>${item.title.split(' ').slice(0, 2).join(' ')}</span>
      </button>
    `).join('');

    wrap.querySelectorAll('.hero-thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => updateHeroShowcase(Number(btn.dataset.heroIndex)));
    });
    updateHeroShowcase(currentHeroIdx);
  }

  function updateHeroShowcase(idx) {
    const list = getHeroFeaturedList();
    if (!list.length) return;
    currentHeroIdx = idx % list.length;
    const item = list[currentHeroIdx];
    $('#heroArchPhoto').src = item.image;
    $('#heroArchPhoto').alt = item.title;
    $('#heroPieceTag').textContent = item.tag || getCategoryLabel(item.category);
    $('#heroPieceTitle').textContent = item.title;
    $('#heroPiecePrice').textContent = formatPrice(item);

    $$('#heroThumbSwitcher .hero-thumb-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.heroIndex) === currentHeroIdx);
    });
  }

  // ========================================================================
  // 4. RESPONSIVE TOUCH-SWIPE 3D CAROUSEL
  // ========================================================================
  function renderCarousel() {
    const list = getVisibleProducts();
    const track = $('#carouselTrack');
    if (!list.length) {
      track.innerHTML = '';
      return;
    }
    if (carouselIndex >= list.length) carouselIndex = 0;

    track.innerHTML = list.map((item, idx) => `
      <article class="carousel-slide" data-slide="${idx}">
        <img src="${item.image}" alt="${item.title}" class="carousel-slide-img" />
        <div class="carousel-slide-info">
          <div>
            <small style="color:var(--gold-bright);text-transform:uppercase;letter-spacing:0.14em;font-size:0.65rem;">${getCategoryLabel(item.category)}</small>
            <h3>${item.title}</h3>
          </div>
          <span>${formatPrice(item)}</span>
        </div>
      </article>
    `).join('');

    track.querySelectorAll('.carousel-slide').forEach((slide) => {
      slide.addEventListener('click', () => {
        const idx = Number(slide.dataset.slide);
        if (idx === carouselIndex) {
          openLoupeModal(list[idx].id);
        } else {
          carouselIndex = idx;
          layoutCarousel();
        }
      });
    });

    layoutCarousel();
  }

  function layoutCarousel() {
    const list = getVisibleProducts();
    const slides = $$('#carouselTrack .carousel-slide');
    const total = slides.length;
    if (!total) return;
    const isMobile = window.innerWidth < 640;
    const stepX = isMobile ? Math.min(window.innerWidth * 0.44, 175) : 275;

    slides.forEach((slide, i) => {
      let offset = i - carouselIndex;
      if (offset > total / 2) offset -= total;
      if (offset < -total / 2) offset += total;

      const abs = Math.abs(offset);
      slide.classList.toggle('is-center', offset === 0);

      if (abs > (isMobile ? 1 : 2)) {
        slide.style.opacity = '0';
        slide.style.pointerEvents = 'none';
        slide.style.transform = `translateX(${offset * stepX}px) translateZ(-380px) scale(0.55)`;
      } else {
        const tx = offset * stepX;
        const tz = offset === 0 ? (isMobile ? 60 : 120) : -130 * abs;
        const ry = offset * (isMobile ? -22 : -28);
        const sc = offset === 0 ? 1.02 : 0.8 - abs * 0.08;
        slide.style.opacity = offset === 0 ? '1' : String(Math.max(0.45, 0.85 - abs * 0.22));
        slide.style.zIndex = String(20 - abs);
        slide.style.pointerEvents = 'auto';
        slide.style.transform = `translateX(${tx}px) translateZ(${tz}px) rotateY(${ry}deg) scale(${sc})`;
      }
    });

    const active = list[carouselIndex] || list[0];
    if (active) {
      $('#spotlightCat').textContent = `${getCategoryLabel(active.category)} · ${active.tag}`;
      $('#spotlightTitle').textContent = active.title;
      $('#spotlightSub').textContent = active.subtitle;
      $('#spotlightPrice').textContent = formatPrice(active);
    }
  }

  const carouselStage = $('#carouselStage');
  let touchStartX = 0;
  if (carouselStage) {
    carouselStage.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    carouselStage.addEventListener('touchend', (e) => {
      const list = getVisibleProducts();
      if (!list.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 36) {
        carouselIndex = dx < 0
          ? (carouselIndex + 1) % list.length
          : (carouselIndex - 1 + list.length) % list.length;
        layoutCarousel();
      }
    }, { passive: true });
  }

  window.addEventListener('resize', layoutCarousel);

  $('#prevSlideBtn').addEventListener('click', () => {
    const list = getVisibleProducts();
    if (!list.length) return;
    carouselIndex = (carouselIndex - 1 + list.length) % list.length;
    layoutCarousel();
  });

  $('#nextSlideBtn').addEventListener('click', () => {
    const list = getVisibleProducts();
    if (!list.length) return;
    carouselIndex = (carouselIndex + 1) % list.length;
    layoutCarousel();
  });

  $('#inspectCenterBtn').addEventListener('click', () => {
    const list = getVisibleProducts();
    if (list[carouselIndex]) openLoupeModal(list[carouselIndex].id);
  });

  $('#spotlightAddBtn').addEventListener('click', () => {
    const list = getVisibleProducts();
    if (list[carouselIndex]) addToBag(list[carouselIndex].id);
  });

  // ========================================================================
  // 5. FIVE SACRED METALS DECK
  // ========================================================================
  function renderMetals() {
    const deck = $('#metalsDeck');
    deck.innerHTML = METALS.map((m, idx) => `
      <button type="button" class="metal-coin-card ${idx === 0 ? 'active' : ''}" data-metal="${m.id}" role="tab" aria-selected="${idx === 0}">
        <span class="coin-disc ${m.coinClass}" aria-hidden="true"></span>
        <span class="coin-title">${m.num}. ${m.name}</span>
        <span class="coin-power">${m.short}</span>
      </button>
    `).join('');

    deck.querySelectorAll('.metal-coin-card').forEach((card) => {
      const choose = () => selectMetal(card.dataset.metal);
      card.addEventListener('click', choose);
      card.addEventListener('mouseenter', choose);
    });
  }

  function selectMetal(id) {
    const m = METALS.find((x) => x.id === id) || METALS[0];
    $$('.metal-coin-card').forEach((c) => {
      const match = c.dataset.metal === m.id;
      c.classList.toggle('active', match);
      c.setAttribute('aria-selected', String(match));
    });
    $('#metalTitle').textContent = m.title;
    $('#metalDesc').textContent = m.desc;
    $('#metalPower').textContent = m.power;
  }

  // ========================================================================
  // 6. DYNAMIC CATEGORIES & COLLECTION GRID
  // ========================================================================
  function renderFilterBar() {
    const bar = $('#filterBar');
    const cats = storeData.categories || [];
    if (activeFilter !== 'all' && !cats.some((c) => c.id === activeFilter)) {
      activeFilter = 'all';
    }
    bar.innerHTML = [
      `<button class="filter-pill ${activeFilter === 'all' ? 'active' : ''}" data-filter="all" type="button">All Pieces</button>`,
      ...cats.map((c) => `<button class="filter-pill ${activeFilter === c.id ? 'active' : ''}" data-filter="${c.id}" type="button">${c.name}</button>`),
    ].join('');

    bar.querySelectorAll('.filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        activeFilter = pill.dataset.filter;
        bar.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
        renderCollection();
      });
    });
  }

  function renderCollection() {
    const grid = $('#collectionGrid');
    const visible = getVisibleProducts();
    const items = activeFilter === 'all'
      ? visible
      : visible.filter((j) => j.category === activeFilter);

    if (!items.length) {
      grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--champagne);padding:32px;">No pieces in this category yet. Check back soon!</p>`;
      return;
    }

    grid.innerHTML = items.map((item) => {
      const photoCount = Array.isArray(item.gallery) && item.gallery.length > 1 ? ` · ${item.gallery.length} Photos` : '';
      return `
        <div class="jewel-card-scene">
          <article class="jewel-card" data-id="${item.id}">
            <div class="jewel-card-glare" aria-hidden="true"></div>
            <div class="jewel-media">
              <img src="${item.image}" alt="${item.title}" loading="lazy" />
              <button type="button" class="jewel-loupe-chip" data-inspect="${item.id}">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <span>Loupe Zoom</span>
              </button>
            </div>
            <div class="jewel-body">
              <div class="jewel-meta">
                <span class="jewel-cat">${getCategoryLabel(item.category)}</span>
                <span class="jewel-tag">${item.tag || 'Crafted'}${photoCount}</span>
              </div>
              <h3 class="jewel-title">${item.title}</h3>
              <p class="jewel-subtitle">${item.subtitle}</p>
              <div class="jewel-footer">
                <span class="jewel-price">${formatPrice(item)}</span>
                <button type="button" class="card-add-btn" data-add="${item.id}">Add to Bag</button>
              </div>
            </div>
          </article>
        </div>
      `;
    }).join('');

    $$('.jewel-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--gx', `${x * 100}%`);
        card.style.setProperty('--gy', `${y * 100}%`);
        card.style.transform = `rotateX(${(0.5 - y) * 13}deg) rotateY(${(x - 0.5) * 14}deg) translateY(-5px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = 'rotateX(0deg) rotateY(0deg) translateY(0)';
      });
    });

    $$('[data-inspect]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLoupeModal(btn.dataset.inspect);
      });
    });

    $$('[data-add]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        addToBag(btn.dataset.add);
      });
    });
  }

  $('#currencyToggle').addEventListener('click', () => {
    currency = currency === 'INR' ? 'USD' : 'INR';
    $('#currencyToggle').textContent = currency === 'INR' ? '₹ INR' : '$ USD';
    updateHeroShowcase(currentHeroIdx);
    renderCarousel();
    renderCollection();
    renderBag();
    if (modalProduct) $('#modalPrice').textContent = formatPrice(modalProduct);
  });

  // ========================================================================
  // 7. MULTI-PHOTO JEWELLER'S LOUPE MODAL
  // ========================================================================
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
    const item = getVisibleProducts().find((j) => j.id === id);
    if (!item) return;
    modalProduct = item;

    $('#modalCategory').textContent = getCategoryLabel(item.category);
    $('#modalTitle').textContent = item.title;
    $('#modalDesc').textContent = item.subtitle;
    $('#modalPrice').textContent = formatPrice(item);
    $('#modalSpecs').textContent = item.specs || 'Solid five-metal alloy · Velvet keepsake box';

    const photos = Array.isArray(item.gallery) && item.gallery.length ? item.gallery : [item.image];
    setModalPhoto(photos[0], item.title);

    const thumbs = $('#loupeGalleryThumbs');
    if (thumbs) {
      if (photos.length > 1) {
        thumbs.innerHTML = photos.map((src, idx) => `
          <button type="button" class="loupe-thumb-btn ${idx === 0 ? 'active' : ''}" data-photo="${src}">
            <img src="${src}" alt="" />
          </button>
        `).join('');
        thumbs.querySelectorAll('.loupe-thumb-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            thumbs.querySelectorAll('.loupe-thumb-btn').forEach((b) => b.classList.toggle('active', b === btn));
            setModalPhoto(btn.dataset.photo, item.title);
          });
        });
      } else {
        thumbs.innerHTML = '';
      }
    }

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

  if (loupeStage && loupeLens) {
    loupeStage.addEventListener('pointermove', (e) => updateLoupeAt(e.clientX, e.clientY));
    loupeStage.addEventListener('touchstart', (e) => {
      loupeStage.classList.add('loupe-active');
      updateLoupeAt(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    loupeStage.addEventListener('touchmove', (e) => updateLoupeAt(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    loupeStage.addEventListener('touchend', () => loupeStage.classList.remove('loupe-active'));
  }

  function closeOverlays() {
    backdrop.classList.remove('open');
    quickModal.classList.remove('open');
    $('#bagDrawer').classList.remove('open');
  }

  $('#modalAddBtn').addEventListener('click', () => {
    if (modalProduct) {
      addToBag(modalProduct.id);
      closeOverlays();
      openBag();
    }
  });

  $('#closeModalBtn').addEventListener('click', closeOverlays);
  backdrop.addEventListener('click', closeOverlays);

  // ========================================================================
  // 8. VELVET BAG + REAL CUSTOMER ORDER CHECKOUT
  // ========================================================================
  function addToBag(id) {
    const item = getVisibleProducts().find((j) => j.id === id);
    if (!item) return;
    const existing = cart.find((c) => c.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ ...item, qty: 1 });
    saveCart();
    renderBag();
    showToast(`Added "${item.title}" to your velvet bag`);
  }

  function updateQty(id, delta) {
    const entry = cart.find((c) => c.id === id);
    if (!entry) return;
    entry.qty += delta;
    if (entry.qty <= 0) cart = cart.filter((c) => c.id !== id);
    saveCart();
    renderBag();
  }

  function renderBag() {
    const count = cart.reduce((s, c) => s + c.qty, 0);
    $('#bagCount').textContent = String(count);

    const container = $('#bagItems');
    if (cart.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:42px 14px;color:var(--champagne);">
          <p style="font-family:var(--font-display);font-size:1.45rem;color:var(--ivory);margin-bottom:8px;">Your velvet bag is empty</p>
          <p style="font-size:0.9rem;">Pick any jewel to begin your collection.</p>
        </div>
      `;
      $('#bagTotal').textContent = formatAmount(0, 0);
      return;
    }

    container.innerHTML = cart.map((item) => `
      <div class="bag-item">
        <img src="${item.image}" alt="${item.title}" />
        <div>
          <strong style="display:block;font-family:var(--font-display);font-size:1.15rem;color:var(--ivory);">${item.title}</strong>
          <span style="font-size:0.86rem;color:var(--gold-leaf);">${formatPrice(item)}</span>
          <div class="bag-qty">
            <button type="button" class="qty-btn" data-qty="${item.id}" data-delta="-1" aria-label="Decrease">-</button>
            <span style="font-size:0.9rem;font-weight:600;">${item.qty}</span>
            <button type="button" class="qty-btn" data-qty="${item.id}" data-delta="1" aria-label="Increase">+</button>
          </div>
        </div>
        <button type="button" class="qty-btn" data-qty="${item.id}" data-delta="-999" aria-label="Remove">&times;</button>
      </div>
    `).join('');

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

  $('#checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Add a piece of jewellery to your bag first');
      return;
    }
    const totalInr = cart.reduce((s, c) => s + Number(c.inr || 0) * c.qty, 0);
    const totalUsd = cart.reduce((s, c) => s + Number(c.usd || 0) * c.qty, 0);
    const savedOrder = window.MahaStore.addOrder({
      customerName: $('#orderName').value,
      phone: $('#orderPhone').value,
      address: $('#orderAddress').value,
      note: $('#orderNote').value,
      items: cart,
      totalInr,
      totalUsd,
    });

    cart = [];
    saveCart();
    $('#checkoutForm').reset();
    renderBag();
    closeOverlays();
    showToast(`Order ${savedOrder.id} received! Thank you, ${savedOrder.customerName}.`);
  });

  // ========================================================================
  // 9. CUSTOMER SUPPORT FORM (MESSAGES, QUERIES & COMPLAINTS)
  // ========================================================================
  $$('#inquiryTypePills [data-inq-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      inquiryType = btn.dataset.inqType;
      $$('#inquiryTypePills [data-inq-type]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  $('#inquiryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const saved = window.MahaStore.addInquiry({
      type: inquiryType,
      name: $('#inqName').value,
      phone: $('#inqPhone').value,
      orderRef: $('#inqOrderRef').value,
      message: $('#inqMessage').value,
    });
    $('#inquiryForm').reset();
    showToast(`${saved.type} ${saved.id} sent! Our team will reach out shortly.`);
  });

  // ========================================================================
  // 10. LIVE SYNC WHEN ADMIN MAKES CHANGES
  // ========================================================================
  function refreshAllFromStore() {
    storeData = window.MahaStore.load();
    applySitePhotos();
    renderHeroThumbSwitcher();
    renderCarousel();
    renderFilterBar();
    renderCollection();
  }

  window.addEventListener('storage', (e) => {
    if (e.key === window.MahaStore.STORAGE_KEY) refreshAllFromStore();
  });
  window.addEventListener('mp-store-updated', () => {
    refreshAllFromStore();
  });

  // Auto-sync when customer returns to tab or while browsing locally
  window.addEventListener('focus', () => window.MahaStore.pullCloudSync());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) window.MahaStore.pullCloudSync();
  });
  setInterval(() => window.MahaStore.pullCloudSync(), 3000);

  // Scroll Reveal
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach((el) => obs.observe(el));

  // Init
  applySitePhotos();
  renderHeroThumbSwitcher();
  renderCarousel();
  renderMetals();
  renderFilterBar();
  renderCollection();
  renderBag();
  window.MahaStore.pullCloudSync().then(() => refreshAllFromStore());
})();
