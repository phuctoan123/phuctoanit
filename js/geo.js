/**
 * ═══════════════════════════════════════════════════════════════════════════
 * IP GEOLOCATION PERSONALIZATION & LEAD LOCATION TRACKER
 * Portfolio: phuctoanit.id.vn
 *
 * - Ưu tiên gọi Serverless Endpoint /api/geo (chống AdBlock & bảo mật Token)
 * - Fallback sang https://ipinfo.io/json nếu chạy static/local
 * - Cache kết quả vào sessionStorage ('visitor_geo_data')
 * - Timeout tối đa 3 giây, lỗi giữ nguyên text mặc định trong HTML
 * ═══════════════════════════════════════════════════════════════════════════
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'visitor_geo_data';
  var FETCH_TIMEOUT_MS = 3000;
  var activeGeoData = null;

  function normalizeText(str) {
    if (!str || typeof str !== 'string') return '';
    try {
      return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .toLowerCase()
        .trim();
    } catch (e) {
      return str.toLowerCase().trim();
    }
  }

  function isHoChiMinhCity(city) {
    var norm = normalizeText(city);
    if (!norm) return false;
    return (
      norm.indexOf('ho chi minh') !== -1 ||
      norm.indexOf('saigon') !== -1 ||
      norm === 'hcm' ||
      norm === 'tphcm'
    );
  }

  function readCachedGeo() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && (parsed.country || parsed.city)) {
        return parsed;
      }
    } catch (e) { }
    return null;
  }

  function writeCachedGeo(data) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) { }
  }

  function fetchWithTimeout(url, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timedOut = false;

      var timer = setTimeout(function () {
        timedOut = true;
        if (controller) controller.abort();
        reject(new Error('Geo request timeout'));
      }, timeoutMs);

      var options = { headers: { Accept: 'application/json' } };
      if (controller) options.signal = controller.signal;

      fetch(url, options)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (json) {
          clearTimeout(timer);
          if (!timedOut) resolve(json);
        })
        .catch(function (err) {
          clearTimeout(timer);
          if (!timedOut) reject(err);
        });
    });
  }

  function formatSupportMessage(geo) {
    if (!geo || !geo.country) return null;

    var country = String(geo.country).toUpperCase().trim();
    var city = geo.city ? String(geo.city).trim() : '';

    if (country === 'VN') {
      if (isHoChiMinhCity(city)) {
        return '📍 Khu vực TP.HCM: Hỗ trợ gặp mặt khảo sát & tư vấn trực tiếp tận nơi trong 24h.';
      }
      var cityLabel = city || 'Việt Nam';
      return (
        '🌐 Hỗ trợ toàn quốc (Khu vực ' +
        cityLabel +
        '): Tư vấn & Demo giải pháp trực tuyến 1-1 qua Google Meet / Zalo.'
      );
    }

    return '🌍 International Support: Online consultation & Demo available via Google Meet / WhatsApp.';
  }

  function formatVisitorLocationValue(geo) {
    if (!geo) return '';
    var parts = [];
    if (geo.city) parts.push(String(geo.city).trim());
    if (geo.country) parts.push(String(geo.country).toUpperCase().trim());
    var locationStr = parts.join(', ');
    if (geo.ip) {
      locationStr = locationStr ? locationStr + ' (IP: ' + geo.ip + ')' : 'IP: ' + geo.ip;
    }
    return locationStr;
  }

  function applyGeoToUI(geo) {
    if (!geo) return;
    activeGeoData = geo;

    // 1. Cập nhật thông điệp hỗ trợ tại mục Liên hệ trao đổi
    var noteEl =
      document.getElementById('geoSupportNote') ||
      document.querySelector('[data-i18n="contact.address_note"]');
    var message = formatSupportMessage(geo);

    if (noteEl && message) {
      noteEl.textContent = message;
    }

    // 2. Gắn vào trường ẩn visitor_location trong Form liên hệ 3 bước
    var locationInput = document.getElementById('visitorLocation');
    if (locationInput) {
      var formattedLoc = formatVisitorLocationValue(geo);
      locationInput.value = formattedLoc;
      locationInput.defaultValue = formattedLoc;
    }
  }

  function resolveGeoData() {
    var cached = readCachedGeo();
    if (cached) {
      applyGeoToUI(cached);
      return;
    }

    // Ưu tiên endpoint /api/geo của Vercel để tránh AdBlock & lộ token
    fetchWithTimeout('/api/geo', FETCH_TIMEOUT_MS)
      .then(function (data) {
        if (data && data.success && (data.country || data.city)) {
          var normalized = {
            ip: data.ip || null,
            city: data.city || '',
            country: (data.country || '').toUpperCase(),
            source: data.source || 'api-geo',
          };
          writeCachedGeo(normalized);
          applyGeoToUI(normalized);
          return null;
        }
        // Nếu /api/geo chưa có dữ liệu (ví dụ chạy local), fallback sang ipinfo.io
        return fetchWithTimeout('https://ipinfo.io/json', FETCH_TIMEOUT_MS);
      })
      .catch(function () {
        // Fallback khi chạy static HTML thuần không có /api/geo
        return fetchWithTimeout('https://ipinfo.io/json', FETCH_TIMEOUT_MS);
      })
      .then(function (fallbackData) {
        if (!fallbackData) return;
        if (fallbackData.country || fallbackData.city) {
          var normalized = {
            ip: fallbackData.ip || null,
            city: fallbackData.city || '',
            country: (fallbackData.country || '').toUpperCase(),
            source: 'ipinfo-client',
          };
          writeCachedGeo(normalized);
          applyGeoToUI(normalized);
        }
      })
      .catch(function () {
        // Giữ nguyên text mặc định trong HTML nếu mọi nguồn đều lỗi/timeout/bị chặn
      });
  }

  function initGeoPersonalization() {
    resolveGeoData();

    // Giữ nguyên thông điệp theo vị trí nếu người dùng chuyển đổi ngôn ngữ (i18n)
    document.addEventListener('languageChanged', function () {
      if (activeGeoData) {
        applyGeoToUI(activeGeoData);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGeoPersonalization);
  } else {
    initGeoPersonalization();
  }
})();
