/* ==========================================================================
   GOOGLE ANALYTICS (GA4)
   Loaded on every page via <script src="js/analytics.js"> in <head>.

   TO ACTIVATE: replace the placeholder below with your real GA4 Measurement
   ID (looks like "G-XXXXXXXXX") — get one free at https://analytics.google.com
   by creating a property for this site. This is the ONLY line that needs
   to change; every page picks it up automatically from this one file.

   Until a real ID is set, this script does nothing (no network requests,
   no console errors) — it's safe to ship as-is.
   ========================================================================== */

(function () {
  'use strict';

  const GA_MEASUREMENT_ID = 'G-XXXXXXXXXX'; // <-- replace with your real GA4 ID

  if (!GA_MEASUREMENT_ID || GA_MEASUREMENT_ID.indexOf('XXXX') !== -1) return;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID);

  // ---- Lead-generation event tracking ----
  // Fires a GA4 event whenever a person actually reaches out — WhatsApp,
  // email, or opens the AI assistant — so the dashboard shows real inquiries,
  // not just pageviews. Uses event delegation so it works across every page
  // without wiring each button individually.
  document.addEventListener('click', function (e) {
    const waLink = e.target.closest('a[href*="wa.me"]');
    if (waLink) {
      gtag('event', 'generate_lead', { method: 'whatsapp', page_location: location.pathname });
      return;
    }
    const mailLink = e.target.closest('a[href^="mailto:"]');
    if (mailLink) {
      gtag('event', 'generate_lead', { method: 'email', page_location: location.pathname });
      return;
    }
    const askWidget = e.target.closest('.ai-fab');
    if (askWidget) {
      gtag('event', 'open_assistant', { page_location: location.pathname });
    }
  }, true);
})();
