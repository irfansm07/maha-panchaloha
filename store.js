/* ==========================================================================
   MAHA PANCHALOHA — Cross-Website Live Store Engine
   Synchronizes Categories, Jewellery Slots, Multi-Photos, Site Media,
   Customer Orders & Inquiries across the Customer Site and Founders Admin.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'mp_maison_store_v2';
  const LOCAL_SYNC_URL = 'http://127.0.0.1:8789/api/store';

  const DEFAULT_DATA = {
    pin: '2026',
    updatedAt: 1,
    customerSiteUrl: 'http://127.0.0.1:8787/',
    cloudSyncUrl: '',
    sitePhotos: {
      brandLogo: 'assets/brand-logo.jpg',
      velvetCurtain: 'assets/velvet-curtain.jpg',
      craftAtelier: 'assets/craft-atelier.jpg',
    },
    categories: [
      { id: 'necklaces', name: 'Necklaces' },
      { id: 'rings', name: 'Rings' },
      { id: 'bangles', name: 'Bangles' },
      { id: 'earrings', name: 'Earrings' },
    ],
    products: [
      {
        id: 'maharaja-ring',
        title: 'Maharaja Lotus Ring',
        category: 'rings',
        tag: 'Best Seller',
        subtitle: 'Carved temple lotus with faceted red ruby',
        inr: 18500,
        usd: 225,
        image: 'assets/hero-ring.jpg',
        gallery: ['assets/hero-ring.jpg'],
        specs: 'Solid 5-metal alloy · Faceted ruby · Velvet box included',
        featuredInHero: true,
        visible: true,
      },
      {
        id: 'maharani-collar',
        title: 'Maharani Royal Collar',
        category: 'necklaces',
        tag: 'Crownpiece',
        subtitle: 'Architectural gold links with emerald & ruby drops',
        inr: 46000,
        usd: 560,
        image: 'assets/necklace-maharani.jpg',
        gallery: ['assets/necklace-maharani.jpg'],
        specs: 'Hand-linked royal collar · Emerald & ruby stones · Adjustable chain',
        featuredInHero: true,
        visible: true,
      },
      {
        id: 'sovereign-bangles',
        title: 'Sovereign Kada Pair',
        category: 'bangles',
        tag: 'Set of 2',
        subtitle: 'Thick faceted royal kadas with brushed satin glow',
        inr: 29000,
        usd: 350,
        image: 'assets/bangles-sovereign.jpg',
        gallery: ['assets/bangles-sovereign.jpg'],
        specs: 'Pair of 2 solid bangles · Comfort interior · Lifetime polish care',
        featuredInHero: false,
        visible: true,
      },
      {
        id: 'celestial-jhumkas',
        title: 'Celestial Pearl Jhumkas',
        category: 'earrings',
        tag: 'Featherlight',
        subtitle: 'Sculpted faceted domes with luminous pearl drops',
        inr: 16200,
        usd: 195,
        image: 'assets/earrings-celestial.jpg',
        gallery: ['assets/earrings-celestial.jpg'],
        specs: 'Natural pearls · Comfortable push-back posts · Engraved goldwork',
        featuredInHero: true,
        visible: true,
      },
      {
        id: 'sacred-chakra',
        title: 'Sacred Chakra Medallion',
        category: 'necklaces',
        tag: 'Signature',
        subtitle: 'Carved mandala pendant with emerald center stone',
        inr: 22400,
        usd: 270,
        image: 'assets/pendant-chakra.jpg',
        gallery: ['assets/pendant-chakra.jpg'],
        specs: 'Braided gold-tone chain · Square emerald · Carved mandala',
        featuredInHero: false,
        visible: true,
      },
      {
        id: 'lotus-signet',
        title: 'Lotus Sovereign Band',
        category: 'rings',
        tag: 'Everyday',
        subtitle: 'Sleek brushed-gold signet band for daily wear',
        inr: 12800,
        usd: 155,
        image: 'assets/ring-lotus.jpg',
        gallery: ['assets/ring-lotus.jpg'],
        specs: 'Satin brushed bevels · Waterproof solid alloy · All sizes',
        featuredInHero: false,
        visible: true,
      },
    ],
    orders: [],
    inquiries: [],
  };

  let syncState = 'checking'; // 'live' | 'local'

  function isLocalHost() {
    return typeof location !== 'undefined' &&
      (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  }

  function getSyncEndpoint(data) {
    if (data && data.cloudSyncUrl && /^https?:\/\//i.test(data.cloudSyncUrl)) {
      return data.cloudSyncUrl.trim();
    }
    if (isLocalHost()) {
      return LOCAL_SYNC_URL;
    }
    return '';
  }

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function normalize(parsed) {
    const def = cloneDefault();
    return {
      ...def,
      ...parsed,
      sitePhotos: { ...def.sitePhotos, ...(parsed.sitePhotos || {}) },
      categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : def.categories,
      products: Array.isArray(parsed.products) ? parsed.products : def.products,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    };
  }

  function load() {
    try {
      localStorage.removeItem('mp_maison_store_v1');
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = cloneDefault();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return fresh;
      }
      return normalize(JSON.parse(raw));
    } catch {
      return cloneDefault();
    }
  }

  function save(data, options = {}) {
    try {
      const next = normalize(data);
      if (!options.preserveTimestamp) {
        next.updatedAt = Date.now();
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('mp-store-updated', { detail: next }));

      const endpoint = getSyncEndpoint(next);
      if (endpoint && !options.skipRemotePut) {
        fetch(endpoint, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
          keepalive: true,
        })
          .then((res) => {
            syncState = res.ok ? 'live' : 'local';
            window.dispatchEvent(new CustomEvent('mp-sync-status', { detail: syncState }));
          })
          .catch(() => {
            syncState = 'local';
            window.dispatchEvent(new CustomEvent('mp-sync-status', { detail: syncState }));
          });
      }
      return true;
    } catch (err) {
      console.error('Failed to save store:', err);
      return false;
    }
  }

  async function pullCloudSync() {
    const current = load();
    const endpoint = getSyncEndpoint(current);

    if (endpoint) {
      try {
        const res = await fetch(endpoint, { cache: 'no-store' });
        if (res.ok) {
          syncState = 'live';
          window.dispatchEvent(new CustomEvent('mp-sync-status', { detail: syncState }));
          const remote = await res.json();
          if (remote && typeof remote === 'object' && Array.isArray(remote.products)) {
            const merged = normalize(remote);
            if (merged.updatedAt !== current.updatedAt) {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
              window.dispatchEvent(new CustomEvent('mp-store-updated', { detail: merged }));
            }
            return merged;
          } else {
            // Seed empty live sync endpoint with current store
            save(current, { preserveTimestamp: true });
          }
          return current;
        }
      } catch {
        syncState = 'local';
        window.dispatchEvent(new CustomEvent('mp-sync-status', { detail: syncState }));
      }
    }

    // Fallback: static published JSON on Customer GitHub Pages (./data/store-data.json)
    try {
      const res = await fetch('./data/store-data.json?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const published = await res.json();
        if (published && Array.isArray(published.products)) {
          const merged = normalize({
            ...published,
            // Preserve any local orders/inquiries created in this browser session
            orders: current.orders.length ? current.orders : (published.orders || []),
            inquiries: current.inquiries.length ? current.inquiries : (published.inquiries || []),
          });
          if (merged.updatedAt !== current.updatedAt) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            window.dispatchEvent(new CustomEvent('mp-store-updated', { detail: merged }));
          }
          return merged;
        }
      }
    } catch {
      /* optional file not present */
    }

    return current;
  }

  function reset() {
    const fresh = cloneDefault();
    save(fresh);
    return fresh;
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item-' + Date.now();
  }

  function compressImageFile(file, maxSize = 900, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image'));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxSize || h > maxSize) {
            if (w >= h) {
              h = Math.round((h * maxSize) / w);
              w = maxSize;
            } else {
              w = Math.round((w * maxSize) / h);
              h = maxSize;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function addOrder(orderInput) {
    const data = load();
    const num = 1001 + data.orders.length;
    const order = {
      id: 'MP-' + num,
      createdAt: new Date().toISOString(),
      customerName: orderInput.customerName.trim(),
      phone: orderInput.phone.trim(),
      address: orderInput.address.trim(),
      note: (orderInput.note || '').trim(),
      items: orderInput.items.map((it) => ({
        id: it.id,
        title: it.title,
        image: it.image,
        qty: it.qty,
        inr: it.inr,
        usd: it.usd,
      })),
      totalInr: orderInput.totalInr,
      totalUsd: orderInput.totalUsd,
      status: 'New',
    };
    data.orders.unshift(order);
    save(data);
    return order;
  }

  function addInquiry(inqInput) {
    const data = load();
    const num = 101 + data.inquiries.length;
    const entry = {
      id: 'INQ-' + num,
      createdAt: new Date().toISOString(),
      type: inqInput.type || 'Message',
      name: inqInput.name.trim(),
      phone: inqInput.phone.trim(),
      orderRef: (inqInput.orderRef || '').trim(),
      message: inqInput.message.trim(),
      status: 'Open',
      adminReply: '',
    };
    data.inquiries.unshift(entry);
    save(data);
    return entry;
  }

  // Optional direct publish of catalog & photos to Customer GitHub repository
  async function publishToCustomerGitHub(token, repo = 'irfansm07/maha-panchaloha') {
    const data = load();
    const publicPayload = {
      updatedAt: Date.now(),
      sitePhotos: data.sitePhotos,
      categories: data.categories,
      products: data.products,
    };
    const contentB64 = btoa(unescape(encodeURIComponent(JSON.stringify(publicPayload, null, 2))));
    const apiUrl = `https://api.github.com/repos/${repo}/contents/data/store-data.json`;
    let sha;
    const getRes = await fetch(apiUrl, { headers: { Authorization: `Bearer ${token}` } });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }
    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: 'chore(admin): publish updated jewellery photos and catalog',
        content: contentB64,
        ...(sha ? { sha } : {}),
      }),
    });
    if (!putRes.ok) {
      const errText = await putRes.text();
      throw new Error(errText || 'GitHub publish failed');
    }
    return true;
  }

  window.MahaStore = {
    STORAGE_KEY,
    DEFAULT_DATA,
    load,
    save,
    pullCloudSync,
    getSyncState: () => syncState,
    publishToCustomerGitHub,
    reset,
    slugify,
    compressImageFile,
    addOrder,
    addInquiry,
  };
})();
