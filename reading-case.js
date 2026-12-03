import {originalText} from './interactive-i18n.js?v=interactive-en-20261203';
import {onLanguageChange} from './i18n.js?v=bilingual-20261203';
import { mountDemoTransport } from './demo-interaction.js?v=shared-frame-1';
import { documents, claims, getAnalysisSummary } from './reading-case-data.mjs?v=material-library-1';
import { initMaterialLibrary } from './reading-materials.js?v=shared-frame-1';
import { createEvolutionTimeline, evolutionCases, isNearMiss, retainedSources } from './reading-evolution-data.mjs?v=feedback-1';
import { mountFeedback } from './reading-feedback.js?v=interactive-en-20261203';

const root = document.querySelector('#reading-case');
if (root) initReadingCase(root);

function initReadingCase(root) {
  const $ = selector => root.querySelector(selector);
  const clamp = value => Math.max(0, Math.min(1, value));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const playbackRate = 2;
  const board = $('.reading-board');
  const evidence = $('.reading-evidence');
  const documentGrid = $('.reading-document-grid');
  const tabs = [...root.querySelectorAll('[data-reading-stage]')];
  const playButton = $('[data-reading-play]');
  const scene = document.createElement('div');
  scene.className = 'reading-scene';
  scene.append(...board.childNodes);
  const scrollSpace = document.createElement('div');
  scrollSpace.className = 'reading-scroll-space';
  scrollSpace.append(scene); board.append(scrollSpace);
  const scanLine = document.createElement('div');
  scanLine.className = 'reading-scan-line'; scanLine.setAttribute('aria-hidden','true'); scene.append(scanLine);
  const attemptResult = document.createElement('div');
  attemptResult.className = 'reading-attempt-result'; attemptResult.hidden = true; scene.append(attemptResult);
  const meter = document.createElement('div');
  meter.className = 'reading-scroll-meter'; meter.setAttribute('aria-hidden','true'); meter.innerHTML='<i></i>';
  $('.reading-toolbar').append(meter);

  const reasoning = $('.reading-reasoning-board');
  const claimContainer = $('.reading-claims');
  const proofLayout = document.createElement('div');
  proofLayout.className='reading-proof-layout';
  const origins = document.createElement('div'); origins.className='reading-origins'; origins.setAttribute('aria-label','四份关键来源');
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.classList.add('reading-trace-lines'); svg.setAttribute('aria-hidden','true');
  proofLayout.append(origins,svg,claimContainer); reasoning.append(proofLayout);

  const captions = [
    ['两种说法，先分清判断维度。','滚动画布，让材料逐步展开。'],
    ['从 22 份材料中，找到四份决定性来源。','扫描材料，保留能回答争议的证据。'],
    ['让关键句从材料中浮现。','专门规制、一般义务、改革提案，分别标记。'],
    ['沿着证据连线，消解表面冲突。','同一份 D22 材料，参与三个判断。'],
    ['把判断写成有证据的回复。','每项结论都保留对应来源。']
  ];
  const shortReasons = [
    '缺少针对抓取行为的专门规制。',
    '一般义务仍可能约束信息使用。',
    '改革提案不能证明禁令已生效。'
  ];
  const tones={current:'#5b86bd',broader:'#bc8b45',proposed:'#9678bd'};
  const docLabel = id => `D${String(id).padStart(2,'0')}`;
  const cards = new Map(), claimCards=[], edges=[];
  documents.forEach(doc=>{
    const button=document.createElement('button'); button.type='button'; button.className='reading-doc'; button.dataset.document=doc.id;
    const extra = [15,20].includes(doc.id);
    button.innerHTML=`<span class="reading-doc-id">${docLabel(doc.id)}</span><span class="reading-doc-name">${doc.shortTitle}</span><span class="reading-doc-state"></span><span class="reading-paper-lines" aria-hidden="true"><i></i><i></i></span>${doc.hit||extra?`<span class="reading-doc-detail"><span lang="en"><mark>${doc.snippet||'Topically related background'}</mark></span><span>${doc.summary||'主题相关，暂列候选。'}</span></span>`:''}`;
    button.setAttribute('aria-haspopup','dialog');button.addEventListener('click',()=>selectDocument(doc.id,null,button)); documentGrid.append(button); cards.set(doc.id,button);
  });
  function sourceButton(id,index,text='') {
    const button=document.createElement('button'); button.type='button'; button.dataset.source=id;
    button.setAttribute('aria-label',`查看 ${docLabel(id)}，${claims[index].title}证据`);
    button.title=claims[index].chips[claims[index].sources.indexOf(id)];
    button.innerHTML=`<b>${docLabel(id)}</b>${text?`<span>${text}</span>`:''}`;
    button.setAttribute('aria-haspopup','dialog');button.addEventListener('click',()=>selectDocument(id,index,button)); return button;
  }
  claims.forEach((claim,index)=>{
    const article=document.createElement('article'); article.className=`reading-claim reading-tone-${claim.key}`; article.dataset.claim=index;
    article.innerHTML=`<div class="reading-claim-heading"><h5>${claim.title}</h5><span>${claim.status}</span></div><div class="reading-claim-inference"><span class="reading-inference-full">${claim.reason}</span><span class="reading-inference-short">${shortReasons[index]}</span></div><div class="reading-source-chips"></div>`;
    claim.sources.forEach(id=>article.querySelector('.reading-source-chips').append(sourceButton(id,index)));
    claimCards.push(article); claimContainer.append(article);
    const token=document.createElement('article'); token.className=`reading-claim reading-proof-token reading-tone-${claim.key}`; token.dataset.claim=index;
    token.innerHTML=`<h5>${claim.title}</h5><div class="reading-source-chips"></div>`;
    claim.sources.forEach(id=>token.querySelector('.reading-source-chips').append(sourceButton(id,index)));
    $('.reading-answer-list').append(token);
    claim.sources.forEach(id=>{
      const base=document.createElementNS(svg.namespaceURI,'path'); base.classList.add('reading-trace-base');
      const line=document.createElementNS(svg.namespaceURI,'path'); line.classList.add('reading-trace-edge'); line.setAttribute('pathLength','1'); line.style.stroke=tones[claim.key];
      const dot=document.createElementNS(svg.namespaceURI,'circle'); dot.classList.add('reading-trace-packet'); dot.setAttribute('r','3.2'); dot.style.fill=tones[claim.key];
      svg.append(base,line,dot); edges.push({id,index,base,line,dot});
    });
  });
  const answerTexts=[
    '在材料所述时期，Sameer 关于缺少专门规制的说法更准确。',
    '但抓取所得信息，仍可能受一般隐私义务约束。',
    '《隐私法审查》是改革提案，不能证明禁令已生效。'
  ];
  const answerBody=$('.reading-qualified-answer'); answerBody.innerHTML='<strong>Sameer 更准确，但需要限定。</strong>';
  answerTexts.forEach((text,index)=>{
    const paragraph=document.createElement('p'); paragraph.className=`reading-answer-sentence reading-tone-${claims[index].key}`; paragraph.dataset.sentence=index; paragraph.dataset.claim=index;
    const copy=document.createElement('span'); copy.textContent=text; paragraph.append(copy);
    const citations=document.createElement('span'); citations.className='reading-inline-citations';
    claims[index].sources.forEach(id=>citations.append(sourceButton(id,index))); paragraph.append(citations); answerBody.append(paragraph);
  });

  const timeline=createEvolutionTimeline(documents), duration=timeline.at(-1).at+6000;
  const starts=Array.from({length:5},(_,index)=>timeline.find(item=>item.stage===index).at);
  const ends=starts.slice(1).concat(duration);
  let state=timeline[0], cursor=-1, elapsed=0, playing=false, frame=0, baseTime=0, startClock=0;
  let scrollDistance=3000, expectedScrollTop=0, scrollFrame=0, geometryFrame=0;
  let hasStarted=false, inView=false, resumeWhenVisible=false;
  let selectionOverride=null, claimOverride=null, evidenceKey=null, analysisKey=null, layoutMode=false;
  let layoutAnimations=[];
  let furthestStage=1;
  const sentences=[...root.querySelectorAll('[data-sentence]')];
  let materialLibrary, transport;
  const feedback=mountFeedback(root,{onReview:index=>selectStage(index),onPause:()=>pause()});
  const modeNames={intro:'任务计划',attempt:'首次尝试',diagnosis:'缺口诊断',construct:'构造数据',validate:'质量验证',train:'训练吸收',retry:'正确重试',answer:'最终答案'};
  transport=mountDemoTransport({layout:feedback.layout,toolbar:$('.reading-toolbar'),board,duration,getTime:()=>elapsed,pause:()=>pause(),seek:ms=>{selectionOverride=null;claimOverride=null;cursor=-1;hasStarted=true;seek(ms,{animate:true});},labelAt:ms=>{const item=timeline.findLast(item=>item.at<=ms)||timeline[0];return `${['读题','定位','证据','推理','答案'][item.stage]} · ${modeNames[item.mode]}`;}});
  evidence.removeAttribute('tabindex'); evidence.setAttribute('aria-label','所选材料的关键证据摘要');
  root.addEventListener('click',event=>{const button=event.target.closest('[data-evidence-open]');if(button)materialLibrary.open(button.dataset.evidenceOpen,button);});

  function render(next,animate=false) {
    const prior=state;
    const changedLayout=prior.filtered!==next.filtered || (prior.stage===3)!==(next.stage===3);
    const positions=new Map();
    if(animate && changedLayout && prior.stage>0 && prior.stage<4 && next.stage>0 && next.stage<4 && !reducedMotion.matches) documents.filter(doc=>doc.hit).forEach(doc=>positions.set(doc.id,cards.get(doc.id).getBoundingClientRect()));
    if(changedLayout){layoutAnimations.forEach(a=>a.cancel());layoutAnimations=[];}
    state=next;
    const nearMiss=isNearMiss(next), retained=retainedSources(next,documents);
    const item=evolutionCases[next.stage];
    root.dataset.readingMode=next.mode;
    scene.dataset.result=String(Boolean(item&&(next.attemptDone||next.retryDone)));
    feedback.render(next);
    if(next.retryDone)furthestStage=Math.max(furthestStage,Math.min(4,next.stage+1));
    const isReasoning=next.stage===3;
    if(layoutMode!==isReasoning) {
      if(isReasoning) documents.filter(doc=>doc.hit).forEach(doc=>origins.append(cards.get(doc.id)));
      else documents.forEach(doc=>documentGrid.append(cards.get(doc.id)));
      layoutMode=isReasoning;
    }
    const selected=selectionOverride??next.selected, active=claimOverride??next.activeClaim;
    root.dataset.readingStage=next.stage;
    $('#reading-panel').setAttribute('aria-labelledby',`reading-tab-${next.stage}`);
    tabs.forEach((button,index)=>{button.setAttribute('aria-selected',String(index===next.stage));button.setAttribute('aria-disabled',String(index>furthestStage));button.title=index>furthestStage?'完成前一能力的正确重试后解锁':'';button.tabIndex=index===next.stage?0:-1;});
    renderAnalysis(next,animate);
    $('.reading-analysis-heading > span').textContent=next.stage===0?'模型分析':next.stage===4?'模型回复':next.mode==='attempt'?'基础模型 · 首次尝试':next.mode==='retry'?'进化模型 · 正确重试':'外层 Agent · 定向优化';
    $('.reading-stage-count').textContent=next.stage===0?'22 份材料':next.stage===1?(next.scanComplete?`${retained.length} 份候选来源`:`${next.read} / 22 已扫描`):next.stage===2?(nearMiss?'2 处误读':'4 份关键证据'):next.stage===3?'三个判断维度':'带限定的结论';
    $('.reading-intro-board').hidden=next.stage!==0; documentGrid.hidden=next.stage===0||next.stage>=3;
    reasoning.hidden=next.stage!==3; $('.reading-answer-board').hidden=next.stage!==4;
    documentGrid.classList.toggle('is-filtered',next.filtered);
    documentGrid.classList.toggle('has-extra-sources',next.stage===1&&nearMiss&&next.filtered);
    scanLine.hidden=next.stage!==1||next.scanComplete||!['attempt','retry'].includes(next.mode);
    documents.forEach(doc=>{
      const node=cards.get(doc.id), hit=retained.includes(doc.id)&&doc.id<=next.read;
      const extra=hit&&!doc.hit, fault=next.stage===2&&nearMiss&&[9,22].includes(doc.id);
      node.hidden=next.filtered&&!retained.includes(doc.id);
      node.classList.toggle('is-read',doc.id<=next.read); node.classList.toggle('is-hit',hit);
      node.classList.toggle('is-near-miss',extra||fault);
      node.classList.toggle('is-selected',doc.id===selected); node.classList.toggle('is-scanning',next.stage===1&&!next.scanComplete&&doc.id===next.read);
      node.classList.toggle('is-discarding',next.stage===2&&!next.filtered&&!doc.hit);
      node.dataset.tone=hit?doc.tone:'';
      const status=extra?'误保留 · 高相似背景':fault?'状态误读 · 待核验':hit?doc.label:'相邻议题'; node.querySelector('.reading-doc-state').textContent=status;
      if(doc.hit){
        const snippet=fault?(doc.id===9?'prohibit screen scraping':'Review proposals → in force'):doc.snippet;
        const summary=fault?'模型误判：专门禁令已经生效。':doc.summary;
        node.querySelector('.reading-doc-detail').innerHTML=`<span lang="en"><mark>${escapeText(snippet)}</mark></span><span>${escapeText(summary)}</span>`;
      }
      node.setAttribute('aria-label',`${docLabel(doc.id)}，${doc.shortTitle}，${doc.id>next.read?'待扫描':status}`);
      node.setAttribute('aria-pressed',String(doc.id===selected));
    });
    if(positions.size) documents.filter(doc=>doc.hit).forEach(doc=>{
      const node=cards.get(doc.id),before=positions.get(doc.id),after=node.getBoundingClientRect();
      if(before.width&&after.width){
        const animation=node.animate([{transform:`translate(${before.left-after.left}px,${before.top-after.top}px)`},{transform:'translate(0,0)'}],{duration:650,easing:'cubic-bezier(.2,.75,.2,1)'});
        layoutAnimations.push(animation);animation.finished.then(scheduleGeometry,()=>{});
      }
    });
    claimCards.forEach((article,index)=>{
      const revealed=next.revealed>index; article.classList.toggle('is-revealed',revealed);article.classList.toggle('is-active',index===active);
      article.setAttribute('aria-hidden',String(!revealed));article.inert=!revealed;
      const dropped=next.stage===3&&nearMiss&&index===1;
      article.classList.toggle('is-dropped',dropped);
      article.querySelector('.reading-claim-inference').innerHTML=dropped?'<span>未纳入最终结论，必要限定被遗漏。</span>':`<span class="reading-inference-full">${claims[index].reason}</span><span class="reading-inference-short">${shortReasons[index]}</span>`;
      article.querySelector('.reading-claim-heading > span').textContent=dropped?'综合时遗漏':claims[index].status;
    });
    root.querySelectorAll('[data-source]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.source)===selected&&Number(button.closest('[data-claim]').dataset.claim)===active)));
    renderEvidence(selected);
    attemptResult.hidden=!item||(!next.attemptDone&&!next.retryDone);
    if(!attemptResult.hidden){
      attemptResult.dataset.correct=String(next.mode==='retry');
      attemptResult.innerHTML=next.mode==='retry'?`<span>✓ 正确重试</span><p>${escapeText(item.gain)}</p>`:next.stage===3?'<span>首次综合 · 限定遗漏</span><p>Sameer 完全正确，<strong>没有任何适用规制。</strong></p>':`<span>首次尝试 · 局部失误</span><p>${escapeText(item.before)}</p>`;
    }
    if(prior.stage!==next.stage){const note=getAnalysisSummary(next);$('.reading-case-live').textContent=`${note.title}。${note.text}`;}
    if(next.stage===3) scheduleGeometry();
  }
  function renderAnalysis(next,animate) {
    const item=evolutionCases[next.stage];
    let note=getAnalysisSummary(next,{documentId:selectionOverride,claimIndex:claimOverride});
    if(item&&selectionOverride===null&&isNearMiss(next)) {
      const attempting=next.mode==='attempt'&&!next.attemptDone;
      note=attempting?{
        title:next.stage===1?'扫描并筛选候选来源':next.stage===2?'逐份判断原文支持的结论':'汇总跨文档判断',
        text:next.stage===1?'从 22 份材料中寻找能回答问题的来源，先形成候选证据集合。':next.stage===2?'先保留各材料的证据判断，再检查是否存在遗漏或过度推断。':'先综合主结论与提案状态，再形成最终判断。',sources:[]
      }:next.mode==='attempt'?item.note:{title:'等待定向优化完成',text:'首次尝试的局部失误保留在画布中。外层 Agent 正在构造并验证数据，完成后返回同一能力点重试。',sources:item.note.sources};
      const compact=attempting?[
        '', '从 22 份材料中筛选能回答问题的候选来源。', '逐份核对原文，保留各材料支持的判断。', '综合主结论与提案状态，形成跨文档判断。'
      ][next.stage]:next.mode==='attempt'?[
        '', '关键来源已找全，但额外保留 D15、D20 两份背景材料。', 'D02、D05 判断正确；D09、D22 将提案误读为现行规则。', '主结论与提案状态正确，但遗漏一般隐私义务这一必要限定。'
      ][next.stage]:'外层 Agent 构造并验证训练数据，完成后返回同一能力点重试。';
      note={...note,compact};
    }
    const key=JSON.stringify([note,selectionOverride??next.selected]);
    if(key===analysisKey)return;analysisKey=key;
    const panel=$('.reading-analysis');panel.dataset.tone=note.tone||'neutral';
    $('.reading-stage-title').textContent=note.title;
    const full=document.createElement('span');full.className='reading-analysis-full';full.textContent=note.text;
    const compact=document.createElement('span');compact.className='reading-analysis-compact';compact.textContent=note.compact;
    $('.reading-stage-subtitle').replaceChildren(full,compact);
    $('.reading-stage-subtitle').title=note.text;
    const sources=$('.reading-analysis-sources');sources.replaceChildren();
    const label=document.createElement('span');label.textContent=note.sources.length?'关联材料':'专门规制 · 一般义务 · 提案状态';sources.append(label);
    note.sources.forEach(id=>{
      const button=document.createElement('button');button.type='button';button.dataset.analysisSource=id;button.textContent=docLabel(id);
      button.setAttribute('aria-label',`查看分析摘要关联材料 ${docLabel(id)}`);
      button.setAttribute('aria-pressed',String(id===(selectionOverride??next.selected)));
      button.addEventListener('click',()=>selectDocument(id,note.claimIndex??null,button));sources.append(button);
    });
    const quickScan=next.stage===1&&!next.scanComplete&&next.read&&!documents.find(doc=>doc.id===next.read).hit;
    if(animate&&!quickScan&&!reducedMotion.matches)panel.animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:180});
  }
  function renderEvidence(id) {
    const key=id?`${id}:${state.stage}:${isNearMiss(state)}`:`task:${state.stage}`;
    if(key===evidenceKey)return; evidenceKey=key;evidence.scrollTop=0;
    if(!id) {
      evidence.dataset.fault='false';
      evidence.dataset.tone='neutral';
      evidence.dataset.kind='task';
      evidence.innerHTML=`<div class="reading-evidence-kicker">${readerIcon()}<span>证据摘要</span></div><h5>先区分三个问题。</h5><ul class="reading-task-list"><li><strong>专门规制</strong><span>针对抓取行为的专门规则。</span></li><li><strong>一般隐私义务</strong><span>对所得信息的处理与使用。</span></li><li><strong>规则还是提案</strong><span>区分已适用义务与未来主张。</span></li></ul><p class="reading-evidence-helper">选择材料或来源编号，查看完整证据。</p>`;
      return;
    }
    const doc=documents.find(doc=>doc.id===id);evidence.dataset.tone=doc.hit?doc.tone:'neutral';
    evidence.dataset.kind=doc.hit?'decisive':'background';
    const content=doc.hit?`<blockquote lang="en">${doc.excerpt}</blockquote>`:`<span class="reading-context-tag">背景材料</span><section class="reading-background-preview" aria-label="内容简介"><h6>内容简介</h6><p lang="en">${escapeText(doc.preview)}</p></section><section class="reading-context-themes" aria-label="相关主题"><h6>相关主题</h6><ul>${doc.themes.map(theme=>`<li lang="en">${escapeText(theme)}</li>`).join('')}</ul></section>`;
    const fault=state.stage===2&&isNearMiss(state)&&[9,22].includes(id);
    const extra=state.stage===1&&isNearMiss(state)&&[15,20].includes(id);
    const title=fault?'模型判断 · 时间状态待核验':extra?'模型判断 · 列入候选':doc.hit?doc.label:'未列入关键证据的原因';
    const reason=fault?'专门禁令已经生效。':extra?'材料主题高度相关，因此暂时保留。':doc.reason;
    evidence.dataset.fault=String(fault||extra);
    evidence.innerHTML=`<div class="reading-evidence-kicker">${readerIcon()}<span>${docLabel(id)} · ${doc.hit?'关键句':'摘要'}</span><button type="button" class="demo-reader-button" data-evidence-open="${id}" aria-haspopup="dialog" aria-label="查看 ${docLabel(id)} 完整原文">全文</button></div><h5>${doc.title}</h5><p class="reading-evidence-subtitle">${doc.typeZh}${doc.hit?' · 样例节选':' · 内容简介'}</p>${content}<div class="reading-evidence-verdict"><strong>${title}</strong><p>${escapeText(reason)}</p></div><p class="reading-evidence-helper">判断依据材料所述时期。来源编号可交叉回查。</p>`;
    if(!reducedMotion.matches)evidence.animate([{opacity:.5,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:260});
  }
  function scheduleGeometry() {
    if(geometryFrame)cancelAnimationFrame(geometryFrame);
    geometryFrame=requestAnimationFrame(()=>{geometryFrame=0;drawGeometry();paintProgress();});
  }
  function drawGeometry() {
    if(state.stage!==3)return;
    const bounds=proofLayout.getBoundingClientRect();svg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
    edges.forEach(edge=>{
      const a=cards.get(edge.id).getBoundingClientRect(),b=claimCards[edge.index].getBoundingClientRect();
      const x1=a.right-bounds.left,y1=a.top+a.height/2-bounds.top,x2=b.left-bounds.left,y2=b.top+b.height/2-bounds.top;
      const bend=Math.max(12,(x2-x1)*.58),d=`M${x1},${y1} C${x1+bend},${y1} ${x2-bend},${y2} ${x2},${y2}`;
      edge.base.setAttribute('d',d);edge.line.setAttribute('d',d);
    });
  }
  function paintProgress() {
    if(state.stage===3&&layoutAnimations.some(animation=>animation.playState==='running'))drawGeometry();
    const phaseEvents=timeline.filter(item=>item.stage===state.stage&&item.mode===state.mode);
    const phaseStart=phaseEvents[0]?.at??starts[state.stage];
    const phaseEnd=timeline.find(item=>item.at>phaseEvents.at(-1).at)?.at??duration;
    // Keep the observed failure still while the external Agent works.
    const phase=['diagnosis','construct','validate','train'].includes(state.mode)?1:clamp((elapsed-phaseStart)/(phaseEnd-phaseStart));
    root.style.setProperty('--reading-progress',elapsed/duration);
    root.style.setProperty('--reading-scan',state.stage===1?phase:0);
    documents.filter(doc=>doc.hit).forEach((doc,index)=>cards.get(doc.id).style.setProperty('--evidence-ink',state.stage>2?1:state.stage===2?clamp(phase*4.8-index*.95):0));
    edges.forEach(edge=>{
      const dropped=state.stage===3&&isNearMiss(state)&&edge.index===1;
      edge.base.style.opacity=dropped?'.3':'1';edge.line.style.opacity=dropped?'.15':'1';
      const p=state.stage>3?1:state.stage===3&&!dropped?clamp(phase*3.6-edge.index):0;
      edge.line.style.strokeDashoffset=String(1-p);edge.dot.style.opacity=p>0&&p<1?'.95':'0';
      if(edge.line.hasAttribute('d')&&p>0&&p<1){const point=edge.line.getPointAtLength(edge.line.getTotalLength()*p);edge.dot.setAttribute('cx',point.x);edge.dot.setAttribute('cy',point.y);}
    });
    sentences.forEach((node,index)=>{
      const reveal=state.stage===4?clamp(phase*4-index):0;
      node.style.setProperty('--sentence-reveal',reveal);
      node.inert=reveal===0;
      node.setAttribute('aria-hidden',String(reveal===0));
    });
  }
  function seek(ms,{syncScroll=true,animate=false}={}) {
    elapsed=Math.max(0,Math.min(duration,ms));
    let index=0;while(index+1<timeline.length&&timeline[index+1].at<=elapsed)index++;
    if(index!==cursor){cursor=index;render(timeline[index],animate);}
    paintProgress();
    if(syncScroll){expectedScrollTop=elapsed/duration*scrollDistance;if(Math.abs(board.scrollTop-expectedScrollTop)>1)board.scrollTop=expectedScrollTop;}
    transport?.update();
  }
  function updatePlayButton() {
    const label=playing?'暂停':hasStarted&&elapsed<duration?'继续播放':'播放完整演示';
    playButton.innerHTML=`${playing?'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>':'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 2 8 6-8 6z"/></svg>'}<span>${label}</span>`;
    playButton.setAttribute('aria-label',`${label}阅读理解案例`);
  }
  function pause(user=true){playing=false;cancelAnimationFrame(frame);if(user)resumeWhenVisible=false;updatePlayButton();}
  function tick(now){if(!playing)return;seek(baseTime+(now-startClock)*playbackRate,{animate:true});if(elapsed>=duration){pause();return;}frame=requestAnimationFrame(tick);}
  function play(){if(elapsed>=duration)seek(0);selectionOverride=null;claimOverride=null;render(state);baseTime=elapsed;startClock=performance.now();playing=true;hasStarted=true;resumeWhenVisible=false;updatePlayButton();frame=requestAnimationFrame(tick);}
  function selectDocument(id,index=null,trigger=null){pause();hasStarted=true;selectionOverride=id;claimOverride=index;render(state);paintProgress();updatePlayButton();$('.reading-case-live').textContent=`${docLabel(id)} 已选。${originalText(evidence.querySelector('.reading-evidence-verdict'))}`;materialLibrary?.open(id,trigger);}
  function selectStage(index){if(index>furthestStage)return;pause();hasStarted=true;selectionOverride=null;claimOverride=null;cursor=-1;seek(index===0?0:index===4?duration:starts[index],{animate:true});updatePlayButton();}
  // Stop on wheel input itself; waiting for scroll lets autoplay overwrite it.
  board.addEventListener('wheel',event=>{
    if(!event.ctrlKey&&event.deltaY&&Math.abs(event.deltaY)>=Math.abs(event.deltaX)&&(playing||resumeWhenVisible))pause();
  },{passive:true,capture:true});
  board.addEventListener('scroll',()=>{
    if(scrollFrame)return;
    scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;const top=board.scrollTop;if(Math.abs(top-expectedScrollTop)<1.5)return;pause();hasStarted=true;if(selectionOverride!==null||claimOverride!==null)cursor=-1;selectionOverride=null;claimOverride=null;expectedScrollTop=top;seek(top/scrollDistance*duration,{syncScroll:false,animate:true});updatePlayButton();});
  },{passive:true});
  playButton.addEventListener('click',()=>playing?pause():play());
  $('[data-reading-replay]').addEventListener('click',()=>{pause();furthestStage=1;selectionOverride=null;claimOverride=null;cursor=-1;seek(0);hasStarted=true;if(!reducedMotion.matches)play();else updatePlayButton();});
  tabs.forEach((button,index)=>{
    button.addEventListener('click',()=>selectStage(index));
    button.addEventListener('keydown',event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%(furthestStage+1);else if(event.key==='ArrowLeft')next=(index+furthestStage)%(furthestStage+1);else if(event.key==='Home')next=0;else if(event.key==='End')next=furthestStage;else return;event.preventDefault();selectStage(next);tabs[next].focus();});
  });
  new ResizeObserver(()=>{
    const height=Math.max(200,board.clientHeight-4);scrollDistance=Math.max(6000,Math.round(height*18));
    scene.style.height=`${height}px`;scrollSpace.style.height=`${height+scrollDistance}px`;
    expectedScrollTop=elapsed/duration*scrollDistance;board.scrollTop=expectedScrollTop;scheduleGeometry();
  }).observe(board);
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(!inView&&playing){pause(false);resumeWhenVisible=true;}else if(inView&&!document.hidden&&resumeWhenVisible)play();},{threshold:0}).observe($('.reading-player'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){pause(false);resumeWhenVisible=true;}else if(!document.hidden&&inView&&resumeWhenVisible)play();});
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)pause();paintProgress();});
  materialLibrary=initMaterialLibrary(root,documents,()=>pause());
  onLanguageChange(scheduleGeometry);
  seek(0);updatePlayButton();
}
function escapeText(value){return value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function readerIcon(){return '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2.5h8l4 4v11H4zM12 2.5v4h4M7 10h6M7 13h6"/></svg>';}
