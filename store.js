/* ==========================================================================
   MAHA PANCHALOHA — Permanent Supabase Cloud + Local Cache Store Engine
   Uses Supabase Publishable Key (never embed secret keys in browser code!)
   Tables: maison_store, maison_orders, maison_inquiries + Storage: maha-photos
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'mp_maison_store_v2';
  const LOCAL_SYNC_URL = 'http://127.0.0.1:8789/api/store';

  const SUPABASE_URL = 'https://lzprnegfvuazwksdfnzp.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_0IhxDW-szaa_BdixpqMXVQ_Wn2fVUHf';
  const STORAGE_BUCKET = 'maha-photos';

  const DEFAULT_DATA = {
    pin: '2026',
    updatedAt: 1,
    customerSiteUrl: 'https://irfansm07.github.io/maha-panchaloha/',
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

  let syncState = 'checking'; // 'supabase' | 'setup-needed' | 'live' | 'local'

  function sbHeaders(extra = {}) {
    return {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      ...extra,
    };
  }

  function setSyncState(state) {
    if (syncState !== state) {
      syncState = state;
      window.dispatchEvent(new CustomEvent('mp-sync-status', { detail: syncState }));
    }
  }

  function isLocalHost() {
    return typeof location !== 'undefined' &&
      (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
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

  function mapOrderFromDb(row) {
    return {
      id: row.id,
      createdAt: row.created_at,
      customerName: row.customer_name,
      phone: row.phone,
      address: row.address,
      note: row.note || '',
      items: Array.isArray(row.items) ? row.items : [],
      totalInr: Number(row.total_inr || 0),
      totalUsd: Number(row.total_usd || 0),
      status: row.status || 'New',
    };
  }

  function mapInquiryFromDb(row) {
    return {
      id: row.id,
      createdAt: row.created_at,
      type: row.type || 'Message',
      name: row.name,
      phone: row.phone,
      orderRef: row.order_ref || '',
      message: row.message,
      status: row.status || 'Open',
      adminReply: row.admin_reply || '',
    };
  }

  async function saveCatalogToSupabase(next) {
    const catalogPayload = {
      pin: next.pin,
      customerSiteUrl: next.customerSiteUrl,
      cloudSyncUrl: next.cloudSyncUrl,
      sitePhotos: next.sitePhotos,
      categories: next.categories,
      products: next.products,
    };
    const res = await fetch(`${SUPABASE_URL}/rest/v1/maison_store?on_conflict=id`, {
      method: 'POST',
      headers: sbHeaders({
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      }),
      body: JSON.stringify({
        id: 'main',
        data: catalogPayload,
        updated_at: next.updatedAt,
      }),
      keepalive: true,
    });
    if (res.status === 404) {
      setSyncState('setup-needed');
      return false;
    }
    if (res.ok) {
      setSyncState('supabase');
      return true;
    }
    return false;
  }

  function save(data, options = {}) {
    try {
      const next = normalize(data);
      if (!options.preserveTimestamp) {
        next.updatedAt = Date.now();
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('mp-store-updated', { detail: next }));

      if (!options.skipRemotePut) {
        // 1. Save catalog permanently to Supabase
        saveCatalogToSupabase(next).catch(() => {});

        // 2. Also mirror to local sync if running locally
        if (isLocalHost()) {
          fetch(LOCAL_SYNC_URL, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(next),
            keepalive: true,
          }).catch(() => {});
        }
      }
      return true;
    } catch (err) {
      console.error('Failed to save store:', err);
      return false;
    }
  }

  async function pullCloudSync() {
    const current = load();
    let supabaseReady = false;

    try {
      const [storeRes, ordersRes, inqRes] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/maison_store?id=eq.main&select=*`, { headers: sbHeaders(), cache: 'no-store' }),
        fetch(`${SUPABASE_URL}/rest/v1/maison_orders?select=*&order=created_at.desc`, { headers: sbHeaders(), cache: 'no-store' }),
        fetch(`${SUPABASE_URL}/rest/v1/maison_inquiries?select=*&order=created_at.desc`, { headers: sbHeaders(), cache: 'no-store' }),
      ]);

      if (storeRes.status === 404) {
        setSyncState('setup-needed');
      } else if (storeRes.ok) {
        supabaseReady = true;
        setSyncState('supabase');
        const rows = await storeRes.json();
        const remoteOrders = ordersRes.ok ? (await ordersRes.json()).map(mapOrderFromDb) : current.orders;
        const remoteInquiries = inqRes.ok ? (await inqRes.json()).map(mapInquiryFromDb) : current.inquiries;

        if (!rows.length) {
          // Seed Supabase on very first connection
          await saveCatalogToSupabase(current);
        }

        const remoteCatalog = rows.length ? rows[0].data : {};
        const remoteUpdatedAt = rows.length ? Number(rows[0].updated_at || current.updatedAt) : current.updatedAt;
        const merged = normalize({
          ...current,
          ...remoteCatalog,
          updatedAt: remoteUpdatedAt,
          orders: remoteOrders,
          inquiries: remoteInquiries,
        });

        if (JSON.stringify(merged) !== JSON.stringify(current)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          window.dispatchEvent(new CustomEvent('mp-store-updated', { detail: merged }));
        }
        return merged;
      }
    } catch {
      /* fallback to local sync below */
    }

    if (!supabaseReady && isLocalHost()) {
      try {
        const res = await fetch(LOCAL_SYNC_URL, { cache: 'no-store' });
        if (res.ok) {
          if (syncState !== 'setup-needed') setSyncState('live');
          const remote = await res.json();
          if (remote && typeof remote === 'object' && Array.isArray(remote.products)) {
            const merged = normalize(remote);
            if (merged.updatedAt !== current.updatedAt) {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
              window.dispatchEvent(new CustomEvent('mp-store-updated', { detail: merged }));
            }
            return merged;
          }
        }
      } catch {
        if (syncState !== 'setup-needed') setSyncState('local');
      }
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

  function compressImageToBlob(file, maxSize = 960, quality = 0.84) {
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
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          canvas.toBlob((blob) => resolve({ blob, dataUrl }), 'image/jpeg', quality);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function compressImageFile(file, maxSize = 960, quality = 0.84) {
    const { blob, dataUrl } = await compressImageToBlob(file, maxSize, quality);
    // Try uploading permanently to Supabase Storage bucket `maha-photos`
    if (blob) {
      const fileName = `mp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
      try {
        const upRes = await fetch(`${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${fileName}`, {
          method: 'POST',
          headers: sbHeaders({
            'Content-Type': 'image/jpeg',
            'x-upsert': 'true',
          }),
          body: blob,
        });
        if (upRes.ok) {
          return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${fileName}`;
        }
      } catch {
        /* fallback to compressed dataUrl when bucket not yet created */
      }
    }
    return dataUrl;
  }

  function addOrder(orderInput) {
    const data = load();
    const order = {
      id: 'MP-' + String(Date.now()).slice(-6),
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

    // Save permanently to Supabase `maison_orders`
    fetch(`${SUPABASE_URL}/rest/v1/maison_orders`, {
      method: 'POST',
      headers: sbHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        id: order.id,
        created_at: order.createdAt,
        customer_name: order.customerName,
        phone: order.phone,
        address: order.address,
        note: order.note,
        items: order.items,
        total_inr: order.totalInr,
        total_usd: order.totalUsd,
        status: order.status,
      }),
      keepalive: true,
    }).catch(() => {});

    return order;
  }

  function updateOrderStatus(orderId, status) {
    const data = load();
    const order = data.orders.find((o) => o.id === orderId);
    if (!order) return;
    order.status = status;
    save(data);

    fetch(`${SUPABASE_URL}/rest/v1/maison_orders?id=eq.${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: sbHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status }),
    }).catch(() => {});
  }

  function deleteOrder(orderId) {
    const data = load();
    data.orders = data.orders.filter((o) => o.id !== orderId);
    save(data);

    fetch(`${SUPABASE_URL}/rest/v1/maison_orders?id=eq.${encodeURIComponent(orderId)}`, {
      method: 'DELETE',
      headers: sbHeaders(),
    }).catch(() => {});
  }

  function addInquiry(inqInput) {
    const data = load();
    const entry = {
      id: 'INQ-' + String(Date.now()).slice(-6),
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

    // Save permanently to Supabase `maison_inquiries`
    fetch(`${SUPABASE_URL}/rest/v1/maison_inquiries`, {
      method: 'POST',
      headers: sbHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        id: entry.id,
        created_at: entry.createdAt,
        type: entry.type,
        name: entry.name,
        phone: entry.phone,
        order_ref: entry.orderRef,
        message: entry.message,
        status: entry.status,
        admin_reply: entry.adminReply,
      }),
      keepalive: true,
    }).catch(() => {});

    return entry;
  }

  function updateInquiry(inqId, patch) {
    const data = load();
    const entry = data.inquiries.find((i) => i.id === inqId);
    if (!entry) return;
    if (patch.status !== undefined) entry.status = patch.status;
    if (patch.adminReply !== undefined) entry.adminReply = patch.adminReply;
    save(data);

    const dbPatch = {};
    if (patch.status !== undefined) dbPatch.status = patch.status;
    if (patch.adminReply !== undefined) dbPatch.admin_reply = patch.adminReply;
    fetch(`${SUPABASE_URL}/rest/v1/maison_inquiries?id=eq.${encodeURIComponent(inqId)}`, {
      method: 'PATCH',
      headers: sbHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(dbPatch),
    }).catch(() => {});
  }

  function deleteInquiry(inqId) {
    const data = load();
    data.inquiries = data.inquiries.filter((i) => i.id !== inqId);
    save(data);

    fetch(`${SUPABASE_URL}/rest/v1/maison_inquiries?id=eq.${encodeURIComponent(inqId)}`, {
      method: 'DELETE',
      headers: sbHeaders(),
    }).catch(() => {});
  }

  window.MahaStore = {
    STORAGE_KEY,
    SUPABASE_URL,
    DEFAULT_DATA,
    load,
    save,
    pullCloudSync,
    getSyncState: () => syncState,
    reset,
    slugify,
    compressImageFile,
    addOrder,
    updateOrderStatus,
    deleteOrder,
    addInquiry,
    updateInquiry,
    deleteInquiry,
  };
})();
