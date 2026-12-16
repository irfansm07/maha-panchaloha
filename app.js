/* ==========================================================================
   MAHA PANCHALOHA JEWELLERY — Curtain Reveal, Mobile Touch 3D & Velvet Themes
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

  const JEWELRY = [
    {
      id: 'maharaja-ring', title: 'Maharaja Lotus Ring', category: 'rings', categoryLabel: 'Ring',
      tag: 'Best Seller', subtitle: 'Carved temple lotus with faceted red ruby',
      inr: 18500, usd: 225, image: 'assets/hero-ring.jpg',
      specs: 'Solid 5-metal alloy · Faceted ruby · Velvet box included'
    },
    {
      id: 'maharani-collar', title: 'Maharani Royal Collar', category: 'necklaces', categoryLabel: 'Necklace',
      tag: 'Crownpiece', subtitle: 'Architectural gold links with emerald & ruby drops',
      inr: 46000, usd: 560, image: 'assets/necklace-maharani.jpg',
      specs: 'Hand-linked royal collar · Emerald & ruby stones · Adjustable chain'
    },
    {
      id: 'sovereign-bangles', title: 'Sovereign Kada Pair', category: 'bangles', categoryLabel: 'Bangles',
      tag: 'Set of 2', subtitle: 'Thick faceted royal kadas with brushed satin glow',
      inr: 29000, usd: 350, image: 'assets/bangles-sovereign.jpg',
      specs: 'Pair of 2 solid bangles · Comfort interior · Lifetime polish care'
    },
    {
      id: 'celestial-jhumkas', title: 'Celestial Pearl Jhumkas', category: 'earrings', categoryLabel: 'Earrings',
      tag: 'Featherlight', subtitle: 'Sculpted faceted domes with luminous pearl drops',
      inr: 16200, usd: 195, image: 'assets/earrings-celestial.jpg',
      specs: 'Natural pearls · Comfortable push-back posts · Engraved goldwork'
    },
    {
      id: 'sacred-chakra', title: 'Sacred Chakra Medallion', category: 'necklaces', categoryLabel: 'Necklace',
      tag: 'Signature', subtitle: 'Carved mandala pendant with emerald center stone',
      inr: 22400, usd: 270, image: 'assets/pendant-chakra.jpg',
      specs: 'Braided gold-tone chain · Square emerald · Carved mandala'
    },
    {
      id: 'lotus-signet', title: 'Lotus Sovereign Band', category: 'rings', categoryLabel: 'Ring',
      tag: 'Everyday', subtitle: 'Sleek brushed-gold signet band for daily wear',
      inr: 12800, usd: 155, image: 'assets/ring-lotus.jpg',
      specs: 'Satin brushed bevels · Waterproof solid alloy · All sizes'
    }
  ];

  let currency = 'INR';
  let activeFilter = 'all';
  let carouselIndex = 1;
  let cart = [];
  let modalProduct = null;

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const formatPrice = (item) =>
    currency === 'INR'
      ? '₹' + item.inr.toLocaleString('en-IN')
      : '$' + item.usd.toLocaleString('en-US');

  const formatAmount = (inr, usd) =>
    currency === 'INR'
      ? '₹' + inr.toLocaleString('en-IN')
      : '$' + usd.toLocaleString('en-US');

  let toastTimer;
  function showToast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ========================================================================
  // 1. OLD-THEME VELVET CURTAIN -> GRAND MAHA PANCHALOHA POSTER -> ZOOM OUT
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

    // Step 1: Part the heavy pleated old-theme curtains
    curtainStage.classList.add('curtain-open');

    // Step 2: Reveal the Grand Maha Panchaloha Poster in center stage
    posterTimers.push(setTimeout(() => {
      curtainStage.classList.add('poster-active');
    }, 260));

    // Step 3: Zoom the poster out dramatically and reveal the live website
    posterTimers.push(setTimeout(() => {
      curtainStage.classList.add('poster-zoomout');
    }, 1850));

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
    // Open curtain on ANY user touch, click, scroll, wheel, or key press
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach((evt) => {
      curtainStage.addEventListener(evt, triggerCurtainSequence, { passive: true });
    });
    window.addEventListener('wheel', () => {
      if (!curtainTriggered) triggerCurtainSequence();
    }, { passive: true });
    window.addEventListener('touchmove', () => {
      if (!curtainTriggered) triggerCurtainSequence();
    }, { passive: true });
  }

  $('#replayCurtainBtn')?.addEventListener('click', resetCurtainSequence);

  // ========================================================================
  // 2. CHANGEABLE REAL VELVET BACKDROP THEME SWITCHER
  // ========================================================================
  $$('#themeSwitcherBar .theme-dot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const theme = btn.dataset.theme;
      document.body.dataset.theme = theme;
      $$('#themeSwitcherBar .theme-dot-btn').forEach((b) => b.classList.toggle('active', b === btn));
      if (typeof window.setAtmosphereTheme === 'function') {
        window.setAtmosphereTheme(theme);
      }
      showToast(`Backdrop changed to ${btn.textContent.trim()}`);
    });
  });

  // ========================================================================
  // 3. HERO 3D ARCH + MOBILE-FRIENDLY SWITCHER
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

  let currentHeroIdx = 1;
  function updateHeroShowcase(idx) {
    currentHeroIdx = idx;
    const item = JEWELRY[idx] || JEWELRY[1];
    $('#heroArchPhoto').src = item.image;
    $('#heroArchPhoto').alt = item.title;
    $('#heroPieceTag').textContent = item.tag;
    $('#heroPieceTitle').textContent = item.title;
    $('#heroPiecePrice').textContent = formatPrice(item);

    $$('.hero-thumb-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.heroIndex) === idx);
    });
  }

  $$('.hero-thumb-btn').forEach((btn) => {
    btn.addEventListener('click', () => updateHeroShowcase(Number(btn.dataset.heroIndex)));
  });

  // ========================================================================
  // 4. RESPONSIVE TOUCH-SWIPE 3D CAROUSEL
  // ========================================================================
  function renderCarousel() {
    const track = $('#carouselTrack');
    track.innerHTML = JEWELRY.map((item, idx) => `
      <article class="carousel-slide" data-slide="${idx}">
        <img src="${item.image}" alt="${item.title}" class="carousel-slide-img" />
        <div class="carousel-slide-info">
          <div>
            <small style="color:var(--gold-bright);text-transform:uppercase;letter-spacing:0.14em;font-size:0.65rem;">${item.categoryLabel}</small>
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
          openLoupeModal(JEWELRY[idx].id);
        } else {
          carouselIndex = idx;
          layoutCarousel();
        }
      });
    });

    layoutCarousel();
  }

  function layoutCarousel() {
    const slides = $$('#carouselTrack .carousel-slide');
    const total = slides.length;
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

    const active = JEWELRY[carouselIndex];
    $('#spotlightCat').textContent = `${active.categoryLabel} · ${active.tag}`;
    $('#spotlightTitle').textContent = active.title;
    $('#spotlightSub').textContent = active.subtitle;
    $('#spotlightPrice').textContent = formatPrice(active);
  }

  // Touch Swipe Support on Carousel Stage for Villagers on Phones
  const carouselStage = $('#carouselStage');
  let touchStartX = 0;
  if (carouselStage) {
    carouselStage.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    carouselStage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 36) {
        if (dx < 0) carouselIndex = (carouselIndex + 1) % JEWELRY.length;
        else carouselIndex = (carouselIndex - 1 + JEWELRY.length) % JEWELRY.length;
        layoutCarousel();
      }
    }, { passive: true });
  }

  window.addEventListener('resize', layoutCarousel);

  $('#prevSlideBtn').addEventListener('click', () => {
    carouselIndex = (carouselIndex - 1 + JEWELRY.length) % JEWELRY.length;
    layoutCarousel();
  });

  $('#nextSlideBtn').addEventListener('click', () => {
    carouselIndex = (carouselIndex + 1) % JEWELRY.length;
    layoutCarousel();
  });

  $('#inspectCenterBtn').addEventListener('click', () => openLoupeModal(JEWELRY[carouselIndex].id));
  $('#spotlightAddBtn').addEventListener('click', () => addToBag(JEWELRY[carouselIndex].id));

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
  // 6. COLLECTION GRID
  // ========================================================================
  function renderCollection() {
    const grid = $('#collectionGrid');
    const items = activeFilter === 'all'
      ? JEWELRY
      : JEWELRY.filter((j) => j.category === activeFilter);

    grid.innerHTML = items.map((item) => `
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
              <span class="jewel-cat">${item.categoryLabel}</span>
              <span class="jewel-tag">${item.tag}</span>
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
    `).join('');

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

  $$('#filterBar .filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      activeFilter = pill.dataset.filter;
      $$('#filterBar .filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
      renderCollection();
    });
  });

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
  // 7. TOUCH & MOUSE JEWELLER'S LOUPE MODAL
  // ========================================================================
  const backdrop = $('#backdrop');
  const quickModal = $('#quickModal');
  const loupeStage = $('#loupeStage');
  const loupeLens = $('#loupeLens');

  function openLoupeModal(id) {
    const item = JEWELRY.find((j) => j.id === id);
    if (!item) return;
    modalProduct = item;

    $('#modalCategory').textContent = item.categoryLabel;
    $('#modalTitle').textContent = item.title;
    $('#modalDesc').textContent = item.subtitle;
    $('#modalPrice').textContent = formatPrice(item);
    $('#modalSpecs').textContent = item.specs;
    $('#modalPhoto').src = item.image;
    $('#modalPhoto').alt = item.title;
    loupeLens.style.backgroundImage = `url('${item.image}')`;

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
    loupeStage.addEventListener('touchmove', (e) => {
      updateLoupeAt(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    loupeStage.addEventListener('touchend', () => {
      loupeStage.classList.remove('loupe-active');
    });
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
  // 8. VELVET SHOPPING BAG
  // ========================================================================
  function addToBag(id) {
    const item = JEWELRY.find((j) => j.id === id);
    if (!item) return;
    const existing = cart.find((c) => c.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ ...item, qty: 1 });
    renderBag();
    showToast(`Added "${item.title}" to your velvet bag`);
  }

  function updateQty(id, delta) {
    const entry = cart.find((c) => c.id === id);
    if (!entry) return;
    entry.qty += delta;
    if (entry.qty <= 0) cart = cart.filter((c) => c.id !== id);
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

    const totalInr = cart.reduce((s, c) => s + c.inr * c.qty, 0);
    const totalUsd = cart.reduce((s, c) => s + c.usd * c.qty, 0);
    $('#bagTotal').textContent = formatAmount(totalInr, totalUsd);
  }

  function openBag() {
    backdrop.classList.add('open');
    $('#bagDrawer').classList.add('open');
  }

  $('#openBagBtn').addEventListener('click', openBag);
  $('#closeBagBtn').addEventListener('click', closeOverlays);
  $('#checkoutBtn').addEventListener('click', () => {
    if (cart.length === 0) {
      showToast('Add a piece of jewellery first');
      return;
    }
    cart = [];
    renderBag();
    closeOverlays();
    showToast('Reservation confirmed — preparing your royal velvet box');
  });

  // --- Scroll Reveal ---
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach((el) => obs.observe(el));

  // --- Init ---
  updateHeroShowcase(1);
  renderCarousel();
  renderMetals();
  renderCollection();
  renderBag();
})();
