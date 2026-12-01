import { snapshot as originalSnapshot, sceneTime as originalSceneTime, clamp } from './math-case-timeline.mjs?v=expanded-directory-1';
export { clamp };

// Every attempt and retry uses the same scene templates and source documents.
const segments = [];
let cursor = 0;
function add(phase, mode, index, duration, evolutionStep = -1) {
  segments.push({ phase, mode, index, duration, evolutionStep, at: cursor });
  cursor += duration;
}
function optimize(phase, index) {
  ['diagnosis', 'construct', 'validate', 'train'].forEach((mode, step) => add(phase, mode, index, [3600, 6200, 3600, 3000][step], step));
}
add(0, 'intro', 0, 3600);
add(1, 'attempt', 1, 5400);
optimize(1, 1);
add(1, 'retry', 1, 6000);
add(2, 'attempt', 2, 5200);
add(2, 'attempt', 3, 6000);
add(2, 'attempt', 4, 5800);
optimize(2, 4);
add(2, 'retry', 2, 4000);
add(2, 'retry', 3, 5400);
add(2, 'retry', 4, 6600);
add(3, 'attempt', 5, 6600);
optimize(3, 5);
add(3, 'retry', 5, 9600);
add(4, 'answer', 6, 6600);

export const duration = cursor;
export const evolutionSegments = segments;
export const phaseScenes = [0, 1, 2, 5, 6];
export function phaseTime(phase) { return segments.find(segment => segment.phase === phase)?.at ?? 0; }
export function isMathNearMiss(state) { return state.phase > 0 && state.phase < 4 && state.mode !== 'retry'; }

export function snapshot(time) {
  const bounded = clamp(time, 0, duration);
  let segment = segments[0];
  for (const candidate of segments) { if (candidate.at > bounded) break; segment = candidate; }
  const optimizing = ['diagnosis', 'construct', 'validate', 'train'].includes(segment.mode);
  const progress = optimizing ? 1 : clamp((bounded - segment.at) / segment.duration);
  const sourceState = originalSnapshot(originalSceneTime(segment.index, progress));
  // Last frame of a scene belongs to this scene, rather than the next one.
  const stableState = progress >= 1 && segment.index < 6
    ? originalSnapshot(originalSceneTime(segment.index, 1) - .001) : sourceState;
  const endOfAttempt = segment.index === (segment.phase === 1 ? 1 : segment.phase === 2 ? 4 : 5);
  return {
    ...stableState, phase: segment.phase, index: segment.index, progress,
    elapsed: bounded, mode: segment.mode, evolutionStep: segment.evolutionStep,
    attemptDone: segment.mode === 'attempt' && endOfAttempt && progress >= .78 || optimizing,
    retryDone: segment.mode === 'answer' || segment.mode === 'retry' && endOfAttempt && progress >= .95
  };
}
