// One timeline receives vertical wheel input; outward input at endpoints stays native.
export function advanceDemo({ time, duration, deltaY, deltaX = 0, deltaMode = 0, viewport = 800, distance = 6000, ctrlKey = false, metaKey = false, shiftKey = false }) {
  if (ctrlKey || metaKey || shiftKey || !deltaY || Math.abs(deltaX) > Math.abs(deltaY)) return { time, consumed: false };
  const pixels = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? viewport : 1);
  const next = Math.max(0, Math.min(duration, time + pixels / distance * duration));
  return { time: next, consumed: next !== time };
}
