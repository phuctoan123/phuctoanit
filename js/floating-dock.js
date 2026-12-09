/**
 * floating-dock.js — Floating Social Dock (Desktop Collapse/Expand + Mobile Auto-Open FAB)
 */
(function () {
  'use strict';

  function initSocialDockPulse() {
    var dock = document.querySelector('.floating-social-dock');
    if (!dock) return;
    var links = dock.querySelectorAll('.dock-link');
    if (!links.length) return;

    var isHovered = false;
    dock.addEventListener('mouseenter', function () { isHovered = true; });
    dock.addEventListener('mouseleave', function () { isHovered = false; });
    dock.addEventListener('touchstart', function () { isHovered = true; }, { passive: true });
    dock.addEventListener('touchend', function () {
      setTimeout(function () { isHovered = false; }, 1200);
    }, { passive: true });

    var currentIndex = 0;
    setInterval(function () {
      if (isHovered) return;
      links.forEach(function (el) { el.classList.remove('is-glowing'); });
      var target = links[currentIndex];
      if (target) {
        target.classList.add('is-glowing');
        setTimeout(function () {
          target.classList.remove('is-glowing');
        }, 700);
      }
      currentIndex = (currentIndex + 1) % links.length;
    }, 1100);
  }

  function initFloatingDock() {
    var wrapper = document.getElementById('floatingDock');
    var dockToggle = document.getElementById('dockToggle');
    var fabTrigger = document.getElementById('fabTrigger');
    if (!wrapper) return;

    // Desktop: Collapse / Expand
    if (dockToggle) {
      if (localStorage.getItem('dockCollapsed') === '1') {
        wrapper.classList.add('collapsed');
        dockToggle.setAttribute('aria-expanded', 'false');
      }

      dockToggle.addEventListener('click', function () {
        var isCollapsed = wrapper.classList.toggle('collapsed');
        dockToggle.setAttribute('aria-expanded', String(!isCollapsed));
        localStorage.setItem('dockCollapsed', isCollapsed ? '1' : '0');
      });
    }

    // Mobile: Auto-open FAB on load unless user closed it in this session
    if (fabTrigger) {
      var isMobileViewport = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
      var userClosedFab = false;
      try {
        userClosedFab = sessionStorage.getItem('fabClosed') === '1';
      } catch (e) { }

      if (isMobileViewport && !userClosedFab) {
        wrapper.classList.add('fab-open');
        fabTrigger.setAttribute('aria-expanded', 'true');
      }

      fabTrigger.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = wrapper.classList.toggle('fab-open');
        fabTrigger.setAttribute('aria-expanded', String(isOpen));
        try {
          sessionStorage.setItem('fabClosed', isOpen ? '0' : '1');
        } catch (err) { }
      });

      document.addEventListener('click', function (e) {
        if (!wrapper.contains(e.target) && wrapper.classList.contains('fab-open')) {
          wrapper.classList.remove('fab-open');
          fabTrigger.setAttribute('aria-expanded', 'false');
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && wrapper.classList.contains('fab-open')) {
          wrapper.classList.remove('fab-open');
          fabTrigger.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  function init() {
    initSocialDockPulse();
    initFloatingDock();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
