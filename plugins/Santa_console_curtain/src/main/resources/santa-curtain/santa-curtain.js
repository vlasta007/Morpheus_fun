/*!
 * Santa Console Curtain – client side
 * https://github.com/vlasta007/Morpheus_fun/tree/main/plugins/Santa_console_curtain
 *
 * Injected into every Morpheus page by SantaCurtainGlobalUIProvider.
 * Strict-CSP friendly: no stylesheets, no style="" attributes, no external files.
 * Everything is built with DOM + CSSOM (el.style.x = …) and animated with the
 * Web Animations API (el.animate), which Content-Security-Policy does not restrict.
 *
 * Three ways the curtain is raised:
 *   1. "page"  – the current URL looks like a console page  → curtain over the whole page
 *   2. "popup" – a console link / window.open() from this page → curtain injected into the popup
 *   3. "embed" – a console widget appears inside this page    → curtain over that widget
 *
 * Devtools helpers:  SantaCurtain.show()   (replay on the current page)
 *                    SantaCurtain.info()   (what the plugin sees on this page)
 */
(function (win) {
  'use strict';

  if (win.__santaCurtainLoaded) { return; }
  win.__santaCurtainLoaded = true;

  var CFG = win.__santaCurtainConfig || {};
  var DEFAULT_PATTERN = '(/terminal|/console|novnc|guacamole|/vnc|/rdp|/ssh)';
  var PATTERN;
  try { PATTERN = new RegExp(CFG.consolePattern || DEFAULT_PATTERN, 'i'); }
  catch (e) { PATTERN = new RegExp(DEFAULT_PATTERN, 'i'); }

  var MARK = 'santaCurtain';               // data-santa-curtain marker
  var Z = 2147483000;
  var EMBED_SELECTORS = [
    '.xterm', '.guac-display', '#guacamole-display', '#noVNC_canvas', '#noVNC_screen',
    'iframe[src*="terminal"]', 'iframe[src*="console"]', 'iframe[src*="novnc"]'
  ].join(',');

  function log() {
    if (!CFG.debug || !win.console) { return; }
    var args = Array.prototype.slice.call(arguments);
    args.unshift('%c[SantaCurtain]', 'color:#d1132a;font-weight:bold');
    win.console.log.apply(win.console, args);
  }

  function pathOf(url, base) {
    try {
      var u = new URL(url, base || win.location.href);
      return { same: u.origin === win.location.origin, path: u.pathname + u.search + u.hash, href: u.href };
    } catch (e) { return null; }
  }

  function looksLikeConsole(url, base) {
    var p = pathOf(url, base);
    return !!(p && p.same && PATTERN.test(p.path));
  }

  // ------------------------------------------------------------------------------------------
  // tiny DOM helpers (work on any same-origin document – also popups)
  // ------------------------------------------------------------------------------------------
  function el(doc, tag, css, parent) {
    var n = doc.createElement(tag);
    if (css) { for (var k in css) { if (Object.prototype.hasOwnProperty.call(css, k)) { n.style[k] = css[k]; } } }
    if (parent) { parent.appendChild(n); }
    return n;
  }

  function rnd(a, b) { return a + Math.random() * (b - a); }

  var VELVET_FOLDS =
    'repeating-linear-gradient(90deg, #4a0009 0px, #8c0016 20px, #c8102e 36px, #e8334a 42px, #c8102e 48px, #8c0016 62px, #4a0009 80px)';
  var VELVET =
    'linear-gradient(90deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 12%, rgba(0,0,0,0) 88%, rgba(0,0,0,.35) 100%),' + VELVET_FOLDS;

  var SANTA_SVG =
    '<svg viewBox="0 0 120 160" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse cx="56" cy="155" rx="36" ry="4.5" fill="#000" opacity=".35"/>' +
      // legs + boots
      '<g class="sc-leg-l"><rect x="38" y="120" width="13" height="26" fill="#a3001f"/>' +
        '<path d="M33 144 h20 v10 h-25 q-1-10 5-10z" fill="#1b1b1b"/></g>' +
      '<g class="sc-leg-r"><rect x="60" y="120" width="13" height="26" fill="#a3001f"/>' +
        '<path d="M58 144 h20 q7 0 5 10 h-25z" fill="#1b1b1b"/></g>' +
      // coat
      '<path d="M29 128 Q23 92 40 74 Q56 63 71 74 Q89 92 83 128 Z" fill="#d1132a"/>' +
      '<path d="M40 74 Q56 63 71 74 Q64 84 56 84 Q48 84 40 74Z" fill="#b30f24"/>' +
      '<rect x="53" y="76" width="6" height="50" fill="#fff"/>' +
      '<rect x="27" y="121" width="58" height="10" rx="5" fill="#fff"/>' +
      '<rect x="30" y="103" width="52" height="8" fill="#1b1b1b"/>' +
      '<rect x="49.5" y="101.5" width="13" height="11" rx="1.5" fill="none" stroke="#f5c542" stroke-width="2.6"/>' +
      // left arm (hanging, on hip)
      '<g class="sc-arm-l"><path d="M37 80 Q22 92 25 111" stroke="#d1132a" stroke-width="11" stroke-linecap="round" fill="none"/>' +
        '<rect x="18" y="106" width="14" height="6" rx="3" fill="#fff"/><circle cx="25" cy="116" r="6.5" fill="#1f6f3a"/></g>' +
      // head
      '<circle cx="56" cy="51" r="15" fill="#f6c9a8"/>' +
      '<circle cx="46" cy="55" r="3.2" fill="#f28b8b" opacity=".55"/><circle cx="66" cy="55" r="3.2" fill="#f28b8b" opacity=".55"/>' +
      '<path d="M39 52 Q36 70 44 79 Q50 87 56 87 Q62 87 68 79 Q76 70 73 52 Q66 63 56 63 Q46 63 39 52Z" fill="#fff"/>' +
      '<circle cx="42" cy="68" r="5" fill="#fff"/><circle cx="70" cy="68" r="5" fill="#fff"/><circle cx="56" cy="86" r="5" fill="#fff"/>' +
      '<path d="M45 61 Q51 55.5 56 60 Q61 55.5 67 61 Q61 65 56 61.5 Q51 65 45 61Z" fill="#f4f4f4" stroke="#d9d9d9" stroke-width=".7"/>' +
      '<circle cx="56" cy="56" r="3.4" fill="#e58276"/>' +
      '<circle cx="50.5" cy="48.5" r="1.9" fill="#222"/><circle cx="61.5" cy="48.5" r="1.9" fill="#222"/>' +
      '<path d="M47 45 q3.5-2.5 7 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M58 45 q3.5-2.5 7 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      // hat
      '<path d="M40 42 Q42 16 63 17 Q82 19 90 40 Q80 31 72 33 L73 42 Z" fill="#d1132a"/>' +
      '<circle cx="90" cy="42" r="6" fill="#fff"/>' +
      '<rect x="37" y="37" width="38" height="10" rx="5" fill="#fff"/>' +
      // right arm (raised, pulls the rope)
      '<g class="sc-arm-r"><path d="M75 80 Q95 62 102 24" stroke="#d1132a" stroke-width="11" stroke-linecap="round" fill="none"/>' +
        '<rect x="95" y="23" width="15" height="6" rx="3" fill="#fff" transform="rotate(-8 102 26)"/>' +
        '<circle cx="103" cy="15" r="7" fill="#1f6f3a"/></g>' +
    '</svg>';

  // hand position inside the 120x160 viewBox (the rope ends here)
  var HAND_X = 103 / 120, HAND_Y = 15 / 160;

  // ------------------------------------------------------------------------------------------
  // the show
  // ------------------------------------------------------------------------------------------
  function raiseCurtain(doc, host, reason, force) {
    if (!doc || !doc.body) { return; }
    var root = doc.documentElement;
    var markEl = host || root;
    if (!force && markEl.dataset && markEl.dataset[MARK]) { return; }
    if (markEl.dataset) { markEl.dataset[MARK] = 'shown'; }

    var view = doc.defaultView || win;
    // OS "reduce motion" (often on in RDP / Chrome Remote Desktop / Windows with animations off):
    // a calm show – Santa fades in and out instead of walking, no snow. "fullMotion" setting overrides.
    var osReducedMotion = !!(view.matchMedia && view.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var calm = osReducedMotion && !CFG.fullMotion;
    if (calm) { log('OS asks for reduced motion -> calm show (enable "Full animation" in plugin settings to override)'); }
    var seconds = Math.min(Math.max(Number(CFG.showSeconds) || 12, 4), 40);
    var K = seconds / 12;                       // timeline below is designed for 12 s

    // ---- where does the stage live? (a <dialog> / fullscreen element sits in the top layer) ----
    // Full-page stage goes on <html>: a transform/filter on <body> would turn position:fixed into
    // "relative to the whole body" (Santa ended up far below the screen). A <dialog> or fullscreen
    // element sits in the browser's top layer, so the stage must go inside it.
    var container;
    if (host) {
      container = (host.closest && host.closest('dialog[open]')) || doc.fullscreenElement || doc.body;
    } else {
      container = doc.fullscreenElement || root;
    }

    var stageCss = { overflow: 'hidden', zIndex: String(Z), cursor: 'pointer', pointerEvents: 'auto',
      fontFamily: 'Georgia, "Times New Roman", serif', userSelect: 'none', margin: '0', padding: '0',
      boxSizing: 'border-box', border: '0', display: 'block', lineHeight: 'normal', textTransform: 'none' };
    if (host) {
      stageCss.position = 'absolute';
    } else {
      stageCss.position = 'fixed';
      stageCss.left = '0'; stageCss.top = '0'; stageCss.width = '100vw'; stageCss.height = '100vh';
      stageCss.transform = 'none';
    }
    var stage = el(doc, 'div', stageCss);
    stage.setAttribute('role', 'presentation');
    stage.setAttribute('aria-label', 'Santa is opening the curtain');
    stage.dataset.santaCurtainStage = '1';

    function placeOverHost() {
      if (!host) { return; }
      var r = host.getBoundingClientRect();
      var cx = 0, cy = 0;
      if (container === doc.body) {
        cx = view.scrollX || 0; cy = view.scrollY || 0;
      } else {
        var cr = container.getBoundingClientRect();
        cx = container.scrollLeft - cr.left; cy = container.scrollTop - cr.top;
      }
      stage.style.left = (r.left + cx) + 'px';
      stage.style.top = (r.top + cy) + 'px';
      stage.style.width = Math.max(r.width, 200) + 'px';
      stage.style.height = Math.max(r.height, 120) + 'px';
    }
    placeOverHost();

    // ---- the closed curtain goes up immediately ------------------------------------------------
    function curtain(side) {
      var c = el(doc, 'div', {
        position: 'absolute', top: '0', height: '100%', width: '50.5%', background: VELVET,
        transformOrigin: side === 'left' ? 'left center' : 'right center',
        boxShadow: side === 'left' ? 'inset -18px 0 30px rgba(0,0,0,.45)' : 'inset 18px 0 30px rgba(0,0,0,.45)'
      }, stage);
      c.style[side] = '0';
      el(doc, 'div', { position: 'absolute', left: '0', right: '0', bottom: '0', height: '14px',
        background: 'repeating-linear-gradient(90deg, #f5c542 0 3px, #a87a06 3px 6px)' }, c);
      var tie = el(doc, 'div', { position: 'absolute', top: '58%', height: '7px', width: '100%',
        background: 'linear-gradient(#ffe08a, #b8860b)', opacity: '0', borderRadius: '4px' }, c);
      return { c: c, tie: tie };
    }
    var left = curtain('left');
    var right = curtain('right');

    var valance = el(doc, 'div', {
      position: 'absolute', left: '0', top: '0', width: '100%', height: '12%', minHeight: '46px',
      background: 'linear-gradient(180deg, rgba(0,0,0,.35), rgba(0,0,0,0) 40%),' + VELVET_FOLDS,
      boxShadow: '0 6px 18px rgba(0,0,0,.5)', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', color: '#ffd864', textAlign: 'center'
    }, stage);
    el(doc, 'div', { position: 'absolute', left: '0', right: '0', bottom: '-15px', height: '16px',
      background: 'radial-gradient(circle at 15px 0, #8c0016 10px, #f5c542 11px, #f5c542 13px, rgba(0,0,0,0) 14px) 0 0 / 30px 16px repeat-x'
    }, valance);
    var sign = el(doc, 'div', { fontSize: '20px', letterSpacing: '0.35em', fontWeight: 'bold',
      textShadow: '0 2px 0 #5a0010' }, valance);
    sign.textContent = '★ NOW SHOWING ★';
    var title = el(doc, 'div', { fontSize: '16px', fontStyle: 'italic', maxWidth: '90%', overflow: 'hidden',
      whiteSpace: 'nowrap', textOverflow: 'ellipsis', color: '#fff3c4', textShadow: '0 2px 0 #5a0010' }, valance);
    title.textContent = (doc.title && doc.title.trim()) ? doc.title.trim().slice(0, 80) : 'Your VM Console';

    var hint = el(doc, 'div', { position: 'absolute', right: '12px', bottom: '18px', color: '#fff',
      opacity: '0.75', fontSize: '12px', fontFamily: 'sans-serif', textShadow: '0 1px 2px #000' }, stage);
    hint.textContent = 'click or press Esc to skip';

    container.appendChild(stage);
    log('curtain closed, waiting for the page to be ready', { reason: reason, url: doc.location && doc.location.href,
      container: container.tagName, seconds: seconds });

    var anims = [];
    function A(node, frames, opts) {
      if (!node || !node.animate) { return null; }
      // 'forwards' only: start states are set inline, and a backwards fill of a later
      // animation on the same property would override the earlier one while it waits.
      opts.fill = opts.fill || 'forwards';
      var a = node.animate(frames, opts);
      anims.push(a);
      return a;
    }

    // last-resort fade, in case the show below never starts (it is cancelled when it does)
    var lastResort = A(stage, [{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'hidden' }],
      { duration: 800, delay: 30000 });

    var done = false, started = false;
    function cleanup() {
      if (done) { return; }
      done = true;
      doc.removeEventListener('keydown', onKey, true);
      anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } });
      if (stage.parentNode) { stage.parentNode.removeChild(stage); }
      log('curtain removed', reason);
    }
    function skip() {
      if (done) { return; }
      log('skipped');
      anims.forEach(function (a) { try { a.pause(); } catch (e) { /* ignore */ } });
      var from = 1;
      try { from = Number(view.getComputedStyle(stage).opacity) || 1; } catch (e) { /* ignore */ }
      var quick = stage.animate([{ opacity: from }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      quick.onfinish = cleanup;
      view.setTimeout(cleanup, 500);
    }
    // Only Esc skips: people often start typing into a console right away.
    function onKey(e) { if (e.key === 'Escape' || e.key === 'Esc') { skip(); } }
    stage.addEventListener('click', skip);
    doc.addEventListener('keydown', onKey, true);
    if (lastResort) { lastResort.onfinish = cleanup; }
    view.setTimeout(cleanup, 32000);
    if (host) {
      var follow = view.setInterval(function () {
        if (done || !stage.parentNode) { view.clearInterval(follow); return; }
        if (!host.isConnected) { log('console widget left the page'); skip(); view.clearInterval(follow); return; }
        placeOverHost();
      }, 120);
    }

    // ---- wait until the page is loaded, visible and actually has a size -------------------------
    var waitedSince = Date.now();
    function ready() {
      if (done || started) { return; }
      var r = stage.getBoundingClientRect();
      var loaded = doc.readyState === 'complete';
      var visible = doc.visibilityState !== 'hidden';
      var sized = r.width > 100 && r.height > 100;
      if ((loaded && visible && sized) || (sized && Date.now() - waitedSince > 8000)) {
        started = true;
        view.setTimeout(function () { if (!done) { startShow(); } }, 350);
        return;
      }
      view.setTimeout(ready, 150);
    }
    ready();

    // ---- the show ------------------------------------------------------------------------------
    function startShow() {
      placeOverHost();
      if (lastResort) { try { lastResort.cancel(); } catch (e) { /* ignore */ } }
      var rect = stage.getBoundingClientRect();
      var W = rect.width, H = rect.height;
      // the part of the stage that is really visible in the window (stage coordinates)
      var vw = view.innerWidth || root.clientWidth, vh = view.innerHeight || root.clientHeight;
      var visTop = Math.max(0, -rect.top), visLeft = Math.max(0, -rect.left);
      var visBottom = Math.min(H, vh - rect.top), visRight = Math.min(W, vw - rect.left);
      if (visBottom - visTop < 100 || visRight - visLeft < 100) { visTop = 0; visLeft = 0; visBottom = H; visRight = W; }
      var VH = visBottom - visTop, VW = visRight - visLeft;
      if (VH !== H || VW !== W) {
        log('stage is larger than the visible area – using the visible part', { stage: Math.round(W) + 'x' + Math.round(H),
          visible: Math.round(VW) + 'x' + Math.round(VH), offset: Math.round(visLeft) + ',' + Math.round(visTop) });
        valance.style.top = visTop + 'px';
      }

      // size the sign to the stage
      var valH = Math.max(Math.round(H * 0.12), 46);
      sign.style.fontSize = Math.max(11, Math.round(valH * 0.22)) + 'px';
      title.style.fontSize = Math.max(10, Math.round(valH * 0.2)) + 'px';

      var spot = el(doc, 'div', { position: 'absolute', left: (visLeft + VW * 0.2) + 'px', top: (visTop + VH * 0.7) + 'px',
        width: (VW * 0.6) + 'px', height: (VH * 0.3) + 'px', opacity: '0', pointerEvents: 'none',
        background: 'radial-gradient(ellipse at 50% 85%, rgba(255,240,180,.45), rgba(255,240,180,0) 65%)' }, stage);

      var snow = el(doc, 'div', { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%',
        pointerEvents: 'none' }, stage);
      var flakes = calm ? 0 : Math.min(48, Math.round(W / 30));
      for (var i = 0; i < flakes; i++) {
        var s = rnd(3, 8);
        var f = el(doc, 'div', { position: 'absolute', top: '0', left: rnd(0, 100) + '%', width: s + 'px', height: s + 'px',
          borderRadius: '50%', background: '#fff', opacity: String(rnd(0.5, 0.95)), boxShadow: '0 0 4px rgba(255,255,255,.8)' }, snow);
        var drift = rnd(-40, 40);
        A(f, [{ transform: 'translate(0px,-20px)' }, { transform: 'translate(' + drift + 'px,' + (H + 20) + 'px)' }],
          { duration: rnd(4000, 9000), delay: -rnd(0, 9000), iterations: Infinity, easing: 'linear', fill: 'none' });
      }

      // Santa: as big as the stage allows
      // Santa height = "Santa size" setting (% of the visible stage height), default 28 %
      var pct = Math.min(Math.max(Number(CFG.santaPercent) || 28, 10), 70) / 100;
      var sh = Math.round(Math.min(Math.max(VH * pct, 70), 420, VH * 0.8));
      var sw = Math.round(sh * 120 / 160);
      var floor = Math.round(VH * 0.03);
      var targetX = Math.round(visLeft + VW / 2 - sw * 0.55);
      var santaTop = Math.round(visTop + VH - floor - sh);
      var ropeTop = visTop;
      var ropeH = Math.max(0, Math.round(santaTop + sh * HAND_Y - ropeTop));

      var rope = el(doc, 'div', { position: 'absolute', top: ropeTop + 'px', width: Math.max(3, Math.round(sw / 40)) + 'px',
        left: Math.round(targetX + sw * HAND_X - 2) + 'px', height: ropeH + 'px',
        background: 'repeating-linear-gradient(45deg, #f5c542 0 4px, #a87a06 4px 8px)', opacity: '0',
        boxShadow: '1px 0 2px rgba(0,0,0,.4)' }, stage);

      var startX = Math.round(visLeft - sw - 40), exitX = Math.round(visLeft + VW + 40);
      var santa = el(doc, 'div', { position: 'absolute', left: '0', top: santaTop + 'px', width: sw + 'px', height: sh + 'px',
        transform: 'translateX(' + startX + 'px)', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.35))',
        overflow: 'visible', opacity: '1', visibility: 'visible' }, stage);
      var bob = el(doc, 'div', { width: '100%', height: '100%', overflow: 'visible' }, santa);
      var svg = buildSvg(doc, SANTA_SVG);       // no innerHTML: works under Trusted Types CSP
      bob.appendChild(svg);
      armourSvg(svg);

      var legL = bob.querySelector('.sc-leg-l'), legR = bob.querySelector('.sc-leg-r'), armR = bob.querySelector('.sc-arm-r');
      [[legL, '44px 120px'], [legR, '66px 120px'], [armR, '75px 80px']].forEach(function (p) {
        if (p[0]) { p[0].style.transformBox = 'view-box'; p[0].style.transformOrigin = p[1]; }
      });

      var bubble = el(doc, 'div', { position: 'absolute', left: Math.max(visLeft + 4, Math.round(targetX - sw * 0.6)) + 'px',
        top: Math.max(visTop + 4, Math.round(santaTop - sh * 0.04)) + 'px', background: '#fff', color: '#b3001b', fontWeight: 'bold',
        fontSize: Math.max(14, Math.round(sh * 0.09)) + 'px', padding: '0.35em 0.8em', borderRadius: '1em',
        boxShadow: '0 4px 12px rgba(0,0,0,.35)', transform: 'scale(0)', transformOrigin: 'bottom right',
        whiteSpace: 'nowrap', fontFamily: 'Georgia, "Times New Roman", serif' }, stage);
      bubble.textContent = 'Ho ho ho! 🎄';

      log('show starts', { stage: Math.round(W) + 'x' + Math.round(H), santa: sw + 'x' + sh, santaX: targetX, santaTop: santaTop,
        osReducedMotion: osReducedMotion, mode: calm ? 'calm (OS reduced motion)' : 'full' });

      // timeline in ms for a 12 s show; everything is scaled by K
      var T = {
        enter: 700, walk: 3300, grab: 4200, hoho: 4400, tug1: 5200, tug2: 6100, open: 5500, openDur: 3200,
        wave: 9000, leave: 10000, leaveDur: 1600, fade: 11300, fadeDur: 700
      };
      for (var k in T) { if (Object.prototype.hasOwnProperty.call(T, k)) { T[k] = Math.round(T[k] * K); } }

      if (calm) {
        // Santa is already standing centre stage; he fades in, holds the rope, fades out.
        santa.style.transform = 'translateX(' + targetX + 'px)';
        santa.style.opacity = '0';
        bubble.style.transform = 'scale(1)';
        bubble.style.opacity = '0';
        A(santa, [{ opacity: 0 }, { opacity: 1 }], { duration: 900 * K, delay: T.enter });
        A(spot, [{ opacity: 0 }, { opacity: 1 }], { duration: 900 * K, delay: T.enter });
        A(rope, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 * K, delay: T.grab });
        A(bubble, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 * K, delay: T.hoho });
        A(rope, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 * K, delay: T.wave - 300 * K });
        A(bubble, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 * K, delay: T.leave - 200 * K });
        A(santa, [{ opacity: 1 }, { opacity: 0 }], { duration: T.leaveDur, delay: T.leave });
      } else {
        // walk in
        A(santa, [{ transform: 'translateX(' + startX + 'px)' }, { transform: 'translateX(' + targetX + 'px)' }],
          { duration: T.walk, delay: T.enter, easing: 'cubic-bezier(.3,.7,.4,1)' });
        var step = 520 * K;
        var steps = Math.max(1, Math.floor(T.walk / step));
        A(bob, [{ transform: 'translateY(0)' }, { transform: 'translateY(-5%)' }, { transform: 'translateY(0)' }],
          { duration: step / 2, delay: T.enter, iterations: steps * 2, fill: 'none' });
        A(legL, [{ transform: 'rotate(16deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(16deg)' }],
          { duration: step, delay: T.enter, iterations: steps, fill: 'none' });
        A(legR, [{ transform: 'rotate(-16deg)' }, { transform: 'rotate(16deg)' }, { transform: 'rotate(-16deg)' }],
          { duration: step, delay: T.enter, iterations: steps, fill: 'none' });
        A(spot, [{ opacity: 0 }, { opacity: 1 }], { duration: 800 * K, delay: T.enter + T.walk - 500 * K });

        // grab the rope, "Ho ho ho!"
        A(rope, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 * K, delay: T.grab });
        A(bubble, [{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'scale(1)' }],
          { duration: 500 * K, delay: T.hoho, easing: 'ease-out' });

        // two tugs on the rope
        var pullBy = Math.round(sh * 0.08);
        [T.tug1, T.tug2].forEach(function (t) {
          A(bob, [{ transform: 'translateY(0)' }, { transform: 'translateY(' + pullBy + 'px)' }, { transform: 'translateY(0)' }],
            { duration: 750 * K, delay: t, easing: 'ease-in-out', fill: 'none' });
          A(rope, [{ height: ropeH + 'px' }, { height: (ropeH + pullBy) + 'px' }, { height: ropeH + 'px' }],
            { duration: 750 * K, delay: t, easing: 'ease-in-out', fill: 'none' });
        });

        // let go, wave, walk off to the right
        A(rope, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 * K, delay: T.wave - 300 * K });
        A(bubble, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 * K, delay: T.leave - 200 * K });
        A(armR, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-20deg)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(0deg)' }],
          { duration: 500 * K, delay: T.wave, iterations: 2, fill: 'none' });
        A(santa, [{ transform: 'translateX(' + targetX + 'px)' }, { transform: 'translateX(' + exitX + 'px)' }],
          { duration: T.leaveDur, delay: T.leave, easing: 'ease-in' });
        var steps2 = Math.max(1, Math.floor(T.leaveDur / step));
        A(legL, [{ transform: 'rotate(16deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(16deg)' }],
          { duration: step, delay: T.leave, iterations: steps2, fill: 'none' });
        A(legR, [{ transform: 'rotate(-16deg)' }, { transform: 'rotate(16deg)' }, { transform: 'rotate(-16deg)' }],
          { duration: step, delay: T.leave, iterations: steps2, fill: 'none' });
      }

      // curtains part, gathering towards the sides like real stage drapes
      [left, right].forEach(function (side, idx) {
        A(side.c, [{ transform: 'translateX(0) scaleX(1)' }, { transform: 'translateX(' + (idx ? 2 : -2) + '%) scaleX(0.14)' }],
          { duration: T.openDur, delay: T.open, easing: 'cubic-bezier(.6,0,.25,1)' });
        A(side.tie, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: T.open + T.openDur - 200 });
      });
      A(hint, [{ opacity: 0.75 }, { opacity: 0 }], { duration: 300, delay: T.open });

      // valance rises, the stage fades and stops catching clicks
      A(valance, [{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }],
        { duration: T.fadeDur + 200, delay: T.fade - 200, easing: 'ease-in' });
      var fadeOut = A(stage, [{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'hidden' }],
        { duration: T.fadeDur, delay: T.fade, easing: 'ease-in' });
      if (fadeOut) { fadeOut.onfinish = cleanup; }
      view.setTimeout(cleanup, T.fade + T.fadeDur + 2000);

      // self-check: is Santa really on screen and on top?
      view.setTimeout(function () {
        if (done) { return; }
        try {
          var r = santa.getBoundingClientRect(), sr = svg.getBoundingClientRect();
          var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          var hit = doc.elementFromPoint(cx, cy);
          var cs = view.getComputedStyle(santa);
          var check = {
            onScreen: r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw,
            onTop: !!(hit && (hit === santa || santa.contains(hit))),
            santaRect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)].join(','),
            svgRect: [Math.round(sr.width), Math.round(sr.height)].join('x'),
            viewport: vw + 'x' + vh,
            hitElement: hit ? (hit.tagName + (hit.id ? '#' + hit.id : '') + (typeof hit.className === 'string' && hit.className ? '.' + hit.className.split(' ').join('.') : '')) : null,
            display: cs.display, visibility: cs.visibility, opacity: cs.opacity
          };
          win.SantaCurtain.lastCheck = check;
          log('SANTA CHECK', check.onScreen && check.onTop ? 'OK' : 'PROBLEM', check);
        } catch (e) { log('santa check failed', e && e.message); }
      }, T.hoho + 200);
    }

    return stage;
  }

  /** Build SVG nodes from the simple markup string above with createElementNS (Trusted-Types safe). */
  function buildSvg(doc, markup) {
    var NS = 'http://www.w3.org/2000/svg';
    var tagRe = /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g, attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)="([^"]*)"/g;
    var rootNode = null, stack = [], m, am;
    while ((m = tagRe.exec(markup)) !== null) {
      if (m[1]) { stack.pop(); continue; }
      var node = doc.createElementNS(NS, m[2]);
      attrRe.lastIndex = 0;
      while ((am = attrRe.exec(m[3])) !== null) {
        if (am[1] !== 'xmlns') { node.setAttribute(am[1], am[2]); }
      }
      if (stack.length) { stack[stack.length - 1].appendChild(node); } else { rootNode = node; }
      if (!m[4]) { stack.push(node); }
    }
    return rootNode;
  }

  /**
   * Morpheus' own CSS may style svg/path/rect/circle (e.g. icon fills). Stylesheet rules beat SVG
   * presentation attributes, so copy every paint attribute into an !important inline style (CSSOM, CSP-safe).
   */
  function armourSvg(svg) {
    if (!svg) { return; }
    var props = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'opacity'];
    svg.style.setProperty('display', 'block', 'important');
    svg.style.setProperty('width', '100%', 'important');
    svg.style.setProperty('height', '100%', 'important');
    svg.style.setProperty('max-width', 'none', 'important');
    svg.style.setProperty('max-height', 'none', 'important');
    svg.style.setProperty('overflow', 'visible', 'important');
    svg.style.setProperty('visibility', 'visible', 'important');
    var all = svg.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      for (var j = 0; j < props.length; j++) {
        var v = n.getAttribute(props[j]);
        if (v !== null) { n.style.setProperty(props[j], v, 'important'); }
      }
      n.style.setProperty('visibility', 'visible', 'important');
      n.style.setProperty('display', 'inline', 'important');
    }
  }

  // ------------------------------------------------------------------------------------------
  // 1. page mode – this page IS the console
  // ------------------------------------------------------------------------------------------
  var pageIsConsole = PATTERN.test(win.location.pathname + win.location.search);
  log('loaded v' + (CFG.pluginVersion || '?'), { url: win.location.href, consolePage: pageIsConsole, pattern: String(PATTERN) });

  function whenBody(fn) {
    if (win.document.body) { fn(); } else { win.document.addEventListener('DOMContentLoaded', fn); }
  }

  if (pageIsConsole) {
    whenBody(function () { raiseCurtain(win.document, null, 'page'); });
  }

  // ------------------------------------------------------------------------------------------
  // 2. popup mode – console opened in a new window/tab from this page
  // ------------------------------------------------------------------------------------------
  function watchPopup(w, why) {
    if (!w) { return; }
    var started = Date.now();
    var timer = win.setInterval(function () {
      var doc;
      try {
        if (w.closed || Date.now() - started > 20000) { win.clearInterval(timer); return; }
        var href = w.location.href;
        doc = w.document;
        if (!href || href === 'about:blank' || doc.readyState === 'loading' || !doc.body) { return; }
      } catch (e) {
        log('popup not reachable (different origin?)', e && e.message);
        win.clearInterval(timer);
        return;
      }
      win.clearInterval(timer);
      // give the popup a moment: if the plugin runs there too, it shows its own curtain
      win.setTimeout(function () {
        try {
          if (w.__santaCurtainLoaded || (doc.documentElement.dataset && doc.documentElement.dataset[MARK])) {
            log('popup handles its own curtain');
            return;
          }
          raiseCurtain(doc, null, 'popup:' + why);
        } catch (e) { log('popup injection failed', e && e.message); }
      }, 60);
    }, 100);
  }

  var nativeOpen = win.open;
  win.open = function (url, target) {
    var w = nativeOpen.apply(win, arguments);
    try {
      if (url && looksLikeConsole(String(url))) {
        log('console popup via window.open', url);
        watchPopup(w, 'window.open');
      }
    } catch (e) { /* never break Morpheus */ }
    return w;
  };

  win.document.addEventListener('click', function (e) {
    try {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) { return; }
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || !a.target || a.target === '_self' || a.target === '_top' || a.target === '_parent') { return; }
      if (!looksLikeConsole(a.getAttribute('href'))) { return; }
      log('console link clicked', a.href, 'target=' + a.target);
      if (a.target === '_blank') {
        e.preventDefault();
        var w = nativeOpen.call(win, a.href, '_blank');
        if (w) { watchPopup(w, 'link'); } else { win.location.assign(a.href); }
      } else {
        // named window: let the browser open it, then grab the handle by name
        var name = a.target;
        win.setTimeout(function () {
          try { watchPopup(nativeOpen.call(win, '', name), 'named-link'); } catch (err) { /* ignore */ }
        }, 0);
      }
    } catch (err) { /* never break Morpheus */ }
  }, true);

  // ------------------------------------------------------------------------------------------
  // 3. embed mode – a console widget appears inside this page
  // ------------------------------------------------------------------------------------------
  function scanForEmbeds() {
    if (pageIsConsole) { return; }
    var nodes = win.document.querySelectorAll(EMBED_SELECTORS);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.closest('[data-santa-curtain-stage]') || (n.dataset && n.dataset[MARK])) { continue; }
      var r = n.getBoundingClientRect();
      if (r.width < 200 || r.height < 120) { continue; }
      log('embedded console found', n);
      raiseCurtain(win.document, n, 'embed');
    }
  }

  whenBody(function () {
    scanForEmbeds();
    if (win.MutationObserver) {
      var pending = null;
      new win.MutationObserver(function () {
        if (pending) { return; }
        pending = win.setTimeout(function () { pending = null; scanForEmbeds(); }, 250);
      }).observe(win.document.body, { childList: true, subtree: true });
    }
  });

  // ------------------------------------------------------------------------------------------
  // devtools helper
  // ------------------------------------------------------------------------------------------
  win.SantaCurtain = {
    show: function () { return raiseCurtain(win.document, null, 'manual', true); },
    info: function () {
      return { url: win.location.href, consolePage: pageIsConsole, pattern: String(PATTERN), config: CFG,
               embedsFound: win.document.querySelectorAll(EMBED_SELECTORS).length,
               viewport: (win.innerWidth || 0) + 'x' + (win.innerHeight || 0), readyState: win.document.readyState };
    },
    config: CFG,
    pattern: PATTERN
  };
})(window);
