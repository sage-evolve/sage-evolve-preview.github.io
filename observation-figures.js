import { t, onLanguageChange } from './i18n.js?v=bilingual-20261203';
import { observationVersions } from './observation-data.mjs?v=observation-clean-20261125';

const story = document.querySelector('#observation');
const matrix = story.querySelector('#observation-matrix');
const radar = story.querySelector('#observation-radar');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const svg = (name, attributes, text) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([key, value]) => el.setAttribute(key, value));
  if (text !== undefined) el.textContent = text;
  return el;
};
const point = (axis, value) => {
  const angle = -Math.PI / 2 + axis * Math.PI * 2 / 5;
  return [210 + Math.cos(angle) * value * 144, 180 + Math.sin(angle) * value * 144];
};
const polygon = profile => profile.map((value, i) => point(i, value).join(',')).join(' ');

// Enlarge the shared geometry; show the five dimensions without score labels.
for (const level of [.2, .4, .6, .8, 1]) {
  radar.append(svg('polygon', { points: polygon(Array(5).fill(level)), class:'observation-radar-ring' }));
}
const labelPositions = [[210,20,'middle'],[360,139,'start'],[299,330,'start'],[121,330,'end'],[60,139,'end']];
const axisNames = ['覆盖全面性', '区分度', '场景真实性', '题目挑战性', '多样性'];
const axisNamesEn = ['Coverage', 'Discrimination', 'Authenticity', 'Task difficulty', 'Diversity'];
axisNames.forEach((name, i) => {
  const [x, y] = point(i, 1);
  radar.append(svg('line', { x1:210, y1:180, x2:x, y2:y, class:'observation-radar-axis' }));
  const [lx, ly, anchor] = labelPositions[i];
  radar.append(svg('text', { x:lx, y:ly, 'text-anchor':anchor, class:'observation-radar-label' }, name));
});
const shape = svg('polygon', { class:'observation-radar-shape' });
radar.append(shape);
const dots = axisNames.map(() => {
  const dot = svg('circle', { r:4, class:'observation-radar-dot' });
  radar.append(dot);
  return dot;
});
// Cells are a single qualitative figure, without per-cell controls or details.
const cells = observationVersions[0].colors.map(() => {
  const element = document.createElement('i');
  element.className = 'observation-cell';
  element.setAttribute('aria-hidden', 'true');
  matrix.append(element);
  return element;
});

let currentVersion = -1;
let animation = null;
let displayedProfile = [...observationVersions[0].profile];
let displayedColors = observationVersions[0].colors.map(color => [...color]);

function paint(profile, colors) {
  displayedProfile = profile;
  displayedColors = colors;
  shape.setAttribute('points', polygon(profile));
  dots.forEach((dot, i) => {
    const [x, y] = point(i, profile[i]);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
  });
  cells.forEach((cell, i) => { cell.style.backgroundColor = 'rgb(' + colors[i].map(Math.round).join(',') + ')'; });
}

function selectVersion(index, immediate = false) {
  if (index === currentVersion && !immediate) return;
  if (animation !== null) cancelAnimationFrame(animation);
  currentVersion = index;
  const version = observationVersions[index];
  story.dataset.version = version.id;
  story.querySelector('#observation-version').textContent = version.id;
  story.querySelector('#observation-radar-version').textContent = version.id;
  updateObservationLanguage();
  if (immediate || reducedMotion.matches) {
    paint([...version.profile], version.colors.map(color => [...color]));
    animation = null;
    return;
  }
  const fromProfile = [...displayedProfile], fromColors = displayedColors.map(color => [...color]);
  const start = performance.now();
  const animate = now => {
    const t = clamp((now - start) / 520);
    const ease = t * t * (3 - 2 * t);
    if (t === 1) paint([...version.profile], version.colors.map(color => [...color]));
    else paint(
      fromProfile.map((v, i) => v + (version.profile[i] - v) * ease),
      fromColors.map((color, i) => color.map((v, channel) => v + (version.colors[i][channel] - v) * ease))
    );
    animation = t < 1 ? requestAnimationFrame(animate) : null;
  };
  animation = requestAnimationFrame(animate);
}

// Arm from viewport geometry, independent of the element under the pointer.
// Keep the natural section height and receive wheel gestures before descendants.
const content = story.querySelector('.observation-content');
const lastVersion = observationVersions.length - 1;
const centerTolerance = 12;
let focused = false;
let ready = false;
let anchorY = 0;
let releasedDirection = 0;
let lastWheelAt = 0;
let wheelDirection = 0;
let wheelDistance = 0;
let viewportFrame = null;

function setFocused(value) {
  focused = value;
  story.dataset.focused = String(value);
}

function focusGeometry() {
  const rect = content.getBoundingClientRect();
  const headerHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 0;
  const availableHeight = window.innerHeight - headerHeight;
  const top = headerHeight + (availableHeight - rect.height) / 2;
  return {
    anchor: window.scrollY + rect.top - top,
    distance: rect.top - top,
    fullyVisible: rect.top >= headerHeight && rect.bottom <= window.innerHeight,
    entryBand: Math.max(72, Math.min(180, availableHeight * .2)),
    fits: window.innerWidth > 700 && rect.height <= availableHeight - 32
  };
}

function modalOpen() {
  return document.body.matches('.toc-open, .dialog-open, .policy-expanded');
}

function updateReady(geometry) {
  if (!geometry.fits || reducedMotion.matches || modalOpen()) ready = false;
  else if (!ready) ready = geometry.fullyVisible || Math.abs(geometry.distance) <= geometry.entryBand;
  else if (Math.abs(geometry.distance) > geometry.entryBand + 96) ready = false;
  story.dataset.ready = String(ready);
  if (!ready && !focused) releasedDirection = 0;
}

function updateViewport() {
  viewportFrame = null;
  const geometry = focusGeometry();
  updateReady(geometry);
  if (!focused) return;
  if (!geometry.fits || reducedMotion.matches || modalOpen()) { setFocused(false); return; }
  // Composited scrolling or tiny layout shifts must not silently end the demo.
  anchorY = geometry.anchor;
  if (Math.abs(window.scrollY - anchorY) > 1) {
    window.scrollTo({ top: anchorY, behavior: 'instant' });
  }
}

function scheduleViewport() {
  if (viewportFrame === null) viewportFrame = requestAnimationFrame(updateViewport);
}

function resetFocus() {
  setFocused(false);
  ready = false;
  releasedDirection = 0;
  wheelDistance = 0;
  lastWheelAt = 0;
  wheelDirection = 0;
  scheduleViewport();
}

function consumeWheel(event) {
  if (event.cancelable) event.preventDefault();
  event.stopPropagation();
}

function versionSteps(event, delta) {
  const distance = Math.abs(delta);
  // Discrete mouse detents remain responsive, including coalesced wheel ticks.
  // Smooth trackpad events accumulate distance instead of treating every tiny
  // event as a complete version change.
  if (event.deltaMode || distance >= 40) {
    wheelDistance = 0;
    const unit = event.deltaMode === 1 ? 48 : event.deltaMode === 2 ? window.innerHeight : 120;
    return Math.max(1, Math.round(distance / unit));
  }
  wheelDistance += distance;
  const steps = Math.floor(wheelDistance / 60);
  wheelDistance -= steps * 60;
  return steps;
}

window.addEventListener('wheel', event => {
  if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  if (reducedMotion.matches || modalOpen()) { if (focused || ready) resetFocus(); return; }
  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
  const direction = Math.sign(delta);
  const now = performance.now();
  const freshGesture = now - lastWheelAt > 240 || direction !== wheelDirection;
  if (freshGesture) wheelDistance = 0;
  lastWheelAt = now;
  wheelDirection = direction;

  const geometry = focusGeometry();
  updateReady(geometry);
  if (!geometry.fits) { setFocused(false); return; }
  if (releasedDirection === direction) return;
  releasedDirection = 0;

  if (!focused) {
    const crossing = direction > 0
      ? geometry.distance > 0 && delta >= geometry.distance - centerTolerance
      : geometry.distance < 0 && delta <= geometry.distance + centerTolerance;
    if (!ready && !crossing) return;
    const leaving = direction > 0 ? currentVersion === lastVersion : currentVersion === 0;
    if (leaving && animation === null) { releasedDirection = direction; return; }
    consumeWheel(event);
    anchorY = geometry.anchor;
    setFocused(true);
    window.scrollTo({ top: anchorY, behavior: 'instant' });
    selectVersion(clamp(currentVersion + direction * versionSteps(event, delta), 0, lastVersion));
    return;
  }

  const leaving = direction > 0 ? currentVersion === lastVersion : currentVersion === 0;
  // Trackpad input can remain continuous across finger strokes and momentum.
  // Release outward input as soon as the endpoint finishes painting; waiting
  // for a quiet interval can otherwise keep the page anchored indefinitely.
  if (leaving && animation === null) {
    setFocused(false);
    releasedDirection = direction;
    return;
  }
  consumeWheel(event);
  // Retarget from the currently painted frame. Inputs during the 520ms morph
  // advance the destination immediately; none wait for or get lost to a lock.
  selectVersion(clamp(currentVersion + direction * versionSteps(event, delta), 0, lastVersion));
}, { capture: true, passive: false });

window.addEventListener('scroll', scheduleViewport, { capture: true, passive: true });
window.addEventListener('resize', resetFocus);
window.addEventListener('hashchange', resetFocus);
window.addEventListener('pageshow', resetFocus);
window.addEventListener('blur', resetFocus);
// Explicit keyboard, scrollbar and link navigation can always leave the demo.
const navigationKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
window.addEventListener('keydown', event => {
  if (navigationKeys.has(event.key) && !event.target.closest?.('input, textarea, select, [contenteditable="true"]')) resetFocus();
}, { capture: true });
window.addEventListener('pointerdown', event => {
  if (event.clientX >= document.documentElement.clientWidth || event.target.closest?.('a[href]')) resetFocus();
}, { capture: true });
reducedMotion.addEventListener('change', () => {
  resetFocus();
  selectVersion(currentVersion, true);
});
new ResizeObserver(scheduleViewport).observe(content);
setFocused(false);
selectVersion(0, true);
scheduleViewport();

function updateObservationLanguage() {
  const id = observationVersions[currentVersion].id;
  radar.setAttribute('viewBox', t('0 0 420 350', '-40 0 520 350'));
  radar.querySelectorAll('.observation-radar-label').forEach((node, index) => { node.textContent = t(axisNames[index], axisNamesEn[index]); });
  matrix.setAttribute('aria-label', t(id + ' 能力观测矩阵，颜色由浅至深表示题少到题多。', id + ' capability observation matrix. Lighter to darker colors indicate fewer to more tasks.'));
  radar.setAttribute('aria-label', t(id + ' 五维观测雷达图：' + axisNames.join('、') + '。', id + ' five-dimensional observation radar: ' + axisNamesEn.join(', ') + '.'));
  story.querySelector('#observation-announcement').textContent = t(id + ' 观测版本。雷达图与矩阵同步更新。', 'Observation version ' + id + '. Radar and matrix updated together.');
}
onLanguageChange(() => { resetFocus(); updateObservationLanguage(); });
