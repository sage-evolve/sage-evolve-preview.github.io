import { scenes } from './math-case-data.mjs?v=expanded-directory-1';

export const starts = scenes.map((_, index) => scenes.slice(0, index).reduce((sum, scene) => sum + scene.duration, 0));
export const duration = scenes.reduce((sum, scene) => sum + scene.duration, 0);
export const phaseScenes = [0, 1, 2, 5, 6];
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));

export function snapshot(time) {
  const bounded = clamp(time, 0, duration);
  let index = 0;
  while (index < scenes.length - 1 && bounded >= starts[index + 1]) index++;
  const scene = scenes[index];
  const progress = clamp((bounded - starts[index]) / scene.duration);
  const acquired = [];
  if (bounded >= starts[2] + scenes[2].duration * .54) acquired.push('E1');
  if (bounded >= starts[3] + scenes[3].duration * .52) acquired.push('E2');
  if (bounded >= starts[4] + scenes[4].duration * .56) acquired.push('E3');
  return { index, phase: scene.phase, progress, acquired, elapsed: bounded, scene };
}

export function sceneTime(index, progress = .84) {
  return starts[index] + scenes[index].duration * clamp(progress);
}
