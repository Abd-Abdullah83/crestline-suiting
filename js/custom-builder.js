/* ==========================================================================
   CUSTOM BUILDER WIZARD
   Six steps held in one page: type -> fabric -> color -> sizing -> details
   -> review. State lives in memory; the final step builds a formatted
   WhatsApp message covering every selection plus the 50% deposit terms.
   ========================================================================== */

(function () {
  'use strict';

  const WHATSAPP_NUMBER = '923286712746';
  const BUSINESS_EMAIL = 'abd.mhr.83@gmail.com';
  const TOTAL_STEPS = 6;

  const TYPE_OPTIONS = [
    { value: '2-Piece Suit', swatch: 'linear-gradient(160deg,#0B1420,#16273B 55%,#A9832F 140%)' },
    { value: '3-Piece Suit', swatch: 'linear-gradient(160deg,#0A121C,#131F2E 60%,#28405A 150%)' },
    { value: 'Single Breasted', swatch: 'linear-gradient(160deg,#10151C,#2B2E33 55%,#A9832F 140%)' },
    { value: 'Double Breasted', swatch: 'linear-gradient(160deg,#12202E,#5A2230 55%,#C7A55B 140%)' },
    { value: 'Tuxedo', swatch: 'linear-gradient(160deg,#0B1420,#10151C 50%,#A9832F 150%)' },
    { value: 'Business Suit', swatch: 'linear-gradient(160deg,#0B1420,#16273B 55%,#A9832F 140%)' },
    { value: 'Embroidered Suit', swatch: 'linear-gradient(160deg,#0E1826,#A9832F 55%,#F5F3EC 150%)' },
    { value: 'Stone Work Suit', swatch: 'linear-gradient(160deg,#0A121C,#1F4A38 55%,#B9A67C 150%)' },
    { value: 'Fully Customized', swatch: 'linear-gradient(160deg,#131F2E,#B9A67C 60%,#F5F3EC 150%)' }
  ];

  const FABRIC_OPTIONS = [
    { value: 'Super 120s Wool', desc: 'Fine, smooth drape' },
    { value: 'Super 130s Wool', desc: 'Premium, luxury handfeel' },
    { value: 'Wool-Blend Suiting', desc: 'Durable, everyday formal' },
    { value: 'Cotton-Wool Blend', desc: 'Breathable, structured' },
    { value: 'Linen-Cotton Blend', desc: 'Lightweight, warm-climate' },
    { value: 'Wool-Mohair (Tuxedo)', desc: 'Sharp sheen, formal evening' },
    { value: 'Jacquard Suiting', desc: 'Patterned base for embroidery/stonework' }
  ];

  const COLOR_OPTIONS = ['Navy', 'Midnight Blue', 'Charcoal', 'Black', 'Grey', 'Light Grey', 'Burgundy', 'Tan', 'Beige', 'Bottle Green'];
  const SIZE_OPTIONS = ['36', '38', '40', '42', '44', '46', '48', '50'];

  const state = {
    step: 1,
    type: null,
    fabric: null,
    color: null,
    sizingMode: 'standard',
    size: null,
    measurements: { chest: '', waist: '', shoulder: '', sleeve: '' },
    details: { name: '', phone: '', email: '', address: '', city: '', notes: '', quantity: '' }
  };

  function waLink(message) {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function mailtoLink(subject, message) {
    return `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }

  // ---- Stepper UI ----
  function renderStepper() {
    const stepper = document.querySelector('[data-stepper]');
    const mobileLabel = document.querySelector('[data-step-mobile-label]');
    const labels = ['Type', 'Fabric', 'Color', 'Sizing', 'Details', 'Review'];

    stepper.innerHTML = labels.map((label, i) => {
      const n = i + 1;
      const cls = n < state.step ? 'is-complete' : (n === state.step ? 'is-active' : '');
      return `
        <div class="step-node ${cls}">
          <span class="dot">${n < state.step ? '✓' : n}</span>
          <span class="connector"></span>
        </div>`;
    }).join('');

    mobileLabel.textContent = `Step ${state.step} of ${TOTAL_STEPS} — ${labels[state.step - 1]}`;
  }

  let hasRenderedOnce = false;
  function showStep() {
    document.querySelectorAll('.builder-step').forEach((el) => {
      el.classList.toggle('is-active', Number(el.getAttribute('data-step')) === state.step);
    });
    renderStepper();
    updateNavButtons();
    if (state.step === TOTAL_STEPS) renderReview();
    // Scroll to the top of the panel when moving between steps, so the new
    // step's content is in view — but not on the very first render, which
    // would otherwise auto-scroll the page down the instant someone lands
    // on the Custom Order page, before they've clicked anything.
    if (hasRenderedOnce) {
      window.scrollTo({ top: document.querySelector('.builder-panel').offsetTop - 100, behavior: 'smooth' });
    }
    hasRenderedOnce = true;
  }

  function updateNavButtons() {
    document.querySelectorAll('[data-back]').forEach((btn) => { btn.disabled = state.step === 1; });
    document.querySelectorAll('[data-next]').forEach((btn) => {
      btn.textContent = state.step === TOTAL_STEPS ? 'Send Order on WhatsApp' : 'Continue';
    });
  }

  function validateStep() {
    const errorEl = document.querySelector(`.builder-step[data-step="${state.step}"] .field-error`);
    let valid = true;
    let message = '';

    if (state.step === 1 && !state.type) { valid = false; message = 'Please choose a suit type.'; }
    if (state.step === 2 && !state.fabric) { valid = false; message = 'Please choose a fabric.'; }
    if (state.step === 3 && !state.color) { valid = false; message = 'Please choose a color.'; }
    if (state.step === 4) {
      if (state.sizingMode === 'standard' && !state.size) { valid = false; message = 'Please choose a standard size.'; }
      if (state.sizingMode === 'custom') {
        const m = state.measurements;
        if (!m.chest || !m.waist || !m.shoulder || !m.sleeve) { valid = false; message = 'Please fill in all four measurements.'; }
      }
    }
    if (state.step === 5) {
      const d = state.details;
      if (!d.name || !d.phone || !d.address || !d.city) { valid = false; message = 'Please fill in the required fields.'; }
    }
    if (state.step === 6) {
      const checkbox = document.querySelector('[data-policy-agree]');
      if (!checkbox.checked) { valid = false; message = 'Please confirm you understand the deposit and cancellation policy.'; }
    }

    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.toggle('is-visible', !valid);
    }
    return valid;
  }

  // ---- Step 1: Type ----
  function renderTypeOptions() {
    const grid = document.querySelector('[data-type-grid]');
    grid.innerHTML = TYPE_OPTIONS.map((opt) => `
      <div class="option-card ${state.type === opt.value ? 'is-selected' : ''}" data-type-option="${opt.value}">
        <div class="option-swatch" style="background:${opt.swatch}"></div>
        <h4>${opt.value}</h4>
      </div>
    `).join('');
    grid.querySelectorAll('[data-type-option]').forEach((card) => {
      card.addEventListener('click', () => {
        state.type = card.getAttribute('data-type-option');
        renderTypeOptions();
      });
    });
  }

  // ---- Step 2: Fabric ----
  function renderFabricOptions() {
    const grid = document.querySelector('[data-fabric-grid]');
    grid.innerHTML = FABRIC_OPTIONS.map((opt) => `
      <div class="option-card ${state.fabric === opt.value ? 'is-selected' : ''}" data-fabric-option="${opt.value}">
        <h4>${opt.value}</h4>
        <p>${opt.desc}</p>
      </div>
    `).join('');
    grid.querySelectorAll('[data-fabric-option]').forEach((card) => {
      card.addEventListener('click', () => {
        state.fabric = card.getAttribute('data-fabric-option');
        renderFabricOptions();
      });
    });
  }

  // ---- Step 3: Color ----
  function renderColorOptions() {
    const grid = document.querySelector('[data-color-grid]');
    const { colorToCss } = window.CrestlineSuiting;
    grid.innerHTML = COLOR_OPTIONS.map((c) => `
      <div class="color-option ${state.color === c ? 'is-selected' : ''}" data-color-option="${c}">
        <span class="swatch-circle" style="background:${colorToCss(c)}"></span>
        <span>${c}</span>
      </div>
    `).join('');
    grid.querySelectorAll('[data-color-option]').forEach((opt) => {
      opt.addEventListener('click', () => {
        state.color = opt.getAttribute('data-color-option');
        renderColorOptions();
      });
    });
  }

  // ---- Step 4: Sizing ----
  function renderSizingOptions() {
    const grid = document.querySelector('[data-size-grid]');
    grid.innerHTML = SIZE_OPTIONS.map((s) => `
      <button type="button" class="size-btn ${state.size === s ? 'is-active' : ''}" data-size-option="${s}">${s}</button>
    `).join('');
    grid.querySelectorAll('[data-size-option]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.size = btn.getAttribute('data-size-option');
        renderSizingOptions();
      });
    });
  }

  function initSizingToggle() {
    const toggleBtns = document.querySelectorAll('[data-sizing-toggle]');
    toggleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sizingMode = btn.getAttribute('data-sizing-toggle');
        toggleBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        document.querySelectorAll('.sizing-panel').forEach((panel) => {
          panel.classList.toggle('is-active', panel.getAttribute('data-sizing-panel') === state.sizingMode);
        });
      });
    });

    document.querySelectorAll('[data-measure-input]').forEach((input) => {
      input.addEventListener('input', () => {
        state.measurements[input.getAttribute('data-measure-input')] = input.value;
      });
    });
  }

  // ---- Step 5: Details ----
  function initDetailsForm() {
    document.querySelectorAll('[data-detail-input]').forEach((input) => {
      input.addEventListener('input', () => {
        state.details[input.getAttribute('data-detail-input')] = input.value;
      });
    });
  }

  // ---- Step 6: Review ----
  function renderReview() {
    const sizingText = state.sizingMode === 'standard'
      ? `Size ${state.size}`
      : `Custom — Chest ${state.measurements.chest}", Waist ${state.measurements.waist}", Shoulder ${state.measurements.shoulder}", Sleeve ${state.measurements.sleeve}"`;

    const rows = [
      ['Type', state.type],
      ['Fabric', state.fabric],
      ['Color', state.color],
      ['Sizing', sizingText],
      ['Quantity', state.details.quantity || '1 (single order)'],
      ['Name', state.details.name],
      ['Phone', state.details.phone],
      ['City', state.details.city],
      ['Address', state.details.address]
    ];

    document.querySelector('[data-review-rows]').innerHTML = rows.map(([label, value]) => `
      <div class="review-row"><span class="review-label">${label}</span><span class="review-value">${value || '—'}</span></div>
    `).join('');
  }

  function buildOrderMessage() {
    const sizingText = state.sizingMode === 'standard'
      ? `Standard Size: ${state.size}`
      : `Custom Measurements — Chest: ${state.measurements.chest}in, Waist: ${state.measurements.waist}in, Shoulder: ${state.measurements.shoulder}in, Sleeve: ${state.measurements.sleeve}in`;

    return [
      `Hi! I'd like to start a custom/bulk suit order:`,
      ``,
      `*Type:* ${state.type}`,
      `*Fabric:* ${state.fabric}`,
      `*Color:* ${state.color}`,
      `*${sizingText}*`,
      `*Quantity:* ${state.details.quantity || '1 (single order)'}`,
      state.details.notes ? `*Notes:* ${state.details.notes}` : '',
      ``,
      `*Contact Details*`,
      `Name: ${state.details.name}`,
      `Phone: ${state.details.phone}`,
      `Email: ${state.details.email || '—'}`,
      `Address: ${state.details.address}`,
      `City: ${state.details.city}`,
      ``,
      `I understand this requires a 50% deposit to begin production, with the remaining 50% due before delivery, and that deposits are non-refundable once production starts.`
    ].filter(Boolean).join('\n');
  }

  function buildEmailSubject() {
    return `Custom Order Request — ${state.type || 'Crestline Suiting'}`;
  }

  function initNav() {
    document.querySelectorAll('[data-next]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!validateStep()) return;
        if (state.step === TOTAL_STEPS) {
          window.open(waLink(buildOrderMessage()), '_blank');
          return;
        }
        state.step++;
        showStep();
      });
    });
    document.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.step === 1) return;
        state.step--;
        showStep();
      });
    });
  }

  function prefillFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const base = params.get('base');
    if (base) {
      const notesField = document.querySelector('[data-detail-input="notes"]');
      const text = `Based on: ${base}`;
      notesField.value = text;
      state.details.notes = text;
    }
  }

  function initEmailFallback() {
    const link = document.querySelector('[data-email-fallback]');
    if (!link) return;
    link.addEventListener('click', () => {
      link.href = mailtoLink(buildEmailSubject(), buildOrderMessage());
    });
  }

  function init() {
    if (!document.querySelector('[data-builder-root]')) return;
    renderTypeOptions();
    renderFabricOptions();
    renderColorOptions();
    renderSizingOptions();
    initSizingToggle();
    initDetailsForm();
    initNav();
    initEmailFallback();
    prefillFromQuery();
    showStep();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
