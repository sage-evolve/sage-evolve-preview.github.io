import { t, onLanguageChange } from './i18n.js?v=bilingual-20261203';
import { stages, benchmarks } from './evolution-data.mjs?v=named-baseline-20261203';

const grid = document.querySelector('#evolution-grid');
const ns = 'http://www.w3.org/2000/svg';
const score = value => value.toFixed(2);
let view = 'best';
const chartViews = [];
const stageLabel = stage => t(stage.label, stage.iteration === 0 ? stage.label : stage.iteration === 1 ? 'Compressed-data baseline' : `Iteration ${stage.iteration}`);
const stageKey = stage => t(stage.key, stage.unnamed ? stage.key.replace('未命名版本（CSV ', 'Unnamed version (CSV column ').replace(' 列）', ')') : stage.key.replace('基线', 'baseline'));
const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const svgElement = (tag, attrs, text) => {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
};

for (const [index, benchmark] of benchmarks.entries()) {
  const { name, values: rawValues } = benchmark;
  let bestIndex = 0;
  const bestIndices = rawValues.map((value, iteration) => {
    if (value > rawValues[bestIndex]) bestIndex = iteration;
    return bestIndex;
  });
  const bestValues = bestIndices.map(iteration => rawValues[iteration]);
  let values = bestValues;
  const base = rawValues[0];
  const lastIteration = stages.length - 1;
  const article = element('article', 'evolution-chart');
  const heading = element('div', 'evolution-chart-heading');
  const title = element('h3', '', name);
  title.id = `evolution-bench-${index}`;
  const gain = element('span', 'evolution-chart-gain');
  heading.append(title, gain);
  article.append(heading);

  const width = 320, height = 238;
  const left = 40, right = 309, top = 24, bottom = 183;
  // Keep identical axes in both views so switching changes only the observations.
  const minimum = Math.min(...rawValues), maximum = Math.max(...rawValues);
  const span = Math.max(maximum - minimum, 8);
  const roughStep = span / 3;
  const power = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 5, 10].map(value => value * power).find(value => value >= roughStep);
  const low = Math.max(0, Math.floor((minimum - span * .08) / step) * step);
  const high = Math.min(100, Math.ceil((maximum + span * .08) / step) * step);
  const x = iteration => left + iteration / (stages.length - 1) * (right - left);
  const y = value => bottom - (value - low) / (high - low) * (bottom - top);
  const svg = svgElement('svg', {
    class: 'evolution-plot', viewBox: `0 0 ${width} ${height}`, tabindex: 0,
    role: 'group', 'aria-roledescription': t('交互式阶梯折线图', 'Interactive step chart'),
  });
  const svgTitle = svgElement('title', {});
  svg.append(svgTitle);
  svg.append(svgElement('text', { x: left, y: 13, class: 'evolution-axis-label' }, 'score'));
  const scoreTicks = [low, (low + high) / 2, high];
  for (const tick of scoreTicks) {
    svg.append(svgElement('line', { x1: left, x2: right, y1: y(tick), y2: y(tick), class: 'evolution-gridline' }));
    svg.append(svgElement('text', { x: left - 10, y: y(tick) + 5, 'text-anchor': 'end', class: 'evolution-tick evolution-score-tick' }, tick));
  }
  svg.append(svgElement('path', { d: `M${left} ${top}V${bottom}H${right}`, class: 'evolution-axis' }));
  const iterationTicks = [0, Math.round(lastIteration / 2), lastIteration];
  for (const tick of iterationTicks) {
    svg.append(svgElement('line', { x1: x(tick), x2: x(tick), y1: bottom, y2: bottom + 5, class: 'evolution-axis' }));
    svg.append(svgElement('text', { x: x(tick), y: bottom + 24, 'text-anchor': 'middle', class: 'evolution-tick evolution-iteration-tick' }, tick));
  }
  svg.append(svgElement('text', { x: (left + right) / 2, y: height - 5, 'text-anchor': 'middle', class: 'evolution-axis-label' }, 'iter'));
  svg.append(svgElement('line', { x1: left, x2: right, y1: y(base), y2: y(base), class: 'evolution-baseline' }));
  const line = svgElement('path', { class: 'evolution-line' });
  svg.append(line);
  const guide = svgElement('line', { x1: x(lastIteration), x2: x(lastIteration), y1: top, y2: bottom, class: 'evolution-guide', visibility: 'hidden' });
  svg.append(guide);
  const dots = values.map((value, iteration) => {
    const dot = svgElement('circle', { cx: x(iteration), cy: y(value), r: iteration === lastIteration ? 4.5 : 3.3, class: `evolution-point${iteration === 0 ? ' evolution-point-base' : ''}` });
    svg.append(dot);
    return dot;
  });

  const tooltip = element('div', 'evolution-tooltip');
  tooltip.hidden = true;
  tooltip.setAttribute('role', 'tooltip');
  const announcement = element('p', 'evolution-sr');
  announcement.setAttribute('aria-live', 'polite');
  let active = lastIteration;
  function hide() {
    tooltip.hidden = true;
    guide.setAttribute('visibility', 'hidden');
    dots.forEach(dot => dot.classList.remove('evolution-point-active'));
  }
  function show(iteration, announce = false) {
    active = iteration;
    const stage = stages[iteration];
    const label = t(`${stage.label} · ${view === 'best' ? '最高 ' : ''}${score(values[iteration])} 分`, `${stageLabel(stage)} · ${view === 'best' ? 'Best: ' : ''}${score(values[iteration])}`);
    const details = view === 'best'
      ? [element('span', '', t(`本轮实际：${score(rawValues[iteration])} 分`, `This iteration: ${score(rawValues[iteration])}`))]
      : [element('span', '', stageKey(stage))];
    tooltip.replaceChildren(element('strong', '', label), ...details);
    tooltip.hidden = false;
    guide.setAttribute('x1', x(iteration));
    guide.setAttribute('x2', x(iteration));
    guide.setAttribute('visibility', 'visible');
    dots.forEach((dot, point) => dot.classList.toggle('evolution-point-active', point === iteration));
    const rect = svg.getBoundingClientRect();
    const scale = rect.width / width;
    const idealLeft = x(iteration) * scale - tooltip.offsetWidth / 2;
    tooltip.style.left = `${Math.max(6, Math.min(article.clientWidth - tooltip.offsetWidth - 6, idealLeft))}px`;
    tooltip.style.top = `${rect.top - article.getBoundingClientRect().top + Math.max(0, y(values[iteration]) * scale - tooltip.offsetHeight - 12)}px`;
    if (announce) announcement.textContent = `${name}，${label}，${details.map(detail => detail.textContent).join('，')}`;
  }
  values.forEach((value, iteration) => {
    const previous = iteration === 0 ? left - 8 : (x(iteration - 1) + x(iteration)) / 2;
    const next = iteration === lastIteration ? right + 8 : (x(iteration) + x(iteration + 1)) / 2;
    const hit = svgElement('rect', { x: previous, y: top, width: next - previous, height: bottom - top, class: 'evolution-hit', 'aria-hidden': 'true' });
    hit.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') show(iteration); });
    hit.addEventListener('click', () => show(iteration));
    svg.append(hit);
  });
  svg.addEventListener('pointerleave', () => { if (document.activeElement !== svg) hide(); });
  svg.addEventListener('focus', () => show(active, true));
  svg.addEventListener('blur', hide);
  svg.addEventListener('keydown', event => {
    let iteration;
    if (event.key === 'ArrowLeft') iteration = Math.max(0, active - 1);
    if (event.key === 'ArrowRight') iteration = Math.min(lastIteration, active + 1);
    if (event.key === 'Home') iteration = 0;
    if (event.key === 'End') iteration = lastIteration;
    if (event.key === 'Escape') { hide(); return; }
    if (iteration !== undefined) { event.preventDefault(); show(iteration, true); }
  });
  function updateView() {
    hide();
    announcement.textContent = '';
    values = view === 'best' ? bestValues : rawValues;
    const latest = values.at(-1);
    const label = view === 'best' ? t('历轮最高', 'Best so far') : t('每轮实际', 'Per-iteration score');
    const difference = latest - base;
    gain.textContent = `${difference >= 0 ? '+' : '−'}${score(Math.abs(difference))}`;
    gain.title = t(`${label}相对 ${stages[0].label} 的变化`, `${label}: change relative to ${stageLabel(stages[0])}`);
    line.setAttribute('d', values.map((value, iteration) => iteration === 0 ? `M${x(0)} ${y(value)}` : `H${x(iteration)}V${y(value)}`).join(''));
    dots.forEach((dot, iteration) => dot.setAttribute('cy', y(values[iteration])));
    svgTitle.textContent = t(`${name} ${label}表现曲线`, `${name}: ${label}`);
    svg.setAttribute('aria-roledescription', t('交互式阶梯折线图', 'Interactive step chart'));
    svg.setAttribute('aria-label', t(`${name}，${label}视图：${stages[0].label} ${score(base)}，迭代 ${lastIteration} ${score(latest)}。左右方向键查看各轮得分，Home 和 End 查看首尾。`, `${name}, ${label}: ${stageLabel(stages[0])} ${score(base)}, iteration ${lastIteration} ${score(latest)}. Use Left and Right to inspect scores; Home and End jump to the first and last iterations.`));
  }
  article.append(svg, tooltip, announcement);
  grid.append(article);
  chartViews.push(updateView);
  updateView();
}

const viewToggle = document.querySelector('#evolution-view-toggle');
function updateEvolutionLanguage() {
  const raw = view === 'raw';
  viewToggle.setAttribute('aria-pressed', String(raw));
  viewToggle.textContent = raw ? t('查看历轮最高', 'Show best so far') : t('查看每轮表现', 'Show each iteration');
  viewToggle.setAttribute('aria-label', raw ? t('显示历轮最高表现', 'Show best performance so far') : t('显示每轮实际表现', 'Show actual performance at each iteration'));
  document.querySelector('#evolution-legend-label').textContent = raw ? t('每轮实际得分', 'Per-iteration score') : t('历轮最高', 'Best so far');
  chartViews.forEach(update => update());
}
viewToggle.addEventListener('click', () => {
  view = view === 'best' ? 'raw' : 'best';
  updateEvolutionLanguage();
});
onLanguageChange(updateEvolutionLanguage);
updateEvolutionLanguage();
