/* ==========================================================================
   MAHA PANCHALOHA — Shared Live Storefront & Admin Portal Data Engine
   Synchronizes Categories, Jewellery Slots, Multi-Photos, Site Media,
   Customer Orders, Messages, and Complaints/Queries via localStorage.
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'mp_maison_store_v1';

  const DEFAULT_DATA = {
    pin: '2026',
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
    orders: [
      {
        id: 'MP-1042',
        createdAt: '2026-12-16T14:20:00+05:30',
        customerName: 'Lakshmi Devi',
        phone: '+91 98401 22418',
        address: 'Temple Street, Kumbakonam, Thanjavur, Tamil Nadu 612001',
        note: 'Need velvet gift wrapping for wedding ceremony',
        items: [
          {
            id: 'maharani-collar',
            title: 'Maharani Royal Collar',
            image: 'assets/necklace-maharani.jpg',
            qty: 1,
            inr: 46000,
            usd: 560,
          },
          {
            id: 'celestial-jhumkas',
            title: 'Celestial Pearl Jhumkas',
            image: 'assets/earrings-celestial.jpg',
            qty: 1,
            inr: 16200,
            usd: 195,
          },
        ],
        totalInr: 62200,
        totalUsd: 755,
        status: 'New',
      },
      {
        id: 'MP-1041',
        createdAt: '2026-12-15T18:05:00+05:30',
        customerName: 'Ramesh Babu',
        phone: '+91 94432 71009',
        address: 'Main Road, Tiruchirappalli, Tamil Nadu 620001',
        note: 'Ring size 18 preferred',
        items: [
          {
            id: 'maharaja-ring',
            title: 'Maharaja Lotus Ring',
            image: 'assets/hero-ring.jpg',
            qty: 1,
            inr: 18500,
            usd: 225,
          },
        ],
        totalInr: 18500,
        totalUsd: 225,
        status: 'Confirmed',
      },
    ],
    inquiries: [
      {
        id: 'INQ-508',
        createdAt: '2026-12-16T16:10:00+05:30',
        type: 'Query',
        name: 'Meenakshi Sundaram',
        phone: '+91 97890 44120',
        orderRef: '',
        message: 'Can I wear the Sovereign Kada bangles daily while bathing? Will the five-metal shine stay bright?',
        status: 'Open',
        adminReply: '',
      },
      {
        id: 'INQ-507',
        createdAt: '2026-12-15T11:30:00+05:30',
        type: 'Complaint',
        name: 'Karthik Raja',
        phone: '+91 99521 30881',
        orderRef: 'MP-1041',
        message: 'Courier delayed delivery by 1 day in our village post office. Please share tracking update.',
        status: 'In Review',
        adminReply: 'Called courier branch; scheduled for morning delivery.',
      },
      {
        id: 'INQ-506',
        createdAt: '2026-12-14T19:45:00+05:30',
        type: 'Message',
        name: 'Anitha Krishnan',
        phone: '+91 98945 11204',
        orderRef: '',
        message: 'Looking for a custom bridal set with matching lotus pendant and bangles for next month.',
        status: 'Open',
        adminReply: '',
      },
    ],
  };

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = cloneDefault();
        save(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      return {
        ...cloneDefault(),
        ...parsed,
        sitePhotos: { ...DEFAULT_DATA.sitePhotos, ...(parsed.sitePhotos || {}) },
        categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : cloneDefault().categories,
        products: Array.isArray(parsed.products) ? parsed.products : cloneDefault().products,
        orders: Array.isArray(parsed.orders) ? parsed.orders : cloneDefault().orders,
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : cloneDefault().inquiries,
      };
    } catch {
      return cloneDefault();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      window.dispatchEvent(new CustomEvent('mp-store-updated', { detail: data }));
      if (data.cloudSyncUrl && /^https?:\/\//i.test(data.cloudSyncUrl)) {
        fetch(data.cloudSyncUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }).catch(() => {});
      }
      return true;
    } catch (err) {
      console.error('Failed to save store:', err);
      return false;
    }
  }

  async function pullCloudSync() {
    const current = load();
    if (!current.cloudSyncUrl || !/^https?:\/\//i.test(current.cloudSyncUrl)) return current;
    try {
      const res = await fetch(current.cloudSyncUrl, { cache: 'no-store' });
      if (!res.ok) return current;
      const remote = await res.json();
      if (remote && typeof remote === 'object' && Array.isArray(remote.products)) {
        const merged = { ...cloneDefault(), ...remote };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        window.dispatchEvent(new CustomEvent('mp-store-updated', { detail: merged }));
        return merged;
      }
    } catch {
      /* keep local cache when offline */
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

  // Compress uploaded local image cleanly so it fits comfortably in localStorage
  function compressImageFile(file, maxSize = 960, quality = 0.84) {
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
    const num = 1043 + data.orders.length;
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
    const num = 509 + data.inquiries.length;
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

  window.MahaStore = {
    STORAGE_KEY,
    DEFAULT_DATA,
    load,
    save,
    pullCloudSync,
    reset,
    slugify,
    compressImageFile,
    addOrder,
    addInquiry,
  };
})();
