(() => {
  const ATTR = 'data-edge-web-backdrop';
  const ANIM_ATTR = 'data-edge-gradient-anim';
  const HOST_ATTR = 'data-edge-host';
  const LIGHT_SITE_ATTR = 'data-edge-light-site';
  const SURFACE_ATTR = 'data-edge-oled-surface';
  const FLOAT_ATTR = 'data-edge-float-surface';
  const PILL_ATTR = 'data-edge-infinity-pill';
  const NAV_LINK_ATTR = 'data-edge-nav-link';
  const CIRCLE_ATTR = 'data-edge-infinity-circle';
  const GEMINI_INPUT_ATTR = 'data-edge-gemini-input';
  const GEMINI_PILL_ATTR = 'data-edge-gemini-pill';
  const GEMINI_GLOW_ATTR = 'data-edge-gemini-glow';
  const GEMINI_PSEUDO_ATTR = 'data-edge-gemini-pseudo';
  const GMAIL_ICON_ATTR = 'data-edge-gmail-icon';
  const GMAIL_BODY_OLED_ATTR = 'data-edge-gmail-body-oled';
  const GMAIL_CTA_ATTR = 'data-edge-gmail-cta';
  const UNIV_INPUT_ATTR = 'data-edge-infinity-input';
  const UNIV_HOVER_ATTR = 'data-edge-infinity-hover';
  const NO_FX_ATTR = 'data-edge-no-fx';
  const SKIP_SQUARE_ATTR = 'data-edge-skip-square';
  const ROUND_TARGET_ATTR = 'data-edge-round-target';
  const ROUND_CIRCLE_ATTR = 'data-edge-round-circle';
  const YT_CHAT_CARD_ATTR = 'data-edge-yt-chat-card';
  const YT_CHAT_BTN_ATTR = 'data-edge-yt-chat-btn';

  const MEDIA_FX_SKIP =
    '.html5-video-player, ytmusic-item-thumbnail-overlay-renderer, ytmusic-play-button-renderer, ' +
    'ytmusic-player-bar, ytmusic-thumbnail-renderer, ytmusic-two-row-item-renderer .image-wrapper, ' +
    'ytmusic-two-row-item-renderer .menu, ytmusic-two-row-item-renderer .thumbnail-overlay, ' +
    'ytmusic-responsive-list-item-renderer .thumbnail-overlay, ' +
    'ytmusic-player-page #song-image, ytd-thumbnail, yt-thumbnail-view-model, #hover-overlays, ' +
    '.vjs-control-bar, .plyr__controls, ' +
    '[class*="thumbnail-overlay" i], [class*="cover-overlay" i], [class*="play-button" i], ' +
    '[class*="media-control" i], [class*="player-control" i]';

  const HOST = (location.hostname || '').toLowerCase();
  const PATH = (location.pathname || '').toLowerCase();
  const IS_GMAIL = HOST === 'mail.google.com';
  const IS_GEMINI = HOST === 'gemini.google.com';
  const IS_GOOGLE = /(^|\.)google\./i.test(HOST) && !IS_GMAIL && !IS_GEMINI;
  const IS_GOOGLE_WIDGET =
    /^ogs\.google\./i.test(HOST) ||
    /^accounts\.google\./i.test(HOST) ||
    (IS_GOOGLE && PATH.includes('/widget/'));
  const IS_YT_MUSIC = HOST === 'music.youtube.com';
  const IS_YOUTUBE = HOST === 'www.youtube.com' || HOST === 'm.youtube.com';

  const CACHE_KEY = '__edge_infinity_cache';
  let storedMode = 'default';
  let excludedHosts = [];
  let currentMode = 'default';
  let scanTimer = null;
  const trackedShadows = new Set();

  function ensureShadowOledStyle(sr) {
    if (!sr || sr.querySelector('style[data-edge-shadow-style="1"]')) return;
    const st = document.createElement('style');
    st.setAttribute('data-edge-shadow-style', '1');
    st.textContent =
      '[data-edge-gemini-glow="1"]{display:none!important;opacity:0!important;visibility:hidden!important;}' +
      '[data-edge-gemini-pseudo="1"]::before,[data-edge-gemini-pseudo="1"]::after{background:transparent!important;background-image:none!important;filter:none!important;box-shadow:none!important;opacity:0!important;}' +
      '[data-edge-oled-surface="1"]{background:#000000!important;background-color:#000000!important;background-image:none!important;box-shadow:none!important;}';
    sr.appendChild(st);
    trackedShadows.add(sr);
  }

  function tagHost() {
    const root = document.documentElement;
    if (!root) return;
    if (IS_GOOGLE_WIDGET) root.setAttribute(HOST_ATTR, 'google-widget');
    else if (IS_GMAIL) root.setAttribute(HOST_ATTR, 'gmail');
    else if (IS_GEMINI) root.setAttribute(HOST_ATTR, 'gemini');
    else if (IS_GOOGLE) root.setAttribute(HOST_ATTR, 'google');
    else if (IS_YT_MUSIC) root.setAttribute(HOST_ATTR, 'ytmusic');
    else if (IS_YOUTUBE) root.setAttribute(HOST_ATTR, 'youtube');
    else root.setAttribute(HOST_ATTR, 'universal');
  }

  function parseRgba(bg) {
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return null;
    const m = bg.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)/);
    if (!m) return null;
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      a: m[4] === undefined ? 1 : Number(m[4]),
    };
  }

  function isDarkNeutral(c, maxLum = 72) {
    if (!c || c.a < 0.92) return false;
    if (c.r === 0 && c.g === 0 && c.b === 0) return false;
    const hi = Math.max(c.r, c.g, c.b);
    const lo = Math.min(c.r, c.g, c.b);
    return hi <= maxLum && hi >= 8 && (hi - lo) <= 28;
  }

  function isLightNeutral(c) {
    if (!c || c.a < 0.92) return false;
    const hi = Math.max(c.r, c.g, c.b);
    const lo = Math.min(c.r, c.g, c.b);
    return lo >= 205 && (hi - lo) <= 26;
  }

  function isRoundedRadius(cs, rect) {
    if (!cs || !rect) return false;
    const raw = cs.borderTopLeftRadius || '';
    if (raw.includes('%')) {
      const pct = parseFloat(raw) || 0;
      return pct >= 20;
    }
    const px = parseFloat(raw) || 0;
    return px >= 10 || (rect.height > 0 && px >= rect.height * 0.28);
  }

  function inspectInteractiveEl(el) {
    if (!el || el.nodeType !== 1) return;
    if (currentMode !== 'oled' && currentMode !== 'acrylic') return;

    // Gmail header/side-rail icons are handled by the dedicated floating ring (see showGmailRing); tagging them here
    // would add a second, deformed ring from the generic round-button rules.
    if (IS_GMAIL && el.closest && el.closest('header, .bAw, [role="banner"]')) return;

    // 0. Never touch elements already governed by dedicated, pixel-exact CSS rules (prevents regressions)
    if (el.closest && el.closest('ytd-masthead, ytmusic-nav-bar, #voice-search-button, ytd-notification-topbar-button-renderer, button#avatar-btn, segmented-like-dislike-button-view-model, [data-edge-yt-chat-btn="1"]')) {
      return;
    }

    // 1. Keep album/playlist cover overlays & media player controls 100% original (zero effects)
    if (el.closest && el.closest(MEDIA_FX_SKIP)) {
      el.setAttribute(NO_FX_ATTR, '1');
      return;
    }

    // 2. Square outer button/wrapper containing a rounded/circular inner element -> skip square, animate ONLY round
    const rect = el.getBoundingClientRect();
    if (rect.width < 16 || rect.height < 16 || rect.width > 420 || rect.height > 120) return;
    const cs = getComputedStyle(el);

    if (!isRoundedRadius(cs, rect)) {
      // 2a. Pattern A (e.g. WhatsApp mic): square outer wrapper containing a rounded inner element
      const kids = el.querySelectorAll('button, [role="button"], div, span, a');
      for (let i = 0; i < kids.length && i < 24; i++) {
        const k = kids[i];
        const kr = k.getBoundingClientRect();
        if (kr.width < 16 || kr.height < 16) continue;
        if (kr.width < rect.width * 0.42 || kr.height < rect.height * 0.42) continue;
        const kcs = getComputedStyle(k);
        if (isRoundedRadius(kcs, kr)) {
          el.setAttribute(SKIP_SQUARE_ATTR, '1');
          k.setAttribute(ROUND_TARGET_ATTR, '1');
          return;
        }
      }

      // 2b. Pattern B (e.g. YouTube Music Bookmark/3-dots, YouTube Live Chat $/Heart, yt-icon-button):
      //     square inner <button> sitting inside a rounded/circular outer button container
      let p = el.parentElement;
      for (let depth = 0; depth < 4 && p && p !== document.body; depth++, p = p.parentElement) {
        const pr = p.getBoundingClientRect();
        if (pr.width < 26 || pr.height < 26 || pr.width > 88 || pr.height > 88) continue;
        const pcs = getComputedStyle(p);
        const pTag = p.tagName;
        const isCircularHost =
          pTag === 'YT-ICON-BUTTON' ||
          pTag === 'TP-YT-PAPER-ICON-BUTTON' ||
          pTag === 'YTMUSIC-TOGGLE-BUTTON-RENDERER' ||
          pTag === 'YT-LIVE-CHAT-ICON-TOGGLE-BUTTON-RENDERER' ||
          isRoundedRadius(pcs, pr);
        if (isCircularHost && Math.abs(pr.width - pr.height) <= 12) {
          el.setAttribute(SKIP_SQUARE_ATTR, '1');
          p.setAttribute(ROUND_TARGET_ATTR, '1');
          p.setAttribute(ROUND_CIRCLE_ATTR, '1');
          return;
        }
      }

      // 2c. Standalone small icon-only square button (e.g. 24..48px icon button with no text) -> make circle!
      if (rect.width <= 48 && rect.height <= 48 && Math.abs(rect.width - rect.height) <= 8 && (el.textContent || '').trim().length === 0 && el.querySelector('svg, yt-icon, tp-yt-iron-icon, img')) {
        el.setAttribute(ROUND_CIRCLE_ATTR, '1');
      }
    } else {
      // If el itself is rounded, ensure no tight square outer button/[role="button"] wrapper draws a square around it
      let p = el.parentElement;
      for (let depth = 0; depth < 3 && p && p !== document.body; depth++, p = p.parentElement) {
        if (p.tagName === 'BUTTON' || p.getAttribute('role') === 'button') {
          const pr = p.getBoundingClientRect();
          if (pr.width <= rect.width * 1.9 && pr.height <= rect.height * 1.9 && !isRoundedRadius(getComputedStyle(p), pr)) {
            p.setAttribute(SKIP_SQUARE_ATTR, '1');
            el.setAttribute(ROUND_TARGET_ATTR, '1');
          }
        }
      }
    }
  }

  function detectLightSite() {
    const root = document.documentElement;
    if (!root || !document.body) return false;
    if (IS_YOUTUBE || IS_YT_MUSIC || IS_GOOGLE || IS_GOOGLE_WIDGET || IS_GMAIL || IS_GEMINI) {
      root.removeAttribute(LIGHT_SITE_ATTR);
      return false;
    }
    const bodyText = parseRgba(getComputedStyle(document.body).color);
    if (bodyText && bodyText.r < 95 && bodyText.g < 95 && bodyText.b < 95) {
      root.setAttribute(LIGHT_SITE_ATTR, '1');
      return true;
    }
    root.removeAttribute(LIGHT_SITE_ATTR);
    return false;
  }

  function scanElements(rootNode, isLightSite) {
    if (!rootNode || !rootNode.querySelectorAll) return;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;

    // 1. Google Apps 9-dots popup & Account widget iframes (ogs.google.com)
    if (IS_GOOGLE_WIDGET) {
      const nodes = rootNode.querySelectorAll('body, c-wiz, div, ul, section, nav, main, header, button, a');
      for (let i = 0; i < nodes.length && i < 600; i++) {
        const el = nodes[i];
        if (el.shadowRoot) scanElements(el.shadowRoot, false);
        const tag = el.tagName.toUpperCase();
        const cs = getComputedStyle(el);

        if ((tag === 'BUTTON' || el.getAttribute('role') === 'button') && !el.hasAttribute(PILL_ATTR)) {
          const rect = el.getBoundingClientRect();
          const br = parseFloat(cs.borderTopLeftRadius) || 0;
          if (rect.width >= 30 && rect.width <= 120 && rect.height >= 26 && rect.height <= 56 && br >= 12) {
            el.setAttribute(PILL_ATTR, '1');
            continue;
          }
        }

        if (!el.hasAttribute(SURFACE_ATTR) && tag !== 'BUTTON' && tag !== 'A') {
          if (isDarkNeutral(parseRgba(cs.backgroundColor), 108)) {
            el.setAttribute(SURFACE_ATTR, '1');
          }
        }
      }
      return;
    }

    // 2. Google top-right links ("Gmail", "Imagens") & 9-dots button
    if (IS_GOOGLE) {
      rootNode.querySelectorAll('a[href*="mail.google.com"], a[href*="imghp"], a[data-pid="23"], a[data-pid="2"]').forEach((a) => {
        const rect = a.getBoundingClientRect();
        if (rect.top >= 0 && rect.top <= 90 && rect.width >= 24 && rect.width <= 140) {
          a.setAttribute(NAV_LINK_ATTR, '1');
        }
      });
      rootNode.querySelectorAll('a.gb_B, a[aria-label*="Google Apps"], a[aria-label*="Apps do Google"]').forEach((btn) => {
        btn.setAttribute(CIRCLE_ATTR, '1');
      });
    }

    // 3. Dedicated smart DOM scanner for Gemini (resilient to 2026 UI class renames & ambient blue glow)
    if (IS_GEMINI) {
      // 3a. Locate the outer rounded oval around the prompt input ("Peça ao Gemini")
      const textboxes = rootNode.querySelectorAll('textarea, [contenteditable="true"], [role="textbox"]');
      textboxes.forEach((tb) => {
        let cur = tb.parentElement;
        let best = null;
        for (let depth = 0; depth < 6 && cur && cur !== document.body; depth++, cur = cur.parentElement) {
          const r = cur.getBoundingClientRect();
          const cs = getComputedStyle(cur);
          const br = parseFloat(cs.borderTopLeftRadius) || 0;
          if (r.width >= 260 && r.height >= 40 && r.height <= 260 && br >= 16) {
            best = cur;
          }
        }
        if (best) best.setAttribute(GEMINI_INPUT_ATTR, '1');
      });

      // 3b. Scan ALL Gemini nodes (including custom Angular tags, svg, img, video, canvas, shadow DOM)
      const gNodes = rootNode.querySelectorAll('*');
      for (let i = 0; i < gNodes.length && i < 4500; i++) {
        const el = gNodes[i];
        if (el.shadowRoot) {
          if (currentMode === 'oled') ensureShadowOledStyle(el.shadowRoot);
          scanElements(el.shadowRoot, false);
        }
        const tag = el.tagName.toUpperCase();
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'META' || tag === 'HEAD' || tag === 'HTML' || tag === 'BR' || tag === 'PATH' || tag === 'G' || tag === 'DEFS' || tag === 'STOP') continue;
        if (el.hasAttribute(GEMINI_INPUT_ATTR)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 18 || rect.height < 18) continue;
        const cs = getComputedStyle(el);
        const role = el.getAttribute('role') || '';
      if (tag === 'BUTTON' || role === 'button') {
        inspectInteractiveEl(el);
      }

        // Buttons & pill links inside main/header ("Chat", "Tarefas", "Baixar app") — skip prompt box & sidebar
        if ((tag === 'BUTTON' || tag === 'A' || role === 'button' || role === 'tab') && !el.closest(`[${GEMINI_INPUT_ATTR}]`) && !el.closest('bard-sidenav, nav, aside, message-content, model-response')) {
          const br = parseFloat(cs.borderTopLeftRadius) || 0;
          const bgC = parseRgba(cs.backgroundColor);
          const isStyledLink = tag !== 'A' || (br >= 12 && bgC && bgC.a >= 0.4);
          const isPillBtn = isStyledLink && rect.width >= 44 && rect.width <= 220 && rect.height >= 26 && rect.height <= 52 && (br >= 12 || role === 'tab');
          if (isPillBtn) {
            el.setAttribute(GEMINI_PILL_ATTR, '1');
            continue;
          }
        }

        // Skip user/model chat message media so generated images or code previews stay intact
        const inMessage = !!el.closest('message-content, model-response, user-query, .response-content, .code-block');

        // Kill ANY large decorative ambient blue glow layer: <canvas>, <svg>, <img>, <video>, blurred/gradient orbs
        if (!inMessage && rect.width >= 150 && rect.height >= 100) {
          const bgImg = cs.backgroundImage || 'none';
          const flt = cs.filter || 'none';
          const bgC = parseRgba(cs.backgroundColor);
          const parentPos = el.parentElement ? getComputedStyle(el.parentElement).position : '';
          const isPositionedBg = cs.position === 'fixed' || cs.position === 'absolute' || parentPos === 'fixed' || parentPos === 'absolute' || cs.pointerEvents === 'none';

          if (tag === 'CANVAS' && (isPositionedBg || (rect.width >= vw * 0.3 && rect.height >= vh * 0.25))) {
            el.setAttribute(GEMINI_GLOW_ATTR, '1');
            continue;
          }
          if (tag === 'SVG' && rect.width >= 220 && rect.height >= 140 && (el.querySelector('radialGradient, linearGradient, feGaussianBlur') || isPositionedBg)) {
            el.setAttribute(GEMINI_GLOW_ATTR, '1');
            continue;
          }
          if ((tag === 'IMG' || tag === 'VIDEO') && rect.width >= 260 && rect.height >= 160 && isPositionedBg) {
            el.setAttribute(GEMINI_GLOW_ATTR, '1');
            continue;
          }

          const isLeafDecor = !el.querySelector('textarea, input, [role="textbox"], button, a, img, video') && (el.textContent || '').trim().length === 0;
          if (isLeafDecor && tag !== 'BUTTON' && tag !== 'A' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
            const hasBlueTint = bgC && bgC.a >= 0.03 && (bgC.b > bgC.r + 6 || Math.max(bgC.r, bgC.g, bgC.b) >= 6);
            const hasShadowGlow = cs.boxShadow && cs.boxShadow !== 'none' && rect.width >= 180;
            if (bgImg !== 'none' || flt.includes('blur') || hasShadowGlow || (isPositionedBg && hasBlueTint)) {
              el.setAttribute(GEMINI_GLOW_ATTR, '1');
              continue;
            }
          }
        }

        // Strip gradient / blur / blue-glow ::before & ::after pseudo-elements on ANY Gemini container
        if (!inMessage && tag !== 'BUTTON' && tag !== 'A' && tag !== 'SVG' && tag !== 'IMG' && tag !== 'CANVAS' && !el.closest(`[${GEMINI_INPUT_ATTR}]`) && !el.closest(`[${GEMINI_PILL_ATTR}]`)) {
          const beforeCs = getComputedStyle(el, '::before');
          const afterCs = getComputedStyle(el, '::after');
          const hasPseudoGlow =
            (beforeCs.content !== 'none' && (beforeCs.backgroundImage !== 'none' || (beforeCs.filter || '').includes('blur') || !!parseRgba(beforeCs.backgroundColor))) ||
            (afterCs.content !== 'none' && (afterCs.backgroundImage !== 'none' || (afterCs.filter || '').includes('blur') || !!parseRgba(afterCs.backgroundColor)));
          if (hasPseudoGlow && rect.width >= 120 && rect.height >= 60) {
            el.setAttribute(GEMINI_PSEUDO_ATTR, '1');
          }

          // Force dark-grey, dark-blue, radial-gradient, or url() backdrop containers to pure OLED #000000
          const bgImg = cs.backgroundImage || 'none';
          const c = parseRgba(cs.backgroundColor);
          const isDarkOrBlueBg = c && c.a >= 0.08 && Math.max(c.r, c.g, c.b) >= 4 && ((c.r <= 96 && c.g <= 104 && c.b <= 170) || (c.b > c.r + 12 && c.r <= 110));
          const hasBgDecor = bgImg !== 'none' && rect.width >= 140 && rect.height >= 60;
          if (isDarkOrBlueBg || hasBgDecor) {
            el.setAttribute(SURFACE_ATTR, '1');
          }
        }
      }
      return;
    }

    // 3.5. Dedicated right-side header & companion icon detector for Gmail (?, Settings, Gemini, 9-dots, side rail)
    if (IS_GMAIL) {
      // Icon-centric detection: tag ONLY the square wrapper whose center matches the icon center (ring always centered on ?, gear, Gemini, 9-dots)
      if (rootNode === document) {
        document.querySelectorAll(`[${GMAIL_ICON_ATTR}]`).forEach((el) => el.removeAttribute(GMAIL_ICON_ATTR));
      }
      const icons = rootNode.querySelectorAll('header svg, header img, .bAw svg, .bAw img');
      for (let i = 0; i < icons.length && i < 160; i++) {
        const ic = icons[i];
        if (ic.closest('form[role="search"], form#aso_search_form_anchor')) continue;
        if (ic.tagName === 'IMG' && /googleusercontent|logo/i.test(ic.getAttribute('src') || '')) continue;
        const ir = ic.getBoundingClientRect();
        if (ir.width < 12 || ir.width > 36 || ir.height < 12 || ir.height > 36) continue;
        const icx = ir.left + ir.width / 2;
        const icy = ir.top + ir.height / 2;
        let cur = ic.parentElement;
        let best = null;
        let smallest = null;
        for (let d = 0; d < 6 && cur && cur !== document.body; d++, cur = cur.parentElement) {
          const r = cur.getBoundingClientRect();
          if (r.width > 56 || r.height > 56) break;
          const centered = Math.abs(r.left + r.width / 2 - icx) <= 3 && Math.abs(r.top + r.height / 2 - icy) <= 3;
          if (r.width >= 30 && r.height >= 30 && Math.abs(r.width - r.height) <= 6 && centered) {
            if (!smallest) smallest = cur;
            if (r.width <= 48 && r.height <= 48) best = cur;
          }
        }
        if (!best) best = smallest;
        if (best && !best.closest(`[${GMAIL_ICON_ATTR}]`)) {
          best.querySelectorAll(`[${GMAIL_ICON_ATTR}]`).forEach((n) => n.removeAttribute(GMAIL_ICON_ATTR));
          best.setAttribute(GMAIL_ICON_ATTR, '1');
        }
      }

      // In OLED mode, convert neutral light/grey HTML email surfaces inside .a3s to Pure OLED #000000 while preserving colored CTA buttons
      if (currentMode === 'oled') {
        const mailNodes = rootNode.querySelectorAll('.a3s table, .a3s tbody, .a3s tr, .a3s td, .a3s th, .a3s div, .a3s section, .a3s article, .a3s a');
        for (let i = 0; i < mailNodes.length && i < 1200; i++) {
          const el = mailNodes[i];
          const cs = getComputedStyle(el);
          const bg = parseRgba(cs.backgroundColor);
          if (el.tagName === 'A') {
            if (bg && bg.a >= 0.45 && !isLightNeutral(bg) && !(bg.r === 0 && bg.g === 0 && bg.b === 0)) {
              el.setAttribute(GMAIL_CTA_ATTR, '1');
            }
            continue;
          }
          if (bg && bg.a >= 0.35 && (isLightNeutral(bg) || isDarkNeutral(bg, 105))) {
            el.setAttribute(GMAIL_BODY_OLED_ATTR, '1');
          }
        }
      }
      return;
    }

    // 4. On YouTube & YouTube Music, tag cover/player buttons as no-fx and detect collapsed Live Chat teaser card.
    if (IS_YOUTUBE || IS_YT_MUSIC) {
      rootNode.querySelectorAll('ytmusic-item-thumbnail-overlay-renderer button, ytmusic-item-thumbnail-overlay-renderer [role="button"], ytmusic-play-button-renderer, ytmusic-play-button-renderer button, ytmusic-player-bar button, ytmusic-player-bar [role="button"], .html5-video-player button, .html5-video-player [role="button"]').forEach((b) => {
        b.setAttribute(NO_FX_ATTR, '1');
      });

      if (IS_YOUTUBE) {
        rootNode.querySelectorAll('ytd-watch-flexy button, #secondary button, #below button').forEach((btn) => {
          const txt = (btn.textContent || btn.getAttribute('aria-label') || '').trim().toLowerCase();
          if (txt === 'abrir painel' || txt === 'open panel' || txt === 'mostrar chat' || txt === 'show chat' || txt === 'mostrar replay do chat' || txt === 'show chat replay') {
            btn.setAttribute(YT_CHAT_BTN_ATTR, '1');
            let card = btn.parentElement;
            for (let depth = 0; depth < 8 && card && card !== document.body; depth++, card = card.parentElement) {
              const r = card.getBoundingClientRect();
              const cs = getComputedStyle(card);
              const br = parseFloat(cs.borderTopLeftRadius) || 0;
              if (r.width >= 260 && r.height >= 54 && r.height <= 220 && (br >= 8 || card.tagName === 'YTD-LIVE-CHAT-FRAME')) {
                card.setAttribute(YT_CHAT_CARD_ATTR, '1');
                break;
              }
            }
          }
        });
      }
      return;
    }

    // 5. Universal surface, search input & menu/button scanner across Google and ALL other websites
    const MEDIA_SKIP =
      'picture, figure, .html5-video-player, [class*="thumbnail" i], [class*="overlay" i], ' +
      '[class*="poster" i], [class*="artwork" i], [class*="cover" i], [class*="player" i]';
    const sel =
      'div, nav, aside, section, article, main, header, footer, ul, li, form, dialog, ' +
      'table, thead, tbody, tr, td, th, ' +
      '[role="dialog"], [role="menu"], [role="listbox"], [role="navigation"], [role="complementary"], ' +
      'button, a, input[type="submit"], input[type="text"], input[type="search"]';
    const nodes = rootNode.querySelectorAll(sel);

    for (let i = 0; i < nodes.length && i < 1800; i++) {
      const el = nodes[i];
      if (el.shadowRoot) scanElements(el.shadowRoot, isLightSite);

      const tag = el.tagName.toUpperCase();
      if (tag === 'VIDEO' || tag === 'IMG' || tag === 'SVG' || tag === 'CANVAS') continue;

      const rect = el.getBoundingClientRect();
      if (rect.width < 18 || rect.height < 16) continue;

      const role = el.getAttribute('role') || '';
      if (tag === 'BUTTON' || role === 'button') {
        inspectInteractiveEl(el);
      }
      const isFloating =
        tag === 'DIALOG' ||
        role === 'dialog' ||
        role === 'menu' ||
        role === 'listbox' ||
        el.classList.contains('aajZCb') ||
        el.classList.contains('UUbT9') ||
        el.classList.contains('OBMEnb');

      // Universal top-header search inputs ONLY (never page filter forms / tables like Pesquisa / Tags)
      if (!IS_GOOGLE && tag === 'INPUT' && (el.type === 'text' || el.type === 'search') && !el.hasAttribute(UNIV_INPUT_ATTR)) {
        const inPageForm = !!el.closest('table, .filter_torrents, .search_form, main form, article form');
        const inHeaderSearch = !inPageForm && !!el.closest('form[role="search"], #searchbars, header, nav');
        if (inHeaderSearch && rect.width >= 60 && rect.width <= 520 && rect.height >= 20 && rect.height <= 54) {
          el.setAttribute(UNIV_INPUT_ATTR, '1');
        }
        continue;
      }

      // Universal menu links & button-styled <a> links (e.g., BJ-Share #menu a, << Anterior / Próximo >>)
      if (!IS_GOOGLE && tag === 'A' && !el.hasAttribute(UNIV_HOVER_ATTR)) {
        const inMenu = !!el.closest('#menu, #userinfo, .menu, [id*="menu" i], [class*="menu" i], nav, header');
        const csA = getComputedStyle(el);
        const hasBgBtn = isDarkNeutral(parseRgba(csA.backgroundColor), 84) && rect.height >= 20 && rect.height <= 50 && rect.width >= 36 && rect.width <= 260;
        if ((inMenu && rect.width >= 24 && rect.width <= 260 && rect.height >= 18 && rect.height <= 52) || hasBgBtn) {
          el.setAttribute(UNIV_HOVER_ATTR, '1');
        }
      }

      if (!el.hasAttribute(SURFACE_ATTR) && !el.hasAttribute(FLOAT_ATTR) && tag !== 'BUTTON' && tag !== 'A' && tag !== 'INPUT') {
        if (!isFloating && el.closest && el.closest(MEDIA_SKIP)) continue;

        const isContainer =
          isFloating ||
          (rect.width >= 32 && rect.height >= 18) ||
          (rect.left <= 24 && rect.width <= 260 && rect.height >= vh * 0.35) ||
          (rect.width >= vw * 0.5 && rect.bottom >= vh - 20 && rect.height <= 220);

        if (isContainer) {
          const cs = getComputedStyle(el);
          // Never paint over absolute overlays (often cover art/video scrims) unless floating menu/dialog
          if (!isFloating && cs.position === 'absolute') continue;
          // Skip elements with url() background images (photos, banners); allow solid colors & CSS gradients
          const hasUrlBg = cs.backgroundImage && cs.backgroundImage.includes('url(');
          if (!hasUrlBg || isFloating) {
            const c = parseRgba(cs.backgroundColor);
            const hi = c ? Math.max(c.r, c.g, c.b) : 0;
            const lo = c ? Math.min(c.r, c.g, c.b) : 0;
            const matchDark =
              (c && c.a >= 0.35 && hi <= 92 && hi >= 8 && (hi - lo) <= 28) ||
              (!isLightSite && c && c.a >= 0.04 && c.a <= 0.25 && lo >= 180 && (hi - lo) <= 24) ||
              (!isLightSite && cs.backgroundImage && cs.backgroundImage.includes('gradient') && rect.height <= 96);
            const matchLight = isLightSite && isLightNeutral(c);
            if (matchDark || matchLight || (IS_GOOGLE && isFloating)) {
              if (isFloating) {
                el.setAttribute(FLOAT_ATTR, '1');
              } else {
                el.setAttribute(SURFACE_ATTR, '1');
              }
            }
          }
        }
      }

      // Google homepage action pills below the search bar
      if (IS_GOOGLE && !el.hasAttribute(PILL_ATTR) && !el.hasAttribute(NAV_LINK_ATTR)) {
        const isClickable = tag === 'BUTTON' || tag === 'INPUT' || role === 'button' || tag === 'A';
        if (isClickable && rect.height >= 28 && rect.height <= 54 && rect.width >= 60 && rect.width <= 320 && rect.top >= 120) {
          const cs = getComputedStyle(el);
          const br = parseFloat(cs.borderTopLeftRadius) || 0;
          if (br >= 12 && isDarkNeutral(parseRgba(cs.backgroundColor), 84)) {
            el.setAttribute(PILL_ATTR, '1');
          }
        }
      }
    }
  }

  function clearTags() {
    const root = document.documentElement;
    if (root) root.removeAttribute(LIGHT_SITE_ATTR);
    document.querySelectorAll(`[${SURFACE_ATTR}]`).forEach((el) => el.removeAttribute(SURFACE_ATTR));
    document.querySelectorAll(`[${FLOAT_ATTR}]`).forEach((el) => el.removeAttribute(FLOAT_ATTR));
    document.querySelectorAll(`[${PILL_ATTR}]`).forEach((el) => el.removeAttribute(PILL_ATTR));
    document.querySelectorAll(`[${NAV_LINK_ATTR}]`).forEach((el) => el.removeAttribute(NAV_LINK_ATTR));
    document.querySelectorAll(`[${CIRCLE_ATTR}]`).forEach((el) => el.removeAttribute(CIRCLE_ATTR));
    document.querySelectorAll(`[${GEMINI_INPUT_ATTR}]`).forEach((el) => el.removeAttribute(GEMINI_INPUT_ATTR));
    document.querySelectorAll(`[${GEMINI_PILL_ATTR}]`).forEach((el) => el.removeAttribute(GEMINI_PILL_ATTR));
    document.querySelectorAll(`[${GEMINI_GLOW_ATTR}]`).forEach((el) => el.removeAttribute(GEMINI_GLOW_ATTR));
    document.querySelectorAll(`[${GEMINI_PSEUDO_ATTR}]`).forEach((el) => el.removeAttribute(GEMINI_PSEUDO_ATTR));
    document.querySelectorAll(`[${GMAIL_ICON_ATTR}]`).forEach((el) => el.removeAttribute(GMAIL_ICON_ATTR));
    document.querySelectorAll(`[${GMAIL_BODY_OLED_ATTR}]`).forEach((el) => el.removeAttribute(GMAIL_BODY_OLED_ATTR));
    document.querySelectorAll(`[${GMAIL_CTA_ATTR}]`).forEach((el) => el.removeAttribute(GMAIL_CTA_ATTR));
    document.querySelectorAll(`[${UNIV_INPUT_ATTR}]`).forEach((el) => el.removeAttribute(UNIV_INPUT_ATTR));
    document.querySelectorAll(`[${UNIV_HOVER_ATTR}]`).forEach((el) => el.removeAttribute(UNIV_HOVER_ATTR));
    document.querySelectorAll(`[${NO_FX_ATTR}]`).forEach((el) => el.removeAttribute(NO_FX_ATTR));
    document.querySelectorAll(`[${SKIP_SQUARE_ATTR}]`).forEach((el) => el.removeAttribute(SKIP_SQUARE_ATTR));
    document.querySelectorAll(`[${ROUND_TARGET_ATTR}]`).forEach((el) => el.removeAttribute(ROUND_TARGET_ATTR));
    document.querySelectorAll(`[${ROUND_CIRCLE_ATTR}]`).forEach((el) => el.removeAttribute(ROUND_CIRCLE_ATTR));
    document.querySelectorAll(`[${YT_CHAT_CARD_ATTR}]`).forEach((el) => el.removeAttribute(YT_CHAT_CARD_ATTR));
    document.querySelectorAll(`[${YT_CHAT_BTN_ATTR}]`).forEach((el) => el.removeAttribute(YT_CHAT_BTN_ATTR));
    trackedShadows.forEach((sr) => {
      sr.querySelectorAll('style[data-edge-shadow-style="1"]').forEach((s) => s.remove());
      sr.querySelectorAll(`[${SURFACE_ATTR}],[${GEMINI_GLOW_ATTR}],[${GEMINI_PSEUDO_ATTR}]`).forEach((el) => {
        el.removeAttribute(SURFACE_ATTR);
        el.removeAttribute(GEMINI_GLOW_ATTR);
        el.removeAttribute(GEMINI_PSEUDO_ATTR);
      });
    });
    trackedShadows.clear();
  }

  // ---- Gmail header icon ring: floating overlay centered on the hovered icon ----
  let ringEl = null;
  function hideGmailRing() {
    if (ringEl) ringEl.style.display = 'none';
  }
  function showGmailRing(icon) {
    const r = icon.getBoundingClientRect();
    const size = Math.max(36, Math.round(Math.max(r.width, r.height) + 16));
    if (!ringEl || !ringEl.isConnected) {
      ringEl = document.createElement('div');
      ringEl.setAttribute('data-edge-gmail-ring', '1');
      (document.documentElement || document.body).appendChild(ringEl);
    }
    ringEl.style.width = size + 'px';
    ringEl.style.height = size + 'px';
    ringEl.style.left = Math.round(r.left + r.width / 2 - size / 2) + 'px';
    ringEl.style.top = Math.round(r.top + r.height / 2 - size / 2) + 'px';
    ringEl.style.display = 'block';
  }
  function gmailHeaderIcon(target) {
    try {
      if (!target || !target.closest || !target.closest('header, .bAw')) return null;
      if (target.closest('form[role="search"], form#aso_search_form_anchor, .T-I, .z0, [gh="cm"]')) return null;
      const hit = target.closest('a, button, [role="button"], [role="link"]') || target;
      let icon = target.matches && target.matches('svg, img') ? target : null;
      if (!icon && target.closest('svg')) icon = target.closest('svg');
      if (!icon && hit.querySelector) icon = hit.querySelector('svg, img');
      if (!icon) return null;
      if (icon.tagName.toLowerCase() === 'img' && /googleusercontent|logo/i.test(icon.getAttribute('src') || '')) return null;
      const ir = icon.getBoundingClientRect();
      if (ir.width < 12 || ir.width > 36 || ir.height < 12 || ir.height > 36) return null;
      return icon;
    } catch (e) {
      return null;
    }
  }

  function runScan() {
    tagHost();
    if (currentMode !== 'oled' && currentMode !== 'acrylic') {
      clearTags();
      return;
    }
    const isLightSite = detectLightSite();
    scanElements(document, isLightSite);
  }

  function scheduleScan(delay = 120) {
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(runScan, delay);
  }

  function applyMode(mode) {
    currentMode = mode || 'default';
    const root = document.documentElement;
    if (!root) return;
    tagHost();
    if (currentMode === 'oled' || currentMode === 'acrylic') {
      root.setAttribute(ATTR, currentMode);
      scheduleScan(50);
      setTimeout(runScan, 500);
      setTimeout(runScan, 1500);
    } else {
      root.removeAttribute(ATTR);
      hideGmailRing();
      clearTags();
    }
  }

  function applyAnim(enabled) {
    const root = document.documentElement;
    if (!root) return;
    root.setAttribute(ANIM_ATTR, enabled !== false ? 'on' : 'off');
  }

  tagHost();

  function isExcluded() {
    return excludedHosts.indexOf(HOST) !== -1;
  }

  function effectiveMode() {
    return isExcluded() ? 'default' : storedMode;
  }

  // Cache the last state in the page's localStorage so the theme can be applied
  // synchronously at document_start (avoids a white flash while chrome.storage loads).
  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const c = JSON.parse(raw);
      return c && typeof c === 'object' ? c : null;
    } catch (e) {
      return null;
    }
  }

  function writeCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ mode: effectiveMode(), anim: currentAnim }));
    } catch (e) {}
  }

  let currentAnim = true;

  function applyState(res) {
    if (res.mode !== undefined) storedMode = res.mode;
    if (Array.isArray(res.excluded)) excludedHosts = res.excluded;
    if (res.anim !== undefined) currentAnim = res.anim !== false;
    applyMode(effectiveMode());
    applyAnim(currentAnim);
    writeCache();
  }

  // After the extension is updated/reloaded, old content scripts lose their context.
  function extensionAlive() {
    try {
      return !!(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
    } catch (e) {
      return false;
    }
  }

  const cached = readCache();
  if (cached) {
    if (cached.mode === 'oled' || cached.mode === 'acrylic') {
      storedMode = cached.mode;
      currentAnim = cached.anim !== false;
      applyMode(storedMode);
      applyAnim(currentAnim);
    }
  }

  try {
    if (extensionAlive() && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get({ mode: 'default', anim: true, excluded: [] }, (res) => {
        if (!extensionAlive() || chrome.runtime.lastError) return;
        applyState(res);
      });

      chrome.storage.onChanged.addListener((changes, area) => {
        try {
          if (!extensionAlive() || area !== 'local') return;
          const patch = {};
          if (changes.mode) patch.mode = changes.mode.newValue;
          if (changes.anim) patch.anim = changes.anim.newValue;
          if (changes.excluded) patch.excluded = changes.excluded.newValue || [];
          applyState(patch);
        } catch (e) {}
      });
    }
  } catch (e) {
    // Extension context invalidated (extension was updated/reloaded): stay inert.
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => scheduleScan(80), { once: true });
  } else {
    scheduleScan(80);
  }

  if (IS_GMAIL) {
    window.addEventListener('resize', hideGmailRing);
    window.addEventListener('blur', hideGmailRing);
    document.addEventListener('pointerleave', hideGmailRing, true);
    document.documentElement.addEventListener('mouseleave', hideGmailRing);
  }

  const observer = new MutationObserver(() => {
    if (currentMode === 'oled' || currentMode === 'acrylic') {
      scheduleScan(160);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Instant hover classification: catches dynamic square-around-round buttons (e.g. WhatsApp mic) & cover/player controls
  document.addEventListener(
    'pointerover',
    (e) => {
      if (currentMode !== 'oled' && currentMode !== 'acrylic') return;
      const target = e.target;
      if (!target || target.nodeType !== 1) return;
      if (IS_GMAIL) {
        const gIcon = gmailHeaderIcon(target);
        if (gIcon) showGmailRing(gIcon);
        else hideGmailRing();
      }
      const btn = target.closest('button, [role="button"], a[role="button"], yt-icon-button, tp-yt-paper-icon-button');
      if (btn) inspectInteractiveEl(btn);
      if (target !== btn && target.parentElement && (target.parentElement.tagName === 'BUTTON' || target.parentElement.getAttribute('role') === 'button')) {
        inspectInteractiveEl(target);
      }
    },
    true
  );
})();
