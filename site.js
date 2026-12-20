// Shared script for all Alpha Omega pages.
// - Navbar: goes solid on scroll, full-screen menu on phones
// - Sections fade in as you scroll
// - Footer year
// - Fills any #gallery-grid (random photos) and #photo-grid (all photos) on the page
// - Full-screen photo viewer (lightbox)

(function () {
  var PHOTO_DIR = "Img/Gal/";
  var allPhotos = (window.GALLERY_PHOTOS || []).map(function (n) { return PHOTO_DIR + n; });

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // ---------- Navbar ----------
  var nav = document.querySelector(".nav");
  if (nav) {
    var isHome = document.body.classList.contains("home");
    var toggle = nav.querySelector(".nav-toggle");
    var icon = toggle && toggle.querySelector("i");

    var updateNav = function () {
      nav.classList.toggle("solid", !isHome || window.scrollY > 60);
    };
    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });

    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      document.body.style.overflow = open ? "hidden" : "";
      if (toggle) toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (icon) icon.className = open ? "fa fa-times" : "fa fa-bars";
    };
    if (toggle) toggle.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
    nav.querySelectorAll(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) setOpen(false);
    });
  }

  // ---------- Fade sections in as they scroll into view ----------
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px -60px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  // ---------- YouTube: thumbnail first, load the player on click ----------
  // YouTube refuses to play embeds on pages opened from your own computer (file://),
  // so there the link just opens the video on YouTube instead.
  document.querySelectorAll(".video-facade").forEach(function (link) {
    var id = link.getAttribute("data-yt");
    var thumb = link.querySelector("img");
    // Not every video has a high-res thumbnail; fall back to the standard one
    var fallback = function () { thumb.onerror = null; thumb.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"; };
    thumb.onerror = fallback;
    thumb.onload = function () { if (thumb.naturalWidth <= 120) fallback(); };
    if (thumb.complete && thumb.naturalWidth <= 120) fallback();

    link.addEventListener("click", function (e) {
      if (!/^https?:$/.test(location.protocol)) return; // local preview: open on YouTube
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

  // ---------- Merch: show a placeholder if a product image is missing ----------
  document.querySelectorAll(".merch-img img").forEach(function (img) {
    var fail = function () { img.parentNode.innerHTML = '<span class="missing">Image<br>coming soon</span>'; };
    if (img.complete && img.naturalWidth === 0) fail(); else img.addEventListener("error", fail);
  });

  // Fisher-Yates shuffle (returns a new array)
  function shuffled(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Draw a list of images into a grid. Each item is a link to the full image,
  // so it still works without JavaScript; with JS it opens the lightbox.
  // list: array of image paths. opts.caption(path) adds a caption under each image.
  function render(grid, list, opts) {
    opts = opts || {};
    grid.innerHTML = "";
    list.forEach(function (src) {
      var link = document.createElement("a");
      link.href = src;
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

  function emptyMessage(grid, text) {
    grid.outerHTML = '<p class="empty-msg">' + text + '</p>';
  }

  // Random gallery: <div id="gallery-grid" data-count="10">
  var galleryGrid = document.getElementById("gallery-grid");
  if (galleryGrid) {
    var count = parseInt(galleryGrid.getAttribute("data-count"), 10) || 10;
    var shuffleBtn = document.getElementById("shuffle-btn");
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
  var photoGrid = document.getElementById("photo-grid");
  if (photoGrid) {
    if (allPhotos.length) {
      render(photoGrid, allPhotos);
      var countEl = document.getElementById("photo-count");
      if (countEl) countEl.textContent = "(" + allPhotos.length + ")";
    } else {
      emptyMessage(photoGrid, "Photos coming soon.");
    }
  }

  // ---------- Gig posters: <div id="upcoming-grid"> and <div id="past-grid"> ----------
  // The date comes from the filename, e.g. Gig-2023-10-28.jpg or Gig_2022_02_25.png.
  // Posters dated today or later are "upcoming"; older ones are "past".
  var GIG_DIR = "Img/Gigs/";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // Accepts a full date (Gig-2023-10-28.jpg) or just year + month (Gig_2018_08_BOA.jpg).
  function gigParts(path) {
    var name = path.split("/").pop();
    var m = name.match(/(\d{4})[-_](\d{2})(?:[-_](\d{2}))?/);
    return m ? { y: +m[1], m: +m[2], d: m[3] ? +m[3] : 0 } : null;
  }
  function gigDate(path) {
    var p = gigParts(path);
    return p ? new Date(p.y, p.m - 1, p.d || 1) : null;
  }
  // Last day the gig counts as "upcoming" (end of the month if there's no day)
  function gigEnd(path) {
    var p = gigParts(path);
    return p ? (p.d ? new Date(p.y, p.m - 1, p.d) : new Date(p.y, p.m, 0)) : null;
  }
  function gigCaption(path) {
    var p = gigParts(path);
    if (!p) return "";
    return (p.d ? p.d + " " : "") + MONTHS[p.m - 1] + " " + p.y;
  }
  var upcomingGrid = document.getElementById("upcoming-grid");
  var pastGrid = document.getElementById("past-grid");
  var homeGigs = document.getElementById("home-gigs");
  var gigGrids = upcomingGrid || pastGrid || homeGigs;
  if (gigGrids) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var posters = (window.GIG_POSTERS || []).map(function (n) { return GIG_DIR + n; });
    var dated = posters.filter(gigDate);
    var upcoming = dated.filter(function (p) { return gigEnd(p) >= today; })
                        .sort(function (a, b) { return gigDate(a) - gigDate(b); });   // soonest first
    var past = posters.filter(function (p) { return upcoming.indexOf(p) === -1; })
                      .sort(function (a, b) { return (gigDate(b) || 0) - (gigDate(a) || 0); }); // newest first
    var gigOpts = {
      caption: gigCaption,
      alt: function (p) { return "Gig poster " + gigCaption(p); }
    };
    if (upcomingGrid) {
      if (upcoming.length) render(upcomingGrid, upcoming, gigOpts);
      else emptyMessage(upcomingGrid, "No shows announced right now. Follow us on " +
        '<a href="https://en-gb.facebook.com/alphaomegametal/" target="_blank" rel="noopener">Facebook</a> or ' +
        '<a href="https://instagram.com/alphaomegametal/" target="_blank" rel="noopener">Instagram</a> for the next one.');
    }
    // Home page: upcoming shows if there are any, otherwise the latest past shows
    if (homeGigs) {
      var n = parseInt(homeGigs.getAttribute("data-count"), 10) || 4;
      var title = document.getElementById("home-gigs-title");
      var showList = upcoming.length ? upcoming.slice(0, n) : past.slice(0, n);
      if (title) {
        var label = upcoming.length ? "Upcoming Shows" : "Recent Shows";
        title.textContent = label;
        title.setAttribute("data-ghost", "Gigs");
      }
      if (showList.length) render(homeGigs, showList, gigOpts);
      else emptyMessage(homeGigs, "Shows coming soon.");
    }
    // Past shows, grouped under a heading per year (newest year first).
    // The full-size viewer steps through all past posters, not just one year.
    if (pastGrid) {
      if (past.length) {
        pastGrid.innerHTML = "";
        var years = [];
        past.forEach(function (p) {
          var y = gigParts(p) ? String(gigParts(p).y) : "Other";
          if (years.indexOf(y) === -1) years.push(y);
        });
        years.forEach(function (y) {
          var h = document.createElement("h3");
          h.className = "gig-year";
          h.textContent = y;
          var grid = document.createElement("div");
          grid.className = "poster-grid";
          pastGrid.appendChild(h);
          pastGrid.appendChild(grid);
          var inYear = past.filter(function (p) { return (gigParts(p) ? String(gigParts(p).y) : "Other") === y; });
          render(grid, inYear, { caption: gigOpts.caption, alt: gigOpts.alt, lightboxList: past });
        });
      } else emptyMessage(pastGrid, "Gig history coming soon.");
    }
  }
  // ---------- Lightbox (created only on pages with photos) ----------
  if (!galleryGrid && !photoGrid && !gigGrids) return;

  var box = document.createElement("div");
  box.className = "lightbox";
  box.hidden = true;
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", "Photo viewer");
  box.innerHTML =
    '<button class="lb-btn lb-close" aria-label="Close">&times;</button>' +
    '<button class="lb-btn lb-prev" aria-label="Previous photo">&#10094;</button>' +
    '<img alt="">' +
    '<button class="lb-btn lb-next" aria-label="Next photo">&#10095;</button>' +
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
})();
