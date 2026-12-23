/**
 * blog-list.js — Quản lý tìm kiếm, lọc danh mục và hiển thị danh sách bài viết
 * Tác giả: Nguyễn Phúc Toàn – Sales Engineer
 */

(function () {
  'use strict';

  var allPosts = [];
  var currentCategory = 'all';
  var searchQuery = '';
  var currentPage = 1;

  function getPageSize() {
    return window.innerWidth < 768 ? 6 : 9;
  }

  function readStateFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search);
      var p = parseInt(params.get('page'), 10);
      if (!isNaN(p) && p >= 1) currentPage = p;
      var cat = params.get('category');
      if (cat && cat.trim()) currentCategory = cat.trim();
      var q = params.get('q');
      if (q !== null) searchQuery = q;
    } catch (e) { }
  }

  function syncStateToUrl() {
    if (!window.history || !window.history.replaceState) return;
    try {
      var params = new URLSearchParams();
      if (currentCategory && currentCategory !== 'all') params.set('category', currentCategory);
      if (searchQuery && searchQuery.trim() !== '') params.set('q', searchQuery.trim());
      if (currentPage > 1) params.set('page', String(currentPage));
      var qs = params.toString();
      var newUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
      window.history.replaceState(null, '', newUrl);
    } catch (e) { }
  }

  function getPaginationItems(current, total) {
    if (total <= 7) {
      var all = [];
      for (var i = 1; i <= total; i++) all.push(i);
      return all;
    }
    var items = [1];
    var start = Math.max(2, current - 1);
    var end = Math.min(total - 1, current + 1);
    if (start > 2) items.push('...');
    for (var j = start; j <= end; j++) items.push(j);
    if (end < total - 1) items.push('...');
    items.push(total);
    return items;
  }

  function renderPagination(totalPages, currentLang) {
    var pagEl = document.getElementById('blogPagination');
    if (!pagEl) return;

    if (totalPages <= 1) {
      pagEl.innerHTML = '';
      pagEl.hidden = true;
      return;
    }

    pagEl.hidden = false;
    var isVi = currentLang === 'vi';
    var prevLabel = isVi ? 'Trang trước' : 'Previous page';
    var nextLabel = isVi ? 'Trang sau' : 'Next page';
    var items = getPaginationItems(currentPage, totalPages);

    var html = [];
    html.push(
      '<button type="button" class="blog-page-btn blog-page-btn--nav" data-page="' + (currentPage - 1) + '" aria-label="' + prevLabel + '"' +
      (currentPage <= 1 ? ' disabled' : '') + '>' +
      '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>' +
      '</button>'
    );

    items.forEach(function (item) {
      if (item === '...') {
        html.push('<span class="blog-page-ellipsis" aria-hidden="true">&hellip;</span>');
      } else {
        var active = item === currentPage;
        html.push(
          '<button type="button" class="blog-page-btn' + (active ? ' is-active' : '') + '" data-page="' + item + '"' +
          (active ? ' aria-current="page"' : '') + ' aria-label="' + (isVi ? 'Trang ' : 'Page ') + item + '">' +
          item +
          '</button>'
        );
      }
    });

    html.push(
      '<button type="button" class="blog-page-btn blog-page-btn--nav" data-page="' + (currentPage + 1) + '" aria-label="' + nextLabel + '"' +
      (currentPage >= totalPages ? ' disabled' : '') + '>' +
      '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>' +
      '</button>'
    );

    pagEl.innerHTML = html.join('');
  }

  function getCurrentLang() {
    return document.documentElement.getAttribute('lang') || 'vi';
  }

  function renderPosts() {
    var grid = document.getElementById('blogListingGrid');
    var emptyState = document.getElementById('blogEmptyState');
    var resultMeta = document.getElementById('blogResultMeta');
    if (!grid) return;

    var currentLang = getCurrentLang();

    var filtered = allPosts.filter(function (post) {
      // Category filter
      if (currentCategory !== 'all' && post.category !== currentCategory) {
        return false;
      }
      // Search filter
      if (searchQuery.trim() !== '') {
        var query = searchQuery.toLowerCase().trim();
        var title = ((currentLang === 'vi' ? post.title_vi : post.title_en) || post.title_vi || '').toLowerCase();
        var excerpt = ((currentLang === 'vi' ? post.excerpt_vi : post.excerpt_en) || post.excerpt_vi || '').toLowerCase();
        if (title.indexOf(query) === -1 && excerpt.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = '';
      if (emptyState) emptyState.style.display = 'block';
      if (resultMeta) resultMeta.textContent = currentLang === 'vi' ? 'Hiển thị 0 bài viết' : 'Showing 0 articles';
      renderPagination(0, currentLang);
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    var pageSize = getPageSize();
    var totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    var startIdx = (currentPage - 1) * pageSize;
    var endIdx = Math.min(startIdx + pageSize, filtered.length);
    var pageItems = filtered.slice(startIdx, endIdx);

    if (resultMeta) {
      if (totalPages > 1) {
        resultMeta.textContent = currentLang === 'vi'
          ? 'Hiển thị ' + (startIdx + 1) + '–' + endIdx + ' trong tổng số ' + filtered.length + ' bài viết'
          : 'Showing ' + (startIdx + 1) + '–' + endIdx + ' of ' + filtered.length + ' articles';
      } else {
        resultMeta.textContent = currentLang === 'vi'
          ? 'Hiển thị ' + filtered.length + ' bài viết chuyên sâu'
          : 'Showing ' + filtered.length + ' in-depth articles';
      }
    }

    var html = pageItems.map(function (post) {
      var title = (currentLang === 'vi' ? post.title_vi : post.title_en) || post.title_vi;
      var rawExcerpt = (currentLang === 'vi' ? post.excerpt_vi : post.excerpt_en) || post.excerpt_vi || '';
      var excerpt = rawExcerpt;
      if (post.slug) {
        var escapedSlug = post.slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        excerpt = excerpt.replace(new RegExp('[\\r\\n\\s]*' + escapedSlug + '\\s*$', 'g'), '');
      }
      excerpt = excerpt.replace(/[\r\n]+[a-z0-9]+(?:-[a-z0-9]+){2,}\s*$/i, '').trim();
      var readTime = (currentLang === 'vi' ? post.readTime_vi : post.readTime_en) || post.readTime_vi || '5 phút đọc';

      var catInfo = (window.BLOG_CATEGORIES && window.BLOG_CATEGORIES[post.category]) || {};
      var catName = (currentLang === 'vi' ? catInfo.vi : catInfo.en) || post.category;

      var serviceInfo = (window.BLOG_SERVICES_MAP && window.BLOG_SERVICES_MAP[post.relatedService]) || {};
      var serviceName = (currentLang === 'vi' ? serviceInfo.name_vi : serviceInfo.name_en) || '';

      var dateObj = new Date(post.publishedAt || Date.now());
      var localeMap = { 'vi': 'vi-VN', 'ko': 'ko-KR', 'ja': 'ja-JP', 'zh': 'zh-CN', 'en': 'en-US' };
      var formattedDate = dateObj.toLocaleDateString(localeMap[currentLang] || 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });

      var readMoreMap = { 'vi': 'Đọc tiếp', 'ko': '더 보기', 'ja': '続きを読む', 'zh': '阅读更多', 'en': 'Read more' };
      var readMoreBase = readMoreMap[currentLang] || 'Read more';
      var shortTitle = title.length > 42 ? title.slice(0, 42).trim() + '...' : title;
      var readMoreText = readMoreBase + ': ' + shortTitle;

      return [
        '<article class="blog-card" data-aos="fade-up" data-aos-duration="600">',
        '  <div class="blog-card-thumb">',
        '    <a href="blog-detail.html?slug=' + encodeURIComponent(post.slug) + '" tabindex="-1" aria-hidden="true">',
        '      <img src="' + post.thumbnail + '" alt="' + title.replace(/"/g, '&quot;') + '" loading="lazy" />',
        '    </a>',
        '    <span class="blog-badge badge-' + post.category + '">' + catName + '</span>',
        '  </div>',
        '  <div class="blog-card-body">',
        '    <div class="blog-card-meta">',
        '      <span><i class="fa-regular fa-calendar" aria-hidden="true"></i> ' + formattedDate + '</span>',
        '      <span class="meta-sep">•</span>',
        '      <span><i class="fa-regular fa-clock" aria-hidden="true"></i> ' + readTime + '</span>',
        '    </div>',
        '    <h2 class="blog-card-title">',
        '      <a href="blog-detail.html?slug=' + encodeURIComponent(post.slug) + '">' + title + '</a>',
        '    </h2>',
        '    <p class="blog-card-excerpt">' + excerpt + '</p>',
        '    <div class="blog-card-footer">',
        '      <a href="blog-detail.html?slug=' + encodeURIComponent(post.slug) + '" class="btn-read-more">',
        '        <span>' + readMoreText + '</span>',
        '        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>',
        '      </a>',
        serviceName ? '      <span class="blog-service-tag"><i class="fa-solid fa-tag" aria-hidden="true"></i> ' + serviceName + '</span>' : '',
        '    </div>',
        '  </div>',
        '</article>'
      ].join('\n');
    }).join('\n');

    grid.innerHTML = html;
    renderPagination(totalPages, currentLang);
  }

  function setupFilters() {
    var filterTabs = document.querySelectorAll('#blogFilterNav .filter-tab');
    filterTabs.forEach(function (tab) {
      var tabCat = tab.getAttribute('data-category') || 'all';
      if (tabCat === currentCategory) {
        filterTabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
      }

      tab.addEventListener('click', function () {
        filterTabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        currentCategory = tab.getAttribute('data-category') || 'all';
        currentPage = 1;
        syncStateToUrl();
        renderPosts();
      });
    });

    var searchInput = document.getElementById('blogSearchInput');
    var clearBtn = document.getElementById('blogSearchClear');

    function syncClearBtn() {
      if (!clearBtn || !searchInput) return;
      clearBtn.hidden = searchInput.value.trim() === '';
    }

    if (searchInput) {
      if (searchQuery) {
        searchInput.value = searchQuery;
      }
      syncClearBtn();

      var debounceTimer;
      searchInput.addEventListener('input', function (e) {
        syncClearBtn();
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(function () {
          searchQuery = e.target.value;
          currentPage = 1;
          syncStateToUrl();
          renderPosts();
        }, 200);
      });
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        searchQuery = '';
        currentPage = 1;
        syncClearBtn();
        syncStateToUrl();
        renderPosts();
        searchInput.focus();
      });
    }

    var btnReset = document.getElementById('btnResetFilter');
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        currentCategory = 'all';
        searchQuery = '';
        currentPage = 1;
        if (searchInput) searchInput.value = '';
        syncClearBtn();
        var allTab = document.querySelector('#blogFilterNav .filter-tab[data-category="all"]');
        if (allTab) {
          filterTabs.forEach(function (t) { t.classList.remove('active'); });
          allTab.classList.add('active');
        }
        syncStateToUrl();
        renderPosts();
      });
    }

    var pagEl = document.getElementById('blogPagination');
    if (pagEl) {
      pagEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.blog-page-btn') : null;
        if (!btn || btn.disabled) return;
        var nextPage = parseInt(btn.getAttribute('data-page'), 10);
        if (isNaN(nextPage) || nextPage === currentPage) return;
        currentPage = nextPage;
        syncStateToUrl();
        renderPosts();
        var scrollTarget = document.getElementById('blogFilterNav') || document.getElementById('blogResultMeta');
        if (scrollTarget && scrollTarget.scrollIntoView) {
          scrollTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  }

  function init() {
    readStateFromUrl();

    if (window.BLOG_POSTS && Array.isArray(window.BLOG_POSTS)) {
      allPosts = window.BLOG_POSTS;
    }

    setupFilters();
    renderPosts();

    // Live Sync with Supabase (chỉ tải các cột cần cho danh sách để nhẹ payload)
    var supabaseUrl = window.SUPABASE_URL || 'https://zsyiznoqbxyezejllqos.supabase.co';
    var supabaseAnonKey = window.SUPABASE_ANON_KEY || 'sb_publishable_BJVKtPhE6IbpEf5fdyGhUQ_NgjIH9fA';

    if (window.fetch && supabaseUrl && supabaseAnonKey) {
      fetch(supabaseUrl + '/rest/v1/posts?select=id,slug,category,thumbnail,thumbnail_alt,read_time_vi,read_time_en,published_at,related_service,title_vi,title_en,excerpt_vi,excerpt_en,is_featured&status=eq.published&order=published_at.desc', {
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': 'Bearer ' + supabaseAnonKey
        }
      })
      .then(function (res) {
        if (!res.ok) throw new Error('Supabase fetch failed');
        return res.json();
      })
      .then(function (data) {
        if (Array.isArray(data) && data.length > 0) {
          allPosts = data.map(function(item) {
            return {
              id: item.id,
              slug: item.slug,
              category: item.category,
              thumbnail: item.thumbnail,
              thumbnail_alt: item.thumbnail_alt,
              readTime_vi: item.read_time_vi,
              readTime_en: item.read_time_en,
              publishedAt: item.published_at,
              relatedService: item.related_service,
              title_vi: item.title_vi,
              title_en: item.title_en,
              excerpt_vi: item.excerpt_vi,
              excerpt_en: item.excerpt_en,
              keyTakeaways_vi: item.key_takeaways_vi,
              keyTakeaways_en: item.key_takeaways_en,
              content_vi: item.content_vi,
              content_en: item.content_en,
              is_featured: item.is_featured
            };
          });
          renderPosts();
        }
      })
      .catch(function (err) {
        console.warn('[Blog Sync] Using local seed posts:', err);
      });
    }

    // Re-render when language is switched
    document.addEventListener('languageChanged', function () {
      renderPosts();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
