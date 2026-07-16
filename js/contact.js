/* ==========================================================================
   CONTACT FORM → WHATSAPP (primary) or email (fallback)
   ========================================================================== */

(function () {
  'use strict';

  const WHATSAPP_NUMBER = '923286712746';
  const BUSINESS_EMAIL = 'abd.mhr.83@gmail.com';

  function buildMessage(data) {
    return [
      `Hi! I'm reaching out from the Crestline Suiting website.`,
      ``,
      `Name: ${data.name}`,
      `Phone: ${data.phone || '—'}`,
      `Email: ${data.email || '—'}`,
      ``,
      `Message:`,
      data.message
    ].join('\n');
  }

  document.addEventListener('DOMContentLoaded', function () {
    const form = document.querySelector('[data-contact-form]');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage(data))}`, '_blank');
    });

    const emailLink = document.querySelector('[data-email-fallback]');
    if (emailLink) {
      emailLink.addEventListener('click', () => {
        const data = Object.fromEntries(new FormData(form).entries());
        const subject = `Website Inquiry — ${data.name || 'Crestline Suiting'}`;
        emailLink.href = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildMessage(data))}`;
      });
    }
  });
})();
