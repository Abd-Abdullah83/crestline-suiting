/* ==========================================================================
   BOOK A VIDEO CALL
   Purpose selection (preset or custom), preferred time, and a WhatsApp
   handoff — same submission pattern as every other form on the site.
   There's no real scheduling backend, so this is a "request" flow: the
   actual time is confirmed manually on WhatsApp.
   ========================================================================== */

(function () {
  'use strict';

  const WHATSAPP_NUMBER = '923286712746';
  const BUSINESS_EMAIL = 'abd.mhr.83@gmail.com';
  let selectedPurpose = 'Factory & Production Tour';

  function init() {
    const purposeRow = document.querySelector('[data-giftcard-amounts]');
    const customInput = document.querySelector('[data-giftcard-custom]');
    const submitBtn = document.querySelector('[data-giftcard-submit]');
    const emailLink = document.querySelector('[data-email-fallback]');
    if (!purposeRow || !submitBtn) return;

    purposeRow.querySelectorAll('[data-amount]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPurpose = btn.getAttribute('data-amount');
        purposeRow.querySelectorAll('[data-amount]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        customInput.value = '';
      });
    });

    customInput.addEventListener('input', () => {
      if (customInput.value) {
        selectedPurpose = customInput.value;
        purposeRow.querySelectorAll('[data-amount]').forEach((b) => b.classList.remove('is-active'));
      }
    });

    submitBtn.addEventListener('click', handleSubmit);
    if (emailLink) emailLink.addEventListener('click', handleEmailFallback);
  }

  function collectFormData() {
    return {
      name: document.querySelector('[data-giftcard-name]').value.trim(),
      phone: document.querySelector('[data-giftcard-phone]').value.trim(),
      email: document.querySelector('[data-giftcard-email]').value.trim(),
      preferredTime: document.querySelector('[data-giftcard-recipient]').value.trim(),
      message: document.querySelector('[data-giftcard-message]').value.trim()
    };
  }

  function buildMessage(data) {
    return [
      `Hi! I'd like to book a video call:`,
      ``,
      `*Purpose:* ${selectedPurpose}`,
      data.preferredTime ? `*Preferred Date/Time:* ${data.preferredTime}` : '',
      data.message ? `*Notes:* ${data.message}` : '',
      ``,
      `*My Details*`,
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Email: ${data.email || '—'}`
    ].filter(Boolean).join('\n');
  }

  function handleEmailFallback(e) {
    const data = collectFormData();
    const link = e.currentTarget;
    link.href = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent('Video Call Request — ' + selectedPurpose)}&body=${encodeURIComponent(buildMessage(data))}`;
  }

  function handleSubmit() {
    const data = collectFormData();
    const errorEl = document.querySelector('[data-giftcard-error]');

    if (!data.name || !data.phone) {
      errorEl.textContent = 'Please fill in your name and phone number so we can arrange your call.';
      errorEl.classList.add('is-visible');
      return;
    }
    errorEl.classList.remove('is-visible');

    const waMessage = buildMessage(data);

    const submitBtn = document.querySelector('[data-giftcard-submit]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Opening WhatsApp...';
    submitBtn.disabled = true;

    setTimeout(() => {
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`, '_blank');
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }, 500);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
