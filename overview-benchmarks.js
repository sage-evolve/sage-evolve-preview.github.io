import { t, onLanguageChange } from './i18n.js?v=bilingual-20261203';
import { models, benchmarks } from './overview-benchmarks-data.mjs?v=qwen-axis-labels-20261203-r2';

const root = document.querySelector('#overview-benchmarks');
if (root) {
  const legend = root.querySelector('.ov-benchmark-legend');
  const grid = root.querySelector('.ov-benchmark-grid');
  const legendItems = [];
  const bars = [];
  let pinnedModel = null;

  const image = (src, className) => {
    const element = document.createElement('img');
    element.src = src;
    element.alt = '';
    element.className = className;
    element.decoding = 'async';
    element.draggable = false;
    return element;
  };

  function highlight(index) {
    const selected = index ?? pinnedModel;
    for (const element of [...bars, ...legendItems]) {
      element.classList.toggle('is-muted', selected !== null && Number(element.dataset.modelIndex) !== selected);
    }
  }

  for (const indices of [[0, 1, 2, 3, 4], [5, 6]]) {
    const row = document.createElement('div');
    row.className = 'ov-legend-row';
    for (const index of indices) {
      if (index === 5) {
        const label = document.createElement('span');
        label.className = 'ov-larger-label';
        label.textContent = 'Larger models:';
        row.append(label);
      }
      const model = models[index];
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'ov-legend-item';
      item.dataset.modelIndex = index;
      item.setAttribute('aria-pressed', 'false');
      item.setAttribute('aria-label', t(`高亮 ${model.name} 在各项评测中的表现`, `Highlight ${model.name} across evaluations`));
      const swatch = document.createElement('span');
      swatch.className = 'ov-swatch';
      swatch.style.setProperty('--ov-color', model.color);
      swatch.setAttribute('aria-hidden', 'true');
      const name = document.createElement('span');
      if (index === 0) {
        const title = document.createElement('strong');
        title.textContent = model.name;
        name.append(title);
      } else {
        name.textContent = model.name;
      }
      item.append(swatch, image(model.logo, 'ov-legend-logo'), name);
      item.addEventListener('click', () => {
        pinnedModel = pinnedModel === index ? null : index;
        for (const control of legendItems) control.setAttribute('aria-pressed', String(Number(control.dataset.modelIndex) === pinnedModel));
        highlight(null);
      });
      legendItems.push(item);
      row.append(item);
    }
    legend.append(row);
  }

  const tooltip = document.createElement('div');
  tooltip.id = 'overview-benchmark-tooltip';
  tooltip.className = 'ov-benchmark-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  const tooltipModel = document.createElement('strong');
  const tooltipScore = document.createElement('span');
  tooltip.append(tooltipModel, tooltipScore);
  root.append(tooltip);

  function positionTooltip(bar, pointer) {
    const rect = bar.getBoundingClientRect();
    const tip = tooltip.getBoundingClientRect();
    const anchorX = pointer ? pointer.clientX : rect.left + rect.width / 2;
    const anchorY = pointer ? pointer.clientY : rect.top;
    const left = Math.max(12, Math.min(window.innerWidth - tip.width - 12, anchorX - tip.width / 2));
    const preferredTop = anchorY - tip.height - 16;
    const top = preferredTop > 12 ? preferredTop : Math.min(window.innerHeight - tip.height - 12, anchorY + 18);
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${Math.max(12, top)}px`;
  }

  function showTooltip(bar, benchmark, index, pointer) {
    tooltipModel.textContent = models[index].name;
    tooltipScore.textContent = `${benchmark.title} · ${benchmark.labels[index]}`;
    tooltip.hidden = false;
    bar.setAttribute('aria-describedby', tooltip.id);
    positionTooltip(bar, pointer);
  }

  function hideTooltip() {
    tooltip.hidden = true;
    for (const bar of bars) bar.removeAttribute('aria-describedby');
  }

  benchmarks.forEach((benchmark, benchmarkIndex) => {
    const panel = document.createElement('section');
    panel.className = 'ov-benchmark-panel';
    const title = document.createElement('h3');
    title.id = `ov-benchmark-${benchmarkIndex}`;
    title.textContent = benchmark.title;
    panel.setAttribute('aria-labelledby', title.id);
    const plot = document.createElement('div');
    plot.className = 'ov-benchmark-plot';
    const max = Math.max(...benchmark.values) * 1.4;
    const panelBars = [];
    models.forEach((model, index) => {
      if (index === 5) {
        const divider = document.createElement('span');
        divider.className = 'ov-benchmark-divider';
        divider.setAttribute('aria-hidden', 'true');
        plot.append(divider);
      }
      const bar = document.createElement('button');
      bar.type = 'button';
      bar.className = 'ov-bar';
      bar.classList.toggle('is-sage', index === 0);
      bar.classList.toggle('is-short', index !== 0 && benchmark.values[index] / max < .14);
      bar.tabIndex = index === 0 ? 0 : -1;
      bar.dataset.modelIndex = index;
      bar.dataset.score = benchmark.labels[index];
      bar.setAttribute('aria-label', t(`${benchmark.title}，${model.name}，${benchmark.labels[index]} 分`, `${benchmark.title}, ${model.name}, score ${benchmark.labels[index]}`));
      bar.style.setProperty('--ov-height', `${benchmark.values[index] / max * 100}%`);
      bar.style.setProperty('--ov-color', model.color);
      bar.style.setProperty('--ov-score-color', model.scoreColor);
      const fill = document.createElement('span');
      fill.className = 'ov-bar-fill';
      const score = document.createElement('span');
      score.className = 'ov-bar-score';
      score.textContent = benchmark.labels[index];
      bar.append(fill, score, image(model.logo, 'ov-bar-logo'));
      if (model.axisLabel) {
        const label = document.createElement('span');
        label.className = 'ov-bar-label';
        label.textContent = model.axisLabel;
        label.setAttribute('aria-hidden', 'true');
        bar.append(label);
      }
      bar.addEventListener('pointerenter', event => showTooltip(bar, benchmark, index, event));
      bar.addEventListener('pointermove', event => { if (!tooltip.hidden) positionTooltip(bar, event); });
      bar.addEventListener('pointerleave', hideTooltip);
      bar.addEventListener('focus', () => showTooltip(bar, benchmark, index));
      bar.addEventListener('blur', hideTooltip);
      bar.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? 6 : (index + (event.key === 'ArrowRight' ? 1 : 6)) % 7;
        panelBars.forEach((element, position) => { element.tabIndex = position === next ? 0 : -1; });
        panelBars[next].focus();
      });
      bars.push(bar);
      panelBars.push(bar);
      plot.append(bar);
    });
    panel.append(title, plot);
    grid.append(panel);
  });

  onLanguageChange(() => {
    hideTooltip();
    legendItems.forEach((item, index) => item.setAttribute('aria-label', t(`高亮 ${models[index].name} 在各项评测中的表现`, `Highlight ${models[index].name} across evaluations`)));
    bars.forEach((bar, position) => {
      const benchmark = benchmarks[Math.floor(position / models.length)];
      const index = Number(bar.dataset.modelIndex);
      bar.setAttribute('aria-label', t(`${benchmark.title}，${models[index].name}，${benchmark.labels[index]} 分`, `${benchmark.title}, ${models[index].name}, score ${benchmark.labels[index]}`));
    });
  });

  root.addEventListener('keydown', event => { if (event.key === 'Escape') hideTooltip(); });
  window.addEventListener('scroll', hideTooltip, { passive: true });
  window.addEventListener('resize', hideTooltip, { passive: true });
}
