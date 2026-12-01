const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => { const t = clamp(value); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;

// Distances are in native scroll pixels; every phase is reversible.
export function coverTimeline(viewportHeight) {
  const titleDistance = Math.max(1200, Math.min(2000, viewportHeight * 1.6));
  const subtitleStart = titleDistance + viewportHeight * .2;
  const subtitleDistance = Math.max(600, Math.min(1000, viewportHeight));
  const dockStart = subtitleStart + subtitleDistance + viewportHeight * .12;
  const dockDistance = Math.max(760, Math.min(1200, viewportHeight * 1.1));
  return { titleDistance, subtitleStart, subtitleDistance, dockStart, dockDistance, dockEnd: dockStart + dockDistance };
}

export const COMPACT_END = .24;

// The prose is the anchor: headings react when it approaches the scroll cue.
// Their reading gap only closes, and their movement reaches native scroll speed.
export function coverGroupFrame(progress, layout, measuredSubtitleHeight) {
  const p = clamp(progress);
  const compact = ease(p / COMPACT_END);
  const distance = p * layout.scrollDistance;
  const scale = mix(1, .46, compact);
  const subtitleHeight = measuredSubtitleHeight ?? mix(layout.startSubtitleHeight, layout.endSubtitleHeight, compact);
  const gapRange = Math.max(1, layout.handoffGap - layout.copyGap);
  const copyGap = layout.copyGap + gapRange * Math.exp(-distance / gapRange);
  const copyTop = layout.startTop + layout.startSubtitleHeight + layout.handoffGap - distance;
  const subtitleBottom = copyTop - copyGap;
  const subtitleTop = subtitleBottom - subtitleHeight;
  const mainGap = mix(layout.startTop - layout.inkBottom, layout.mainGap, compact);
  const bottom = subtitleTop - mainGap;
  const translateY = bottom - (layout.viewportHeight / 2 + (layout.inkBottom - layout.viewportHeight / 2) * scale);
  return {
    compact, scale, bottom, translateY, subtitleTop, copyTop, copyGap,
    menuVisible: bottom <= -12 && subtitleBottom <= layout.headerHeight
  };
}

// Wheel distance scrubs a persistent position; no gesture triggers an automatic reveal.
export function scrollPresentationTarget(current, pixels, viewportHeight) {
  const distance = Math.max(1200, Math.min(2000, viewportHeight * 1.6));
  const step = Math.max(-.14, Math.min(.14, pixels / distance));
  return clamp(current + step);
}

// Exact critically damped integration: changing scroll direction preserves velocity.
export function advancePresentation(state, target, delta) {
  const omega = 10.5;
  const offset = state.value - target;
  const decay = Math.exp(-omega * delta);
  const transient = (state.velocity + omega * offset) * delta;
  const value = target + (offset + transient) * decay;
  const velocity = (state.velocity - omega * transient) * decay;
  return Math.abs(value - target) < .00005 && Math.abs(velocity) < .0001
    ? { value: target, velocity: 0 } : { value, velocity };
}

export function presentationFrame(progress, width, height, radius, letter) {
  const t = clamp(progress);
  const titleOpacity = ease((t - .08) / .92);
  const cx = mix(width / 2, letter.cx, t);
  const rx = Math.exp(mix(Math.log(radius), Math.log(letter.rx), t));
  const clearance = (letter.stroke || 0) * .3;
  const outside = rx + (letter.stroke || 0) * t / 2;
  return {
    progress: t,
    cx,
    cy: mix(height / 2, letter.cy, t) - Math.sin(Math.PI * t) * height * .018,
    rx,
    ry: Math.exp(mix(Math.log(radius), Math.log(letter.ry), t)),
    bodyOpacity: 1 - ease(t / .4),
    adhesionOpacity: 1 - ease(t / .43),
    titleOpacity,
    titleOffset: 12 * (1 - titleOpacity),
    prefixOffset: Math.min(0, cx - outside - clearance - (letter.prefixRight ?? -Infinity)),
    suffixOffset: Math.max(0, cx + outside + clearance - (letter.suffixLeft ?? Infinity))
  };
}
