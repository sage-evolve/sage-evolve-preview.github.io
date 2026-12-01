// Demo display copy. Verified model comparison scores live in comparison-data.mjs.
export const demos = {
  reading:{
    title:'跨文档整合与推理',
    stages:[
      {title:'任务输入',copy:'原始文档、复杂问题与证据来源。'},
      {title:'学习前诊断',copy:'初始回答与细粒度能力缺口。'},
      {title:'针对性优化',copy:'实验假设、训练策略与关键轮次。'},
      {title:'学习后验证',copy:'回答对照与新任务上的泛化表现。'}
    ]
  },
  math:{
    title:'数学教材自学习',
    stages:[
      {title:'学习材料',copy:'教材章节、知识结构与学习范围。'},
      {title:'章节诊断',copy:'学习前的概念理解与解题能力。'},
      {title:'学习与训练',copy:'学习信号、训练过程与模型更新。'},
      {title:'未见题验证',copy:'在新习题上对照学习前后的表现。'}
    ]
  }
};
