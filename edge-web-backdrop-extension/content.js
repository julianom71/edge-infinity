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

  let currentMode = 'default';
  let scanTimer = null;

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
        const tag = el.tagName;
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

    // 3. Skip generic surface scanner on YouTube, YouTube Music, Gmail & Gemini (fully styled via dedicated CSS).
    if (IS_YOUTUBE || IS_YT_MUSIC || IS_GMAIL || IS_GEMINI) return;

    // 4. Universal surface & interactive pill scanner across Google and ALL other websites
    const MEDIA_SKIP =
      'picture, figure, .html5-video-player, [class*="thumbnail" i], [class*="overlay" i], ' +
      '[class*="poster" i], [class*="artwork" i], [class*="cover" i], [class*="player" i]';
    const sel =
      'div, nav, aside, section, article, main, header, footer, ul, form, dialog, ' +
      '[role="dialog"], [role="menu"], [role="listbox"], [role="navigation"], [role="complementary"], ' +
      'button, a, input[type="submit"]';
    const nodes = rootNode.querySelectorAll(sel);

    for (let i = 0; i < nodes.length && i < 1200; i++) {
      const el = nodes[i];
      if (el.shadowRoot) scanElements(el.shadowRoot, isLightSite);

      const tag = el.tagName;
      if (tag === 'VIDEO' || tag === 'IMG' || tag === 'SVG' || tag === 'CANVAS') continue;

      const rect = el.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 18) continue;

      const role = el.getAttribute('role') || '';
      const isFloating =
        tag === 'DIALOG' ||
        role === 'dialog' ||
        role === 'menu' ||
        role === 'listbox' ||
        el.classList.contains('aajZCb') ||
        el.classList.contains('UUbT9') ||
        el.classList.contains('OBMEnb');

      if (!el.hasAttribute(SURFACE_ATTR) && !el.hasAttribute(FLOAT_ATTR) && tag !== 'BUTTON' && tag !== 'A' && tag !== 'INPUT') {
        if (!isFloating && el.closest && el.closest(MEDIA_SKIP)) continue;

        const isContainer =
          isFloating ||
          (rect.width >= 160 && rect.height >= 48) ||
          (rect.left <= 24 && rect.width <= 260 && rect.height >= vh * 0.35) ||
          (rect.width >= vw * 0.5 && rect.bottom >= vh - 20 && rect.height <= 220);

        if (isContainer) {
          const cs = getComputedStyle(el);
          // Never paint over absolute overlays (often cover art/video scrims) unless floating menu/dialog
          if (!isFloating && cs.position === 'absolute') continue;
          // Skip elements with background images (photos, banners, gradients)
          if (cs.backgroundImage === 'none' || isFloating) {
            const c = parseRgba(cs.backgroundColor);
            const matchDark = isDarkNeutral(c, 76);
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
      clearTags();
    }
  }

  function applyAnim(enabled) {
    const root = document.documentElement;
    if (!root) return;
    root.setAttribute(ANIM_ATTR, enabled !== false ? 'on' : 'off');
  }

  tagHost();

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get({ mode: 'default', anim: true }, (res) => {
      applyMode(res.mode);
      applyAnim(res.anim);
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        if (changes.mode) applyMode(changes.mode.newValue);
        if (changes.anim) applyAnim(changes.anim.newValue);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => scheduleScan(80), { once: true });
  } else {
    scheduleScan(80);
  }

  const observer = new MutationObserver(() => {
    if (currentMode === 'oled' || currentMode === 'acrylic') {
      scheduleScan(160);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
