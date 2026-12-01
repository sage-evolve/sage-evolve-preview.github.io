// Scripted illustration of historical post-training, not measured model traces.
// Diagnostic examples use the supplied case; training examples are independent.
export const evolutionPhases = ['缺口诊断', '定向数据构造', '质量验证', '训练吸收'];

export const evolutionCases = {
  1: {
    name: '定位', key: 'retrieval', skill: '决定性来源定位',
    weakness: '找全了关键来源，却多留了两份背景材料。',
    diagnosis: 'D15、D20 与主题高度相关，但不会改变必要子结论。需要进一步区分“相关”与“决定性”。',
    strategy: '长上下文多文档定位',
    axes: ['分散证据', '多来源覆盖', '高相似难负例', '最小充分集合'],
    construction: '跨领域、多长度、多文档，构造证据集合选择任务。',
    sample: { title: '独立样本 · 设备运行评估', rows: [['报告 A', '性能测量 · 决定性'], ['报告 B', '低温边界 · 必要补充'], ['报告 C', '产品背景 · 难负例']], result: '目标来源：A + B；排除仅主题相关的 C。' },
    checks: ['各子结论都有充分来源', '干扰材料真实相关', '检查替代证据组合', '与受保护评测材料去重'],
    training: '证据覆盖 · 选择精度 · 难负例区分',
    gain: '四份关键来源全部保留，D15、D20 退出。',
    before: '4 份关键来源 + 2 份误保留', after: '4 份决定性来源',
    note: { title: '候选来源有冗余', text: '四份决定性材料已经找到，但仍保留了 D15 与 D20 两份高相似背景材料。', sources: [2, 5, 9, 15, 20, 22] }
  },
  2: {
    name: '证据', key: 'grounding', skill: '证据边界判断',
    weakness: '四条证据中，两条丢失了情态与时间状态。',
    diagnosis: 'D02、D05 的判断成立；D09 的 supports 和 D22 的提案状态被遗漏，未来主张被压缩成现行规则。',
    strategy: '长上下文证据 Grounding',
    axes: ['情态与时序', '否定与条件', '主体与范围', '跨段支持'],
    construction: '改变证据窗口与候选结论，监督结论是否被充分支持。',
    sample: { title: '独立样本 · 技术测试记录', rows: [['证据窗口', '仅在常温且完成校准后有效。'], ['候选结论', '所有温度下均有效。'], ['蕴含标签', '不支持 · 丢失条件与范围']], result: '保留：常温、完成校准后；结论需同时满足两项条件。' },
    checks: ['结论由充分上下文蕴含', '过度结论确实不被支持', '改变边界后重新核验标签', '证据标签经过独立复核'],
    training: '充分证据窗口 · 蕴含忠实性 · 语义边界',
    gain: '保留限定信息，区分现状、一般义务与改革提案。',
    before: '2 条有据 + 2 处状态误读', after: '4 条证据保留完整边界',
    note: { title: '两处时间状态误读', text: 'D02、D05 的理解正确；D09 与 D22 被判断为已生效规则，原文中的情态和时间限定丢失。', sources: [2, 5, 9, 22] }
  },
  3: {
    name: '推理', key: 'synthesis', skill: '带限定的跨文档综合',
    weakness: '主结论正确，但最终回答遗漏一项必要限定。',
    diagnosis: '模型选对 Sameer，也识别了提案状态，却将 D05 支持的一般隐私义务视为次要信息，导致结论过度绝对化。',
    strategy: '长上下文多文档推理',
    axes: ['互补与冲突', '条件与多跳', '必要限定', '证据不足'],
    construction: '改变证据角色，核验必要结论与限定是否随之改变。',
    sample: { title: '独立样本 · 多报告综合', rows: [['证据 A', '标准环境测试通过。'], ['证据 B', '低温环境尚未验证。'], ['必要结论', '通过，但限于已测试的环境。']], result: '反事实：若 B 改为“低温失败”，结论必须加入低温限制。' },
    checks: ['每项子结论可回连证据', '保留所有必要限定与约束', '反事实变更确实影响答案', '移除关键来源后重新判断'],
    training: '证据角色 · 综合完整性 · 约束满足',
    gain: '保留主结论，同时纳入一般隐私义务这一限定。',
    before: '主结论正确 · 必要限定遗漏', after: '主结论 + 必要限定 + 提案状态',
    note: { title: '综合时遗漏必要限定', text: 'Sameer 的狭义判断与提案状态均已判断正确，但最终综合遗漏了 D05 支持的一般隐私义务。', sources: [2, 5, 9, 22] }
  }
};

export function createEvolutionTimeline(documents) {
  const events = [];
  let at = 0;
  let state = { stage: 0, mode: 'intro', evolutionStep: -1, read: 0, selected: null, filtered: false, revealed: 0, activeClaim: -1, scanComplete: false, attemptDone: false, retryDone: false, analysis: null };
  const beat = (delay, patch) => { at += delay; state = { ...state, ...patch }; events.push({ at, ...state }); };
  const optimize = () => {
    beat(2400, { mode: 'diagnosis', evolutionStep: 0 });
    beat(3900, { mode: 'construct', evolutionStep: 1 });
    beat(6200, { mode: 'validate', evolutionStep: 2 });
    beat(3600, { mode: 'train', evolutionStep: 3 });
  };
  const scan = (retry = false) => documents.forEach(doc => beat(doc.hit ? (retry ? 210 : 300) : (retry ? 70 : 95), { read: doc.id, ...(doc.hit ? { selected: doc.id } : {}) }));
  beat(0, {});
  beat(3400, { stage: 1, mode: 'attempt' });
  scan();
  beat(1000, { selected: 15, scanComplete: true, filtered: true, attemptDone: true });
  beat(1300, { selected: 20 });
  optimize();
  beat(3200, { mode: 'retry', read: 0, selected: null, filtered: false, scanComplete: false, attemptDone: false });
  scan(true);
  beat(650, { selected: 22, filtered: true, scanComplete: true, retryDone: true });
  beat(2800, { stage: 2, mode: 'attempt', evolutionStep: -1, retryDone: false, selected: 2, analysis: null });
  beat(1400, { selected: 5 });
  beat(1500, { selected: 9 });
  beat(2000, { selected: 22, attemptDone: true });
  optimize();
  beat(3200, { mode: 'retry', attemptDone: false, selected: 2 });
  beat(1700, { selected: 5 });
  beat(1900, { selected: 9 });
  beat(2200, { selected: 22, retryDone: true });
  beat(2800, { stage: 3, mode: 'attempt', evolutionStep: -1, selected: null, revealed: 0, activeClaim: -1, retryDone: false });
  beat(1000, { revealed: 1, activeClaim: 0, selected: 2 });
  beat(1900, { revealed: 3, activeClaim: 2, selected: 9 });
  beat(2000, { selected: 5, activeClaim: 1, attemptDone: true });
  optimize();
  beat(3200, { mode: 'retry', attemptDone: false, selected: null, revealed: 0, activeClaim: -1 });
  beat(700, { revealed: 1, activeClaim: 0, selected: 2 });
  beat(2000, { revealed: 2, activeClaim: 1, selected: 5 });
  beat(2300, { revealed: 3, activeClaim: 2, selected: 9 });
  beat(2300, { selected: 22, retryDone: true });
  beat(3000, { stage: 4, mode: 'answer', selected: 22, activeClaim: -1 });
  return events;
}

export function isNearMiss(state) {
  return state.stage > 0 && state.stage < 4 && state.mode !== 'retry';
}

export function retainedSources(state, documents) {
  const decisive = documents.filter(doc => doc.hit).map(doc => doc.id);
  return state.stage === 1 && isNearMiss(state) ? [...decisive, 15, 20].sort((a, b) => a - b) : decisive;
}
