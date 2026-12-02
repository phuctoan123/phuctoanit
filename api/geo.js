// ═══════════════════════════════════════════════════════════════════════════════
// Vercel Serverless Function: /api/geo.js
// Xác định vị trí địa lý của khách truy cập (chống AdBlock & bảo mật Token)
// Ưu tiên đọc Vercel Edge Headers, fallback sang ipinfo.io / ip-api.com
// ═══════════════════════════════════════════════════════════════════════════════

function safeDecode(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    return decodeURIComponent(value).trim();
  } catch (e) {
    return value.trim();
  }
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return '';
}

async function fetchWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  // 1. Ưu tiên đọc trực tiếp từ Vercel Geolocation Headers (0ms, không bị AdBlock/rate-limit)
  const vercelCity = safeDecode(req.headers['x-vercel-ip-city']);
  const vercelCountry = safeDecode(req.headers['x-vercel-ip-country']).toUpperCase();
  const clientIp = getClientIp(req);

  if (vercelCountry && vercelCity) {
    return res.status(200).json({
      success: true,
      source: 'vercel-headers',
      ip: clientIp || null,
      city: vercelCity,
      country: vercelCountry,
    });
  }

  // 2. Fallback cho môi trường local hoặc khi thiếu Vercel headers
  const ipinfoToken = process.env.IPINFO_TOKEN;
  const ipinfoUrl = ipinfoToken
    ? `https://ipinfo.io/json?token=${encodeURIComponent(ipinfoToken)}`
    : 'https://ipinfo.io/json';

  try {
    const data = await fetchWithTimeout(ipinfoUrl, 2500);
    if (data && (data.city || data.country)) {
      return res.status(200).json({
        success: true,
        source: ipinfoToken ? 'ipinfo-token' : 'ipinfo-public',
        ip: data.ip || clientIp || null,
        city: data.city || '',
        country: (data.country || '').toUpperCase(),
      });
    }
  } catch (err) {
    // Tiếp tục fallback sang ip-api.com nếu ipinfo lỗi hoặc timeout
  }

  try {
    const ipApiData = await fetchWithTimeout(
      'http://ip-api.com/json/?fields=status,countryCode,city,query',
      2500
    );
    if (ipApiData && ipApiData.status === 'success') {
      return res.status(200).json({
        success: true,
        source: 'ip-api',
        ip: ipApiData.query || clientIp || null,
        city: ipApiData.city || '',
        country: (ipApiData.countryCode || '').toUpperCase(),
      });
    }
  } catch (err) {
    // Bỏ qua để trả về fallback an toàn
  }

  return res.status(200).json({
    success: false,
    source: 'unavailable',
    ip: clientIp || null,
    city: vercelCity || null,
    country: vercelCountry || null,
  });
}
