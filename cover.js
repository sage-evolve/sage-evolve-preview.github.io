import { t, onLanguageChange } from './i18n.js?v=bilingual-20261203';
import { polarAngle, makeRoute, sampleTrip, HOLD_SECONDS, TRIP } from './cover-orbit-motion.mjs';
import { advancePresentation, presentationFrame, coverTimeline, coverGroupFrame } from './cover-presentation-motion.mjs?v=fixed-subtitle-20261125';

(() => {
  'use strict';

  const shell = document.getElementById('overview');
  const card = document.getElementById('intro-card');
  const canvas = document.getElementById('cover-canvas');
  const subtitle = document.getElementById('cover-subtitle');
  const scrollHint = document.getElementById('cover-scroll-hint');
  const entryHint = document.getElementById('cover-entry-hint');
  const header = document.querySelector('.site-header');
  const brand = document.querySelector('.brand');
  const brandTheme = getComputedStyle(document.documentElement);
  const brandFamily = brandTheme.getPropertyValue('--brand-font').trim();
  const brandWeight = brandTheme.getPropertyValue('--brand-weight').trim();
  const brandTracking = parseFloat(brandTheme.getPropertyValue('--brand-tracking'));
  const brandLogoRatio = parseFloat(brandTheme.getPropertyValue('--brand-logo-ratio'));
  const brandLogoGap = parseFloat(brandTheme.getPropertyValue('--brand-logo-gap'));
  const copy = document.querySelector('.introduction-copy');
  const ctx = canvas.getContext('2d', { alpha: false });
  const TAU = Math.PI * 2;
  const BACKGROUND = '#f8fafc';
  const INK = '#254785';
  const TITLE_INK = brandTheme.getPropertyValue('--brand-color').trim();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const palette = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return `rgb(${Math.round(134 + (37 - 134) * t)},${Math.round(152 + (71 - 152) * t)},${Math.round(183 + (133 - 183) * t)})`;
  });
  let width = 0, height = 0, dpr = 1, elapsed = 0, lastFrame = 0;
  let frameId = 0, ready = false, paused = reducedMotion.matches;
  let coverVisible = true, scrollFrame = 0;
  let particles = [], ringParticles = [], journey = null;
  let homes = { logo: [] }, logoProfile = new Float32Array(720);
  let presentation = { value: 0, velocity: 0 }, presentationTarget = 0, titleLayout = null;
  let subtitleProgress = { value: 0, velocity: 0 }, subtitleTarget = 0;
  let handoff = 0;
  let timeline = null, sceneLayout = null, coverPast = false;
  let desiredMode = 'logo', settledMode = 'logo', holdTime = 0;
  let describedPhase = '';
  let seed = 417;

  const random = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, t) => a + (b - a) * t;

  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    titleLayout = measureTitle();
    timeline = coverTimeline(height);
    const brandStyle = getComputedStyle(brand);
    ctx.font = `${brandStyle.fontWeight} ${brandStyle.fontSize} ${brandStyle.fontFamily}`;
    ctx.letterSpacing = '0px';
    const capital = ctx.measureText('S');
    brand.style.setProperty('--brand-mark-size', `${(capital.actualBoundingBoxAscent + capital.actualBoundingBoxDescent) * brandLogoRatio}px`);
    const copyRect = copy.getBoundingClientRect();
    const headerHeight = header.offsetHeight;
    const subtitleStyle = getComputedStyle(subtitle);
    const subtitleText = subtitle.textContent.trim();
    ctx.font = `${subtitleStyle.fontWeight} 100px ${subtitleStyle.fontFamily}`;
    const subtitleEm = ctx.measureText(subtitleText).width / 100;
    const fitFont = (available, spacing) => (available - 2) / (subtitleEm + subtitleText.length * spacing);
    const subtitleFont = Math.min(Math.max(22, Math.min(44, width * .03)), fitFont(width - 48, .06));
    // Keep the initial typography throughout scrolling; only the container narrows.
    subtitle.style.width = `${width - 48}px`;
    subtitle.style.fontSize = `${subtitleFont}px`;
    subtitle.style.letterSpacing = '.06em';
    const startSubtitleHeight = subtitle.getBoundingClientRect().height;
    subtitle.style.width = `${copyRect.width}px`;
    const endSubtitleHeight = subtitle.getBoundingClientRect().height;
    sceneLayout = {
      viewportHeight: height,
      inkBottom: titleLayout.inkBottom,
      headerHeight,
      scrollDistance: timeline.dockDistance,
      startTop: height / 2 + Math.max(64, Math.min(112, height * .1)),
      mainGap: width <= 600 ? 24 : 32,
      copyGap: width <= 600 ? 28 : 36,
      handoffGap: 32 + (scrollHint.offsetHeight || 46) + 56,
      startSubtitleHeight, endSubtitleHeight,
      startWidth: width - 48,
      endWidth: copyRect.width,
      endCenter: copyRect.left + copyRect.width / 2
    };
    const readingTop = coverGroupFrame(1, sceneLayout).copyTop;
    shell.style.height = `${reducedMotion.matches ? height : height + timeline.dockEnd}px`;
    document.documentElement.style.setProperty('--introduction-overlap', `${reducedMotion.matches ? 0 : Math.max(0, height - readingTop)}px`);
    sceneLayout.copyDocumentTop = copy.getBoundingClientRect().top + window.scrollY;
    updateScroll();
    draw();
  }

  function order(points) {
    for (const p of points) p.angle = polarAngle(p.x, p.y);
    return points.sort((a, b) => a.angle - b.angle || Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
  }

  function sampleLogo(image) {
    const size = 480;
    const source = document.createElement('canvas'); source.width = source.height = size;
    const context = source.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 60, 55, 1500, 1500, 0, 0, size, size);
    const data = context.getImageData(0, 0, size, size).data;
    const points = [];
    for (let y = 0; y < size; y += 2) for (let x = 0; x < size; x += 2) {
      const i = (y * size + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (b - r > 17 && r < 189 && g < 195) points.push({
        x: (x + (random() - .5) * .65 - size / 2) / size,
        y: (y + (random() - .5) * .65 - size / 2) / size,
        light: r > 100
      });
    }
    return order(points);
  }

  function measureTitle() {
    let fontSize = 180;
    ctx.font = `${brandWeight} ${fontSize}px ${brandFamily}`;
    ctx.letterSpacing = `${fontSize * brandTracking}px`;
    const initial = ctx.measureText('Sage Evolve');
    const initialS = ctx.measureText('S');
    const initialLogo = (initialS.actualBoundingBoxAscent + initialS.actualBoundingBoxDescent) * brandLogoRatio;
    const available = Math.min(width * .78, height * 1.7, 1160);
    fontSize *= available / (initial.width + initialLogo + fontSize * brandLogoGap);
    const font = `${brandWeight} ${fontSize}px ${brandFamily}`;
    ctx.font = font;
    const letterSpacing = `${fontSize * brandTracking}px`;
    ctx.letterSpacing = letterSpacing;
    const full = ctx.measureText('Sage Evolve'), o = ctx.measureText('o');
    const beforeSuffix = ctx.measureText('Sage Evo').width;
    const capitalS = ctx.measureText('S');
    const capitalHeight = capitalS.actualBoundingBoxAscent + capitalS.actualBoundingBoxDescent;
    const logoSize = capitalHeight * brandLogoRatio;
    const logoGap = fontSize * brandLogoGap;
    const logoX = (width - full.width - logoSize - logoGap) / 2;
    const left = logoX + logoSize + logoGap;
    const baseline = height / 2 + (full.actualBoundingBoxAscent - full.actualBoundingBoxDescent) / 2;
    const pen = left + beforeSuffix - o.width;
    const stroke = fontSize * .105;
    return {
      font, letterSpacing, left, baseline, suffixX: left + beforeSuffix, stroke,
      inkBottom: baseline + full.actualBoundingBoxDescent,
      logoX, logoY: baseline - capitalS.actualBoundingBoxAscent - (logoSize - capitalHeight) / 2, logoSize,
      prefixRight: left + ctx.measureText('Sage Ev').actualBoundingBoxRight,
      suffixLeft: left + beforeSuffix - ctx.measureText('lve').actualBoundingBoxLeft,
      cx: pen + (o.actualBoundingBoxRight - o.actualBoundingBoxLeft) / 2,
      cy: baseline + (o.actualBoundingBoxDescent - o.actualBoundingBoxAscent) / 2,
      rx: Math.max(4, (o.actualBoundingBoxLeft + o.actualBoundingBoxRight - stroke) / 2),
      ry: Math.max(4, (o.actualBoundingBoxAscent + o.actualBoundingBoxDescent - stroke) / 2)
    };
  }

  function initialize(logo) {
    const count = Math.min(18000, logo.length);
    particles = Array.from({ length: count }, (_, i) => {
      const a = logo[Math.min(logo.length - 1, Math.floor(i / count * logo.length))];
      const logoHome = { x: a.x * 1.25, y: a.y * 1.25, ink: a.light ? 0 : 1 };
      return {
        logo: logoHome,
        x: logoHome.x, y: logoHome.y, prevX: logoHome.x, prevY: logoHome.y, ink: logoHome.ink, ring: 0,
        alpha: .76 + random() * .24, size: 1.05 + random() * .55,
        lane: (random() + random() + random() - 1.5) * .025,
        departDelay: random() * .18, arrivalDelay: random() * .18,
        route: null, arrivalHome: null, sourceInk: 0, targetInk: 0
      };
    });
    homes.logo = particles.map(p => p.logo);
    for (const home of homes.logo) {
      const bin = Math.floor(((Math.atan2(home.y, home.x) + TAU) % TAU) / TAU * 720) % 720;
      logoProfile[bin] = Math.max(logoProfile[bin], Math.hypot(home.x, home.y));
    }
    for (let i = 0; i < 720; i++) if (!logoProfile[i]) {
      for (let d = 1; d < 720; d++) {
        const r = logoProfile[(i + d) % 720] || logoProfile[(i - d + 720) % 720];
        if (r) { logoProfile[i] = r; break; }
      }
    }
    for (let pass = 0; pass < 2; pass++) {
      const previous = logoProfile.slice();
      for (let i = 0; i < 720; i++) logoProfile[i] = previous[i] * .6
        + previous[(i + 719) % 720] * .2 + previous[(i + 1) % 720] * .2;
    }
    ringParticles = Array.from({ length: 1800 }, () => ({
      angle: random() * TAU, lane: (random() + random() - 1) * .022,
      size: .65 + random() * .65, alpha: .16 + random() * .4,
      speed: .42 + random() * .12
    }));
    ready = true;
    canvas.dataset.particles = String(particles.length);
    updateScroll(); draw(); schedule();
  }

  function beginJourney(target, automatic = false) {
    if (!ready) return;
    journey = { target, automatic, time: 0, fromMode: settledMode };
    const ordered = particles.slice().sort((a, b) => polarAngle(a.x, a.y) - polarAngle(b.x, b.y));
    const destinations = homes[target], count = ordered.length;
    // Reassign identities around the silhouette, preserving the exact target point set.
    // This avoids an unnecessary full revolution just to return a point to its old identity.
    let shift = Math.floor(count * .5), bestScore = Infinity;
    for (const fraction of [.4, .45, .5, .55, .6, .65]) {
      const candidate = Math.floor(count * fraction);
      let score = 0;
      for (let i = 0; i < count; i += Math.max(1, Math.floor(count / 128))) {
        const p = ordered[i], home = destinations[(i + candidate) % count];
        const delta = ((polarAngle(home.x, home.y) - polarAngle(p.x, p.y)) % TAU + TAU) % TAU;
        score += delta < TRIP.turn + .3 ? 30 : delta;
      }
      if (score < bestScore) { bestScore = score; shift = candidate; }
    }
    for (let i = 0; i < count; i++) {
      const p = ordered[i], home = destinations[(i + shift) % count];
      p.arrivalHome = home;
      p.route = makeRoute(p.x, p.y, home.x, home.y, p.lane, p.departDelay, p.arrivalDelay);
      p.sourceInk = p.ink; p.targetInk = home.ink;
    }
    holdTime = 0;
  }

  function settle(target) {
    for (const p of particles) {
      const home = journey?.target === target ? p.arrivalHome : p[target];
      p.x = home.x; p.y = home.y; p.prevX = p.x; p.prevY = p.y; p.ink = home.ink; p.ring = 0;
    }
    settledMode = target; journey = null; holdTime = 0;
  }

  function requestProgress(progress) {
    const value = Math.max(0, Math.min(1, progress));
    if (presentationTarget === value) return;
    presentationTarget = value;
    if (reducedMotion.matches) { presentation = { value, velocity: 0 }; draw(); return; }
    // Native scrolling moves the cover without changing the orbit's clock.
    if (paused) presentation = { value, velocity: 0 };
    draw(); schedule();
  }

  function update(delta) {
    const grouped = handoff > .00005;
    presentation = grouped ? { value: 1, velocity: 0 } : advancePresentation(presentation, presentationTarget, delta);
    subtitleProgress = grouped ? { value: 1, velocity: 0 } : advancePresentation(subtitleProgress, subtitleTarget, delta);
    elapsed += delta;
    if (!journey) {
      if (settledMode === 'logo' && desiredMode === 'logo') {
        holdTime += delta;
        if (holdTime >= HOLD_SECONDS) beginJourney('logo', true);
      }
      return;
    }
    journey.time += delta;
    for (const p of particles) {
      const state = sampleTrip(journey.time, p.route);
      p.prevX = p.x; p.prevY = p.y;
      p.x = state.x; p.y = state.y; p.ring = state.ring;
      p.ink = journey.time < TRIP.out
        ? p.sourceInk + (1 - p.sourceInk) * state.ring
        : p.targetInk + (1 - p.targetInk) * state.ring;
    }
    if (journey.time >= TRIP.total) settle(journey.target);
  }

  function describe() {
    if (handoff > .01) return t("主标题缩小，主副标题随滚轮同步上移；正文随页面自然滚动，标题离场后显示导航", "The title shrinks and moves upward with the subtitle as you scroll; the body follows the natural page flow and navigation appears after the title exits.");
    if (presentation.value > .997 && presentationTarget > .997) return t("Sage Evolve 标题，左侧静态书生 logo，旋转粒子圆环组成字母 o", "Sage Evolve title with the Shusheng logo on the left and a rotating particle ring forming the letter o.");
    if (presentation.value > .003 || presentationTarget > .003)
      return t(`滚轮控制标题显现，进度 ${Math.round(presentation.value * 100)}%`, `Scroll-controlled title reveal, ${Math.round(presentation.value * 100)}% complete`);
    if (!journey) return settledMode === 'word' ? t("Sage Evolve 字样", "Sage Evolve wordmark") : t("书生 logo，外环顺时针旋转", "Shusheng logo with an outer ring rotating clockwise");
    if (journey.time < TRIP.out) return journey.automatic ? t("书生粒子进入顺时针圆环", "Shusheng particles enter a clockwise ring")
      : journey.target === 'word' ? t("滚轮下滑，粒子进入顺时针圆环", "Scroll down: particles enter a clockwise ring") : t("滚轮上滑，粒子返回圆环", "Scroll up: particles return to the ring");
    if (journey.time < TRIP.out + TRIP.orbit) return t("顺时针旋转四分之一圈", "Rotating clockwise through a quarter turn");
    return journey.target === 'word' ? t("粒子汇聚为 Sage Evolve", "Particles converge into Sage Evolve") : t("粒子回流重组书生 logo", "Particles return to reconstruct the Shusheng logo");
  }

  onLanguageChange(() => { describedPhase = ''; canvas.setAttribute('aria-label', t('粒子动画：', 'Particle animation: ') + describe()); });

  function adhesionStrength() {
    if (!journey) return settledMode === 'logo' ? .6 : 0;
    if (journey.time < TRIP.out && journey.fromMode === 'logo') {
      const u = journey.time / TRIP.out;
      return (.6 + .6 * Math.sin(Math.PI * u)) * (1 - u);
    }
    if (journey.time > TRIP.out + TRIP.orbit && journey.target === 'logo') {
      const u = Math.min(1, (journey.time - TRIP.out - TRIP.orbit) / TRIP.in);
      return .6 * u * u * (3 - 2 * u);
    }
    return 0;
  }

  function adhesionAnchors(strength) {
    if (strength < .015) return [];
    return [.3, 2.5, 4.5].map(base => {
      const angle = base + elapsed * .18;
      const bin = Math.floor(((angle % TAU + TAU) % TAU) / TAU * 720) % 720;
      return { angle, ringAngle: angle + .22 + Math.sin(elapsed * .7 + base) * .025,
        radius: logoProfile[bin] };
    });
  }

  function drawAdhesion(anchors, strength, radius, cx, cy, pixelScale) {
    ctx.fillStyle = '#42699e'; ctx.strokeStyle = '#6683af';
    for (const anchor of anchors) {
      const a = anchor.angle, b = anchor.ringAngle;
      const root = { x: cx + Math.cos(a) * anchor.radius * radius, y: cy + Math.sin(a) * anchor.radius * radius };
      const outerR = radius * (1 - .075 * strength);
      const tip = { x: cx + Math.cos(b) * outerR, y: cy + Math.sin(b) * outerR };
      const gap = Math.hypot(tip.x - root.x, tip.y - root.y);
      const c1 = { x: root.x + Math.cos(a) * gap * .23 - Math.sin(a) * gap * .4,
        y: root.y + Math.sin(a) * gap * .23 + Math.cos(a) * gap * .4 };
      const c2 = { x: tip.x - Math.cos(b) * gap * .14 + Math.sin(b) * gap * .38,
        y: tip.y - Math.sin(b) * gap * .14 - Math.cos(b) * gap * .38 };
      // A translucent meniscus widens at each attachment and pinches in the middle.
      const left = [], right = [];
      for (let k = 0; k <= 24; k++) {
        const u = k / 24, v = 1 - u;
        const x = v * v * v * root.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * tip.x;
        const y = v * v * v * root.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * tip.y;
        const dx = 3 * v * v * (c1.x - root.x) + 6 * v * u * (c2.x - c1.x) + 3 * u * u * (tip.x - c2.x);
        const dy = 3 * v * v * (c1.y - root.y) + 6 * v * u * (c2.y - c1.y) + 3 * u * u * (tip.y - c2.y);
        const length = Math.hypot(dx, dy) || 1;
        const spread = pixelScale * (1 + 7 * Math.pow(Math.abs(2 * u - 1), 3)) * strength;
        left.push({ x: x - dy / length * spread, y: y + dx / length * spread });
        right.push({ x: x + dy / length * spread, y: y - dx / length * spread });
      }
      ctx.globalAlpha = strength * .045; ctx.beginPath(); ctx.moveTo(left[0].x, left[0].y);
      for (const p of left) ctx.lineTo(p.x, p.y);
      for (const p of right.reverse()) ctx.lineTo(p.x, p.y);
      ctx.closePath(); ctx.fill();
      ctx.lineWidth = pixelScale * .6; ctx.globalAlpha = strength * .2;
      ctx.beginPath(); ctx.moveTo(root.x, root.y); ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, tip.x, tip.y); ctx.stroke();
      for (let strand = 0; strand < 6; strand++) for (let k = 0; k < 42; k++) {
        const u = (k / 42 + elapsed * .11 + strand * .019) % 1, v = 1 - u;
        const neck = .65 + 5 * Math.pow(Math.abs(2 * u - 1), 2);
        const jitter = Math.sin(k * 12.98 + strand * 7.3) * neck * pixelScale;
        const x = v * v * v * root.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * tip.x - Math.sin(a) * jitter;
        const y = v * v * v * root.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * tip.y + Math.cos(a) * jitter;
        ctx.globalAlpha = strength * (.2 + .15 * Math.abs(2 * u - 1));
        const size = pixelScale * (.65 + .55 * Math.abs(2 * u - 1));
        ctx.fillRect(x, y, size, size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function updatePresentationDOM() {
    if (!sceneLayout) return;
    const u = clamp(subtitleProgress.value);
    const opacity = handoff > 0 ? 1 : u * u * (3 - 2 * u);
    let frame = coverGroupFrame(handoff, sceneLayout);
    frame.centerX = mix(width / 2, sceneLayout.endCenter, frame.compact);
    subtitle.style.width = `${mix(sceneLayout.startWidth, sceneLayout.endWidth, frame.compact)}px`;
    // Anchor the actual rendered bottom edge as the container width changes.
    frame = { ...coverGroupFrame(handoff, sceneLayout, subtitle.getBoundingClientRect().height), centerX: frame.centerX };
    subtitle.style.opacity = String(opacity);
    subtitle.style.transform = `translate(-50%, ${16 * (1 - opacity)}px)`;
    subtitle.style.top = `${frame.subtitleTop}px`;
    subtitle.style.left = `${frame.centerX}px`;
    subtitle.dataset.progress = u.toFixed(4);
    subtitle.setAttribute('aria-hidden', String(opacity < .01));
    canvas.dataset.dock = clamp(handoff).toFixed(4);
    canvas.dataset.titleBottom = frame.bottom.toFixed(2);
    canvas.dataset.titleCenterX = frame.centerX.toFixed(2);
    canvas.dataset.titleScale = frame.scale.toFixed(4);
    canvas.dataset.mainGap = (frame.subtitleTop - frame.bottom).toFixed(2);
    canvas.dataset.copyGap = frame.copyGap.toFixed(2);
    document.body.classList.toggle('cover-opening', !(reducedMotion.matches ? coverPast : frame.menuVisible));
    // Prose stays in normal document flow, exactly like the sections below.
    // Only show the decorative cue while there is clear space below the subtitle.
    const subtitleBottom = frame.subtitleTop + subtitle.getBoundingClientRect().height;
    const hintSpace = Math.min(height, sceneLayout.copyDocumentTop - window.scrollY) - subtitleBottom;
    const hintOpacity = reducedMotion.matches ? 0
      : opacity * clamp((hintSpace - 112) / 48) * (1 - clamp(handoff / .12));
    scrollHint.style.opacity = String(hintOpacity);
    scrollHint.style.top = `${subtitleBottom + 32}px`;
    scrollHint.style.left = `${frame.centerX}px`;
    // Keep a clear cue throughout the reveal, then hand it to the subtitle cue.
    // Incoming prose fading that cue out must not bring the entry cue back.
    const hintReveal = reducedMotion.matches ? 0
      : opacity * clamp((height - subtitleBottom - 112) / 48);
    const entryHintOpacity = handoff > 0 || coverPast ? 0
      : 1 - clamp((hintReveal - .6) / .4);
    entryHint.style.opacity = String(entryHintOpacity);
    entryHint.style.visibility = entryHintOpacity > .01 ? 'visible' : 'hidden';
    return frame;
  }

  function draw() {
    const frame = updatePresentationDOM();
    ctx.globalAlpha = 1; ctx.fillStyle = BACKGROUND; ctx.fillRect(0, 0, width, height);
    if (!ready || !sceneLayout) return;
    canvas.dataset.progress = presentation.value.toFixed(4);
    ctx.save();
    ctx.translate(frame.centerX, height / 2 + frame.translateY);
    ctx.scale(frame.scale, frame.scale);
    ctx.translate(-width / 2, -height / 2);
    const phase = describe();
    if (phase !== describedPhase) { canvas.setAttribute('aria-label', t("粒子动画：", "Particle animation: ") + phase); describedPhase = phase; }
    const sourceRadius = Math.min(width * .34, height * .345, 360);
    const view = presentationFrame(presentation.value, width, height, sourceRadius, titleLayout);
    const radius = view.rx, scaleY = view.ry / view.rx;
    const cx = view.cx, cy = view.cy;
    const pixelScale = Math.max(.62, Math.min(width / 1440, height / 900, 1.5));
    const adhesion = adhesionStrength() * view.adhesionOpacity, anchors = adhesionAnchors(adhesion);
    const headAngle = elapsed * .95 - Math.PI / 2;
    ctx.fillStyle = '#3e68a5';
    for (const p of ringParticles) {
      const angle = p.angle + elapsed * p.speed;
      const spread = p.lane * ((1 - view.progress) * radius + view.progress * titleLayout.stroke / .044);
      let indentation = 0;
      for (const anchor of anchors) {
        const distance = Math.atan2(Math.sin(angle - anchor.ringAngle), Math.cos(angle - anchor.ringAngle));
        indentation += radius * .075 * adhesion * Math.exp(-distance * distance / .014);
      }
      const behind = ((headAngle - angle) % TAU + TAU) % TAU;
      const packet = .35 + .65 * Math.exp(-behind * 4);
      const originalAlpha = p.alpha * packet;
      ctx.globalAlpha = originalAlpha * (1 - view.progress) + (.8 + .15 * Math.exp(-behind * 4)) * view.progress;
      const size = p.size * pixelScale * (1 + view.progress * .18);
      ctx.fillRect(cx + Math.cos(angle) * (view.rx + spread - indentation),
        cy + Math.sin(angle) * (view.ry + spread - indentation), size, size);
    }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, scaleY);
    drawAdhesion(anchors, adhesion, radius, 0, 0, pixelScale); ctx.restore();
    let lastColor = -1;
    if (view.bodyOpacity > .001) for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const color = Math.round(p.ink * 12);
      if (color !== lastColor) { ctx.fillStyle = color === 12 ? INK : palette[color]; lastColor = color; }
      const x = cx + p.x * radius, y = cy + p.y * radius * scaleY;
      ctx.globalAlpha = p.alpha * (.9 - p.ring * .48) * view.bodyOpacity;
      const size = p.size * pixelScale * (1 - p.ring * .12);
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
      if (journey && i % 16 === 0) {
        const dx = (p.x - p.prevX) * radius, dy = (p.y - p.prevY) * radius * scaleY;
        const distance = Math.hypot(dx, dy);
        if (distance < .03) continue;
        const length = Math.min(18 * pixelScale, Math.max(3 * pixelScale, distance * 2.2));
        ctx.strokeStyle = '#4d76af'; ctx.lineWidth = pixelScale * .55;
        ctx.globalAlpha = p.alpha * (.09 + p.ring * .09) * view.bodyOpacity;
        ctx.beginPath(); ctx.moveTo(x - dx / distance * length, y - dy / distance * length); ctx.lineTo(x, y); ctx.stroke();
      }
    }
    if (view.titleOpacity > .001) {
      ctx.font = titleLayout.font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.letterSpacing = titleLayout.letterSpacing;
      ctx.fillStyle = TITLE_INK; ctx.globalAlpha = view.titleOpacity;
      const baseline = titleLayout.baseline + view.titleOffset;
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(image, 60, 55, 1500, 1500,
        titleLayout.logoX + view.prefixOffset, titleLayout.logoY + view.titleOffset,
        titleLayout.logoSize, titleLayout.logoSize);
      ctx.restore();
      ctx.fillText('Sage Ev', titleLayout.left + view.prefixOffset, baseline);
      ctx.fillText('lve', titleLayout.suffixX + view.suffixOffset, baseline);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    frameId = 0;
    if (paused || document.hidden || !ready || !coverVisible) { lastFrame = 0; return; }
    if (lastFrame) update(Math.min((now - lastFrame) / 1000, .15));
    lastFrame = now; draw(); schedule();
  }
  function schedule() { if (!frameId && ready && !paused && !document.hidden && coverVisible) frameId = requestAnimationFrame(frame); }
  function setPaused(value) {
    paused = value; lastFrame = 0;
    if (paused && frameId) { cancelAnimationFrame(frameId); frameId = 0; }
    draw(); schedule();
  }

  function updateScroll() {
    scrollFrame = 0;
    if (!timeline) return;
    const rect = shell.getBoundingClientRect();
    const headerHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 84;
    const visible = rect.bottom > 0 && rect.top < window.innerHeight;
    coverPast = rect.bottom <= headerHeight + 40;
    card.inert = !visible;
    card.setAttribute('aria-hidden', String(!visible));
    if (coverVisible !== visible) {
      coverVisible = visible;
      lastFrame = 0;
      if (!visible && frameId) { cancelAnimationFrame(frameId); frameId = 0; }
    }
    subtitleTarget = reducedMotion.matches ? 1 : clamp((-rect.top - timeline.subtitleStart) / timeline.subtitleDistance);
    const triggerLine = sceneLayout.startTop + sceneLayout.startSubtitleHeight + sceneLayout.handoffGap;
    const proseTop = copy.getBoundingClientRect().top;
    // Native prose proximity, rather than a separate shrink-then-move phase,
    // drives both headings as soon as the text approaches the three chevrons.
    handoff = reducedMotion.matches ? 0 : clamp((triggerLine - proseTop) / timeline.dockDistance);
    requestProgress(reducedMotion.matches ? 1 : -rect.top / timeline.titleDistance);
    if (handoff > 0) {
      subtitleProgress = { value: 1, velocity: 0 };
      presentation = { value: 1, velocity: 0 };
    } else if (paused || reducedMotion.matches || !visible) {
      subtitleProgress = { value: subtitleTarget, velocity: 0 };
      presentation = { value: presentationTarget, velocity: 0 };
    }
    updatePresentationDOM();
    if (visible) { draw(); schedule(); }
  }
  function scheduleScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  }
  // Preserve native wheel, touch, keyboard scrolling, and section links. The
  // sticky cover overlaps the introduction so prose enters during the handoff.
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('pageshow', updateScroll);
  window.addEventListener('hashchange', scheduleScroll);
  canvas.addEventListener('keydown', event => {
    if (event.code === 'Space' && !event.repeat) {
      event.preventDefault(); setPaused(!paused);
    }
  });
  document.addEventListener('visibilitychange', () => {
    lastFrame = 0;
    if (document.hidden && frameId) { cancelAnimationFrame(frameId); frameId = 0; }
    schedule();
  });
  reducedMotion.addEventListener('change', event => {
    if (event.matches) { settle('logo'); presentation = { value: presentationTarget, velocity: 0 }; }
    setPaused(event.matches);
    resize();
  });
  new ResizeObserver(resize).observe(canvas); resize();
  const image = new Image();
  image.onload = () => initialize(sampleLogo(image));
  image.onerror = () => { console.error('Unable to load the Shusheng logo.'); canvas.setAttribute('aria-label', t("书生图像资源加载失败", "Unable to load the Shusheng image asset")); };
  image.src = new URL('./assets/shusheng-logo.png', import.meta.url).href;
})();
