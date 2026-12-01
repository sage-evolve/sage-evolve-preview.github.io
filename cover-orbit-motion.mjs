const TAU = Math.PI * 2;
const ease = value => { const t = Math.max(0, Math.min(1, value)); return t * t * t * (t * (t * 6 - 15) + 10); };
const harmonic = (a, b) => 2 * a * b / (a + b);
const hermite = (a, b, va, vb, duration, progress) => {
  const t = Math.max(0, Math.min(1, progress)), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * va * duration
    + (-2 * t3 + 3 * t2) * b + (t3 - t2) * vb * duration;
};

export const HOLD_SECONDS = 1.3;
export const TRIP = Object.freeze({ out: 1.35, orbit: .95, in: 1.4, total: 3.7, turn: Math.PI / 2 });

export function polarAngle(x, y) {
  return ((Math.atan2(y, x) + Math.PI / 2 + TAU) % TAU) - Math.PI / 2;
}

export function makeRoute(x, y, targetX, targetY, lane = 0, departDelay = 0, arrivalDelay = 0) {
  const angle = polarAngle(x, y);
  const targetAngle = polarAngle(targetX, targetY);
  let delta = ((targetAngle - angle) % TAU + TAU) % TAU;
  if (delta < TRIP.turn + .3) delta += TAU;
  const entry = (delta - TRIP.turn) * .48;
  const exit = delta - TRIP.turn - entry;
  const v1 = harmonic(entry / TRIP.out, TRIP.turn / TRIP.orbit);
  const v2 = harmonic(TRIP.turn / TRIP.orbit, exit / TRIP.in);
  return {
    angle, radius: Math.hypot(x, y), targetRadius: Math.hypot(targetX, targetY),
    delta, entry, v1, v2,
    ringRadius: 1 + lane,
    departDelay: Math.min(.18, Math.max(0, departDelay)),
    arrivalDelay: Math.min(.18, Math.max(0, arrivalDelay))
  };
}

// Monotone Hermite angles preserve clockwise motion and angular velocity at both
// handoffs. Quintic radial easing provides the slower, viscous release from each edge.
export function sampleTrip(time, route) {
  let angle = route.angle, radius, ring;
  if (time < TRIP.out) {
    const progress = ease((time - route.departDelay) / (TRIP.out - .18));
    angle = hermite(route.angle, route.angle + route.entry, 0, route.v1, TRIP.out, time / TRIP.out);
    radius = route.radius + (route.ringRadius - route.radius) * progress;
    ring = progress;
  } else if (time < TRIP.out + TRIP.orbit) {
    const progress = Math.max(0, Math.min(1, (time - TRIP.out) / TRIP.orbit));
    angle = hermite(route.angle + route.entry, route.angle + route.entry + TRIP.turn,
      route.v1, route.v2, TRIP.orbit, progress);
    radius = route.ringRadius;
    ring = 1;
  } else {
    const progress = ease((time - TRIP.out - TRIP.orbit - route.arrivalDelay) / (TRIP.in - .18));
    angle = hermite(route.angle + route.entry + TRIP.turn, route.angle + route.delta,
      route.v2, 0, TRIP.in, (time - TRIP.out - TRIP.orbit) / TRIP.in);
    radius = route.ringRadius + (route.targetRadius - route.ringRadius) * progress;
    ring = 1 - progress;
  }
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, angle, radius, ring };
}
