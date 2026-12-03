import {cloneOriginal, originalText} from './interactive-i18n.js?v=interactive-en-20261203';
import { createDemoReader } from './demo-interaction.js?v=shared-frame-1';
import { evolutionCases, evolutionPhases } from './reading-evolution-data.mjs?v=feedback-1';

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const chip = value => `<span>${escape(value)}</span>`;
const agentIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9M8 5.3l8 4.5"/></svg>';

export function mountFeedback(root, {
  onReview, onPause = () => {}, cases = evolutionCases, playerSelector = '.reading-player', layoutClass = 'reading-evolution-layout',
  introTitle = '从表现中，发现能力缺口',
  introCopy = '模型先完成一次尝试。外层 Agent 捕获局部失误后，启动对应的数据与训练优化。',
  completeCopy = '定位、证据与推理的反馈，汇入同一个有依据、带限定的答案。',
  domains = ['科研', '技术', '政策', '叙事'], distributionLabel = '多长度 · 多文档'
}) {
  const player = root.matches(playerSelector) ? root : root.querySelector(playerSelector);
  const layout = document.createElement('div');
  layout.className = layoutClass;
  player.before(layout);
  const aside = document.createElement('aside');
  aside.className = 'reading-feedback';
  aside.setAttribute('aria-label', '外层 Agent 能力反馈');
  aside.innerHTML = `<header class="reading-feedback-header"><span class="reading-agent-icon">${agentIcon}</span><div><span class="reading-feedback-eyebrow">SAGE EVOLVE · DATA AGENT</span><h4>能力进化反馈</h4></div></header><div class="reading-feedback-body"></div>`;
  layout.append(player, aside);
  const body = aside.querySelector('.reading-feedback-body');
  const details = createDemoReader({ host: layout.parentElement, id: `${player.id || 'reading-player'}-feedback-reader`, onOpen: onPause });
  body.addEventListener('click', event => {
    const review = event.target.closest('[data-evolution-review]');
    if (review) onReview(Number(review.dataset.evolutionReview));
    const more = event.target.closest('[data-feedback-details]');
    if (more) {
      const copy = cloneOriginal(body.querySelector('.reading-feedback-detail'));
      copy.querySelector('[data-feedback-details]')?.remove();
      details.dialog.dataset.failure=aside.dataset.failure;
      details.show(originalText(body.querySelector('.reading-feedback-current > span')) + ' · 反馈详情', copy, more);
    }
  });
  let key = '';
  return {
    layout,
    render(state) {
      const currentKey = `${state.stage}:${state.mode}:${state.attemptDone}:${state.retryDone}`;
      if (key === currentKey) return;
      key = currentKey;
      const item = cases[state.stage];
      aside.dataset.mode = state.mode;
      aside.dataset.failure = String(state.mode === 'diagnosis' || state.mode === 'attempt' && state.attemptDone);
      aside.dataset.capability = item?.key || 'idle';
      layout.dataset.mode = state.mode;
      root.dataset.modelMode = state.mode;
      if (state.stage === 0) {
        body.innerHTML = `<div class="reading-agent-standby"><span class="reading-feedback-state">等待模型尝试</span><div class="reading-agent-orbit" aria-hidden="true">${agentIcon}<i></i><i></i></div><h5>${escape(introTitle)}</h5><p>${escape(introCopy)}</p><div class="reading-capability-list">${[1, 2, 3].map(id => `<div><span>${cases[id].name}</span><span>等待观测</span></div>`).join('')}</div></div>`;
        return;
      }
      if (state.stage === 4) {
        body.innerHTML = `<div class="reading-agent-complete"><span class="reading-feedback-state">三项能力完成重试</span><div class="reading-agent-orbit" aria-hidden="true">${agentIcon}</div><h5>每一项改进，都有来处</h5><p>${escape(completeCopy)}</p><div class="reading-capability-reviews">${[1, 2, 3].map(id => `<button type="button" data-evolution-review="${id}"><span>✓</span><div><strong>${cases[id].skill}</strong><small>回看缺口与优化过程</small></div></button>`).join('')}</div></div>`;
        return;
      }
      const isAttempt = state.mode === 'attempt';
      const isRetry = state.mode === 'retry';
      const active = isRetry ? 4 : state.evolutionStep;
      const stateLabel = isAttempt ? (state.attemptDone ? '局部失误已捕获' : '等待尝试结果') : isRetry ? '反馈回流 · 正确重试' : ['缺口已识别', '构造训练样本', '核验生成样本', '汇入后训练'][active];
      const rail = `<ol class="reading-feedback-steps">${evolutionPhases.map((label, index) => `<li class="${index < active ? 'is-done' : index === active ? 'is-active' : ''}"><i aria-hidden="true">${index < active ? '✓' : ''}</i><span>${label}</span></li>`).join('')}</ol>`;
      let detail = '';
      if (isAttempt) {
        detail = state.attemptDone
          ? `<span class="reading-detail-kicker">捕获尝试结果</span><h5>${escape(item.before)}</h5><p>局部失误已出现，外层 Agent 将据此识别需要优化的能力。</p>`
          : `<span class="reading-detail-kicker">${item.name}能力观测</span><h5>先让模型完成尝试</h5><p>观察材料选择、证据判断与最终综合，保留具体行为作为诊断依据。</p>`;
      } else if (state.mode === 'diagnosis') {
        detail = `<span class="reading-detail-kicker">观察到的能力缺口</span><h5>${escape(item.weakness)}</h5><p>${escape(item.diagnosis)}</p><div class="reading-feedback-trigger">当前案例触发诊断，优化目标上升为通用能力。</div>`;
      } else if (state.mode === 'construct') {
        detail = `<span class="reading-detail-kicker">${escape(item.strategy)}</span><h5>构造可以迁移的数据</h5><p>${escape(item.construction)}</p><div class="reading-data-axes">${item.axes.map(chip).join('')}</div><div class="reading-training-sample"><h6>${escape(item.sample.title)}</h6>${item.sample.rows.map(([label, value]) => `<div><b>${escape(label)}</b><span>${escape(value)}</span></div>`).join('')}<p>${escape(item.sample.result)}</p></div><div class="reading-distribution">${domains.map(chip).join('')}${chip(distributionLabel)}</div>`;
      } else if (state.mode === 'validate') {
        detail = `<span class="reading-detail-kicker">QUALITY GATE</span><h5>验证通过，再进入训练</h5><p>检查数据能否监督目标能力，过滤不充分或存在歧义的样本。</p><ul class="reading-quality-checks">${item.checks.map(value => `<li><span>✓</span>${escape(value)}</li>`).join('')}</ul><div class="reading-feedback-trigger">训练样本独立构造，不使用当前评测题原文。</div>`;
      } else if (state.mode === 'train') {
        detail = `<span class="reading-detail-kicker">ADDED TO TRAINING</span><h5>将验证后的样本汇入后训练</h5><div class="reading-training-absorb" aria-hidden="true"><i></i><i></i><i></i>${agentIcon}</div><div class="reading-training-slice">${escape(item.training)}</div><p>定向数据形成训练切片，完成历史后训练后，返回同一能力点检验行为变化。</p>`;
      } else {
        detail = `<span class="reading-detail-kicker">EVOLVED MODEL · CORRECT RETRY</span><h5>${escape(item.skill)}</h5><p>${escape(item.gain)}</p><div class="reading-feedback-comparison"><div><span>首次尝试</span><p>${escape(item.before)}</p></div><div><span>进化后重试</span><p>${escape(item.after)}</p></div></div><span class="reading-gain-label">✓ ${escape(item.skill)}</span>`;
      }
      body.innerHTML = `<div class="reading-feedback-current"><span>${item.name}能力</span><span class="reading-feedback-state">${stateLabel}</span></div>${rail}<section class="reading-feedback-detail" aria-label="当前反馈步骤">${detail}<button type="button" class="demo-reader-button demo-feedback-more" data-feedback-details>${state.mode === 'construct' ? '查看样本详情' : '查看完整反馈'}</button></section>`;
    }
  };
}
