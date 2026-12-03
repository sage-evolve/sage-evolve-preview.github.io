// Selected observations from the updated user-supplied CSV. Source columns and rows are 1-based.
export const provenance = {
  "source": "自进化曲线数据-【内部观测】文本能力升级实验性能记录-0930 副本 - Qwen3.5-35B.csv",
  "sha256": "331503b29c480fbe4a0e4666c9af661f9168681ca41519ac6218b500ad2df0d4",
  "model": "Qwen3.5-35B-A3B-Base",
  "mode": "Think enabled for labeled source columns; unlabeled continuation columns preserve their source order.",
  "excludedColumns": [
    6,
    29,
    31
  ],
  "excludedBenchmarks": [
    "AA-LCR"
  ],
  "note": "Iteration indexes enumerate recorded evaluation versions, not gradient steps. The separate InternS2 preview CPT comparison and both labeled Agent SFT branches are excluded, as in the existing chart. Source columns AF–AQ contain scores without version names; they are iterations 13–24 and are identified by source column without inventing version names. Scores are unmodified observations."
};

export const stages = [
  {
    "iteration": 0,
    "key": "Qwen3.5-35B-A3B-Base",
    "label": "Qwen3.5-35B-A3B-Base",
    "sourceColumn": 4
  },
  {
    "iteration": 1,
    "key": "600K diversity v4 基线",
    "label": "压缩数据基线",
    "sourceColumn": 8
  },
  {
    "iteration": 2,
    "key": "base01_0917a",
    "label": "迭代 2",
    "sourceColumn": 10
  },
  {
    "iteration": 3,
    "key": "base01_0928b",
    "label": "迭代 3",
    "sourceColumn": 12
  },
  {
    "iteration": 4,
    "key": "base01_1006a",
    "label": "迭代 4",
    "sourceColumn": 14
  },
  {
    "iteration": 5,
    "key": "base01_1013a",
    "label": "迭代 5",
    "sourceColumn": 16
  },
  {
    "iteration": 6,
    "key": "base01_1021a",
    "label": "迭代 6",
    "sourceColumn": 18
  },
  {
    "iteration": 7,
    "key": "base01_1021b",
    "label": "迭代 7",
    "sourceColumn": 20
  },
  {
    "iteration": 8,
    "key": "base01_1027a",
    "label": "迭代 8",
    "sourceColumn": 22
  },
  {
    "iteration": 9,
    "key": "base01_1109a",
    "label": "迭代 9",
    "sourceColumn": 24
  },
  {
    "iteration": 10,
    "key": "base01_1112a",
    "label": "迭代 10",
    "sourceColumn": 26
  },
  {
    "iteration": 11,
    "key": "base01_1112b",
    "label": "迭代 11",
    "sourceColumn": 28
  },
  {
    "iteration": 12,
    "key": "base01_1118a",
    "label": "迭代 12",
    "sourceColumn": 30
  },
  {
    "iteration": 13,
    "key": "未命名版本（CSV AF 列）",
    "label": "迭代 13",
    "sourceColumn": 32,
    "unnamed": true
  },
  {
    "iteration": 14,
    "key": "未命名版本（CSV AG 列）",
    "label": "迭代 14",
    "sourceColumn": 33,
    "unnamed": true
  },
  {
    "iteration": 15,
    "key": "未命名版本（CSV AH 列）",
    "label": "迭代 15",
    "sourceColumn": 34,
    "unnamed": true
  },
  {
    "iteration": 16,
    "key": "未命名版本（CSV AI 列）",
    "label": "迭代 16",
    "sourceColumn": 35,
    "unnamed": true
  },
  {
    "iteration": 17,
    "key": "未命名版本（CSV AJ 列）",
    "label": "迭代 17",
    "sourceColumn": 36,
    "unnamed": true
  },
  {
    "iteration": 18,
    "key": "未命名版本（CSV AK 列）",
    "label": "迭代 18",
    "sourceColumn": 37,
    "unnamed": true
  },
  {
    "iteration": 19,
    "key": "未命名版本（CSV AL 列）",
    "label": "迭代 19",
    "sourceColumn": 38,
    "unnamed": true
  },
  {
    "iteration": 20,
    "key": "未命名版本（CSV AM 列）",
    "label": "迭代 20",
    "sourceColumn": 39,
    "unnamed": true
  },
  {
    "iteration": 21,
    "key": "未命名版本（CSV AN 列）",
    "label": "迭代 21",
    "sourceColumn": 40,
    "unnamed": true
  },
  {
    "iteration": 22,
    "key": "未命名版本（CSV AO 列）",
    "label": "迭代 22",
    "sourceColumn": 41,
    "unnamed": true
  },
  {
    "iteration": 23,
    "key": "未命名版本（CSV AP 列）",
    "label": "迭代 23",
    "sourceColumn": 42,
    "unnamed": true
  },
  {
    "iteration": 24,
    "key": "未命名版本（CSV AQ 列）",
    "label": "迭代 24",
    "sourceColumn": 43,
    "unnamed": true
  }
];

export const benchmarks = [
  {
    "name": "LongBench v2",
    "category": "长上下文阅读理解",
    "sourceName": "LongBench v2",
    "sourceRow": 5,
    "values": [
      52.09,
      50.89,
      54.08,
      56.06,
      54.47,
      53.28,
      54.87,
      53.28,
      51.49,
      54.27,
      56.26,
      54.27,
      54.47,
      57.85,
      59.24,
      59.05,
      61.43,
      60.24,
      60.24,
      62.82,
      61.83,
      60.24,
      61.83,
      63.22,
      66.0
    ]
  },
  {
    "name": "RULER 128K",
    "category": "长上下文阅读理解",
    "sourceName": "RULER 128K",
    "sourceRow": 6,
    "values": [
      87.7,
      89.1,
      89.9,
      92.7,
      92.1,
      93.03,
      91.94,
      91.47,
      95.03,
      97.27,
      96.89,
      96.8,
      96.9,
      96.87,
      97.09,
      97.0,
      97.26,
      97.44,
      97.49,
      97.35,
      97.87,
      98.04,
      97.94,
      98.02,
      97.78
    ]
  },
  {
    "name": "MRCR v2 256K",
    "category": "长上下文阅读理解",
    "sourceName": "MRCR v2 256k",
    "sourceRow": 7,
    "values": [
      12.92,
      13.85,
      11.37,
      50.28,
      70.38,
      84.94,
      87.26,
      91.1,
      90.3,
      92.24,
      93.74,
      91.09,
      91.16,
      91.85,
      92.59,
      93.04,
      93.13,
      87.01,
      88.58,
      88.07,
      89.88,
      92.34,
      93.38,
      91.74,
      95.84
    ]
  },
  {
    "name": "SummHay Joint",
    "category": "长上下文阅读理解",
    "sourceName": "SummHay Joint",
    "sourceRow": 9,
    "values": [
      10.3,
      12.6,
      16.19,
      28.1,
      35.4,
      49.82,
      48.7,
      49.2,
      48.1,
      49.6,
      48.69,
      47.91,
      52.27,
      55.55,
      52.86,
      53.38,
      54.32,
      59.35,
      57.13,
      57.14,
      57.38,
      57.92,
      57.86,
      56.79,
      58.32
    ]
  },
  {
    "name": "AdvancedIF",
    "category": "指令遵循",
    "sourceName": "AdvancedIF",
    "sourceRow": 10,
    "values": [
      58.94,
      63.93,
      61.27,
      60.83,
      59.73,
      61.75,
      61.72,
      65.41,
      66.92,
      66.9,
      67.62,
      64.71,
      64.59,
      68.65,
      72.9,
      71.54,
      71.49,
      70.15,
      69.3,
      69.49,
      69.42,
      68.55,
      69.58,
      69.44,
      70.26
    ]
  },
  {
    "name": "IFBench",
    "category": "指令遵循",
    "sourceName": "IFBench",
    "sourceRow": 11,
    "values": [
      46.06,
      58.83,
      58.79,
      58.22,
      56.61,
      56.72,
      65.95,
      63.62,
      61.77,
      65.66,
      65.9,
      66.47,
      64.01,
      81.03,
      83.72,
      84.04,
      83.25,
      83.58,
      83.33,
      83.11,
      85.16,
      83.41,
      85.0,
      86.25,
      84.2
    ]
  },
  {
    "name": "LiveCodeBench v6",
    "category": "代码",
    "sourceName": "LiveCodeBench v6",
    "sourceRow": 12,
    "values": [
      69.14,
      47.43,
      50.29,
      78.29,
      77.14,
      82.29,
      80.57,
      76.57,
      76.0,
      78.29,
      79.71,
      77.71,
      79.43,
      82.86,
      86.29,
      85.71,
      87.43,
      84.57,
      89.14,
      89.14,
      88.0,
      85.71,
      88.57,
      88.57,
      86.86
    ]
  },
  {
    "name": "LiveCodeBench Pro",
    "category": "代码",
    "sourceName": "LiveCodeBench Pro",
    "sourceRow": 13,
    "values": [
      50.14,
      39.24,
      38.67,
      71.53,
      71.67,
      74.65,
      70.96,
      71.81,
      70.82,
      75.07,
      74.86,
      77.05,
      75.78,
      74.79,
      76.49,
      75.21,
      75.5,
      78.61,
      77.2,
      76.49,
      78.33,
      78.75,
      78.33,
      78.47,
      81.16
    ]
  }
];
