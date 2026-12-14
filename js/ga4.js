/**
 * Google Analytics 4 (GA4) — Deferred Loader & B2B Conversion Tracking
 * Measurement ID: G-JLF948GRQG
 * Tải script gtag.js sau khi trang ổn định hoặc khi người dùng tương tác để giữ tối ưu LCP/TBT.
 */
(function () {
  'use strict';

  var GA_ID = 'G-JLF948GRQG';
  var scriptLoaded = false;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };

  window.gtag('js', new Date());
  window.gtag('config', GA_ID);

  function loadGtagScript() {
    if (scriptLoaded) return;
    scriptLoaded = true;

    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  function scheduleGtagLoad() {
    var interactionEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    function onInteract() {
      interactionEvents.forEach(function (ev) {
        window.removeEventListener(ev, onInteract);
      });
      loadGtagScript();
    }

    interactionEvents.forEach(function (ev) {
      window.addEventListener(ev, onInteract, { once: true, passive: true });
    });

    if (document.readyState === 'complete') {
      window.setTimeout(loadGtagScript, 2500);
    } else {
      window.addEventListener('load', function () {
        window.setTimeout(loadGtagScript, 2500);
      }, { once: true });
    }
  }

  window.trackGaEvent = function (eventName, params) {
    if (!eventName || typeof window.gtag !== 'function') return;
    try {
      window.gtag('event', eventName, params || {});
    } catch (e) { }
  };

  // Bắt sự kiện chuyển đổi khi click Zalo, Hotline, Email, WhatsApp, Social & Case Study
  document.addEventListener('click', function (e) {
    var target = e.target && e.target.closest ? e.target.closest('a, .project-card-slide') : null;
    if (!target) return;

    if (target.tagName === 'A') {
      var href = (target.getAttribute('href') || '').trim();
      var method = '';
      if (href.indexOf('tel:') === 0) method = 'phone';
      else if (href.indexOf('mailto:') === 0) method = 'email';
      else if (/zalo\.me/i.test(href)) method = 'zalo';
      else if (/wa\.me|whatsapp/i.test(href)) method = 'whatsapp';
      else if (/linkedin\.com/i.test(href)) method = 'linkedin';
      else if (/facebook\.com/i.test(href)) method = 'facebook';

      if (method) {
        window.trackGaEvent('contact_click', {
          contact_method: method,
          link_url: href,
          page_path: window.location.pathname
        });
      }
      return;
    }

    if (target.classList && target.classList.contains('project-card-slide')) {
      var projectId = target.getAttribute('data-project-id') || '';
      var titleEl = target.querySelector('.project-card__title');
      window.trackGaEvent('view_case_study', {
        project_id: projectId,
        project_title: titleEl ? titleEl.textContent.trim() : ''
      });
    }
  });

  scheduleGtagLoad();
})();
