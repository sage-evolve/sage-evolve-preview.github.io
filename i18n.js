// Static copy is bound explicitly so language changes never rebuild the demos.
const storageKey = 'sage-evolve-language';
let language = 'zh';
try {
  if (localStorage.getItem(storageKey) === 'en') language = 'en';
} catch { /* Language switching also works when browser storage is unavailable. */ }

export const t = (zh, en) => language === 'en' ? en : zh;
export const onLanguageChange = listener => window.addEventListener('languagechange:sage', listener);

const copy = [
  ['.skip-link', 'Skip to main content'],
  ['#toc-toggle, #toc-title', 'Contents'],
  ['.report-link', 'Technical report (coming soon)'],
  ['.toc-link[href="#overview"]', 'Overview'],
  ['.toc-link[href="#introduction"]', 'Framework'],
  ['.toc-link[href="#mechanism"]', 'Dual-loop mechanism'],
  ['.toc-link[href="#observation"]', 'Dynamic observation'],
  ['.toc-link[href="#policy-exploration"]', 'Strategy exploration'],
  ['.toc-link[href="#demos"]', 'Case studies'],
  ['.toc-link[href="#math-case"]', 'Book navigation and application'],
  ['.toc-link[href="#reading-case"]', 'Cross-document reasoning'],
  ['.toc-link[href="#results"]', 'Evaluation results'],
  ['#cover-subtitle', 'Dynamic Observation for Model Self-Evolution'],
  ['#cover-instructions', 'Scroll down to transform the Shusheng particle ring into the letter o in Sage Evolve and reveal the subtitle. Select the arrow at the bottom of the opening screen to enter the framework introduction. As you continue scrolling, the title and subtitle move upward and the navigation appears. The framework introduction follows the natural page flow. Scroll upward to reverse the animation. Focus the animation and press Space to pause or resume.'],
  ['.introduction-copy p:nth-child(1)', 'Shanghai AI Laboratory has open-sourced Sage Evolve 1.0, a framework for post-training self-evolution. Its mutually reinforcing model optimization and dynamic observation loops continually identify capability gaps and validate optimization strategies. The framework organizes capability diagnosis, experiment planning, data construction, model training, and outcome validation into an iterative research cycle, consolidating experience from each round of post-training into traceable, reusable experimental memory and skills.'],
  ['.introduction-copy p:nth-child(2)', 'Sage Evolve transforms evaluation from a fixed set of questions into an observation system built on dynamic task banks, capability matrices, and black-box isolation. Sage Atlas, its dynamic capability observation component, uses a fine-grained capability matrix to identify coverage blind spots and areas of evaluation saturation. When model improvement plateaus, it triggers task bank updates and raises task difficulty. Observation remains independent of training feedback, shielding task contents, task-generation strategies, and scoring details from the training side to provide independent, dynamic, trustworthy evaluation feedback for the next round of optimization.'],
  ['.introduction-copy p:nth-child(3)', 'Using the Sage Evolve framework, we conducted post-training experiments at the 35B scale and developed Sage-Evolve-35B. Starting from a publicly available, reproducible 35B-scale base model, it achieves consistent and significant gains over multiple model-version baselines across long-context tasks, multi-document tasks, instruction following, code generation, and other general capabilities. The framework supports integration with different harnesses and training engines, enabling research teams to incorporate the self-evolution loop into their existing workflows.'],
  ['#overview-benchmark-instructions', 'Within each panel, models appear from left to right in the same order as the legend. Hover over or focus a bar to view the full model name and score. Use the Left and Right arrow keys to switch models. Select a legend entry to highlight that model across all evaluations. RebuttalBench scores are rescaled to a 100-point scale. All scores are shown to one decimal place.'],
  ['#mechanism-title', 'Models evolve. <span class="muted-heading">So does observation.</span>'],
  ['.mechanism-heading .section-intro', 'Models are continually optimized to address capability gaps. When improvement plateaus, the system expands observation coverage and increases task difficulty to uncover new gaps. The resulting feedback informs the next round of model optimization, forming a dual-loop process in which models and observation co-evolve.'],
  ['.engine-caption', 'Dual-loop mechanism'],
  ['#step-next', 'Next step'],
  ['#engine-reset', 'Reset'],
  ['.plateau-label', 'Performance plateau'],
  ['.feedback-label', 'New observation feedback'],
  ['.model-center .center-title', 'Model optimization'],
  ['.obs-center .center-title', 'Dynamic observation'],
  ['#observation-title', 'From fixed tests <span>to dynamic task banks.</span>'],
  ['.observation-intro', 'Sage Atlas, the core observation component of Sage Evolve, uses a capability matrix to identify blind spots. When model improvement plateaus, it expands coverage and upgrades the task bank to continually reveal new capability gaps. Evaluation details remain opaque to the training side, providing reliable feedback for the next round of optimization.'],
  ['.observation-performance h3', 'Observation radar'],
  ['.observation-coverage h3', 'Capability observation matrix'],
  ['.observation-matrix-caption', 'Close coverage gaps and scale challenges with model capabilities.'],
  ['.observation-density-key span:first-child', 'Fewer tasks'],
  ['.observation-density-key span:last-child', 'More tasks'],
  ['#policy-story-title', 'Traceable experiments. Reusable experience.'],
  ['.policy-story-intro', 'Sage Evolve has validated its self-evolution process on Qwen3.5-35B-A3B-Base. The experiment tree records research hypotheses, strategy branches, and validation results at each iteration. Replication checks and gain calibration distinguish isolated high scores from consistent improvements, while effective methods are consolidated into reusable skills that guide subsequent exploration.'],
  ['.policy-integration-note', 'Scroll within the module to replay · Move outside to continue browsing · Select a node to inspect the experimental history'],
  ['#evolution-intro', 'Across capability observations and benchmark evaluations, Sage Evolve consistently improves performance on long-context tasks, instruction following, and code generation, demonstrating the effectiveness of its self-evolution framework across tasks.'],
  ['.evolution-legend > span:last-child', '<i class="evolution-legend-base" aria-hidden="true"></i>Qwen3.5-35B-A3B-Base baseline'],
  ['#demos-title', 'Model capability case studies'],
  ['#demos > .container > .section-heading .section-intro', 'Sage Evolve turns capability gaps observed in real-world tasks into training experiments that support diagnosis, targeted optimization, and re-evaluation. The following case studies in book navigation and cross-document reasoning illustrate how feedback improves knowledge acquisition, evidence integration, and the application of reasoning.'],
  ['#math-case', 'Book navigation and knowledge application'],
  ['.math-case-background', 'To solve a new problem, a model must navigate a book’s contents, locate relevant chapters, understand key theorems, and apply this knowledge in its reasoning. Sage Evolve targets specific failures in chapter retrieval, theorem selection, and proof construction, advancing the model from locating knowledge to applying it reliably.'],
  ['#reading-case-title', 'Cross-document integration and reasoning'],
  ['.reading-case-kind', 'Case replay'],
  ['.reading-case-intro', 'When evidence is dispersed across documents or is mutually inconsistent, a model must locate information, compare evidence, and synthesize a well-supported judgment. Sage Evolve decomposes retrieval errors, omitted evidence, and reasoning gaps into specific capability deficits, then improves the reliability of cross-document reasoning through targeted training and re-evaluation.'],
  ['#results-title', 'A <span class="results-number">35B</span> model. <span class="comparison-headline-detail">Gains across model versions.</span>'],
  ['.comparison-scroll-hint', 'Scroll horizontally to view the full model comparison'],
  ['.comparison-table caption', 'Scores for seven models across the selected 13 benchmarks. Model order matches the bar charts above.'],
  ['.comparison-evaluation-notes li:nth-child(1)', '<strong>LongBench v2</strong> is evaluated once with OpenCompass on all 503 multiple-choice questions, with a maximum output length of 64K tokens. Overlength inputs are truncated in the middle. Rule-based scoring is used to report overall accuracy.'],
  ['.comparison-evaluation-notes li:nth-child(2)', '<strong>RULER 128K</strong> is evaluated with OpenCompass on all 1,300 questions across 13 subtasks at the 128K context length, with a maximum output length of 256K tokens. Rule-based scoring is used, and the arithmetic mean of the 13 subtask scores is reported.'],
  ['.comparison-evaluation-notes li:nth-child(3)', '<strong>MRCR v2 256K</strong> is evaluated with OpenCompass on 641 questions across the 2-needle, 4-needle, and 8-needle settings in the 128K–256K input-length range, with a maximum output length of 128K tokens. Scores follow the official character-sequence similarity rule, and the arithmetic mean across the three settings is reported.'],
  ['.comparison-evaluation-notes li:nth-child(4)', '<strong>AA-LCR</strong> is evaluated with OpenCompass in three independent runs on all 100 questions, with a maximum output length of 64K tokens. Qwen3.8-Flash-Next serves as the LLM judge using the AA-LCR-specific judging system prompt. Mean accuracy across the three runs is reported.'],
  ['.comparison-evaluation-notes li:nth-child(5)', '<strong>SummHay Joint</strong> follows the official Full long-context protocol in three independent runs on all 92 questions, with a maximum output length of 64K tokens. GPT-6-Luna evaluates Coverage for each insight using the official prompts. Citation F1 is computed by deterministic parsing of citation identifiers. The mean Joint Score across the three runs is aggregated according to the official protocol.'],
  ['.comparison-evaluation-notes li:nth-child(6)', '<strong>AdvancedIF</strong> is evaluated with OpenCompass on all 1,645 questions across CIF, CC, and SS, with a maximum output length of 64K tokens. Qwen3.8-Flash-Next serves as the LLM judge and evaluates each criterion individually. The arithmetic mean of prompt-level strict accuracy across the three subsets is reported.'],
  ['.comparison-evaluation-notes li:nth-child(7)', '<strong>IFBench</strong> is evaluated once with OpenCompass on all 294 questions, with a maximum output length of 128K tokens. Deterministic rules are used for scoring. The reported result is the arithmetic mean of four accuracy measures: strict and loose accuracy at both the prompt and instruction levels.'],
  ['.comparison-evaluation-notes li:nth-child(8)', '<strong>LiveCodeBench v6</strong> is evaluated once with OpenCompass on all 175 programming problems, with a maximum output length of 512K tokens. Test cases are executed in a code sandbox, and pass@1 is reported.'],
  ['.comparison-evaluation-notes li:nth-child(9)', '<strong>LiveCodeBench Pro</strong> is evaluated once with OpenCompass on all 706 programming problems, with a maximum output length of 512K tokens. Test cases are executed in a code sandbox, and pass@1 is reported.'],
  ['.comparison-evaluation-notes li:nth-child(10)', '<strong>HardMTBench XCOMET</strong> covers 1,668 examples in the Technology domain across both Chinese-to-English and English-to-Chinese translation, with a maximum output length of 64K tokens. The reference-based Unbabel/XCOMET-XXL model is used for scoring, and the overall mean is reported.'],
  ['.comparison-evaluation-notes li:nth-child(11)', '<strong>RebuttalBench</strong> follows the official RAR-Direct protocol in a single evaluation on 2,891 valid examples, with a maximum output length of 64K tokens. The official Rebuttal-RM reward model scores four dimensions under the SYS4 protocol. The overall Mean Score on the 1–10 scale is reported.'],
  ['.comparison-evaluation-notes li:nth-child(12)', '<strong>WritingBench</strong> follows the official evaluation protocol in a single run on all 1,000 Chinese and English writing prompts, with a maximum output length of 64K tokens. GPT-OSS-120B independently scores each of the five instance-specific criteria per question using the official scoring prompt. The overall mean is converted to a 100-point scale and reported.'],
];

const attributes = [
  ['meta[name="description"]', 'content', 'Sage Evolve: model self-evolution driven by black-box dynamic capability observation, connecting capability diagnosis, targeted optimization, and outcome validation.'],
  ['.site-header .brand', 'aria-label', 'Sage Evolve home'],
  ['#toc-close', 'aria-label', 'Close contents'],
  ['.toc-nav', 'aria-label', 'Page sections'],
  ['.toc-subnav', 'aria-label', 'Case study sections'],
  ['#cover-entry-hint', 'aria-label', 'Explore the framework introduction'],
  ['#introduction', 'aria-label', 'Sage Evolve framework introduction'],
  ['#overview-benchmarks', 'aria-label', 'Sage-Evolve-35B compared with other models across twelve evaluations'],
  ['.ov-benchmark-legend', 'aria-label', 'Model legend'],
  ['#loop-diagram', 'aria-label', 'Dual-loop mechanism: two rounds of model optimization followed by one round of dynamic observation; new gap feedback returns to capability diagnosis.'],
  ['#compact-loop-map', 'aria-label', 'Dual-loop mechanism steps'],
  ['.observation-density-key', 'aria-label', 'Lighter to darker colors indicate fewer to more tasks'],
  ['#policy-observatory', 'aria-label', 'Strategy exploration experiment overview'],
  ['#evolution', 'aria-label', 'Benchmark performance across iterations'],
  ['.evolution-legend', 'aria-label', 'Legend'],
  ['.comparison-table-wrap', 'aria-label', 'Complete scores for seven models across thirteen benchmarks; scroll horizontally'],
  ['.comparison-evaluation-notes', 'aria-label', 'Evaluation protocols'],
];

// Capture the original Chinese markup once, including emphasis and SVG labels.
const bindings = copy.flatMap(([selector, en]) => [...document.querySelectorAll(selector)].map(node => ({ node, en, zh: node.innerHTML })));
const attributeBindings = attributes.flatMap(([selector, attribute, en]) => [...document.querySelectorAll(selector)].map(node => ({ node, attribute, en, zh: node.getAttribute(attribute) })));

function applyLanguage() {
  document.documentElement.lang = t('zh-CN', 'en');
  for (const { node, zh, en } of bindings) {
    node.innerHTML = t(zh, en);
    node.lang = t('zh-CN', 'en');
  }
  for (const { node, attribute, zh, en } of attributeBindings) node.setAttribute(attribute, t(zh, en));
  for (const button of document.querySelectorAll('[data-language]')) button.setAttribute('aria-pressed', String(button.dataset.language === language));
  document.querySelector('.language-switch').setAttribute('aria-label', t('页面语言', 'Page language'));
}

for (const button of document.querySelectorAll('[data-language]')) {
  button.addEventListener('click', () => {
    if (button.dataset.language === language) return;
    language = button.dataset.language;
    try { localStorage.setItem(storageKey, language); } catch { /* Optional persistence. */ }
    applyLanguage();
    window.dispatchEvent(new Event('languagechange:sage'));
  });
}
applyLanguage();
