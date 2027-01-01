/**
 * blog-detail.js — Điều hướng, hiển thị chi tiết bài viết, tạo mục lục tự động (TOC) & Contextual CTA
 * Tác giả: Nguyễn Phúc Toàn – Sales Engineer (Nasani)
 */

(function () {
  'use strict';

  var currentPost = null;
  var relatedPool = [];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanExcerptText(raw, slug) {
    var text = raw || '';
    if (slug) {
      var escapedSlug = slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp('[\\r\\n\\s]*' + escapedSlug + '\\s*$', 'g'), '');
    }
    return text.replace(/[\r\n]+[a-z0-9]+(?:-[a-z0-9]+){2,}\s*$/i, '').trim();
  }

  function getRelatedPosts(activePost, limit) {
    if (!activePost) return [];
    var pool = relatedPool.length ? relatedPool : (window.BLOG_POSTS || []);
    var candidates = pool.filter(function (item) {
      return item && item.slug && item.slug !== activePost.slug;
    });

    candidates.sort(function (a, b) {
      var scoreA = 0;
      var scoreB = 0;
      if (a.category && a.category === activePost.category) scoreA += 3;
      if (b.category && b.category === activePost.category) scoreB += 3;
      if (a.relatedService && a.relatedService === activePost.relatedService) scoreA += 2;
      if (b.relatedService && b.relatedService === activePost.relatedService) scoreB += 2;
      if (a.is_featured || a.featured) scoreA += 1;
      if (b.is_featured || b.featured) scoreB += 1;

      if (scoreB !== scoreA) return scoreB - scoreA;
      return new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime();
    });

    return candidates.slice(0, limit || 3);
  }

  function renderRelatedPosts(activePost) {
    var section = document.getElementById('relatedPostsSection');
    var grid = document.getElementById('relatedPostsGrid');
    var sidebarCard = document.getElementById('sidebarRelatedCard');
    var sidebarList = document.getElementById('sidebarRelatedList');
    if (!activePost) return;

    var related = getRelatedPosts(activePost, 3);
    if (!related.length) {
      if (section) section.style.display = 'none';
      if (sidebarCard) sidebarCard.style.display = 'none';
      return;
    }

    var currentLang = getCurrentLang();
    var localeMap = { 'vi': 'vi-VN', 'ko': 'ko-KR', 'ja': 'ja-JP', 'zh': 'zh-CN', 'en': 'en-US' };
    var readMoreMap = { 'vi': 'Đọc tiếp', 'ko': '더 보기', 'ja': '続きを読む', 'zh': '阅读更多', 'en': 'Read more' };
    var readMoreText = readMoreMap[currentLang] || 'Read more';
    var defaultThumb = 'https://www.phuctoanit.id.vn/assets/images/social-media-thumbnail.jpg';

    if (grid && section) {
      grid.innerHTML = related.map(function (post) {
        var title = (currentLang === 'vi' ? post.title_vi : post.title_en) || post.title_vi || '';
        var excerpt = cleanExcerptText((currentLang === 'vi' ? post.excerpt_vi : post.excerpt_en) || post.excerpt_vi || '', post.slug);
        var readTime = (currentLang === 'vi' ? post.readTime_vi : post.readTime_en) || post.readTime_vi || '5 phút đọc';
        var catInfo = (window.BLOG_CATEGORIES && window.BLOG_CATEGORIES[post.category]) || {};
        var catName = (currentLang === 'vi' ? catInfo.vi : catInfo.en) || post.category || '';
        var dateObj = new Date(post.publishedAt || Date.now());
        var formattedDate = dateObj.toLocaleDateString(localeMap[currentLang] || 'vi-VN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        var postUrl = 'blog-detail.html?slug=' + encodeURIComponent(post.slug);
        var thumb = post.thumbnail || defaultThumb;

        return [
          '<article class="blog-card">',
          '  <div class="blog-card-thumb">',
          '    <a href="' + postUrl + '" tabindex="-1" aria-hidden="true">',
          '      <img src="' + escapeHtml(thumb) + '" alt="' + escapeHtml(title) + '" loading="lazy" />',
          '    </a>',
          '    <span class="blog-badge badge-' + escapeHtml(post.category) + '">' + escapeHtml(catName) + '</span>',
          '  </div>',
          '  <div class="blog-card-body">',
          '    <div class="blog-card-meta">',
          '      <span><i class="fa-regular fa-calendar" aria-hidden="true"></i> ' + escapeHtml(formattedDate) + '</span>',
          '      <span class="meta-sep">•</span>',
          '      <span><i class="fa-regular fa-clock" aria-hidden="true"></i> ' + escapeHtml(readTime) + '</span>',
          '    </div>',
          '    <h3 class="blog-card-title">',
          '      <a href="' + postUrl + '">' + escapeHtml(title) + '</a>',
          '    </h3>',
          '    <p class="blog-card-excerpt">' + escapeHtml(excerpt) + '</p>',
          '    <div class="blog-card-footer">',
          '      <a href="' + postUrl + '" class="btn-read-more">',
          '        <span>' + escapeHtml(readMoreText) + '</span>',
          '        <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>',
          '      </a>',
          '    </div>',
          '  </div>',
          '</article>'
        ].join('\n');
      }).join('\n');

      section.style.display = 'block';
    }

    if (sidebarList && sidebarCard) {
      sidebarList.innerHTML = related.map(function (post) {
        var title = (currentLang === 'vi' ? post.title_vi : post.title_en) || post.title_vi || '';
        var readTime = (currentLang === 'vi' ? post.readTime_vi : post.readTime_en) || post.readTime_vi || '5 phút đọc';
        var postUrl = 'blog-detail.html?slug=' + encodeURIComponent(post.slug);
        var thumb = post.thumbnail || defaultThumb;

        return [
          '<a href="' + postUrl + '" class="sidebar-related-item">',
          '  <img src="' + escapeHtml(thumb) + '" alt="' + escapeHtml(title) + '" loading="lazy" />',
          '  <div class="sidebar-related-meta">',
          '    <span class="sidebar-related-item-title">' + escapeHtml(title) + '</span>',
          '    <span class="sidebar-related-time"><i class="fa-regular fa-clock" aria-hidden="true"></i> ' + escapeHtml(readTime) + '</span>',
          '  </div>',
          '</a>'
        ].join('\n');
      }).join('\n');

      sidebarCard.style.display = '';
    }
  }

  function getCurrentLang() {
    return document.documentElement.getAttribute('lang') || 'vi';
    // 9. Related Posts
    renderRelatedPosts(post);
  }

  function getSlugFromUrl() {
    var params = new URLSearchParams(window.location.search);
    return params.get('slug');
    // 9. Related Posts
    renderRelatedPosts(post);
  }

  function findPostBySlug(slug) {
    if (!window.BLOG_POSTS || !window.BLOG_POSTS.length) return null;
    if (!slug) return window.BLOG_POSTS[0];

    for (var i = 0; i < window.BLOG_POSTS.length; i++) {
      if (window.BLOG_POSTS[i].slug === slug) {
        return window.BLOG_POSTS[i];
    }
  }
    return null;
    // 9. Related Posts
    renderRelatedPosts(post);
  }

  function renderPostDetail(post) {
    if (!post) return;
    currentPost = post;

    var currentLang = getCurrentLang();
    var title = (currentLang === 'vi' ? post.title_vi : post.title_en) || post.title_vi;
    var rawExcerpt = (currentLang === 'vi' ? post.excerpt_vi : post.excerpt_en) || post.excerpt_vi || '';
    var excerpt = rawExcerpt;
    if (post.slug) {
      var escapedSlug = post.slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      excerpt = excerpt.replace(new RegExp('[\\r\\n\\s]*' + escapedSlug + '\\s*$', 'g'), '');
  }
    excerpt = excerpt.replace(/[\r\n]+[a-z0-9]+(?:-[a-z0-9]+){2,}\s*$/i, '').trim();
    var content = (currentLang === 'vi' ? post.content_vi : post.content_en) || post.content_vi;
    var readTime = (currentLang === 'vi' ? post.readTime_vi : post.readTime_en) || post.readTime_vi || '5 phút đọc';
    var takeaways = (currentLang === 'vi' ? post.keyTakeaways_vi : post.keyTakeaways_en) || post.keyTakeaways_vi || [];

    var catInfo = (window.BLOG_CATEGORIES && window.BLOG_CATEGORIES[post.category]) || {};
    var catName = (currentLang === 'vi' ? catInfo.vi : catInfo.en) || post.category;

    // 1. Meta & Document Title for SEO
    var canonicalUrl = 'https://www.phuctoanit.id.vn/blog-detail.html' + (post.slug ? '?slug=' + encodeURIComponent(post.slug) : '');
    var pageTitleEl = document.getElementById('pageTitle');
    if (pageTitleEl) pageTitleEl.textContent = title + ' – Nguyễn Phúc Toàn';
    document.title = title + ' – Nguyễn Phúc Toàn (Sales Engineer)';

    var canonicalEl = document.getElementById('canonicalLink');
    if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);

    var metaDesc = document.getElementById('metaDescription');
    if (metaDesc) metaDesc.setAttribute('content', excerpt);
    var ogTitle = document.getElementById('ogTitle');
    if (ogTitle) ogTitle.setAttribute('content', title + ' – Nguyễn Phúc Toàn');
    var ogDesc = document.getElementById('ogDesc');
    if (ogDesc) ogDesc.setAttribute('content', excerpt);
    var ogUrl = document.getElementById('ogUrl');
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);
    var ogImage = document.getElementById('ogImage');
    if (ogImage && post.thumbnail) ogImage.setAttribute('content', post.thumbnail);

    var twitterTitle = document.getElementById('twitterTitle');
    if (twitterTitle) twitterTitle.setAttribute('content', title + ' – Nguyễn Phúc Toàn');
    var twitterDesc = document.getElementById('twitterDesc');
    if (twitterDesc) twitterDesc.setAttribute('content', excerpt);
    var twitterImage = document.getElementById('twitterImage');
    if (twitterImage && post.thumbnail) twitterImage.setAttribute('content', post.thumbnail);

    // 2. Breadcrumbs
    var breadcrumbCat = document.getElementById('breadcrumbCategory');
    if (breadcrumbCat) breadcrumbCat.textContent = catName;

    // 3. Category Badge & Date
    var badgeEl = document.getElementById('articleBadge');
    if (badgeEl) {
      badgeEl.className = 'blog-badge badge-' + post.category;
      badgeEl.textContent = catName;
  }

    var dateObj = new Date(post.publishedAt || Date.now());
    var localeMap = { 'vi': 'vi-VN', 'ko': 'ko-KR', 'ja': 'ja-JP', 'zh': 'zh-CN', 'en': 'en-US' };
    var formattedDate = dateObj.toLocaleDateString(localeMap[currentLang] || 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
  });
    var dateEl = document.getElementById('articleDate');
    if (dateEl) dateEl.innerHTML = '<i class="fa-regular fa-calendar" aria-hidden="true"></i> ' + formattedDate;

    var readTimeEl = document.getElementById('articleReadTime');
    if (readTimeEl) readTimeEl.innerHTML = '<i class="fa-regular fa-clock" aria-hidden="true"></i> ' + readTime;

    // 4. H1 Title
    var titleEl = document.getElementById('articleTitle');
    if (titleEl) titleEl.textContent = title;

    // 5. Cover Image
    var coverImg = document.getElementById('articleCoverImg');
    if (coverImg) {
      coverImg.src = post.thumbnail || 'https://www.phuctoanit.id.vn/assets/images/social-media-thumbnail.jpg';
      coverImg.alt = title;
  }

    // 6. Key Takeaways Box
    var cleanTakeaways = (Array.isArray(takeaways) ? takeaways : [])
      .map(function (point) { return typeof point === 'string' ? point.trim() : ''; })
      .filter(Boolean);
    var takeawaysList = document.getElementById('articleTakeawaysList');
    var takeawaysBox = takeawaysList ? takeawaysList.closest('.key-takeaways-box') : null;
    if (takeawaysList) {
      if (cleanTakeaways.length === 0) {
        if (takeawaysBox) takeawaysBox.style.display = 'none';
    } else {
        if (takeawaysBox) takeawaysBox.style.display = '';
        takeawaysList.innerHTML = cleanTakeaways.map(function (point) {
          return '<li>' + point + '</li>';
      }).join('\n');
    }
  }

    // 7. Rich Article Body
    var bodyEl = document.getElementById('articleBody');
    if (bodyEl) {
      bodyEl.innerHTML = content;
      // Dọn các đoạn <p> chỉ chứa dấu gạch ngang/phân cách thừa nếu có trong dữ liệu cũ (không ảnh hưởng ul/li)
      bodyEl.querySelectorAll('p').forEach(function (p) {
        var txt = (p.textContent || '').replace(/\u00a0/g, '').trim();
        if (txt && /^[-–—_]{1,}$/.test(txt) && !p.querySelector('img, iframe, video')) {
          p.remove();
        }
      });
      // Tự động bọc mọi <table> dán từ Word vào .table-responsive để không vỡ khung mobile
      var tables = bodyEl.querySelectorAll('table');
      tables.forEach(function (tbl) {
        if (!tbl.closest('.table-responsive')) {
          var wrapper = document.createElement('div');
          wrapper.className = 'table-responsive';
          tbl.parentNode.insertBefore(wrapper, tbl);
          wrapper.appendChild(tbl);
      }
    });
      generateTableOfContents(bodyEl);
  }

    // 8. Contextual CTA Box linked to relatedService
    var serviceMap = window.BLOG_SERVICES_MAP && window.BLOG_SERVICES_MAP[post.relatedService];
    if (serviceMap) {
      var ctaBadge = document.getElementById('ctaBadge');
      var ctaHeading = document.getElementById('ctaHeading');
      var ctaDesc = document.getElementById('ctaDesc');
      var ctaBtnText = document.getElementById('ctaBtnText');
      var ctaBtn = document.getElementById('ctaBtn');

      if (ctaBadge) ctaBadge.textContent = (currentLang === 'vi' ? serviceMap.name_vi : serviceMap.name_en);
      if (ctaHeading) ctaHeading.textContent = currentLang === 'vi' 
        ? 'Cần giải quyết bài toán này cho doanh nghiệp của bạn?' 
        : 'Need to solve this challenge for your enterprise?';
      if (ctaDesc) ctaDesc.textContent = (currentLang === 'vi' ? serviceMap.cta_vi : serviceMap.cta_en);
      if (ctaBtnText) ctaBtnText.textContent = (currentLang === 'vi' ? serviceMap.btn_vi : serviceMap.btn_en);
      if (ctaBtn) {
        ctaBtn.href = 'index.html#contact';
        ctaBtn.addEventListener('click', function () {
          try {
            sessionStorage.setItem('preferred_service', serviceMap.serviceCode || '');
        } catch(e) {}
      });
    }
  }
    // 9. Related Posts
    renderRelatedPosts(post);
    // 10. Click-to-zoom Lightbox for Article Images
    initArticleImageLightbox(bodyEl);
  }

  function initArticleImageLightbox(bodyEl) {
    if (!bodyEl || bodyEl.dataset.lightboxBound === '1') return;
    bodyEl.dataset.lightboxBound = '1';

    var lightbox = document.getElementById('articleLightbox');
    if (!lightbox) {
      lightbox = document.createElement('div');
      lightbox.id = 'articleLightbox';
      lightbox.className = 'article-lightbox';
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-modal', 'true');
      lightbox.setAttribute('aria-label', 'Xem ảnh phóng to');
      lightbox.hidden = true;
      lightbox.innerHTML =
        '<button type="button" class="article-lightbox__close" aria-label="Đóng ảnh">' +
        '<i class="fa-solid fa-xmark" aria-hidden="true"></i>' +
        '</button>' +
        '<img class="article-lightbox__img" src="" alt="" />' +
        '<p class="article-lightbox__caption" hidden></p>';
      document.body.appendChild(lightbox);
    }

    var lbImg = lightbox.querySelector('.article-lightbox__img');
    var lbCaption = lightbox.querySelector('.article-lightbox__caption');
    var lbClose = lightbox.querySelector('.article-lightbox__close');

    function closeLightbox() {
      lightbox.hidden = true;
      document.body.style.overflow = '';
    }

    bodyEl.addEventListener('click', function (e) {
      var img = e.target && e.target.tagName === 'IMG' ? e.target : null;
      if (!img) return;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      var fig = img.closest('figure');
      var capEl = fig ? fig.querySelector('figcaption') : null;
      var capText = (capEl ? capEl.textContent.trim() : '') || img.alt || '';
      if (capText) {
        lbCaption.textContent = capText;
        lbCaption.hidden = false;
      } else {
        lbCaption.hidden = true;
      }
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    });

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });
  }

  // 9. Generate Dynamic Table of Contents (TOC) with Active ScrollSpy
  function generateTableOfContents(contentContainer) {
    var tocList = document.getElementById('articleTocList');
    var tocCard = document.getElementById('articleTocCard');
    if (!tocList || !contentContainer) return;

    var headings = contentContainer.querySelectorAll('h2, h3');
    if (headings.length === 0) {
      if (tocCard) tocCard.style.display = 'none';
      return;
  }
    if (tocCard) tocCard.style.display = 'block';

    var html = '';
    headings.forEach(function (h, index) {
      var anchorId = 'heading-sec-' + index;
      h.id = anchorId;
      var isH3 = h.tagName.toLowerCase() === 'h3';
      var titleText = h.textContent || '';

      html += '<li class="' + (isH3 ? 'toc-h3' : 'toc-h2') + '">';
      html += '  <a href="#' + anchorId + '" data-target="' + anchorId + '">' + titleText + '</a>';
      html += '</li>';
  });

    tocList.innerHTML = html;

    // Smooth Scroll on Click
    var tocLinks = tocList.querySelectorAll('a');
    tocLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var targetId = link.getAttribute('data-target');
        var targetEl = document.getElementById(targetId);
        if (targetEl) {
          var yOffset = -100;
          var y = targetEl.getBoundingClientRect().top + window.pageYOffset + yOffset;
          window.scrollTo({ top: y, behavior: 'smooth' });
          history.pushState(null, null, '#' + targetId);
      }
    });
  });

    // ScrollSpy to highlight active heading
    setupScrollSpy(headings, tocLinks);
    // 9. Related Posts
    renderRelatedPosts(post);
  }

  function setupScrollSpy(headings, tocLinks) {
    if (!('IntersectionObserver' in window)) {
      window.addEventListener('scroll', function () {
        var scrollPos = window.scrollY + 120;
        headings.forEach(function (h) {
          if (h.offsetTop <= scrollPos) {
            tocLinks.forEach(function (link) {
              link.classList.toggle('active', link.getAttribute('data-target') === h.id);
          });
        }
      });
    });
      return;
  }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = entry.target.id;
          tocLinks.forEach(function (link) {
            if (link.getAttribute('data-target') === id) {
              link.classList.add('active');
          } else {
              link.classList.remove('active');
          }
        });
      }
    });
  }, {
      rootMargin: '-80px 0px -70% 0px',
      threshold: 0
  });

    headings.forEach(function (h) {
      observer.observe(h);
  });
    // 9. Related Posts
    renderRelatedPosts(post);
  }

  function init() {
    var slug = getSlugFromUrl();
    var post = findPostBySlug(slug);
    if (post) {
      renderPostDetail(post);
  } else {
      var titleEl = document.getElementById('articleTitle');
      if (titleEl) {
        titleEl.textContent = getCurrentLang() === 'vi' ? 'Đang tải bài viết...' : 'Loading article...';
    }
  }

    // Live Sync from Supabase
    var supabaseUrl = window.SUPABASE_URL || 'https://zsyiznoqbxyezejllqos.supabase.co';
    var supabaseAnonKey = window.SUPABASE_ANON_KEY || 'sb_publishable_BJVKtPhE6IbpEf5fdyGhUQ_NgjIH9fA';

    // Khởi tạo pool đề xuất từ dữ liệu cục bộ trước
    relatedPool = Array.isArray(window.BLOG_POSTS) ? window.BLOG_POSTS.slice() : [];
    if (currentPost) renderRelatedPosts(currentPost);

    if (window.fetch && supabaseUrl && supabaseAnonKey) {
      // Tải danh sách metadata nhẹ (không tải content) để đề xuất bài viết mới nhất từ Supabase
      fetch(
        supabaseUrl +
          '/rest/v1/posts?status=eq.published&select=id,slug,category,thumbnail,read_time_vi,read_time_en,published_at,related_service,title_vi,title_en,excerpt_vi,excerpt_en,is_featured&order=published_at.desc&limit=12',
        {
          headers: {
            'apikey': supabaseAnonKey,
            'Authorization': 'Bearer ' + supabaseAnonKey
          }
        }
      )
        .then(function (res) {
          if (!res.ok) throw new Error('Related posts fetch failed');
          return res.json();
        })
        .then(function (rows) {
          if (!Array.isArray(rows) || !rows.length) return;
          var seen = {};
          var merged = [];
          rows.forEach(function (item) {
            if (!item || !item.slug || seen[item.slug]) return;
            seen[item.slug] = true;
            merged.push({
              id: item.id,
              slug: item.slug,
              category: item.category,
              thumbnail: item.thumbnail,
              readTime_vi: item.read_time_vi,
              readTime_en: item.read_time_en,
              publishedAt: item.published_at,
              relatedService: item.related_service,
              title_vi: item.title_vi,
              title_en: item.title_en,
              excerpt_vi: item.excerpt_vi,
              excerpt_en: item.excerpt_en,
              is_featured: item.is_featured
            });
          });
          (window.BLOG_POSTS || []).forEach(function (localPost) {
            if (localPost && localPost.slug && !seen[localPost.slug]) {
              seen[localPost.slug] = true;
              merged.push(localPost);
            }
          });
          relatedPool = merged;
          if (currentPost) renderRelatedPosts(currentPost);
        })
        .catch(function () {
          // Giữ nguyên relatedPool từ window.BLOG_POSTS nếu lỗi mạng
        });
    }

    if (window.fetch && supabaseUrl && supabaseAnonKey && slug) {
      fetch(supabaseUrl + '/rest/v1/posts?slug=eq.' + encodeURIComponent(slug) + '&status=eq.published&limit=1', {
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
          var item = data[0];
          var mapped = {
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
          renderPostDetail(mapped);
      }
    })
      .catch(function (err) {
        console.warn('[Blog Detail Sync] Using local post:', err);
    });
  }

    // Re-render when language switched
    document.addEventListener('languageChanged', function () {
      if (currentPost) {
        renderPostDetail(currentPost);
    }
  });
    // 9. Related Posts
    renderRelatedPosts(post);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
    // 9. Related Posts
    renderRelatedPosts(post);
  } else {
    init();
    // 9. Related Posts
    renderRelatedPosts(post);
  }
})();
