/* ==========================================================================
   PRODUCT DETAIL PAGE
   Loads the product from ?id=, renders gallery/variants/related items, and
   wires the Buy and Query flows to prefilled WhatsApp messages — no backend
   involved, wa.me does the rest.
   ========================================================================== */

(function () {
  'use strict';

  const WHATSAPP_NUMBER = '923286712746';
  const BUSINESS_EMAIL = 'abd.mhr.83@gmail.com';
  let product = null;
  let selectedColor = null;
  let selectedSize = null;
  let activeImageIndex = 0;

  function waLink(message) {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function mailtoLink(subject, message) {
    return `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }

  function renderNotFound() {
    document.querySelector('[data-product-root]').innerHTML = `
      <div class="empty-state">
        <h3>We couldn't find that piece</h3>
        <p>It may have sold out or moved. Browse the full collection instead.</p>
        <a href="collections.html" class="btn btn-primary" style="margin-top:1.5rem">Back to Collections</a>
      </div>`;
  }

  // Returns the gallery for the currently selected color if the product has
  // one (product.colorGalleries[color]), otherwise falls back to the
  // product's default gallery. This is the color-linked gallery mechanism —
  // see data/products.json for the shape colorGalleries expects. Most
  // products won't have this set yet since it needs real per-color
  // photography to be worth populating; the fallback means nothing breaks
  // for products that don't have it.
  function getActiveGallery() {
    if (product.colorGalleries && product.colorGalleries[selectedColor]) {
      return product.colorGalleries[selectedColor];
    }
    return product.gallery;
  }

  function renderGallery() {
    const main = document.querySelector('[data-gallery-main]');
    const thumbs = document.querySelector('[data-gallery-thumbs]');
    const layers = main.querySelectorAll('[data-zoom-layer]');
    const activeGallery = getActiveGallery();

    const activeLayer = main.querySelector('.zoom-layer.is-active') || layers[0];
    const inactiveLayer = Array.from(layers).find((l) => l !== activeLayer) || layers[1];

    inactiveLayer.style.background = activeGallery[activeImageIndex];
    // Force a reflow so the browser registers the new background before we
    // toggle opacity — otherwise the crossfade can skip straight to the end.
    void inactiveLayer.offsetWidth;
    layers.forEach((l) => l.classList.remove('is-active'));
    inactiveLayer.classList.add('is-active');

    thumbs.innerHTML = activeGallery.map((g, i) => `
      <button type="button" class="gallery-thumb ${i === activeImageIndex ? 'is-active' : ''}" data-thumb-index="${i}" aria-label="View image ${i + 1}">
        <span class="thumb-bg" style="background:${g}"></span>
      </button>
    `).join('');

    thumbs.querySelectorAll('[data-thumb-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeImageIndex = Number(btn.getAttribute('data-thumb-index'));
        renderGallery();
      });
    });
  }

  function initZoom() {
    const main = document.querySelector('[data-gallery-main]');
    let suppressNextClick = false;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;

    main.addEventListener('mousemove', (e) => {
      if (!main.classList.contains('is-zoomed')) return;
      const activeLayer = main.querySelector('.zoom-layer.is-active');
      if (!activeLayer) return;
      const rect = main.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      activeLayer.style.transformOrigin = `${x}% ${y}%`;
    });
    main.addEventListener('click', () => {
      if (suppressNextClick) { suppressNextClick = false; return; }
      main.classList.toggle('is-zoomed');
    });
    main.addEventListener('mouseleave', () => main.classList.remove('is-zoomed'));

    // ---- Touch: swipe left/right to advance the gallery ----
    // Disabled while zoomed (a zoomed image is meant to be panned by touch,
    // not swiped past) — the same tap that zooms also un-zooms, so touch
    // users can always get back to swipe mode.
    const SWIPE_THRESHOLD = 50;

    main.addEventListener('touchstart', (e) => {
      if (main.classList.contains('is-zoomed')) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchMoved = false;
    }, { passive: true });

    main.addEventListener('touchmove', (e) => {
      if (main.classList.contains('is-zoomed')) return;
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) touchMoved = true;
    }, { passive: true });

    main.addEventListener('touchend', (e) => {
      if (main.classList.contains('is-zoomed') || !touchMoved) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) < SWIPE_THRESHOLD) return;

      const gallery = getActiveGallery();
      activeImageIndex = dx < 0
        ? (activeImageIndex + 1) % gallery.length
        : (activeImageIndex - 1 + gallery.length) % gallery.length;
      renderGallery();
      // A swipe that ends over the image also fires a click right after on
      // touch devices — suppress that one so it doesn't also toggle zoom.
      suppressNextClick = true;
    });
  }

  function renderInfo() {
    const { categoryLabels, stockBadgeHTML, isPurchasable } = window.CrestlineSuiting;

    document.querySelector('[data-pd-category]').textContent = categoryLabels[product.category] || product.category;
    document.querySelector('[data-pd-title]').textContent = product.name;
    document.querySelector('[data-pd-stock]').innerHTML = product.stock ? stockBadgeHTML(product.stock) : '';

    const buyBtn = document.querySelector('[data-open-buy]');
    if (!isPurchasable(product.stock)) {
      buyBtn.textContent = 'Notify Me When Back in Stock';
      buyBtn.classList.add('btn-outline-dark');
      buyBtn.classList.remove('btn-primary');
    } else {
      buyBtn.textContent = 'Request a Quote — WhatsApp';
      buyBtn.classList.add('btn-primary');
      buyBtn.classList.remove('btn-outline-dark');
    }
    document.querySelector('[data-pd-desc]').textContent = product.description;
    document.querySelector('[data-pd-fabric]').textContent = product.fabric;
    document.querySelector('[data-pd-weight]').textContent = product.weight;

    document.title = `${product.name} — Crestline Suiting`;

    // Color swatches
    const colorRow = document.querySelector('[data-color-swatches]');
    selectedColor = product.colors[0];
    colorRow.innerHTML = product.colors.map((c, i) => `
      <button type="button" class="color-swatch ${i === 0 ? 'is-active' : ''}" data-color="${c}"
        style="background:${window.CrestlineSuiting.colorToCss(c)}" title="${c}" aria-label="${c}"></button>
    `).join('');
    document.querySelector('[data-selected-color]').textContent = selectedColor;
    colorRow.querySelectorAll('.color-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedColor = btn.getAttribute('data-color');
        colorRow.querySelectorAll('.color-swatch').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        document.querySelector('[data-selected-color]').textContent = selectedColor;
        // If this color has its own gallery, switch to it (crossfades via
        // the existing renderGallery mechanism); otherwise this is a no-op
        // fallback to the same default gallery already showing.
        activeImageIndex = 0;
        renderGallery();
      });
    });

    // Sizes
    const sizeRow = document.querySelector('[data-size-buttons]');
    selectedSize = product.sizes[0];
    sizeRow.innerHTML = product.sizes.map((s, i) => `
      <button type="button" class="size-btn ${i === 0 ? 'is-active' : ''}" data-size="${s}">${s}</button>
    `).join('');
    sizeRow.querySelectorAll('.size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSize = btn.getAttribute('data-size');
        sizeRow.querySelectorAll('.size-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });

    // Wishlist button
    const wishBtn = document.querySelector('[data-pd-wishlist]');
    wishBtn.classList.toggle('is-active', window.CrestlineSuiting.isWishlisted(product.id));
    wishBtn.addEventListener('click', () => {
      const active = window.CrestlineSuiting.toggleWishlist(product.id);
      wishBtn.classList.toggle('is-active', active);
      if (active) {
        wishBtn.classList.remove('is-pulsing');
        void wishBtn.offsetWidth;
        wishBtn.classList.add('is-pulsing');
      }
    });

    // Custom build link carries the product name along
    document.querySelector('[data-custom-link]').href = `custom-builder.html?base=${encodeURIComponent(product.name)}`;
  }

  async function renderRelated() {
    const { getProducts, renderProductCard, bindWishlistButtons } = window.CrestlineSuiting;
    const all = await getProducts();
    const related = all
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 4);
    const wrap = document.querySelector('[data-related-grid]');
    if (!related.length) {
      document.querySelector('[data-related-section]').style.display = 'none';
      return;
    }
    wrap.innerHTML = related.map(renderProductCard).join('');
    bindWishlistButtons(wrap);
    window.CrestlineSuiting.staggerReveal(wrap, '.product-card');
  }

  function renderRecentlyViewed(allProducts) {
    const { renderProductCard, bindWishlistButtons, getRecentlyViewed } = window.CrestlineSuiting;
    const viewedIds = getRecentlyViewed().filter((id) => id !== product.id);
    const items = viewedIds
      .map((id) => allProducts.find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, 4);

    const section = document.querySelector('[data-recently-viewed-section]');
    if (!items.length) {
      if (section) section.style.display = 'none';
      return;
    }
    if (section) section.style.display = '';

    const wrap = document.querySelector('[data-recently-viewed-grid]');
    wrap.innerHTML = items.map(renderProductCard).join('');
    bindWishlistButtons(wrap);
    window.CrestlineSuiting.staggerReveal(wrap, '.product-card');
  }

  // ---- Buy modal ----
  function buildOrderSummary() {
    return `${product.name} — ${selectedColor}, Size ${selectedSize}`;
  }

  function initBuyModal() {
    const openBtn = document.querySelector('[data-open-buy]');
    const overlay = document.querySelector('[data-buy-modal]');
    const closeBtn = overlay.querySelector('[data-modal-close]');
    const form = overlay.querySelector('form');
    const summary = overlay.querySelector('[data-order-summary]');
    const formView = overlay.querySelector('[data-buy-form-view]');
    const confirmView = overlay.querySelector('[data-buy-confirm-view]');
    const emailLink = overlay.querySelector('[data-email-fallback]');

    function open() {
      if (!window.CrestlineSuiting.isPurchasable(product.stock)) {
        const message = `Hi! I'd like to be notified when *${product.name}* is back in stock.`;
        window.open(waLink(message), '_blank');
        return;
      }
      formView.style.display = '';
      confirmView.style.display = 'none';
      summary.innerHTML = `<strong>Order Summary</strong>${buildOrderSummary()}`;
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const firstField = form.querySelector('input');
      if (firstField) firstField.focus();
    }
    function close() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      openBtn.focus();
    }

    function buildQuoteMessage(data) {
      return [
        `Hi! I'd like to request a quote:`,
        ``,
        `*${product.name}*`,
        `Color: ${selectedColor}   Size: ${selectedSize}`,
        `Quantity: ${data.quantity}`,
        ``,
        `*Contact Details*`,
        `Name: ${data.name}`,
        `Phone: ${data.phone}`,
        `Email: ${data.email || '—'}`,
        `Address: ${data.address}`,
        `City: ${data.city}`
      ].join('\n');
    }

    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) close();
    });

    if (emailLink) {
      emailLink.addEventListener('click', () => {
        const data = Object.fromEntries(new FormData(form).entries());
        emailLink.href = mailtoLink(`Quote Request — ${product.name}`, buildQuoteMessage(data));
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const message = buildQuoteMessage(data);

      // Confirmation state — clear feedback that the order was captured
      // before handing off to WhatsApp, rather than the modal just vanishing.
      formView.style.display = 'none';
      confirmView.style.display = '';
      setTimeout(() => {
        window.open(waLink(message), '_blank');
        close();
      }, 700);
    });
  }

  // ---- Query modal ----
  function initQueryModal() {
    const openBtn = document.querySelector('[data-open-query]');
    const overlay = document.querySelector('[data-query-modal]');
    const closeBtn = overlay.querySelector('[data-modal-close]');
    const form = overlay.querySelector('form');
    const emailLink = overlay.querySelector('[data-email-fallback]');

    function open() {
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const firstField = form.querySelector('textarea');
      if (firstField) firstField.focus();
    }
    function close() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      openBtn.focus();
    }

    function buildQuestionMessage(data) {
      return [
        `Hi! I have a question about *${product.name}*:`,
        ``,
        data.message,
        ``,
        `— ${data.name}${data.phone ? ', ' + data.phone : ''}`
      ].join('\n');
    }

    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) close();
    });

    if (emailLink) {
      emailLink.addEventListener('click', () => {
        const data = Object.fromEntries(new FormData(form).entries());
        emailLink.href = mailtoLink(`Question — ${product.name}`, buildQuestionMessage(data));
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      window.open(waLink(buildQuestionMessage(data)), '_blank');
      close();
    });
  }

  let originalRootHTML = null;

  function renderFetchFailed() {
    const root = document.querySelector('[data-product-root]');
    if (originalRootHTML === null) originalRootHTML = root.innerHTML;
    root.innerHTML = `
      <div class="empty-state">
        <h3>Couldn't load this product</h3>
        <p>Check your connection and try again — or message us on WhatsApp if the problem continues.</p>
        <button type="button" class="btn btn-primary" data-retry-load style="margin-top:1.5rem">Try Again</button>
      </div>`;
    document.querySelector('[data-retry-load]').addEventListener('click', () => {
      root.innerHTML = originalRootHTML;
      init();
    });
  }

  // ---- Structured data (JSON-LD) ----
  const SITE_URL = 'https://abd-abdullah83.github.io/Crestline-Suiting';

  function injectJSONLD(id, data) {
    const existing = document.getElementById(id);
    if (existing) existing.remove();
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  function renderStructuredData() {
    const { categoryLabels } = window.CrestlineSuiting;

    // Product schema. Note: `image` points to the site's general social
    // preview image as a placeholder, since products currently use CSS
    // gradients, not real photography — schema validates and is accurate
    // in every other field, but won't be eligible for Google's full image
    // rich-result treatment until real product photos replace it here.
    // No `offers`/price block: pricing is quote-only (volume/customization-
    // based) and isn't listed on the site, so we don't publish a price here.
    injectJSONLD('ld-product', {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      sku: product.id,
      image: [`${SITE_URL}/assets/images/og-image.jpg`],
      brand: { '@type': 'Brand', name: 'Crestline Suiting' },
      material: product.fabric,
      category: categoryLabels[product.category] || product.category
    });

    // Breadcrumb schema, reusing the same category label already shown
    // in the visual breadcrumb at the top of the page.
    injectJSONLD('ld-breadcrumb', {
      '@context': 'https://schema.org/',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/index.html` },
        { '@type': 'ListItem', position: 2, name: 'Collections', item: `${SITE_URL}/collections.html` },
        { '@type': 'ListItem', position: 3, name: categoryLabels[product.category] || product.category, item: `${SITE_URL}/collections.html?cat=${product.category}` },
        { '@type': 'ListItem', position: 4, name: product.name }
      ]
    });
  }

  async function init() {
    const root = document.querySelector('[data-product-root]');
    if (!root) return;
    if (originalRootHTML === null) originalRootHTML = root.innerHTML;

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');

    let products;
    try {
      products = await window.CrestlineSuiting.getProducts();
    } catch (err) {
      renderFetchFailed();
      return;
    }
    product = products.find((p) => p.id === id);

    if (!product) {
      renderNotFound();
      return;
    }

    // renderInfo() must run before renderGallery() — it's what sets
    // selectedColor for the first time, and renderGallery() now needs that
    // to pick the right color-linked gallery on initial load (not just
    // after a swatch click).
    renderInfo();
    renderStructuredData();
    renderGallery();
    initZoom();
    initBuyModal();
    initQueryModal();
    renderRelated();
    window.CrestlineSuiting.addRecentlyViewed(product.id);
    renderRecentlyViewed(products);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
