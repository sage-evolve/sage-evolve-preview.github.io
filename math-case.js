import {onLanguageChange} from './i18n.js?v=bilingual-20261203';
import { bookTree, bookSections, bookMeta } from './math-book-index.mjs?v=book-a-1';
import { mountDemoTransport, createDemoReader } from './demo-interaction.js?v=shared-frame-1';
import { textbookTree, evidence } from './math-case-data.mjs?v=expanded-directory-1';
import { duration, clamp, snapshot, phaseTime, isMathNearMiss } from './math-evolution-timeline.mjs?v=math-feedback-1';
import { mathEvolutionCases } from './math-evolution-data.mjs?v=math-feedback-1';
import { mountFeedback } from './reading-feedback.js?v=interactive-en-20261203';

const root = document.querySelector('#math-learning-case');
const $ = selector => root.querySelector(selector);
const board = $('#math-learning-scroll');
const space = $('.scroll-space');
const sceneRoot = $('#math-scene');
const tree = $('#math-textbook-tree');
const reader = $('#math-source-reader');
const readerPane = $('#math-reader-pane');
const readerToggle = $('[data-reader-toggle]');
const tabs = [...root.querySelectorAll('[data-phase]')];
const playButton = $('[data-play]');
const replayButton = $('[data-replay]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const playbackRate = 2;
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#math-i-${name}"/></svg>`;
const sourceMap = Object.fromEntries(evidence.map(item => [item.id, item]));
const sectionMap = Object.fromEntries(evidence.map(item => [item.section, item.id]));
const phaseNames = ['读题', '定位', '证据', '推理', '答案'];
const sourceChip = id => `<button type="button" class="source-chip source-${id}" data-source="${id}" aria-controls="math-detail-reader" aria-label="查看 ${id} ${sourceMap[id].title}原文">${id}</button>`;
const math = (content, label = '') => `<math${label ? ` aria-label="${escape(label)}"` : ''}>${content}</math>`;
const pTerm = (sub, arg = '0') => `<msub><mi>p</mi><mrow>${sub}</mrow></msub><mo>(</mo><mn>${arg}</mn><mo>)</mo>`;
const returnEstimate = math(`${pTerm('<mn>2</mn><mi>m</mi>')}<mo>≍</mo><msup><mi>m</mi><mrow><mo>−</mo><mfrac><mi>d</mi><mn>2</mn></mfrac></mrow></msup>`, '第 2m 步返回原点的概率与 m 的负 d 除以二次方同阶');
const sumAtOrigin = math('<munderover><mo>∑</mo><mrow><mi>n</mi><mo>=</mo><mn>0</mn></mrow><mo>∞</mo></munderover><msub><mi>p</mi><mi>n</mi></msub><mo>(</mo><mn>0</mn><mo>,</mo><mn>0</mn><mo>)</mo>', '各步返回原点的概率之和');
const series = math('<munderover><mo>∑</mo><mrow><mi>m</mi><mo>=</mo><mn>1</mn></mrow><mo>∞</mo></munderover><msup><mi>m</mi><mrow><mo>−</mo><mfrac><mi>d</mi><mn>2</mn></mfrac></mrow></msup>', 'm 的负 d 除以二次方的级数');

let state = snapshot(0), elapsed = 0, playing = false, started = false, inView = false;
let animation = 0, clock = 0, baseTime = 0, expectedScroll = 0, scrollFrame = 0, resizeFrame = 0;
let manualSource = null, manualSection = null, sourceKey = '', treeKey = '', sceneIndex = -1, analysisKey = '';
let geometry = [], resumeVisible = false, readerOpen = false;
let furthestPhase = 1, transport, bookRequest = 0;
const feedback = mountFeedback(root, {
  onReview: phase => selectPhase(phase), onPause: () => pause(), cases: mathEvolutionCases,
  playerSelector: '.learning-case', layoutClass: 'math-evolution-layout',
  introTitle: '从查阅知识，到可靠应用',
  introCopy: '先观察模型如何选章节、学定理、接证明，再针对具体缺口构造数据并完成重试。',
  completeCopy: '教材导航、定理学习与证明构建的反馈，共同支撑有来源、条件完整的知识应用。',
  domains: ['概率', '分析', '算法', '数值'], distributionLabel: '多章节 · 多条件'
});
const detailReader = createDemoReader({host:root.closest('#math-demo'),id:'math-detail-reader',onOpen:()=>pause(),onClose:()=>{bookRequest++;readerOpen=false;readerToggle.setAttribute('aria-expanded','false');}});
readerPane.remove();
reader.removeAttribute('tabindex');
readerToggle.setAttribute('aria-controls','math-detail-reader');
readerToggle.setAttribute('aria-label', '查看教材原文');
tree.removeAttribute('tabindex');tree.setAttribute('aria-label','跟随演示展示当前章节');
const tocButton=document.createElement('button');tocButton.type='button';tocButton.className='demo-reader-button';tocButton.textContent='完整教材';tocButton.setAttribute('aria-haspopup','dialog');
const tocFooter=document.createElement('div');tocFooter.className='demo-toc-footer';tocFooter.append(tocButton);$('#math-textbook-pane').append(tocFooter);
tocButton.addEventListener('click',()=>openDirectory(tocButton));
const modeNames={intro:'任务计划',attempt:'首次尝试',diagnosis:'缺口诊断',construct:'构造数据',validate:'质量验证',train:'训练吸收',retry:'正确重试',answer:'最终答案'};
transport=mountDemoTransport({layout:feedback.layout,toolbar:$('.player-toolbar'),board,duration,getTime:()=>elapsed,pause:()=>pause(),seek:time=>{manualSource=manualSection=null;seek(time);},labelAt:time=>{const item=snapshot(time);return `${phaseNames[item.phase]} · ${modeNames[item.mode]}`;}});
detailReader.dialog.addEventListener('click',event=>{const bookSection=event.target.closest('[data-book-section]');if(bookSection){openBookSection(bookSection.dataset.bookSection);return;}if(event.target.closest('[data-book-directory]')){openDirectory(tocButton);return;}const section=event.target.closest('[data-section]');if(section){manualSection=section.dataset.section;manualSource=sectionMap[manualSection]||null;sourceKey='';renderReader(manualSource);setReaderOpen(true,{trigger:tocButton});}});

function treeHTML(nodes, depth = 0, complete = false) {
  return `<ul class="toc-level toc-depth-${depth}">${nodes.map(node => {
    if (node.children) {
      const short = node.id === 'A' ? '随机过程导论' : node.id === 'B' ? 'Random Walk' : node.title;
      return `<li><details class="toc-branch ${depth === 0 ? 'toc-book' : ''}" data-node="${node.id}"><summary title="${escape(node.title)}">${depth === 0 ? `<span class="book-volume">${node.id} 卷</span>` : ''}<span>${escape(short)}</span>${depth === 0 ? `<span class="book-chapter-count">${node.chapterCount ?? node.children.length} ${node.id === 'A' || node.id === 'B' ? '章' : '项'}</span>` : ''}</summary>${complete && node.hasContent ? `<button type="button" class="book-chapter-intro" data-book-section="${node.id}">阅读${/^A:\d+$/.test(node.id)?'本章':'本节'}导读</button>` : ''}${treeHTML(node.children, depth + 1, complete)}</details></li>`;
    }
    return `<li><button type="button" class="toc-leaf" ${complete ? 'data-book-section' : 'data-section'}="${node.id}" title="${escape(node.title)}"><span>${escape(node.title)}</span>${sectionMap[node.id] ? `<span class="toc-citation">${sectionMap[node.id]}</span>` : ''}</button></li>`;
  }).join('')}</ul>`;
}
tree.innerHTML = treeHTML(textbookTree);

function latticeHTML() {
  let circles = '';
  for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) circles += `<circle class="lattice-node ${(x + y) % 2 ? 'is-odd' : 'is-even'}" cx="${130 + x * 32}" cy="${82 + y * 28}" r="4"/>`;
  return `<svg class="lattice" viewBox="0 0 260 166" role="img" aria-label="格点游走路径示意，两类格点交替，原点突出显示"><g>${circles}</g><path class="lattice-path" d="M130 82H162V110H130V82V54V82" pathLength="1"/><circle class="lattice-origin" cx="130" cy="82" r="9"/><circle class="lattice-walker" cx="130" cy="82" r="6"/><text x="113" y="103">0</text></svg>`;
}

function renderScene(index) {
  if (isMathNearMiss(state) && [1, 4].includes(index)) return nearMissScene(index);
  if (index === 0) return `<section class="read-scene"><div class="read-lattice">${latticeHTML()}</div><div class="task-goals"><span class="scene-caption">从整数格原点出发</span><h4>要判断的是返回多少次</h4><div class="task-goal goal-infinite"><b>d = 1, 2</b><strong>无穷多次返回</strong></div><div class="task-goal goal-finite"><b>d ≥ 3</b><strong>仅有限次访问</strong></div></div></section>`;
  if (index === 1) return `<section class="route-scene"><div class="book-selection"><span class="book-cover">${icon('book')}<b>A 卷</b></span><div><h4>随机过程导论</h4><p>依据状态空间选择章节</p></div></div><div class="chapter-route"><div class="route-node route-scan">有限马尔可夫链</div><div class="route-node route-current">可数马尔可夫链</div><div class="route-node route-target">§2.2 常返和非常返</div></div></section>`;
  if (index === 2) return `<section class="criterion-scene"><article class="paper-card criterion-paper"><div class="paper-heading"><h4>常返和非常返</h4>${sourceChip('E1')}</div><p>非常返 <mark>当且仅当</mark> 返回次数的期望有限。</p><div class="formula">${sumAtOrigin}<span> &lt; ∞</span></div></article><div class="knowledge-gap">${icon('puzzle')}<div><span>仍需补充</span><strong>返回原点的概率估计</strong></div></div></section>`;
  if (index === 3) return `<section class="search-scene"><div class="search-query">${icon('search')}<code id="math-typed-query"></code></div><div class="parity-explainer">${latticeHTML()}<p><strong id="math-walk-step">第 0 步</strong><span>两类格点交替；移动 2、4、6……步后才可能返回原点。</span></p></div><div class="search-hits"><article class="search-hit" data-hit="E2"><div><b>B:1.1 · Basic definitions</b><p>解释二部游走的定义。</p></div>${sourceChip('E2')}</article><article class="search-hit is-relevant" data-hit="E3"><div><b>B:2.1 · Introduction</b><p>正文将二部游走与局部概率估计联系起来。</p></div>${sourceChip('E3')}</article></div></section>`;
  if (index === 4) return `<section class="theorem-scene"><article class="paper-card theorem-paper"><div class="paper-heading"><h4>定理 2.1.3 · 式 (2.8)</h4>${sourceChip('E3')}</div><p>比较相邻两步的点概率与高斯近似：</p><div class="formula adjacent-formula"><span class="adjacent-pair">p<sub>n</sub>(x) + p<sub>n+1</sub>(x)</span><span> − 2p̄<sub>n</sub>(x)</span></div><div class="theorem-checks"><span data-check="0">${icon('check')}均值为零</span><span data-check="1">${icon('check')}步长有界</span><span data-check="2">${icon('check')}协方差非退化</span></div></article><div class="applied-estimate"><span>本题取 x = 0，n = 2m</span><div class="formula">${returnEstimate}</div></div></section>`;
  if (index === 5) return `<section class="proof-scene"><div class="proof-origins">${['E1', 'E2', 'E3'].map(id => `<button type="button" class="proof-origin source-${id}" data-origin="${id}" data-source="${id}" aria-controls="math-detail-reader"><b>${id}</b><span>${sourceMap[id].title}</span></button>`).join('')}</div><svg class="proof-lines" aria-hidden="true"></svg><div class="proof-steps"><article class="proof-step" data-proof="0"><h4>返回判据 ${sourceChip('E1')}</h4><div class="formula">${sumAtOrigin}<span> = E[N]</span></div></article><article class="proof-step" data-proof="1"><h4>奇数项为零 ${sourceChip('E2')}${sourceChip('E3')}</h4><div class="cancellation"><span>p<sub>2m</sub>(0) + </span><span class="odd-term">p<sub>2m+1</sub>(0)<i>0</i></span></div><div class="compact-estimate">${returnEstimate}</div></article><article class="proof-step" data-proof="2"><h4>代回判据，比较级数 ${sourceChip('E1')}${sourceChip('E3')}</h4><div class="formula">${series}</div></article></div></section>`;
  return `<section class="answer-scene"><h4>维数决定级数是否收敛</h4><div class="dimension-cards"><article class="dimension-card dimension-one"><h5>一维</h5><div class="dimension-formula">${math('<mfrac><mn>1</mn><msqrt><mi>m</mi></msqrt></mfrac>')}</div><span class="series-state">发散</span><strong>无限次返回</strong></article><article class="dimension-card dimension-two"><h5>二维</h5><div class="dimension-formula">${math('<mfrac><mn>1</mn><mi>m</mi></mfrac>')}</div><span class="series-state">发散</span><strong>无限次返回</strong></article><article class="dimension-card dimension-many"><h5>三维及以上</h5><div class="dimension-formula">${math('<mfrac><mn>1</mn><msup><mi>m</mi><mi>α</mi></msup></mfrac>')}<small>α &gt; 1</small></div><span class="series-state">收敛</span><strong>有限次访问</strong></article></div><p class="answer-qualification">结论均为几乎必然意义下的返回行为。 ${sourceChip('E1')}${sourceChip('E3')}</p></section>`;
}

function nearMissScene(index) {
  if (index === 1) return `<section class="math-near-scene"><div class="math-task-condition"><span>已识别的目标</span><h4>判断返回原点的次数</h4><p>任务条件：ℤᵈ，状态空间无穷。</p></div><div class="math-candidate-section"><span>按相似标题选择</span><h4>A 卷 · 第 1 章 有限马尔可夫链</h4><strong>§1.4 返回次数</strong><p>标题与目标相关，暂列为所用章节。</p></div><div class="math-near-flag"><b>局部失误 · 范围未核验</b><p>找到了“返回次数”，但有限状态章节的适用范围与本题不一致。</p></div></section>`;
  return `<section class="math-near-scene"><article class="paper-card math-theorem-near"><div class="paper-heading"><h4>已找到局部概率估计</h4>${sourceChip('E3')}</div><p>原式估计相邻两步的点概率之和：</p><div class="math-original-object">p<sub>n</sub>(0) + p<sub>n+1</sub>(0)</div><div class="theorem-checks"><span data-check="0">${icon('check')}均值为零</span><span data-check="1">${icon('check')}步长有界</span><span data-check="2">${icon('check')}协方差非退化</span><span class="math-unchecked">周期条件未核验</span></div></article><div class="math-candidate-section"><span>模型改写 · 待核验</span><div class="math-wrong-formula">p<sub>n</sub>(0) ≍ n<sup>−d/2</sup><small>对所有 n</small></div></div><div class="math-near-flag"><b>局部失误 · 估计对象改变</b><p><span class="math-near-full">奇数时刻不能返回原点，“对所有 n”的单步改写并不成立。</span><span class="math-near-short">奇数项为零，单步改写不成立。</span></p></div></section>`;
}

function appendProofBridge(nearMiss) {
  const proof = sceneRoot.querySelector('.proof-scene');
  if (!proof) return;
  proof.classList.add('math-proof-with-bridge');
  const bridge = document.createElement('div');
  bridge.className = `math-proof-bridge ${nearMiss ? 'is-incomplete' : 'is-complete'}`;
  bridge.innerHTML = nearMiss
    ? '<b>模型桥接 · 独立性未核验</b><p>级数发散，直接套用第二 Borel–Cantelli 引理，推出无限次返回。</p><span>返回事件存在依赖，这一步的前提尚未满足。</span>'
    : '<b>补全“几乎必然”的论证</b><p>N：含起点访问次数；q：返回概率。</p><span>强马尔可夫性给出 P(N ≥ k) = q<sup>k−1</sup>，再由返回判据完成概率结论。</span>';
  proof.append(bridge);
}

function sourceFormula(id) {
  if (id === 'E1') return math('<munderover><mo>∑</mo><mrow><mi>n</mi><mo>=</mo><mn>0</mn></mrow><mo>∞</mo></munderover><msub><mi>p</mi><mi>n</mi></msub><mo>(</mo><mi>x</mi><mo>,</mo><mi>x</mi><mo>)</mo><mo>&lt;</mo><mo>∞</mo>');
  if (id === 'E2') return math('<msub><mi>p</mi><mrow><mn>2</mn><mi>m</mi><mo>+</mo><mn>1</mn></mrow></msub><mo>(</mo><mn>0</mn><mo>)</mo><mo>=</mo><mn>0</mn>');
  return math('<mo>|</mo><msub><mi>p</mi><mi>n</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>+</mo><msub><mi>p</mi><mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>−</mo><mn>2</mn><msub><mover><mi>p</mi><mo>¯</mo></mover><mi>n</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>|</mo>');
}
function renderReader(id) {
  const key = `${id || 'task'}:${manualSection || ''}`;
  if (key === sourceKey) return;
  sourceKey = key;
  reader.scrollTop = 0;
  delete reader.dataset.source;
  if (!id && manualSection) {
    const node = findSection(manualSection);
    reader.innerHTML = `<div class="reader-heading">${icon('book')}<span>目录章节</span></div><h3>${escape(node?.title || manualSection)}</h3><p class="reader-application">该章节属于展示选本的目录；本次轨迹未读取此节。</p>`;
    return;
  }
  if (!id) {
    reader.innerHTML = `<div class="reader-heading">${icon('book')}<span>查阅材料</span></div><h3>尚未查阅教材</h3><p class="reader-application">播放或滚动推进查书过程后，可在这里查看对应的教材段落与公式。</p>`;
    return;
  }
  const item = sourceMap[id];
  const quote = escape(item.quote).replace('当且仅当', '<mark>当且仅当</mark>').replace('bipartite', '<mark>bipartite</mark>').replace('aperiodic', '<mark>aperiodic</mark>');
  const titles = {E1:'A 卷 · §2.2 常返和非常返', E2:'B 卷 · §1.1 Basic definitions', E3:'B 卷 · §2.1 Introduction'};
  const application = {E1:'在本题取 x = 0，求和式等于访问原点的期望次数。需要继续确定每一项的概率量级。', E2:'二部游走在两类格点间交替。本题走奇数步时不可能返回原点，因此需要估计偶数时刻的点概率。', E3:'原式 (2.8) 比较相邻两步概率之和与高斯近似。取原点和偶数时刻，利用奇数项为零，得到所需的返回概率估计。'};
  reader.innerHTML = `<div class="reader-heading">${icon('book')}<span>${id} · 原文详情</span></div><h3>${titles[id]}</h3>${id === 'E3' ? `<p class="reader-context">${escape(item.quoteContext)} S*<sub>n</sub> = S<sub>2n</sub>，并说明其</p>` : ''}<blockquote${id !== 'E1' ? ' lang="en"' : ''}>${quote}</blockquote><p class="reader-formula-label">${id === 'E1' ? '原文紧随其后的公式' : id === 'E2' ? '用于本题' : '原式 (2.8) 左端'}</p><div class="reader-formula">${sourceFormula(id)}</div><div class="reader-application">${application[id]}${id === 'E3' ? `<div class="reader-derived">${returnEstimate}</div>` : ''}</div>${id === 'E1' ? '<button type="button" class="demo-reader-button" data-book-section="A:2.2">阅读 2.2 节完整正文</button>' : ''}`;
  reader.dataset.source = id;
}
function findSection(id, nodes = textbookTree) {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = node.children && findSection(id, node.children);
    if (found) return found;
  }
  return null;
}
function autoSource(next) {
  if (next.index >= 5) return 'E3';
  if (next.acquired.includes('E3')) return 'E3';
  if (next.acquired.includes('E2')) return 'E2';
  if (next.acquired.includes('E1')) return 'E1';
  return null;
}
function updateTree(next) {
  const {index, progress:p} = next;
  const open = new Set();
  if (index >= 1 && (index > 1 || p >= .24)) open.add('A');
  if (index === 1 && p >= .34 && p < .55) open.add('A:1');
  if (index >= 1 && (index > 1 || p >= .55)) open.add('A:2');
  if (index >= 3 && (index > 3 || p >= .28)) ['B', 'B:1', 'B:2'].forEach(id => open.add(id));
  let focus = index === 0 ? '' : index <= 2 ? 'A:2.2' : index === 3 && p < .7 ? 'B:1.1' : 'B:2.1';
  if (index === 1 && p < .34) focus = '';
  if (index === 1 && isMathNearMiss(next)) { open.clear(); open.add('A'); open.add('A:1'); focus = p >= .25 ? 'A:1.4' : ''; }
  const key = [...open].join(',') + ':' + focus;
  if (key === treeKey) return;
  treeKey = key;
  if (!focus) {
    tree.innerHTML = `<b class="demo-toc-book">A 卷 · 随机过程导论</b><span class="demo-toc-chapter">${bookMeta.chapterCount} 章（含预备知识） · ${bookMeta.sectionCount} 节</span><span class="demo-toc-chapter">点击完整教材，可按章节阅读全文。</span>`;
    return;
  }
  const book = textbookTree.find(node => focus.startsWith(node.id + ':'));
  const chapter = book?.children.find(node => node.children?.some(child => child.id === focus));
  const siblings = chapter?.children || [];
  const at = siblings.findIndex(node => node.id === focus);
  const shown = siblings.slice(Math.max(0,Math.min(at-1,siblings.length-3)),Math.max(0,Math.min(at-1,siblings.length-3))+3);
  tree.innerHTML = `<b class="demo-toc-book">${book?.id} 卷</b><span class="demo-toc-chapter">${escape(chapter?.title || '')}</span><ul class="demo-toc-list">${shown.map(node=>`<li><button type="button" class="toc-leaf ${node.id===focus?'is-focused':''} ${node.id===focus&&index===1&&isMathNearMiss(next)?'is-near-miss':''}" data-section="${node.id}" aria-haspopup="dialog"><span>${escape(node.title)}</span>${sectionMap[node.id]?`<span class="toc-citation">${sectionMap[node.id]}</span>`:''}</button></li>`).join('')}</ul>`;
}
function openDirectory(trigger) {
  bookRequest++;
  const full=document.createElement('div');full.className='textbook-tree demo-full-tree';
  full.innerHTML=`<p class="book-library-meta">原书第 2 版 · ${bookMeta.chapterCount} 章（含预备知识） · ${bookMeta.sectionCount} 节 · 含前言、习题与索引</p>${treeHTML(bookTree,0,true)}`;
  full.querySelectorAll('details').forEach(node=>node.open=node.dataset.node==='A');
  full.querySelectorAll('[data-book-section]').forEach(button=>button.classList.toggle('is-read',state.acquired.includes(sectionMap[button.dataset.bookSection])));
  detailReader.show('A 卷 · 随机过程导论 · 完整教材',full,trigger);
}
async function openBookSection(id,trigger=tocButton) {
  const entry=bookSections[id];if(!entry)return;
  const request=++bookRequest;
  detailReader.show(entry.title,'<p class="book-library-meta" role="status">正在加载教材正文…</p>',trigger);
  try {
    const response=await fetch(`./math-book/sections/${entry.file}?v=book-a-1`);
    if(!response.ok)throw Error('section unavailable');
    const section=await response.json();
    if(request!==bookRequest || !detailReader.dialog.open)return;
    const previous=section.previous&&bookSections[section.previous],next=section.next&&bookSections[section.next];
    const content=document.createElement('article');content.className='book-reader-content';
    content.innerHTML=`<div class="book-reader-toolbar"><button type="button" class="demo-reader-button" data-book-directory>返回完整目录</button><span>《随机过程导论》 · 原书第 2 版</span></div><h2>${escape(section.title)}</h2><p class="book-source-note">以下为中文教材原文，保留原始语言与公式。</p><div class="book-reader-body" data-original-source lang="zh-CN">${section.html}</div><nav class="book-section-navigation" aria-label="相邻教材章节">${previous?`<button type="button" data-book-section="${section.previous}"><span>上一节</span>${escape(previous.title)}</button>`:'<span></span>'}${next?`<button type="button" data-book-section="${section.next}"><span>下一节</span>${escape(next.title)}</button>`:''}</nav>`;
    detailReader.show(section.title,content,trigger);
  } catch {
    if(request===bookRequest&&detailReader.dialog.open)detailReader.show(entry.title,`<p>暂时无法加载这一节，请重试。</p><button type="button" class="demo-reader-button" data-book-section="${id}">重新加载</button>`,trigger);
  }
}

function proofGeometry() {
  geometry = [];
  const svg = sceneRoot.querySelector('.proof-lines');
  if (!svg) return;
  const area = sceneRoot.querySelector('.proof-scene').getBoundingClientRect();
  svg.setAttribute('viewBox', `0 0 ${area.width} ${area.height}`);
  svg.innerHTML = '';
  [['E1',0],['E2',1],['E3',1],['E1',2],['E3',2]].forEach(([source, target]) => {
    const a = sceneRoot.querySelector(`[data-origin="${source}"]`).getBoundingClientRect();
    const b = sceneRoot.querySelector(`[data-proof="${target}"]`).getBoundingClientRect();
    const x1 = a.right - area.left, y1 = a.top + a.height / 2 - area.top;
    const x2 = b.left - area.left, y2 = b.top + b.height / 2 - area.top;
    const bend = Math.max(12, (x2 - x1) * .5);
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d', `M${x1},${y1} C${x1+bend},${y1} ${x2-bend},${y2} ${x2},${y2}`);
    path.setAttribute('pathLength', '1'); path.dataset.target = target;
    path.classList.add('proof-edge', `edge-${source}`); svg.append(path); geometry.push(path);
  });
}
function paint(next) {
  const p = reduced.matches ? 1 : next.progress;
  root.style.setProperty('--player-progress', next.elapsed / duration);
  const currentSource = autoSource(next);
  const freshSource = next.index === 2 ? 'E1' : next.index === 3 ? 'E2' : next.index === 4 ? 'E3' : null;
  root.style.setProperty('--evidence-ink', manualSource || currentSource !== freshSource ? 1 : clamp((p - .45) / .4));
  sceneRoot.style.setProperty('--scene-reveal', reduced.matches ? 1 : clamp((p - .18) / .45));
  sceneRoot.style.setProperty('--proof-progress', next.index === 5 ? p : 0);
  sceneRoot.style.setProperty('--near-reveal', clamp((p - .72) / .15));
  sceneRoot.style.setProperty('--bridge-reveal', clamp((p - .55) / .25));
  sceneRoot.querySelectorAll('.search-hit').forEach((node, index) => { node.hidden = !reduced.matches && p < .46 + index * .15; });
  const query = sceneRoot.querySelector('#math-typed-query');
  if (query) query.textContent = 'bipartite'.slice(0, reduced.matches ? 9 : Math.floor(clamp((p - .2) / .32) * 9));
  sceneRoot.querySelector('.criterion-paper')?.classList.toggle('has-returned', next.acquired.includes('E1'));
  sceneRoot.querySelector('.knowledge-gap')?.classList.toggle('is-visible', next.acquired.includes('E1'));
  sceneRoot.querySelector('.route-target')?.classList.toggle('is-located', p >= .65 || reduced.matches);
  sceneRoot.querySelector('.theorem-paper')?.classList.toggle('has-returned', next.acquired.includes('E3'));
  sceneRoot.querySelector('.applied-estimate')?.classList.toggle('is-visible', p >= .9 || reduced.matches);
  sceneRoot.querySelectorAll('[data-check]').forEach((node, index) => node.classList.toggle('is-checked', p > .6 + index * .09 || reduced.matches));
  sceneRoot.querySelectorAll('.lattice').forEach(svg => {
    const points = [[130,82],[162,82],[162,110],[130,110],[130,82],[130,54],[130,82]];
    const step = next.index === 0 ? 0 : Math.min(6, Math.floor(p * 7));
    const walker = svg.querySelector('.lattice-walker'); walker.setAttribute('cx', points[step][0]); walker.setAttribute('cy', points[step][1]);
    svg.querySelector('.lattice-path').style.strokeDashoffset = String(1 - step / 6);
    svg.dataset.parity = String(step % 2);
    const label = sceneRoot.querySelector('#math-walk-step'); if (label) label.textContent = `第 ${step} 步`;
  });
  sceneRoot.querySelectorAll('.proof-step').forEach((node, index) => { const shown = reduced.matches || p >= index * .2; node.classList.toggle('is-visible', shown); node.inert = !shown; });
  geometry.forEach(path => path.style.strokeDashoffset = String(1 - (reduced.matches ? 1 : clamp(p * 2.4 - Number(path.dataset.target) * .45))));
  sceneRoot.querySelector('.odd-term')?.classList.toggle('is-cancelled', reduced.matches || p >= .42);
  sceneRoot.querySelector('.compact-estimate')?.classList.toggle('is-visible', reduced.matches || p >= .56);
  sceneRoot.querySelectorAll('.dimension-card').forEach((node, index) => node.classList.toggle('is-visible', reduced.matches || p >= index * .16));
  root.querySelectorAll('[data-source]').forEach(button => button.setAttribute('aria-pressed', String(readerOpen && button.dataset.source === (manualSource || autoSource(next)))));
}
function render(next) {
  state = next;
  root.dataset.scene = next.index;
  root.dataset.phase = next.phase;
  root.dataset.evolutionMode = next.mode;
  feedback.render({ ...next, stage: next.phase });
  if (next.retryDone) furthestPhase = Math.max(furthestPhase, Math.min(4, next.phase + 1));
  tabs.forEach((tab, index) => { tab.setAttribute('aria-selected', String(index === next.phase)); tab.setAttribute('aria-disabled', String(index > furthestPhase)); tab.title = index > furthestPhase ? '完成前一能力的正确重试后解锁' : ''; tab.tabIndex = index === next.phase ? 0 : -1; });
  $('#math-player-panel').setAttribute('aria-labelledby', `math-tab-${next.phase}`);
  const after = next.progress >= .78;
  const nearMiss = isMathNearMiss(next);
  const optimizing = ['diagnosis','construct','validate','train'].includes(next.mode);
  const key = `${next.index}:${next.mode}:${after}`;
  if (analysisKey !== key) {
    analysisKey = key;
    let title = next.scene.title, copy = after ? next.scene.after : next.scene.before;
    if (optimizing) { title = '等待定向优化完成'; copy = '外层 Agent 构造并验证训练数据，完成后返回同一能力点重试。'; }
    else if (nearMiss && next.index === 1) { title = '按标题选章，范围尚待核验'; copy = '已匹配“返回次数”，但未用无穷状态空间筛选章节。'; }
    else if (nearMiss && next.index === 4) { title = '条件核验遗漏周期性'; copy = '将相邻两步的估计改写成对所有时刻成立的单步估计。'; }
    else if (nearMiss && next.index === 5) { title = '维度判断正确，概率桥接待核验'; copy = '级数比较正确，但直接套用第二 Borel–Cantelli 引理。'; }
    else if (next.mode === 'retry' && next.index === 5) { title = '从级数到几乎必然，补全证明'; copy = '结合返回判据与强马尔可夫性，核验最后一步的概率量词。'; }
    $('.analysis-heading > span').textContent = next.phase === 0 ? '模型分析' : next.phase === 4 ? '模型回复' : next.mode === 'attempt' ? '基础模型 · 尝试示意' : next.mode === 'retry' ? '进化模型 · 正确重试' : '外层 Agent · 定向优化';
    $('#math-analysis-title').textContent = title;
    $('#math-analysis-copy').textContent = copy;
    $('#math-analysis-copy').title = copy;
    $('#math-stage-announcement').textContent = `${phaseNames[next.phase]}。${title}。${copy}`;
  }
  $('#math-action-name').textContent = next.scene.command ? next.progress < .22 ? '准备查阅' : '查阅教材' : next.index === 5 ? '整合教材证据' : next.index === 6 ? '提交证明' : '明确证明任务';
  $('#math-tool-command').hidden = !next.scene.command;
  $('#math-tool-command').textContent = next.scene.command || '';
  const sceneKey = `${next.index}:${nearMiss}`;
  if (sceneIndex !== sceneKey) {
    sceneIndex = sceneKey;
    sceneRoot.innerHTML = renderScene(next.index);
    if (next.index === 4 && !nearMiss) sceneRoot.querySelector('.theorem-checks')?.insertAdjacentHTML('beforeend', `<span data-check="3">${icon('check')}周期为 2</span>`);
    if (next.index === 5) appendProofBridge(nearMiss);
    requestAnimationFrame(() => { proofGeometry(); paint(state); });
  }
  const sourceButtons = next.acquired.map(sourceChip).join('');
  const sourcesKey = next.acquired.join(',');
  if ($('#math-analysis-sources').dataset.key !== sourcesKey) { $('#math-analysis-sources').innerHTML = sourceButtons; $('#math-analysis-sources').dataset.key = sourcesKey; }
  updateTree(next);
  renderReader(manualSource || autoSource(next));
  paint(next);
}
function scrollRange() { return Math.max(1, board.scrollHeight - board.clientHeight); }
function seek(time, sync = true) {
  elapsed = clamp(time, 0, duration);
  render(snapshot(elapsed));
  if (sync) { expectedScroll = elapsed / duration * scrollRange(); if (Math.abs(board.scrollTop - expectedScroll) > 1) board.scrollTop = expectedScroll; }
  transport?.update();
}
function updatePlayButton() {
  const label = playing ? '暂停' : started && elapsed < duration ? '继续播放' : '播放完整演示';
  playButton.innerHTML = `${playing ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>' : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 2 8 6-8 6z"/></svg>'}<span>${label}</span>`;
  playButton.setAttribute('aria-label', `${label}数学案例`);
}
function pause(user = true) {
  playing = false; cancelAnimationFrame(animation); animation = 0;
  if (user) { started = true; resumeVisible = false; }
  updatePlayButton();
}
function setReaderOpen(open, { focus = false, trigger = null } = {}) {
  readerOpen = open;
  readerToggle.setAttribute('aria-expanded', String(open));
  if (open) detailReader.show('教材原文 · 来源与应用', reader, trigger || readerToggle);
  else detailReader.close();
}

function tick(now) {
  if (!playing) return;
  seek(baseTime + (now - clock) * playbackRate);
  if (elapsed >= duration) { pause(false); resumeVisible = false; return; }
  animation = requestAnimationFrame(tick);
}
function play() {
  if (elapsed >= duration) seek(0);
  manualSource = manualSection = null;
  playing = true; started = true; resumeVisible = false;
  baseTime = elapsed; clock = performance.now(); updatePlayButton(); animation = requestAnimationFrame(tick);
}
function selectPhase(phase) {
  if (phase > furthestPhase) return;
  pause(); manualSource = manualSection = null;
  seek(phase === 4 ? duration : phaseTime(phase));
}
function configure() {
  resizeFrame = 0;
  root.style.setProperty('--math-scene-height', `${board.clientHeight}px`);
  space.style.height = `${board.clientHeight + Math.max(6000, board.clientHeight * 18)}px`;
  seek(elapsed);
  requestAnimationFrame(() => { proofGeometry(); paint(state); });
  root.classList.add('is-ready');
}
// Cancel playback before its next frame can overwrite native wheel scrolling.
board.addEventListener('wheel', event => {
  if (!event.ctrlKey && event.deltaY && Math.abs(event.deltaY) >= Math.abs(event.deltaX) && (playing || resumeVisible)) pause();
}, {passive:true, capture:true});
board.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    if (Math.abs(board.scrollTop - expectedScroll) < 1.5) return;
    pause(); manualSource = manualSection = null; expectedScroll = board.scrollTop;
    seek(board.scrollTop / scrollRange() * duration, false);
  });
}, {passive:true});
root.addEventListener('click', event => {
  if (event.target.closest('.toc-branch > summary')) { if (playing || resumeVisible) pause(); return; }
  const source = event.target.closest('[data-source]');
  if (source) { pause(); manualSource = source.dataset.source; manualSection = null; render(state); setReaderOpen(true, {focus:true, trigger:source}); return; }
  const section = event.target.closest('[data-section]');
  if (section && bookSections[section.dataset.section]) { openBookSection(section.dataset.section,section); return; }
  if (section) { pause(); manualSection = section.dataset.section; manualSource = sectionMap[manualSection] || null; sourceKey = ''; render(state); setReaderOpen(true, {focus:true, trigger:section}); }
});
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectPhase(index));
  tab.addEventListener('keydown', event => {
    let target;
    if (event.key === 'ArrowRight') target = (index + 1) % (furthestPhase + 1);
    if (event.key === 'ArrowLeft') target = (index + furthestPhase) % (furthestPhase + 1);
    if (event.key === 'Home') target = 0;
    if (event.key === 'End') target = furthestPhase;
    if (target === undefined) return;
    event.preventDefault(); tabs[target].focus({preventScroll:true}); selectPhase(target);
  });
});
readerToggle.addEventListener('click', () => {
  const open = !readerOpen;
  if (open) pause();
  setReaderOpen(open, {focus:open, trigger:readerToggle});
});

root.addEventListener('keydown', event => {
  if (event.key === 'Escape' && readerOpen) { event.preventDefault(); setReaderOpen(false); }
});
playButton.addEventListener('click', () => playing ? pause() : play());
replayButton.addEventListener('click', () => { pause(); furthestPhase = 1; setReaderOpen(false); manualSource = manualSection = null; treeKey = sourceKey = ''; seek(0); if (!reduced.matches) play(); });
window.addEventListener('resize', () => { if (!resizeFrame) resizeFrame = requestAnimationFrame(configure); });
reduced.addEventListener('change', () => { pause(); render(state); });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { resumeVisible = true; pause(false); } else if (!document.hidden && resumeVisible && inView) play(); });
new IntersectionObserver(entries => {
  const entry = entries[0]; inView = entry.isIntersecting;
  if (!inView && playing) { resumeVisible = true; pause(false); }
  else if (inView && resumeVisible && !document.hidden) play();
}, {threshold:[0,.1]}).observe(root);
configure();
updatePlayButton();

onLanguageChange(() => requestAnimationFrame(proofGeometry));
