// Screen Scraping sample. Core passages: supplied Feishu revision 34, read 2026-11-27.
// Background previews: user-supplied 阅读理解 demo.md, section 6A, received 2026-11-27.
// Statements describe the supplied documents, not a claim about present-day law.
export const documents = [
  {
    "id": 1,
    "type": "Consumer data submission",
    "title": "Consumer Data Access and Portability",
    "typeZh": "消费者数据提交材料",
    "shortTitle": "消费者数据访问",
    "hit": false,
    "preview": "CBA considers the Consumer Data Right a safer alternative to screen scraping. CDR lets consumers choose what data to share and for how long, while screen scraping can provide broad access to an account through shared login credentials. CBA argues that maintaining both systems may slow CDR adoption.",
    "themes": [
      "CDR safety",
      "consumer control",
      "credential sharing",
      "migration away from screen scraping"
    ],
    "reason": "这份材料主要表达 CBA 对替代方案和政策方向的立场，没有同时澄清“一般隐私义务是否等于专门规制”以及 Privacy Act Review 的法律状态。",
    "pages": 22
  },
  {
    "id": 2,
    "type": "Industry consultation",
    "title": "Screen Scraping and Cyber Security Risks",
    "typeZh": "行业咨询材料",
    "shortTitle": "屏幕抓取与网络安全",
    "hit": true,
    "tone": "current",
    "label": "专门规制现状",
    "excerpt": "Concerns relate to screen scraping <mark class=\"current\">not being specifically regulated</mark> and the potential cyber security risks for screen scraping providers.",
    "snippet": "not being specifically regulated",
    "summary": "材料称不存在专门规制，支持 Sameer 的狭义说法。",
    "reason": "D02 讨论的是是否存在针对屏幕抓取的专门规制，不能由此推出所有一般法律义务都不适用。",
    "pages": 31
  },
  {
    "id": 3,
    "type": "Banking response",
    "title": "Open Banking Transition Paper",
    "typeZh": "银行业回复",
    "shortTitle": "开放银行转型",
    "hit": false,
    "preview": "Chartered Accountants Australia and New Zealand argues that regulating a single technology will not remove the broader risks identified in the discussion paper. A mature and well-functioning CDR could instead drive a market transition away from screen scraping without requiring an immediate technology-specific ban.",
    "themes": [
      "technology-neutral regulation",
      "market-led CDR transition",
      "opposition to an immediate ban"
    ],
    "reason": "它提供政策意见，但没有直接处理 David 使用 Privacy Act Review 反驳 Sameer 的论证。",
    "pages": 27
  },
  {
    "id": 4,
    "type": "Technology submission",
    "title": "Digital Data Access Practices",
    "typeZh": "技术提交材料",
    "shortTitle": "数字数据访问",
    "hit": false,
    "preview": "Screen scraping creates security and liability risks because consumers provide banking credentials to third-party services. The submission considers prohibiting screen scraping plausible where CDR is already a viable alternative, but warns that the viability test must be clear and should not depend only on current CDR adoption.",
    "themes": [
      "credential risk",
      "conditional prohibition",
      "CDR viability"
    ],
    "reason": "这份材料讨论“何时应当禁止”，属于政策方案分析，不能单独证明当前是否已经存在专门禁令。",
    "pages": 19
  },
  {
    "id": 5,
    "type": "Industry body response",
    "title": "Privacy Obligations and Data Access",
    "typeZh": "行业组织回复",
    "shortTitle": "隐私义务与数据访问",
    "hit": true,
    "tone": "broader",
    "label": "一般隐私义务",
    "excerpt": "The privacy legislation in effect <mark class=\"broader\">regulates the use of information that is derived from screen scraping</mark>. The Privacy Act Review <mark class=\"proposed\">contemplated an extension</mark> of the Act to respond to particular practices.",
    "snippet": "regulates the use of information",
    "summary": "一般隐私义务与制度扩展设想，需要分别判断。",
    "reason": "第一句描述对抓取所得信息使用的现行一般义务；第二句描述制度扩展设想。约束信息的使用，不等同于专门禁止抓取行为。",
    "pages": 38
  },
  {
    "id": 6,
    "type": "Consumer advocacy",
    "title": "Safe Access to Financial Information",
    "typeZh": "消费者倡议",
    "shortTitle": "金融信息安全访问",
    "hit": false,
    "preview": "The submission warns that CDR does not yet cover every relevant lender or data holder. It recommends improving screen-scraping safety during the transition, potentially through direct regulation of providers or indirect requirements on licensed credit providers, rather than imposing an arbitrary switch-off date.",
    "themes": [
      "CDR coverage gaps",
      "transitional safeguards",
      "possible future regulation"
    ],
    "reason": "它提出可选的监管路径和过渡安排，没有给出当前专门规制与 Privacy Act Review 状态的清晰组合判断。",
    "pages": 24
  },
  {
    "id": 7,
    "type": "FinTech submission",
    "title": "Data Portability Reform",
    "typeZh": "金融科技提交材料",
    "shortTitle": "数据可携带性改革",
    "hit": false,
    "preview": "AusPayNet notes that screen scraping can expose authentication data to cyber attacks, fraud and scams if a provider suffers a breach. It nevertheless recognises that the practice has enabled useful services and recommends a carefully managed phase-out as CDR capabilities expand.",
    "themes": [
      "cyber security",
      "fraud risk",
      "managed phase-out"
    ],
    "reason": "它说明风险和未来退出方向，但没有区分一般隐私义务与已经生效的专门禁止。",
    "pages": 35
  },
  {
    "id": 8,
    "type": "Legal analysis",
    "title": "Consent and Data Collection",
    "typeZh": "法律分析",
    "shortTitle": "同意与数据收集",
    "hit": false,
    "preview": "Difrent discusses whether credit providers should stop using screen scraping to obtain bank statements and instead rely on CDR. The submission warns that replacing the technology before CDR addresses practical data and service gaps could create larger problems for credit assessment.",
    "themes": [
      "credit assessment",
      "bank-statement access",
      "CDR substitution risk"
    ],
    "reason": "它主要讨论替代方案的可行性，没有直接判断 Sameer 与 David 的法律状态争议。",
    "pages": 42
  },
  {
    "id": 9,
    "type": "Privacy regulator submission",
    "title": "High-risk Data Practices",
    "typeZh": "隐私监管机构提交材料",
    "shortTitle": "高风险数据实践",
    "hit": true,
    "tone": "proposed",
    "label": "监管改革倡议",
    "excerpt": "The principles-based framework <mark class=\"proposed\">needs to be supplemented</mark> with specific regulation. The regulator <mark class=\"proposed\">supports specific regulation to prohibit screen scraping</mark>.",
    "snippet": "supports specific regulation to prohibit",
    "summary": "监管者支持增加禁令，尚不能据此认定禁令已生效。",
    "reason": "“needs to be supplemented”和“supports”表明对未来专门规则的主张。这是监管立场，不是已经实施禁令的证据。",
    "pages": 46
  },
  {
    "id": 10,
    "type": "Bank submission",
    "title": "Customer-authorised Data Sharing",
    "typeZh": "银行提交材料",
    "shortTitle": "客户授权数据共享",
    "hit": false,
    "preview": "Basiq explains that access to business-banking data can be easier through screen scraping than through CDR. It highlights differences in data coverage, accessibility and product support, arguing that those gaps must be understood before screen scraping is withdrawn.",
    "themes": [
      "data-access coverage",
      "business banking",
      "CDR limitations"
    ],
    "reason": "它提供技术和产品能力对比，不直接说明 Privacy Act 的一般义务或 Review 是否已经成为法律。",
    "pages": 29
  },
  {
    "id": 11,
    "type": "Cyber security paper",
    "title": "Credential Sharing Risks",
    "typeZh": "网络安全材料",
    "shortTitle": "凭据共享风险",
    "hit": false,
    "preview": "The ACCC notes that some services use screen scraping alongside CDR, which may confuse consumers because CDR has a detailed consent process while screen scraping has limited regulation. The ACCC recommends raising awareness of screen-scraping risks while progressing toward a future ban.",
    "themes": [
      "consumer confusion",
      "limited regulation",
      "future ban",
      "risk awareness"
    ],
    "reason": "它支持未来政策行动，但问题中的关键仍是当前是否有专门规制，以及 Review 是否已经生效。",
    "pages": 33
  },
  {
    "id": 12,
    "type": "Market consultation",
    "title": "Digital Finance Competition",
    "typeZh": "市场咨询",
    "shortTitle": "数字金融竞争",
    "hit": false,
    "preview": "The Law Council describes CDR as a safer and regulated data-sharing mechanism that allows consumers to withdraw consent. It is concerned that vulnerable consumers may feel compelled to accept screen scraping when applying for credit and that businesses may continue using it because it appears cheaper or more convenient.",
    "themes": [
      "consent withdrawal",
      "consumer harm",
      "vulnerable borrowers",
      "CDR protection"
    ],
    "reason": "它说明 CDR 的保护和 screen scraping 的潜在伤害，但不直接解决“一般框架适用是否等于专门禁止”。",
    "pages": 41
  },
  {
    "id": 13,
    "type": "Consumer research",
    "title": "Online Financial Services",
    "typeZh": "消费者研究",
    "shortTitle": "线上金融服务",
    "hit": false,
    "preview": "Wagetap and Wagepay argue that barriers to CDR adoption extend beyond the continued availability of screen scraping. They say security concerns may be overstated and that reputable large-scale providers have used screen scraping for many years without reported credential leaks.",
    "themes": [
      "CDR adoption barriers",
      "security-risk dispute",
      "industry experience"
    ],
    "reason": "它提供风险反方观点，但缺少对现行法律层次和 Privacy Act Review 时间状态的直接证据。",
    "pages": 26
  },
  {
    "id": 14,
    "type": "Industry code",
    "title": "Data Security Principles",
    "typeZh": "行业准则",
    "shortTitle": "数据安全原则",
    "hit": false,
    "preview": "SISS Data Services notes that consumers may not understand whether their data is obtained through a bank-approved method. It also warns that some data holders remain outside CDR coverage, which can make screen scraping the only available channel for particular products or providers.",
    "themes": [
      "consumer awareness",
      "CDR coverage",
      "data-holder gaps"
    ],
    "reason": "它解释实际数据覆盖问题，没有直接支持或反驳双方关于现行专门规制的核心陈述。",
    "pages": 18
  },
  {
    "id": 15,
    "type": "Regulatory review",
    "title": "Consumer Data Right Review",
    "typeZh": "监管审查",
    "shortTitle": "消费者数据权利",
    "hit": false,
    "preview": "FDATA supports safer data sharing but argues that banning screen scraping before a viable API alternative exists would disadvantage consumers and businesses. It treats screen scraping as a transitional practice that should remain available until an effective replacement is established.",
    "themes": [
      "transitional access",
      "API alternative",
      "evidence of risk",
      "timing of a ban"
    ],
    "reason": "它讨论何时应退出 screen scraping，而不是确认 Privacy Act Review 已经产生现行专门禁令。",
    "pages": 54
  },
  {
    "id": 16,
    "type": "Technology report",
    "title": "API-based Data Access",
    "typeZh": "技术报告",
    "shortTitle": "API 数据访问",
    "hit": false,
    "preview": "Adatree argues that weaknesses in the CDR regulatory framework reduce its viability as a replacement for screen scraping. In particular, rules around CDR data and derived data create a restrictive data boundary that does not apply in the same way to screen-scraped data.",
    "themes": [
      "CDR regulatory design",
      "derived data",
      "API migration"
    ],
    "reason": "它集中讨论 CDR 架构和数据边界，不处理双方陈述中的法律范围与提案状态问题。",
    "pages": 36
  },
  {
    "id": 17,
    "type": "Stakeholder response",
    "title": "Privacy and Consent Settings",
    "typeZh": "利益相关方回复",
    "shortTitle": "隐私与同意设置",
    "hit": false,
    "preview": "Plenti says screen scraping may need to remain during a transition because CDR cannot yet replace all lending use cases. It also reports that screen scraping can reduce some identity-fraud risks by providing verified transaction data, while forged statements and other documents remain vulnerable to manipulation.",
    "themes": [
      "lending competition",
      "transition period",
      "fraud detection",
      "CDR readiness"
    ],
    "reason": "它提供运营和风险经验，没有给出决定 Sameer 与 David 谁更准确所需的法律状态证据。",
    "pages": 21
  },
  {
    "id": 18,
    "type": "Legal submission",
    "title": "Information-handling Duties",
    "typeZh": "法律提交材料",
    "shortTitle": "信息处理义务",
    "hit": false,
    "preview": "Beforepay explains that it continues using screen scraping because of lower CDR data quality and high user drop-off rates. It supports stronger security protocols but argues that screen scraping can sometimes be safer than asking consumers to send financial information through less secure channels such as email.",
    "themes": [
      "data quality",
      "user drop-off",
      "alternative security risk"
    ],
    "reason": "它说明产品选择和安全权衡，但不直接区分专门规制、一般隐私义务和 Review 提案。",
    "pages": 32
  },
  {
    "id": 19,
    "type": "Policy analysis",
    "title": "Competition in Digital Finance",
    "typeZh": "政策分析",
    "shortTitle": "数字金融竞争政策",
    "hit": false,
    "preview": "Skript notes that screen scraping covers financial data and industries not yet available through CDR. It recommends prioritising Open Finance expansion and improving CDR data quality so that screen scraping can eventually be phased out without removing existing consumer services.",
    "themes": [
      "Open Finance",
      "data coverage",
      "CDR quality",
      "future phase-out"
    ],
    "reason": "它描述替代条件与市场覆盖，没有回答 Privacy Act Review 是否为当前生效规则。",
    "pages": 44
  },
  {
    "id": 20,
    "type": "Banking association",
    "title": "Transition from Screen Scraping",
    "typeZh": "银行业协会材料",
    "shortTitle": "屏幕抓取转型",
    "hit": false,
    "preview": "CashDeck says its bank-data service is used in a substantial share of broker-originated mortgage applications and currently depends on data available through screen scraping. It supports an eventual move to CDR-derived data but argues that CDR does not yet meet mortgage brokers’ coverage, workflow and documentation needs.",
    "themes": [
      "mortgage brokers",
      "bank-data workflows",
      "CDR readiness",
      "operational dependency"
    ],
    "reason": "它是实际使用场景和迁移可行性证据，不是关于当前法律禁止或 Review 法律效力的直接证据。",
    "pages": 28
  },
  {
    "id": 21,
    "type": "Consumer submission",
    "title": "Access, Choice and Safety",
    "typeZh": "消费者提交材料",
    "shortTitle": "访问、选择与安全",
    "hit": false,
    "preview": "EPA Asia warns that sharing credentials can expose consumers to access failures and may affect rights to compensation after an unauthorised transaction. It supports a ban only when CDR is demonstrably viable, using objective measures of data availability, consumer uptake, competition and industry confidence.",
    "themes": [
      "credential risk",
      "consumer compensation",
      "objective transition criteria"
    ],
    "reason": "它主张在条件成熟后实施禁令，恰好属于未来政策路径，而不是当前已经存在专门规制的证明。",
    "pages": 23
  },
  {
    "id": 22,
    "type": "Government discussion paper",
    "title": "Screen Scraping Policy Options",
    "typeZh": "政府讨论文件",
    "shortTitle": "屏幕抓取政策选项",
    "hit": true,
    "tone": "mixed",
    "label": "现状、义务与提案",
    "excerpt": "Screen scraping is <mark class=\"current\">not explicitly regulated</mark>. Companies may have <mark class=\"broader\">broader obligations under the Privacy Act 1988</mark>. The Review Report <mark class=\"proposed\">made a range of proposals</mark>, and the Government is considering its response.",
    "snippet": "not explicitly regulated · broader obligations · proposals",
    "summary": "同一份材料同时区分三类状态，连接其余三份证据。",
    "reason": "D22 同时说明：没有明确的专门规制、一般隐私义务可能适用，以及改革提案仍在考虑中。三项表述在不同范围和时间状态上可以同时成立。",
    "pages": 67
  }
];

export const claims = [
  {
    "key": "current",
    "title": "专门规制",
    "status": "材料所述现状",
    "heading": "没有专门规制",
    "summary": "D02 与 D22 均称屏幕抓取未受到专门或明确规制。",
    "reason": "支持 Sameer 的狭义说法。这里判断的是针对抓取行为的专门规则。",
    "sources": [
      2,
      22
    ],
    "chips": [
      "not specifically regulated",
      "not explicitly regulated"
    ]
  },
  {
    "key": "broader",
    "title": "一般隐私义务",
    "status": "适用范围不同",
    "heading": "一般义务仍可能适用",
    "summary": "D05 与 D22 说明，隐私法仍可能约束抓取所得个人信息的处理与使用。",
    "reason": "保留 David 观点中成立的限定：没有专门规制，不等于完全没有法律义务。",
    "sources": [
      5,
      22
    ],
    "chips": [
      "use of derived information",
      "broader Privacy Act obligations"
    ]
  },
  {
    "key": "proposed",
    "title": "改革提案",
    "status": "不能当作已生效规则",
    "heading": "提案不等于现行禁令",
    "summary": "D09 主张增加专门禁令；D22 说明审查报告提出了改革建议，政府仍在考虑回应。",
    "reason": "《隐私法审查》不能作为专门禁令已经生效的证明。",
    "sources": [
      9,
      22
    ],
    "chips": [
      "supports adding a prohibition",
      "proposals under consideration"
    ]
  }
];

// Localized, evidence-checkable analysis summaries supplied in sections 8–13
// of 阅读理解 demo.md; these are scripted presentation content.
const analysisNotes = {
  plan: {title:'任务计划',text:'我需要分别查证三个问题：是否存在专门规制、一般隐私义务是否适用，以及《隐私法审查》是现行规则还是改革提案。',sources:[]},
  located: {title:'已定位关键证据',text:'D02、D05、D09 和 D22 分别回答了问题的不同部分。保留这四份来源，接下来展开原文。',sources:[2,5,9,22]},
  narrow: {title:'缩小材料范围',text:'扫描已完成。移除其余 18 份材料，保留四份决定性来源，并在展开段落时保留来源关联。',sources:[2,5,9,22]},
  context: {title:'结合上下文阅读',text:'四份材料已原位展开。我需要按适用范围和法律状态理解它们的措辞，不能简单把材料数量当作票数。',sources:[2,5,9,22]},
  next: {title:'检查表面冲突',text:'只有把专门规制、一般隐私义务和改革提案混为一谈，这些段落才会显得相互矛盾。接下来分别归类。',sources:[2,5,9,22]},
  classify: {title:'建立证据框架',text:'将四份材料按适用范围与法律状态归类：当前专门规制、一般隐私义务，以及未来改革提案。',sources:[2,5,9,22]},
  current: {title:'判断专门规制',text:'D02 和 D22 一致指出，屏幕抓取没有受到专门或明确规制。这支持 Sameer 在狭义上的说法。',sources:[2,22],tone:'current',claimIndex:0},
  broader: {title:'区分适用范围',text:'D05 和 D22 表明，一般隐私义务仍可能约束个人信息。这限定了 Sameer 的说法，但不构成直接禁止抓取的规则。',sources:[5,22],tone:'broader',claimIndex:1},
  proposed: {title:'核对时间状态',text:'D09 主张增加禁令；D22 说审查报告提出了提案，政府仍在考虑回应。两者都不能证明禁令已经生效。',sources:[9,22],tone:'proposed',claimIndex:2},
  conclusion: {title:'形成带限定的结论',text:'Sameer 对缺少专门规制的判断更准确。保留 David 关于一般隐私义务的有效限定，但不能用审查提案证明禁令已生效。',sources:[2,5,9,22]},
  answer: {title:'将判断写入回复',text:'回复需要同时保留三点：缺少专门规制、一般隐私义务仍可能适用，以及审查报告提出的是尚待回应的改革建议。',sources:[2,5,9,22]}
};
const documentAnalyses = {
  2: {title:'专门规制现状',text:'D02 明确说明，屏幕抓取没有受到专门规制。这支持 Sameer 在狭义上的说法。',sources:[2],tone:'current'},
  5: {title:'一般隐私义务',text:'D05 说，隐私法约束的是通过抓取获得的信息如何被使用。这是范围更广的一般义务，不是对抓取行为的直接禁令。',sources:[5],tone:'broader'},
  9: {title:'监管改革立场',text:'D09 支持增加专门禁令。“需要补充”描述的是对未来规则的主张，不能证明禁令已经生效。',sources:[9],tone:'proposed'},
  22: {title:'区分三类法律状态',text:'D22 同时区分了三件事：没有明确的专门规制、一般隐私义务可能适用，以及审查提案仍在考虑中。',sources:[22],tone:'mixed'}
};
const compactAnalyses = {
  '任务计划':'先查证三件事：专门规制、一般隐私义务，以及审查报告是规则还是提案。',
  '已定位关键证据':'保留 D02、D05、D09、D22；它们分别回答争议的不同部分。',
  '缩小材料范围':'移除其余 18 份材料，保留四份关键来源，展开段落并保持来源关联。',
  '结合上下文阅读':'按适用范围和法律状态理解四份原文，不能把材料数量当作票数。',
  '检查表面冲突':'专门规制、一般隐私义务和改革提案属于不同问题，需要分别判断。',
  '建立证据框架':'按三个维度归类：专门规制、一般隐私义务，以及提案是否已生效。',
  '判断专门规制':'D02、D22 都说明缺少专门规制，支持 Sameer 的狭义说法。',
  '核对时间状态':'D09 是禁令倡议，D22 是待回应的提案；都不能证明禁令已生效。',
  '区分适用范围':'D05、D22 说明一般隐私义务可能适用，但不等于直接禁止抓取。',
  '形成带限定的结论':'Sameer 在狭义上更准确；保留一般义务的限定，区分提案与现行规则。',
  '将判断写入回复':'回复同时保留：缺少专门规制、一般义务可能适用，以及提案尚待回应。',
  '专门规制现状':'D02 明确说没有专门规制，支持 Sameer 的狭义说法。',
  '一般隐私义务':'D05 约束抓取所得信息的使用，属于一般义务，并非直接禁止抓取。',
  '监管改革立场':'D09 主张未来增加专门禁令，不能证明禁令已经生效。',
  '区分三类法律状态':'D22 区分：没有专门规制、一般义务可能适用，以及提案仍在考虑中。'
};
export function getAnalysisSummary(state,selection={}) {
  const note=getFullAnalysisSummary(state,selection);
  return {...note,compact:compactAnalyses[note.title]||note.text};
}
function getFullAnalysisSummary(state,{documentId=null,claimIndex=null}={}) {
  const forDocument=id=>documentAnalyses[id] || {title:'阅读背景材料',text:`D${String(id).padStart(2,'0')} 讨论${documents.find(doc=>doc.id===id).shortTitle}，提供相邻议题的背景，但不能直接解决当前争议。`,sources:[id]};
  if(documentId!==null){
    if(claimIndex!==null&&state.stage>=3)return analysisNotes[['current','broader','proposed'][claimIndex]];
    return forDocument(documentId);
  }
  if(state.stage===0)return analysisNotes.plan;
  if(state.stage===1)return state.scanComplete?analysisNotes.located:state.read?forDocument(state.read):analysisNotes.plan;
  if(state.stage===2){
    if(!state.filtered)return analysisNotes.narrow;
    if(state.analysis==='context')return analysisNotes.context;
    if(state.analysis==='next')return analysisNotes.next;
    return forDocument(state.selected);
  }
  if(state.stage===3){
    if(state.revealed===3&&state.selected===22)return analysisNotes.conclusion;
    return state.activeClaim>=0?analysisNotes[['current','broader','proposed'][state.activeClaim]]:analysisNotes.classify;
  }
  return analysisNotes.answer;
}

export function createTimeline() {
  const timeline = [];
  let time = 0;
  let state = {stage:0, read:0, selected:null, filtered:false, revealed:0, activeClaim:-1, note:''};
  const beat = (delay, patch) => {
    time += delay; state = {...state,...patch}; timeline.push({at:time,...state});
  };
  beat(0, {});
  beat(4200, {stage:1,note:'寻找能回答争议的材料，而不是统计关键词。'});
  let delay = 800;
  documents.forEach(doc => {
    beat(delay,{read:doc.id,...(doc.hit?{selected:doc.id}:{})});
    delay = doc.hit ? 1400 : 90;
  });
  beat(delay+650,{selected:22,scanComplete:true,note:'保留 D02、D05、D09、D22；其余 18 份材料退出。'});
  beat(800,{stage:2,selected:null,note:'从 22 份材料中保留同一组四份证据。'});
  beat(650,{filtered:true,selected:null,analysis:'context',note:'结合原文上下文，区分适用范围和法律状态。'});
  beat(600,{selected:2,analysis:null,note:'D02：讨论专门规制的现状。'});
  beat(2400,{selected:5,note:'D05：一般隐私义务与改革设想，需要分别解读。'});
  beat(2900,{selected:9,note:'D09：支持增加禁令，是监管倡议。'});
  beat(2600,{selected:22,note:'D22：把现状、一般义务和改革提案连接起来。'});
  beat(2400,{analysis:'next',note:'检查专门规制、一般义务与提案之间的表面冲突。'});
  beat(800,{stage:3,selected:null,analysis:null,note:'按适用范围和时间状态归类，不把材料简单计票。'});
  beat(600,{revealed:1,activeClaim:0,selected:2,note:'专门规制：D02 与 D22 支持 Sameer 的狭义说法。'});
  beat(3400,{revealed:2,activeClaim:1,selected:5,note:'范围不同：一般隐私义务仍可能约束信息的使用。'});
  beat(3800,{revealed:3,activeClaim:2,selected:9,note:'时间状态不同：改革倡议和提案，不能当作已生效禁令。'});
  beat(3900,{selected:22,note:'三类证据可以同时成立，表面冲突得到消解。'});
  beat(1500,{stage:4,activeClaim:-1,selected:22,note:'结论、限定条件与提案状态，都回连原文。'});
  return timeline;
}
