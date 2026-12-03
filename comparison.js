import { t, onLanguageChange } from './i18n.js?v=bilingual-20261203';
import { models, comparisons } from './comparison-data.mjs?v=deepseek-advancedif-20261201';
const table = document.querySelector('#comparison-table');
const format = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rankedModelCount = 5;
const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

function renderComparison() {
  const head = element('thead');
  const header = element('tr');
  const benchmarkHeader = element('th', 'comparison-benchmark-heading', 'Benchmark');
  benchmarkHeader.scope = 'col';
  header.append(benchmarkHeader);
  models.forEach((model, index) => {
    const cell = element('th', model.featured ? 'comparison-featured' : '');
    const isReference = index >= rankedModelCount;
    if (isReference) cell.classList.add('comparison-reference');
    const label = `${model.name}${isReference ? t('，仅供参考，不参与排名', ', reference only; excluded from ranking') : ''}`;
    cell.scope = 'col';
    cell.setAttribute('aria-label', label);
    cell.title = label;
    cell.append(element('span', 'comparison-model-name', model.lines[0]));
    for (const line of model.lines.slice(1)) cell.append(element('span', 'comparison-model-version', line));
    header.append(cell);
  });
  head.append(header);
  const body = element('tbody');
  for (const benchmark of comparisons) {
      const row = element('tr');
      const name = element('th', 'comparison-benchmark-name', benchmark.name);
      name.scope = 'row';
      name.title = t(benchmark.sourceName, benchmark.sourceName.replace('（中英）', ' (Chinese–English)'));
      row.append(name);
      const maximum = Math.max(...benchmark.cells.slice(0, rankedModelCount).filter(cell => cell.value !== null).map(cell => cell.value), 0);
      benchmark.cells.forEach((cell, index) => {
        const column = element('td', models[index].featured ? 'comparison-featured' : '');
        if (cell.value === null) {
          const status = cell.status === 'pending' ? t('评测中', 'Evaluating') : '—';
          column.append(element('span', 'comparison-missing', status));
          column.setAttribute('aria-label', `${models[index].name}${t('，', ', ')}${cell.status === 'pending' ? t('评测中', 'Evaluating') : t('未记录', 'Not reported')}`);
        } else {
          const isBest = index < rankedModelCount && cell.value === maximum;
          const value = element(isBest ? 'strong' : 'span', 'comparison-score', format.format(cell.value));
          const scoreGroup = element('span', 'comparison-score-group');
          scoreGroup.append(value);
          if (cell.substituted) {
            const mark = element('sup', 'comparison-substitution', '†');
            mark.title = t(`取自 ${cell.sourceModel}，用于补齐本版本缺失的科学分数`, `Taken from ${cell.sourceModel} to fill the missing science score for this version`);
            scoreGroup.append(mark);
          }
          column.append(scoreGroup);
          column.setAttribute('aria-label', `${models[index].name}${t('，', ', ')}${format.format(cell.value)}${cell.substituted ? t(`，替代来源 ${cell.sourceModel}`, `, substituted from ${cell.sourceModel}`) : ''}${isBest ? t('，前五个模型中该项最高分', ', highest score among the first five models') : ''}`);
        }
        row.append(column);
      });
      body.append(row);
  }
  table.querySelectorAll('thead, tbody').forEach(node => node.remove());
  table.append(head, body);
}
onLanguageChange(renderComparison);
renderComparison();
