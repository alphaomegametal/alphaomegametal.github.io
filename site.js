// Shared script for all Alpha Omega pages.
// - Navbar: goes solid on scroll, full-screen menu on phones
// - Pages switch without reloading, so music keeps playing (see "Page switching")
// - "Now Playing" bar pinned to the bottom of every page
// - Sections fade in as you scroll
// - Random gallery, all-photos grid, gig posters, full-size viewer (lightbox)
//
// Each page's content sits inside <div class="page">. Everything outside it
// (navbar, Now Playing bar, viewer) stays put when you move between pages.

(function () {
  var PHOTO_DIR = "Img/Gal/";
  var GIG_DIR = "Img/Gigs/";
  var allPhotos = (window.GALLERY_PHOTOS || []).map(function (n) { return PHOTO_DIR + n; });
  var allPosters = (window.GIG_POSTERS || []).map(function (n) { return GIG_DIR + n; });

  // Releases for the Now Playing bar (Bandcamp album IDs)
  var RELEASES = [
    { id: "1168449498", name: "Crows of Golgotha", short: "Crows EP" },
    { id: "245614344", name: "Alpha Omega", short: "Debut Album" }
  ];

  // ---------- Small helpers ----------
  // Fisher-Yates shuffle (returns a new array)
  function shuffled(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Gig poster dates come from the filename: Gig-2023-10-28.jpg, or year + month only: Gig_2018_08_BOA.jpg
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function gigParts(path) {
    var name = path.split("/").pop();
    var m = name.match(/(\d{4})[-_](\d{2})(?:[-_](\d{2}))?/);
    return m ? { y: +m[1], m: +m[2], d: m[3] ? +m[3] : 0 } : null;
  }
  function gigDate(path) {
    var p = gigParts(path);
    return p ? new Date(p.y, p.m - 1, p.d || 1) : null;
  }
  // Last day a gig counts as "upcoming" (end of the month if there's no day)
  function gigEnd(path) {
    var p = gigParts(path);
    return p ? (p.d ? new Date(p.y, p.m - 1, p.d) : new Date(p.y, p.m, 0)) : null;
  }
  function gigCaption(path) {
    var p = gigParts(path);
    if (!p) return "";
    return (p.d ? p.d + " " : "") + MONTHS[p.m - 1] + " " + p.y;
  }
  function gigYear(path) {
    var p = gigParts(path);
    return p ? String(p.y) : "Other";
  }

  // ---------- Full-size viewer (lightbox) ----------
  var box = document.createElement("div");
  box.className = "lightbox";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Image viewer");
  box.innerHTML =
    '<button class="lb-btn lb-close" aria-label="Close">&times;</button>' +
    '<button class="lb-btn lb-prev" aria-label="Previous image">&#10094;</button>' +
    '<img alt="">' +
    '<button class="lb-btn lb-next" aria-label="Next image">&#10095;</button>' +
    '<div class="lb-count"></div>';
  document.body.appendChild(box);

  var boxImg = box.querySelector("img");
  var boxCount = box.querySelector(".lb-count");
  var current = [], index = 0, lastFocus = null;

  function show(i) {
    index = (i + current.length) % current.length;
    boxImg.src = current[index];
    boxImg.alt = "Image " + (index + 1) + " of " + current.length;
    boxCount.textContent = (index + 1) + " / " + current.length;
    // Preload neighbours so next/prev is instant
    [index + 1, index - 1].forEach(function (n) {
      new Image().src = current[(n + current.length) % current.length];
    });
  }
  function openLightbox(list, i) {
    if (!list.length) return;
    current = list;
    lastFocus = document.activeElement;
    show(i < 0 ? 0 : i);
    box.hidden = false;
    document.body.style.overflow = "hidden";
    box.querySelector(".lb-close").focus();
  }
  function closeLightbox() {
    box.hidden = true;
    boxImg.src = "";
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  box.querySelector(".lb-close").addEventListener("click", closeLightbox);
  box.querySelector(".lb-prev").addEventListener("click", function () { show(index - 1); });
  box.querySelector(".lb-next").addEventListener("click", function () { show(index + 1); });
  box.addEventListener("click", function (e) { if (e.target === box) closeLightbox(); });
  document.addEventListener("keydown", function (e) {
    if (box.hidden) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowLeft") show(index - 1);
    else if (e.key === "ArrowRight") show(index + 1);
  });
  // Swipe left/right on phones
  var touchX = null;
  box.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(dx < 0 ? index + 1 : index - 1);
    touchX = null;
  });

  // ---------- Image grids ----------
  // Draw a list of images into a grid. Each item is a link to the full image,
  // so it still works without JavaScript; with JS it opens the viewer.
  // opts.caption(path) adds a caption; opts.lightboxList sets what the viewer steps through.
  function render(grid, list, opts) {
    opts = opts || {};
    grid.innerHTML = "";
    list.forEach(function (src) {
      var link = document.createElement("a");
      link.href = src;
      link.setAttribute("data-no-nav", "");
      var img = document.createElement("img");
      img.onload = function () { img.classList.add("loaded"); };
      img.alt = opts.alt ? opts.alt(src) : "Alpha Omega photo";
      img.loading = "lazy";
      img.decoding = "async";
      img.src = src;
      if (img.complete && img.naturalWidth) img.classList.add("loaded");
      img.onerror = function () {
        // Missing/broken file: hide it and drop it from the list
        link.remove();
        var i = list.indexOf(src);
        if (i > -1) list.splice(i, 1);
      };
      link.appendChild(img);
      if (opts.caption) {
        var cap = document.createElement("span");
        cap.className = "cap";
        cap.textContent = opts.caption(src);
        link.appendChild(cap);
      }
      link.addEventListener("click", function (e) {
        e.preventDefault();
        var lb = opts.lightboxList || list;
        openLightbox(lb, lb.indexOf(src));
      });
      grid.appendChild(link);
    });
  }
  function emptyMessage(grid, html) {
    grid.outerHTML = '<p class="empty-msg">' + html + '</p>';
  }

  // ---------- Set up one page's content ----------
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0, rootMargin: "0px 0px -60px 0px" }) : null;

  function initPage(root) {
    var $ = function (sel) { return root.querySelector(sel); };

    var year = $("#year");
    if (year) year.textContent = new Date().getFullYear();

    // Fade sections in as they scroll into view
    root.querySelectorAll(".reveal").forEach(function (el) {
      if (io) io.observe(el); else el.classList.add("in");
    });

    // YouTube: thumbnail first, load the player on click.
    // YouTube refuses to play embeds on pages opened from your own computer (file://),
    // so there the link just opens the video on YouTube instead.
    root.querySelectorAll(".video-facade").forEach(function (link) {
      var id = link.getAttribute("data-yt");
      var thumb = link.querySelector("img");
      var fallback = function () { thumb.onerror = null; thumb.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"; };
      thumb.onerror = fallback;
      thumb.onload = function () { if (thumb.naturalWidth <= 120) fallback(); };
      if (thumb.complete && thumb.naturalWidth <= 120) fallback();
      link.addEventListener("click", function (e) {
        if (!/^https?:$/.test(location.protocol)) return;
        e.preventDefault();
        var frame = document.createElement("iframe");
        frame.src = "https://www.youtube.com/embed/" + id + "?autoplay=1&rel=0";
        frame.title = "Alpha Omega - YouTube video";
        frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        frame.allowFullscreen = true;
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        link.replaceWith(frame);
      });
    });

    // Merch: show a placeholder if a product image is missing
    root.querySelectorAll(".merch-img img").forEach(function (img) {
      var fail = function () { img.parentNode.innerHTML = '<span class="missing">Image<br>coming soon</span>'; };
      if (img.complete && img.naturalWidth === 0) fail(); else img.addEventListener("error", fail);
    });

    // Random gallery: <div id="gallery-grid" data-count="10">
    var galleryGrid = $("#gallery-grid");
    if (galleryGrid) {
      var count = parseInt(galleryGrid.getAttribute("data-count"), 10) || 10;
      var shuffleBtn = $("#shuffle-btn");
      var showRandom = function () { render(galleryGrid, shuffled(allPhotos).slice(0, count)); };
      if (allPhotos.length) {
        showRandom();
        if (shuffleBtn) shuffleBtn.addEventListener("click", showRandom);
      } else {
        emptyMessage(galleryGrid, "Photos coming soon.");
        if (shuffleBtn) shuffleBtn.style.display = "none";
      }
    }

    // All photos: <div id="photo-grid">
    var photoGrid = $("#photo-grid");
    if (photoGrid) {
      if (allPhotos.length) {
        render(photoGrid, allPhotos.slice());
        var countEl = $("#photo-count");
        if (countEl) countEl.textContent = "(" + allPhotos.length + ")";
      } else {
        emptyMessage(photoGrid, "Photos coming soon.");
      }
    }

    // Gig posters
    var upcomingGrid = $("#upcoming-grid"), pastGrid = $("#past-grid"), homeGigs = $("#home-gigs");
    if (upcomingGrid || pastGrid || homeGigs) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var upcoming = allPosters.filter(function (p) { return gigDate(p) && gigEnd(p) >= today; })
                               .sort(function (a, b) { return gigDate(a) - gigDate(b); });   // soonest first
      var past = allPosters.filter(function (p) { return upcoming.indexOf(p) === -1; })
                           .sort(function (a, b) { return (gigDate(b) || 0) - (gigDate(a) || 0); }); // newest first
      var alt = function (p) { return "Gig poster " + gigCaption(p); };

      if (upcomingGrid) {
        if (upcoming.length) render(upcomingGrid, upcoming, { caption: gigCaption, alt: alt });
        else emptyMessage(upcomingGrid, "No shows announced right now. Follow us on " +
          '<a href="https://en-gb.facebook.com/alphaomegametal/" target="_blank" rel="noopener">Facebook</a> or ' +
          '<a href="https://instagram.com/alphaomegametal/" target="_blank" rel="noopener">Instagram</a> for the next one.');
      }

      // Home page: one row of randomly picked posters, no date captions
      if (homeGigs) {
        var n = parseInt(homeGigs.getAttribute("data-count"), 10) || 4;
        var pick = shuffled(allPosters).slice(0, n);
        if (pick.length) render(homeGigs, pick, { alt: alt });
        else emptyMessage(homeGigs, "Shows coming soon.");
      }

      // Past shows, grouped under a heading per year (newest year first).
      // The viewer steps through all past posters, not just one year.
      if (pastGrid) {
        if (past.length) {
          pastGrid.innerHTML = "";
          var years = [];
          past.forEach(function (p) { if (years.indexOf(gigYear(p)) === -1) years.push(gigYear(p)); });
          years.forEach(function (y) {
            var h = document.createElement("h3");
            h.className = "gig-year";
            h.textContent = y;
            var grid = document.createElement("div");
            grid.className = "poster-grid";
            pastGrid.appendChild(h);
            pastGrid.appendChild(grid);
            render(grid, past.filter(function (p) { return gigYear(p) === y; }),
                   { caption: gigCaption, alt: alt, lightboxList: past });
          });
        } else emptyMessage(pastGrid, "Gig history coming soon.");
      }
    }
  }

  // ---------- Navbar ----------
  var nav = document.querySelector(".nav");
  var toggle = nav && nav.querySelector(".nav-toggle");
  var icon = toggle && toggle.querySelector("i");

  function updateNav() {
    if (!nav) return;
    var isHome = document.body.classList.contains("home");
    nav.classList.toggle("solid", !isHome || window.scrollY > 60);
  }
  function setMenu(open) {
    if (!nav) return;
    nav.classList.toggle("open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (icon) icon.className = open ? "fa fa-times" : "fa fa-bars";
  }
  if (nav) {
    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });
    if (toggle) toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
    nav.querySelectorAll(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) setMenu(false);
    });
  }

  // ---------- Page switching (keeps music playing) ----------
  // Links to the site's own pages are loaded in place instead of reloading the browser page.
  // Pages already visited stay in the background (hidden), so a Bandcamp player that's
  // playing on the home page keeps going while you look at merch, photos or gigs.
  var SITE_PAGES = /(^|\/)(index|merch|photos|gigs)\.html$/;
  var pages = {};          // page key -> { el, title, bodyClass, scroll }
  var currentKey = null;

  function pageKey(url) {
    var path = url.pathname.replace(/\/$/, "/index.html");
    return path.split("/").pop() || "index.html";
  }
  function setActiveNav(key) {
    if (!nav) return;
    nav.querySelectorAll(".nav-links a").forEach(function (a) {
      var href = a.getAttribute("href") || "";
      a.classList.toggle("active", href.indexOf("#") === -1 && href === key);
    });
  }
  function scrollToHash(hash, root) {
    if (!hash) { window.scrollTo(0, 0); return; }
    var target = root.querySelector(hash);
    if (target) target.scrollIntoView({ behavior: "smooth" });
  }
  function showPage(key, hash, restoreScroll) {
    if (currentKey && pages[currentKey]) {
      pages[currentKey].scroll = window.scrollY;
      pages[currentKey].el.hidden = true;
    }
    var p = pages[key];
    p.el.hidden = false;
    currentKey = key;
    document.title = p.title;
    document.body.className = p.bodyClass;
    setActiveNav(key);
    updateNav();
    if (hash) setTimeout(function () { scrollToHash(hash, p.el); }, 30);
    else window.scrollTo(0, restoreScroll ? (p.scroll || 0) : 0);
  }
  // Find a page's content. Older copies of a page (e.g. one the browser saved before
  // this update) have no <div class="page">, so wrap everything except the shared parts.
  var SHARED = ".nav, .np, .lightbox, script";
  function extractPage(doc, live) {
    var el = doc.querySelector(".page");
    if (el) return el;
    var wrap = doc.createElement("div");
    wrap.className = "page";
    Array.prototype.slice.call(doc.body.childNodes).forEach(function (n) {
      if (n.nodeType === 1 && n.matches(SHARED)) return;
      wrap.appendChild(n);
    });
    if (live) doc.body.insertBefore(wrap, doc.body.querySelector("script") || null);
    return wrap;
  }

  function loadPage(url, push, restoreScroll) {
    var key = pageKey(url);
    var hash = url.hash;
    if (pages[key]) {
      if (push) history.pushState({ key: key }, "", url.href);
      if (key === currentKey) { scrollToHash(hash, pages[key].el); return; }
      showPage(key, hash, restoreScroll);
      return;
    }
    // "no-cache" = always check GitHub for the latest version instead of a saved copy
    fetch(url.href, { credentials: "same-origin", cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var el = document.importNode(extractPage(doc, false), true);
        var last = pages[currentKey].el;
        last.parentNode.insertBefore(el, last.nextSibling);
        pages[key] = { el: el, title: doc.title, bodyClass: doc.body.className, scroll: 0 };
        // A problem drawing photos/posters shouldn't cost a page reload (which would stop the music)
        try { initPage(el); } catch (err) { if (window.console) console.error(err); }
        if (push) history.pushState({ key: key }, "", url.href);
        showPage(key, hash, restoreScroll);
      })
      .catch(function () { location.href = url.href; }); // couldn't load it at all: normal page load
  }

  var firstPage = extractPage(document, true);
  if (firstPage) {
    currentKey = pageKey(location);
    pages[currentKey] = { el: firstPage, title: document.title, bodyClass: document.body.className, scroll: 0 };
    try { initPage(firstPage); } catch (err) { if (window.console) console.error(err); }
    history.replaceState({ key: currentKey }, "", location.href);

    // Page switching needs a web server; when the files are opened straight from disk, links work normally.
    if (/^https?:$/.test(location.protocol) && window.fetch && window.DOMParser) {
      document.addEventListener("click", function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest && e.target.closest("a[href]");
        if (!a || a.hasAttribute("data-no-nav") || a.target === "_blank" || a.hasAttribute("download")) return;
        var url = new URL(a.getAttribute("href"), location.href);
        if (url.origin !== location.origin) return;
        // Same-page jump (e.g. #music, #contact): scroll within the current page
        if (pageKey(url) === currentKey && url.hash) {
          e.preventDefault();
          history.pushState({ key: currentKey }, "", url.href);
          scrollToHash(url.hash, pages[currentKey].el);
          return;
        }
        if (!SITE_PAGES.test(url.pathname) && !/\/$/.test(url.pathname)) return;
        e.preventDefault();
        loadPage(url, true, false);
      });
      window.addEventListener("popstate", function () {
        loadPage(new URL(location.href), false, true);
      });
    }
  }

  // ---------- Now Playing bar ----------
  function playerSrc(id) {
    return "https://bandcamp.com/EmbeddedPlayer/album=" + id +
           "/size=small/bgcol=000000/linkcol=d40d0d/transparent=true/";
  }
  var np = document.createElement("div");
  np.className = "np";
  np.setAttribute("role", "region");
  np.setAttribute("aria-label", "Now playing");
  np.innerHTML =
    '<button class="np-tab" aria-label="Show player"><i class="fa fa-music"></i> Listen</button>' +
    '<div class="np-inner">' +
      '<span class="np-label"><i class="fa fa-music"></i> Now Playing</span>' +
      '<div class="np-releases">' +
        RELEASES.map(function (r, i) {
          return '<button data-i="' + i + '"' + (i === 0 ? ' class="active"' : "") +
                 ' title="' + r.name + '">' + r.short + '</button>';
        }).join("") +
      '</div>' +
      '<iframe class="np-player" title="Alpha Omega music player" src="' + playerSrc(RELEASES[0].id) + '" seamless></iframe>' +
      '<button class="np-min" aria-label="Hide player"><i class="fa fa-chevron-down"></i></button>' +
    '</div>';
  document.body.appendChild(np);
  document.documentElement.classList.add("has-np");

  var npFrame = np.querySelector(".np-player");
  np.querySelectorAll(".np-releases button").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.classList.contains("active")) return;
      np.querySelectorAll(".np-releases button").forEach(function (x) { x.classList.remove("active"); });
      b.classList.add("active");
      npFrame.src = playerSrc(RELEASES[+b.getAttribute("data-i")].id);
    });
  });
  // Hiding the bar only slides it out of the way; anything playing keeps playing.
  function setNpHidden(hidden) {
    np.classList.toggle("np-hidden", hidden);
    document.documentElement.classList.toggle("np-is-hidden", hidden);
    try { localStorage.setItem("aoPlayerHidden", hidden ? "1" : "0"); } catch (err) {}
  }
  np.querySelector(".np-min").addEventListener("click", function () { setNpHidden(true); });
  np.querySelector(".np-tab").addEventListener("click", function () { setNpHidden(false); });
  try { if (localStorage.getItem("aoPlayerHidden") === "1") setNpHidden(true); } catch (err) {}
})();
