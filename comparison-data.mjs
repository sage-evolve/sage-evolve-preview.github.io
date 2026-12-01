// Source row and column numbers are 1-based. Values retain source precision.
export const provenance = {
  "source": "1130 最终表1 - Sheet1.csv",
  "sha256": "9a423e035b9211eb7440d8198bdedfd80643ce7f2e87d9a8b5429a6b8af415a3",
  "modelOrder": "Matches overview benchmark chart; Sage Evolve uses merge1.",
  "transformations": {
    "RebuttalBench": "Multiply source score by 10 to use a 100-point scale."
  },
  "displayFractionDigits": 2,
  "excludedBenchmarks": ["MRCR v2 upto 128K"]
};

export const models = [
  {
    "name": "Sage Evolve",
    "sourceModel": "merge1",
    "column": 12,
    "lines": [
      "Sage Evolve",
      "(Qwen3.5-35B-",
      "A3B-Base)"
    ],
    "featured": true
  },
  {
    "name": "Qwen3.5-35B-A3B-Base",
    "column": 8,
    "lines": [
      "Qwen3.5",
      "35B-A3B-Base"
    ]
  },
  {
    "name": "Qwen3.5-35B-A3B",
    "column": 6,
    "lines": [
      "Qwen3.5",
      "35B-A3B"
    ]
  },
  {
    "name": "Qwen3.6-35B-A3B",
    "column": 7,
    "lines": [
      "Qwen3.6",
      "35B-A3B"
    ]
  },
  {
    "name": "Qwen3.8-27B",
    "column": 5,
    "lines": [
      "Qwen3.8",
      "27B"
    ]
  },
  {
    "name": "GLM-5.3-Flash",
    "column": 4,
    "lines": [
      "GLM-5.3",
      "Flash"
    ]
  },
  {
    "name": "DeepSeek-V4.1-Flash-1017",
    "column": 3,
    "lines": [
      "DeepSeek-V4.1",
      "Flash-1017"
    ]
  }
];

export const comparisons = [
  {
    "name": "LongBench v2",
    "sourceName": "LongBench v2",
    "sourceRow": 3,
    "category": "长上下文阅读理解",
    "cells": [
      {
        "value": 66.0,
        "sourceColumn": 12
      },
      {
        "value": 52.09,
        "sourceColumn": 8
      },
      {
        "value": 58.05,
        "sourceColumn": 6
      },
      {
        "value": 55.07,
        "sourceColumn": 7
      },
      {
        "value": 63.82,
        "sourceColumn": 5
      },
      {
        "value": 61.03,
        "sourceColumn": 4
      },
      {
        "value": 68.59,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "RULER 128K",
    "sourceName": "RULER 128K",
    "sourceRow": 4,
    "category": "长上下文阅读理解",
    "cells": [
      {
        "value": 97.78,
        "sourceColumn": 12
      },
      {
        "value": 87.7,
        "sourceColumn": 8
      },
      {
        "value": 97.5,
        "sourceColumn": 6
      },
      {
        "value": 97.3,
        "sourceColumn": 7
      },
      {
        "value": 97.5,
        "sourceColumn": 5
      },
      {
        "value": 89.1,
        "sourceColumn": 4
      },
      {
        "value": 93.83,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "RULER 256K",
    "sourceName": "RULER 256K",
    "sourceRow": 5,
    "category": "长上下文阅读理解",
    "cells": [
      {
        "value": 97.21,
        "sourceColumn": 12
      },
      {
        "value": 79.1,
        "sourceColumn": 8
      },
      {
        "value": 95.8,
        "sourceColumn": 6
      },
      {
        "value": 96.6,
        "sourceColumn": 7
      },
      {
        "value": 96.6,
        "sourceColumn": 5
      },
      {
        "value": 95.82,
        "sourceColumn": 4
      },
      {
        "value": 97.84,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "MRCR v2 256K",
    "sourceName": "MRCR v2 256k",
    "sourceRow": 7,
    "category": "长上下文阅读理解",
    "cells": [
      {
        "value": 95.84,
        "sourceColumn": 12
      },
      {
        "value": 12.92,
        "sourceColumn": 8
      },
      {
        "value": 39.32,
        "sourceColumn": 6
      },
      {
        "value": 65.87,
        "sourceColumn": 7
      },
      {
        "value": 85.71,
        "sourceColumn": 5
      },
      {
        "value": 59.46,
        "sourceColumn": 4
      },
      {
        "value": 69.76,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "AA-LCR",
    "sourceName": "AA-LCR",
    "sourceRow": 8,
    "category": "长上下文阅读理解",
    "cells": [
      {
        "value": 78.67,
        "sourceColumn": 12
      },
      {
        "value": 44.0,
        "sourceColumn": 8
      },
      {
        "value": 67.0,
        "sourceColumn": 6
      },
      {
        "value": 66.0,
        "sourceColumn": 7
      },
      {
        "value": 77.33,
        "sourceColumn": 5
      },
      {
        "value": 71.67,
        "sourceColumn": 4
      },
      {
        "value": 79.67,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "SummHay Joint",
    "sourceName": "SummHay Joint",
    "sourceRow": 9,
    "category": "长上下文阅读理解",
    "cells": [
      {
        "value": 58.32,
        "sourceColumn": 12
      },
      {
        "value": 10.29,
        "sourceColumn": 8
      },
      {
        "value": 26.07,
        "sourceColumn": 6
      },
      {
        "value": 27.41,
        "sourceColumn": 7
      },
      {
        "value": 42.16,
        "sourceColumn": 5
      },
      {
        "value": 61.3,
        "sourceColumn": 4
      },
      {
        "value": 48.1,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "AdvancedIF",
    "sourceName": "AdvancedIF",
    "sourceRow": 10,
    "category": "指令遵循",
    "cells": [
      {
        "value": 70.26,
        "sourceColumn": 12
      },
      {
        "value": 58.94,
        "sourceColumn": 8
      },
      {
        "value": 67.47,
        "sourceColumn": 6
      },
      {
        "value": 73.21,
        "sourceColumn": 7
      },
      {
        "value": 69.8,
        "sourceColumn": 5
      },
      {
        "value": 73.27,
        "sourceColumn": 4
      },
      {
        "value": 75.41,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "IFBench",
    "sourceName": "IFBench",
    "sourceRow": 11,
    "category": "指令遵循",
    "cells": [
      {
        "value": 84.2,
        "sourceColumn": 12
      },
      {
        "value": 46.06,
        "sourceColumn": 8
      },
      {
        "value": 66.66,
        "sourceColumn": 6
      },
      {
        "value": 59.2,
        "sourceColumn": 7
      },
      {
        "value": 76.39,
        "sourceColumn": 5
      },
      {
        "value": 76.63,
        "sourceColumn": 4
      },
      {
        "value": 63.28,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "LiveCodeBench v6",
    "sourceName": "LiveCodeBench v6",
    "sourceRow": 12,
    "category": "代码",
    "cells": [
      {
        "value": 86.86,
        "sourceColumn": 12
      },
      {
        "value": 69.14,
        "sourceColumn": 8
      },
      {
        "value": 70.29,
        "sourceColumn": 6
      },
      {
        "value": 71.43,
        "sourceColumn": 7
      },
      {
        "value": 86.29,
        "sourceColumn": 5
      },
      {
        "value": 88.0,
        "sourceColumn": 4
      },
      {
        "value": 88.0,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "LiveCodeBench Pro",
    "sourceName": "LiveCodeBench Pro",
    "sourceRow": 13,
    "category": "代码",
    "cells": [
      {
        "value": 81.16,
        "sourceColumn": 12
      },
      {
        "value": 50.14,
        "sourceColumn": 8
      },
      {
        "value": 49.15,
        "sourceColumn": 6
      },
      {
        "value": 60.91,
        "sourceColumn": 7
      },
      {
        "value": 85.27,
        "sourceColumn": 5
      },
      {
        "value": 79.04,
        "sourceColumn": 4
      },
      {
        "value": 86.97,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "HardMTBench",
    "sourceName": "HardMTBench（中英） XCOMET",
    "sourceRow": 14,
    "category": "翻译",
    "cells": [
      {
        "value": 73.47,
        "sourceColumn": 12
      },
      {
        "value": 68.81,
        "sourceColumn": 8
      },
      {
        "value": 73.27,
        "sourceColumn": 6
      },
      {
        "value": 74.0,
        "sourceColumn": 7
      },
      {
        "value": 72.85,
        "sourceColumn": 5
      },
      {
        "value": 74.22,
        "sourceColumn": 4
      },
      {
        "value": 73.24,
        "sourceColumn": 3
      }
    ]
  },
  {
    "name": "RebuttalBench",
    "sourceName": "RebuttalBench",
    "sourceRow": 16,
    "category": "评审",
    "cells": [
      {
        "value": 88.685,
        "sourceColumn": 12,
        "sourceValue": 8.8685,
        "multiplier": 10
      },
      {
        "value": 83.19,
        "sourceColumn": 8,
        "sourceValue": 8.319,
        "multiplier": 10
      },
      {
        "value": 83.31,
        "sourceColumn": 6,
        "sourceValue": 8.331,
        "multiplier": 10
      },
      {
        "value": 88.136,
        "sourceColumn": 7,
        "sourceValue": 8.8136,
        "multiplier": 10
      },
      {
        "value": 87.14,
        "sourceColumn": 5,
        "sourceValue": 8.714,
        "multiplier": 10
      },
      {
        "value": 90.6,
        "sourceColumn": 4,
        "sourceValue": 9.06,
        "multiplier": 10
      },
      {
        "value": 89.6,
        "sourceColumn": 3,
        "sourceValue": 8.96,
        "multiplier": 10
      }
    ]
  },
  {
    "name": "WritingBench",
    "sourceName": "WritingBench",
    "sourceRow": 15,
    "category": "写作",
    "cells": [
      {
        "value": 76.4,
        "sourceColumn": 12
      },
      {
        "value": 73.22,
        "sourceColumn": 8
      },
      {
        "value": 74.548,
        "sourceColumn": 6
      },
      {
        "value": 77.01,
        "sourceColumn": 7
      },
      {
        "value": 78.934,
        "sourceColumn": 5
      },
      {
        "value": 79.9,
        "sourceColumn": 4
      },
      {
        "value": 77.49,
        "sourceColumn": 3
      }
    ]
  }
];
