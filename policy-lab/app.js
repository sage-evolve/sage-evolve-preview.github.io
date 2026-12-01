import {nodes,mainPath,observationAnnotations} from './data.mjs';
import {createScoreChart} from './score-chart.mjs';
import {layoutTreeLabels} from './tree-labels.mjs';

export function mountStrategyLab(root,options={}){

const $=id=>root.getElementById(id);
const NS='http://www.w3.org/2000/svg';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId=new Map(nodes.map((n,i)=>[n.id,{...n,index:i}]));
const main=new Set(mainPath);
const colors={baseline:'#7e98bd',accepted:'#3b9582',rejected:'#c0808f',neutral:'#93a7c3',tentative:'#b79c6b',blocked:'#b89b67',checking:'#859dbc',observation:'#8da5c6'};
const statuses={baseline:'基线',accepted:'改进',rejected:'未获支持',neutral:'未确认',tentative:'待复核',blocked:'阻塞 / 作废',checking:'复核',observation:'观测更新',planned:'待验证',published:'已发布'};
const categories={I:{label:'改进',english:'Improvement',dot:'accepted'},U:{label:'未获支持',english:'Unsupported',dot:'rejected'},V:{label:'验证',english:'Validation',dot:'checking'},O:{label:'观测侧',english:'Observation',dot:'observation'},S:{label:'技能沉淀',english:'Skill',dot:'skill'}};
function categoryFor(n){return n.assetEvent||n.type==='skill'?'S':n.observationRole||n.type==='observation'?'O':n.kind==='accepted'?'I':n.kind==='rejected'?'U':'V';}
function nodeName(n,title=n.title){return categoryFor(n)+' · '+title;}
const nodeElements=new Map(),edgeElements=new Map(),positions=new Map();
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
let current=nodes.length-1,detailOpen=false,overview=true,playing=false,speed=2,timer=null,following=false,mainOnly=false,query='',expanded=false;
let camera={x:0,y:0,scale:1},width=1100,height=550,mobile=false,pointer=null,dragged=false,wheelDelta=0;
let bounds={left:0,right:2200,top:0,bottom:1000};
const evidenceEdges=[];
const annotationElements=[];
let versionRegion,versionTitleV2,versionNoteV2;
colors.planned='#b6a17b';
colors.observation='#9081b3';
colors.published='#4f947c';
const scoreChart=createScoreChart($('score-panel'),nodes.map(n=>({...n,title:nodeName(n)})),index=>select(index));

function svg(tag,attrs,parent){const el=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);parent?.appendChild(el);return el;}
function layout(){
  let leaf=0;
  function visit(n,depth){
    const children=nodes.filter(c=>c.parent===n.id);
    const ys=children.map(c=>visit(c,depth+1));
    const y=ys.length?(ys[0]+ys[ys.length-1])/2:40+(leaf++)*50;
    const p={x:50+depth*90,y,leaf:!children.length};
    positions.set(n.id,mobile?{x:p.y,y:p.x,leaf:p.leaf}:p);return y;
  }
  positions.clear();visit(nodes[0],0);
  const ps=[...positions.values()];
  bounds={left:Math.min(...ps.map(p=>p.x))-45,right:Math.max(...ps.map(p=>p.x))+100,top:Math.min(...ps.map(p=>p.y))-45,bottom:Math.max(...ps.map(p=>p.y))+140};
}
function lineage(id){const set=new Set();for(let n=byId.get(id);n;n=byId.get(n.parent))set.add(n.id);return set;}
function referencesFor(n){return [...(n.references||[]),...(n.dependsOn||[]).map(id=>({id,kind:'evidence',label:'引用冻结复评证据'}))];}
function statusFor(n){return n.terminal?'本轮已完成':n.assetEvent==='candidate'?'候选技能':n.assetEvent==='verify'?'隔离验证通过':statuses[n.kind];}
function matches(n){const category=categories[categoryFor(n)];return !query||[n.code,n.id,nodeName(n),category.label,category.english,n.summary,n.protocol,n.observationVersion,n.modelVersion,n.dataVersion,n.skillVersion,n.skillUse].join(' ').toLowerCase().includes(query);}

function build(){
  root.querySelector('.legend').innerHTML=Object.entries(categories).map(([code,category])=>`<span role="img" aria-label="${code}：${category.label}（${category.english}）" title="${code} · ${category.english}｜${category.label}"><i class="dot ${category.dot}" aria-hidden="true"></i>${code}</span>`).join('');
  versionRegion=svg('rect',{class:'observation-region',rx:16},$('observation-regions'));
  versionTitleV2=svg('text',{class:'version-title version-v2'},$('observation-regions'));versionTitleV2.textContent='观测 V2';
  versionNoteV2=svg('text',{class:'version-note version-v2'},$('observation-regions'));versionNoteV2.textContent='细化错误归因 · AA-LCR 统一评分';
  for(const [i,n]of nodes.entries()){
    if(n.parent)edgeElements.set(n.id,svg('path',{class:'edge','data-edge':n.id},$('edges')));
    const group=svg('g',{class:'tree-node'+(n.observationRole?' observation-node':'')+(n.assetEvent?' skill-node':'')+(n.terminal?' terminal-node':''),'data-node':n.id,'data-category':categoryFor(n),'data-observation-version':n.observationVersion,role:'button',tabindex:i===current?'0':'-1','aria-pressed':'false','aria-expanded':'false','aria-controls':'inspector'},$('nodes'));
    svg('line',{class:'node-label-leader',hidden:''},group);
    svg('circle',{class:'node-hit'},group);svg('circle',{class:'node-ring'},group);
    if(n.observationRole)svg('polygon',{class:'node-core observation-core'+(n.observationRole==='proposal'?' observation-proposal':''),fill:n.observationRole==='upgrade'?'#eee9f7':'#fff',stroke:colors.observation},group);
    else if(n.assetEvent)svg('rect',{class:'node-core skill-core',fill:n.assetEvent==='publish'?'#4f947c':'#fff',stroke:'#7ca58f'},group);
    else svg('circle',{class:'node-core',fill:['blocked','planned'].includes(n.kind)?'#fff':colors[n.kind]},group);
    svg('text',{class:'node-name'},group);svg('text',{class:'node-code'},group);
    group.addEventListener('click',()=>{if(!dragged)select(i);});
    group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();select(i);}});
    group.addEventListener('pointerenter',e=>showTooltip(n,e));group.addEventListener('pointermove',moveTooltip);group.addEventListener('pointerleave',hideTooltip);
    nodeElements.set(n.id,group);
  }
  nodes.forEach(n=>referencesFor(n).forEach(ref=>{const el=svg('path',{class:'edge reference-edge reference-'+ref.kind,'data-reference-from':ref.id,'data-reference-to':n.id,hidden:''},$('edges'));evidenceEdges.push({from:ref.id,to:n.id,el});}));
  observationAnnotations.forEach(a=>{const el=svg('text',{class:'observation-edge-label annotation-'+a.tone,'text-anchor':'middle','data-trigger':a.to},$('observation-annotations'));el.textContent=a.text;annotationElements.push({...a,el});});
  $('timeline').max=nodes.length-1;
  configure();
}

function configure(){
  const r=$('stage').getBoundingClientRect();width=r.width||1100;height=r.height||550;mobile=width<=600;
  $('graph').setAttribute('viewBox',`0 0 ${width} ${height}`);
  layout();
  for(const n of nodes){
    const p=positions.get(n.id),g=nodeElements.get(n.id);
    g.setAttribute('transform',`translate(${p.x} ${p.y})`);
    if(n.parent){
      const a=positions.get(n.parent);let d;
      if(mobile){const dy=(p.y-a.y)*.55;d=Math.abs(p.y-a.y)<25?`M${a.x},${a.y} C${(a.x+p.x)/2},${a.y} ${(a.x+p.x)/2},${p.y} ${p.x},${p.y}`:`M${a.x},${a.y} C${a.x},${a.y+dy} ${p.x},${p.y-dy} ${p.x},${p.y}`;}
      else{const dx=(p.x-a.x)*.58;d=`M${a.x},${a.y} C${a.x+dx},${a.y} ${p.x-dx},${p.y} ${p.x},${p.y}`;}
      edgeElements.get(n.id).setAttribute('d',d);
    }
  }
  evidenceEdges.forEach(({from,to,el})=>{const a=positions.get(from),b=positions.get(to);el.setAttribute('d',mobile?`M${a.x},${a.y} C${a.x},${b.y} ${b.x},${a.y} ${b.x},${b.y}`:`M${a.x},${a.y} C${b.x},${a.y} ${a.x},${b.y} ${b.x},${b.y}`);});
  fit();
  if(detailOpen){camera.scale=Math.max(camera.scale,mobile?.4:.5);applyCamera();}
  renderGraph();focusIfCovered();
}

function area(){
  return mobile?{left:18,right:width-18,top:122,bottom:height-230}:{left:24,right:width-278,top:64,bottom:height-24};
}
function fitted(){const a=area();return Math.min((a.right-a.left)/(bounds.right-bounds.left),(a.bottom-a.top)/(bounds.bottom-bounds.top));}
function fit(){
  const a=area(),scale=fitted();
  const center={x:(bounds.left+bounds.right)/2,y:(bounds.top+bounds.bottom)/2};
  camera={scale,x:(a.left+a.right)/2-center.x*scale,y:(a.top+a.bottom)/2-center.y*scale};
  applyCamera();
}
function applyCamera(){
  $('camera').setAttribute('transform',`translate(${camera.x} ${camera.y}) scale(${camera.scale})`);
  const s=camera.scale;
  for(const n of nodes){
    const g=nodeElements.get(n.id),p=positions.get(n.id),branch=p.leaf;
    const label=g.querySelector('.node-name');
    const code=g.querySelector('.node-code');
    label.removeAttribute('data-label-leader');
    const close=s>fitted()*1.65,selected=detailOpen&&n.id===nodes[current].id;
    const shortTitle=mobile&&!close&&!selected?({'027':'反馈诊断','028':'观测升级','skill-release':'技能发布 v1'}[n.id]||n.title):n.title;
    label.textContent=close||selected||n.key?nodeName(n,shortTitle):'';
    label.setAttribute('font-size',String((mobile?11:12)/s));
    label.style.strokeWidth=String(3/s);code.style.strokeWidth=String(2/s);
    const below=n.observationRole==='upgrade'||n.id==='027';
    const labelShift=n.id==='027'?-10:n.observationRole==='upgrade'?10:0;
    label.setAttribute('x',branch?String(12/s):String(labelShift/s));label.setAttribute('y',below?String(25/s):branch?String(-7/s):String(-15/s));label.setAttribute('text-anchor',branch?'start':'middle');
    if(below){label.setAttribute('text-anchor',n.id==='027'?'end':'start');label.setAttribute('x',String((n.id==='027'?-10:10)/s));}
    code.textContent=n.endpoint==='start'||n.terminal?n.score.toFixed(2)+'%':n.assetEvent==='publish'?'已发布':mobile&&!close&&!n.key&&!selected?'':n.code;
    code.setAttribute('font-size',String((mobile?9:11)/s));code.setAttribute('x',branch?String(12/s):'0');code.setAttribute('y',below?String(41/s):branch?String(4/s):String(22/s));code.setAttribute('text-anchor',branch?'start':'middle');
    if(mobile&&n.id==='skill-release'){label.setAttribute('x',String(-12/s));label.setAttribute('text-anchor','end');code.setAttribute('x',String(-12/s));code.setAttribute('text-anchor','end');}
    const core=g.querySelector('.node-core');
    if(n.observationRole){const r=(n.observationRole==='upgrade'?7:5.4)/s;core.setAttribute('points',`0,${-r} ${r},0 0,${r} ${-r},0`);core.style.strokeWidth=String(1.3/s);if(n.observationRole==='proposal')core.style.strokeDasharray=`${2/s} ${2/s}`;}
    else if(n.assetEvent){const r=(n.assetEvent==='publish'?5:4)/s;core.setAttribute('x',-r);core.setAttribute('y',-r);core.setAttribute('width',r*2);core.setAttribute('height',r*2);core.setAttribute('rx',1.5/s);core.style.strokeWidth=String(1.2/s);}
    else {core.setAttribute('r',String((n.key?4.6:3.4)/s));if(['blocked','planned'].includes(n.kind)){core.style.stroke=colors[n.kind];core.style.strokeWidth=String(1.2/s);core.style.strokeDasharray=n.kind==='blocked'?`${2/s} ${2/s}`:'';}}
    g.querySelector('.node-ring').setAttribute('r',String(10/s));g.querySelector('.node-ring').setAttribute('stroke-width',String(1/s));
    g.querySelector('.node-hit').setAttribute('r',String((close?18:9)/s));
  }
  renderObservationContext();
  placeTreeLabels();
  hideTooltip();
}
function placeTreeLabels(){
  if(!positions.size)return;
  const stage=$('stage').getBoundingClientRect();
  const overlays=[$('score-panel'),...(detailOpen?[$('inspector')]:[])].map(el=>{const r=el.getBoundingClientRect();return{x:r.left-stage.left,y:r.top-stage.top,width:r.width,height:r.height};});
  layoutTreeLabels({nodes,nodeElements,positions,camera,width,height,mobile,current:nodes[current].id,detailOpen,overview,
    context:[versionTitleV2,versionNoteV2,...annotationElements.map(a=>a.el)],overlays});
}
function renderObservationContext(){
  const s=camera.scale,ps=nodes.filter(n=>n.observationVersion==='V2').map(n=>positions.get(n.id));
  const left=Math.min(...ps.map(p=>p.x))-28,right=Math.max(...ps.map(p=>p.x))+48,top=Math.min(...ps.map(p=>p.y))-20,bottom=Math.max(...ps.map(p=>p.y))+120;
  const visible=overview||current>=byId.get('028').index;
  for(const el of [versionRegion,versionTitleV2,versionNoteV2])el.style.display=visible?'':'none';
  versionRegion.setAttribute('x',left);versionRegion.setAttribute('y',top);versionRegion.setAttribute('width',right-left);versionRegion.setAttribute('height',bottom-top);versionRegion.setAttribute('rx',String(12/s));
  versionTitleV2.setAttribute('x',left+18/s);versionTitleV2.setAttribute('y',bottom-(mobile?18:36)/s);versionTitleV2.setAttribute('font-size',String((mobile?11:13)/s));
  versionNoteV2.setAttribute('x',left+18/s);versionNoteV2.setAttribute('y',bottom-16/s);versionNoteV2.setAttribute('font-size',String(11/s));if(mobile)versionNoteV2.style.display='none';
  annotationElements.forEach(a=>{
    const n=byId.get(a.to),p=positions.get(n.parent),q=positions.get(a.to);
    const show=(overview||current>=n.index)&&(!mobile||s>fitted()*1.55);
    a.el.textContent=mobile?(a.compact||{'027':'发现盲区','028':'升级观测','030':'触发新策略','043':'后续观测'}[a.to]):a.text;
    a.el.style.display=show?'':'none';a.el.classList.toggle('annotation-dimmed',mainOnly&&!main.has(a.to));
    a.el.style.strokeWidth=String(3/s);
    a.el.setAttribute('x',(p.x+q.x)/2+(mobile?20:a.dx)/s);a.el.setAttribute('y',(p.y+q.y)/2+(mobile?-12:a.to==='003'?42:a.dy)/s);a.el.setAttribute('font-size',String((mobile?10:12)/s));
  });
}
function focusIfCovered(){
  if(!detailOpen)return;
  const p=positions.get(nodes[current].id);if(!p)return;
  const a=area(),x=p.x*camera.scale+camera.x,y=p.y*camera.scale+camera.y;
  if(x<a.left+32||x>a.right-55||y<a.top+28||y>a.bottom-28){
    camera.x=(a.left+a.right)/2-p.x*camera.scale;
    camera.y=(a.top+a.bottom)/2-p.y*camera.scale;
    applyCamera();
  }
  placeTreeLabels();
}

function renderGraph(){
  const ancestry=lineage(nodes[current].id);
  const referenced=new Set(detailOpen?referencesFor(nodes[current]).map(ref=>ref.id):[]);
  nodes.forEach((n,i)=>{
    const g=nodeElements.get(n.id),dim=(mainOnly&&!main.has(n.id)&&!referenced.has(n.id)&&!(detailOpen&&i===current))||!matches(n),future=!overview&&i>current;
    g.classList.toggle('future',future);g.classList.toggle('dimmed',dim);g.classList.toggle('selected',detailOpen&&i===current);
    g.classList.toggle('referenced',referenced.has(n.id));
    g.setAttribute('aria-pressed',String(detailOpen&&i===current));g.setAttribute('aria-expanded',String(detailOpen&&i===current));g.setAttribute('tabindex',i===current?'0':'-1');
    g.setAttribute('aria-label',`${n.code}，${nodeName(n)}，${categories[categoryFor(n)].label}，观测 ${n.observationVersion}，${future?'跳转查看':statusFor(n)}${!future&&n.score!==null?'，'+n.score.toFixed(2)+'%':''}${referenced.has(n.id)?'，当前节点引用的记录':''}`);
    const e=edgeElements.get(n.id);if(e){e.classList.toggle('future',future);e.classList.toggle('active-edge',detailOpen&&ancestry.has(n.id)&&!future);e.classList.toggle('dimmed',dim);e.classList.toggle('observation-edge',n.observationRole==='upgrade');e.classList.toggle('feedback-edge',observationAnnotations.some(a=>a.to===n.id));}
  });
  evidenceEdges.forEach(({from,to,el})=>{const visible=detailOpen&&to===nodes[current].id&&(overview||byId.get(from).index<=current);el.toggleAttribute('hidden',!visible);});
  $('reference-note').hidden=!detailOpen||!referenced.size;
  renderObservationContext();
  placeTreeLabels();
  $('empty-state').hidden=!query||nodes.some(matches);
}

function renderDetail(){
  const n=nodes[current];
  const refs=referencesFor(n),trace=n.type==='skill'?`${n.skillVersion} · ${n.assetEvent==='publish'?'可跨轮加载':'轮次边界'}`:`模型 ${n.modelVersion} · 数据 ${n.dataVersion} · ${n.observationVersion}`;
  $('node-detail').innerHTML=`<div class="detail-kicker"><span class="detail-code">${n.code==='BASE'?'baseline':n.terminal?'final_model':n.type==='skill'?n.code:n.observationRole==='upgrade'?'atlas_v2':'iter_'+n.code}</span><span class="status ${n.kind}">${statusFor(n)}</span></div><h4>${esc(nodeName(n))}</h4><p class="detail-summary">${esc(n.summary)}</p>${refs.length?`<div class="reference-links" aria-label="引用的历史记录">${refs.map(ref=>`<button type="button" class="reference-link ${ref.kind}" data-reference="${esc(ref.id)}" aria-label="${esc(ref.label)}，查看 ${esc(byId.get(ref.id).code)} ${esc(byId.get(ref.id).title)}"><span>${esc(ref.label)}</span><code>${esc(byId.get(ref.id).code)}</code></button>`).join('')}</div>`:''}<div class="summary-meta"><span>${n.protocol}${n.score===null?'':' · '+n.score.toFixed(2)+'%'}</span><span>${n.terminal?'最终验收完成':n.assetEvent==='publish'?'技能已发布':n.type==='skill'?'技能沉淀':n.observationRole==='diagnosis'?'观测诊断':n.type==='review'?'评测 / 复核':n.type==='observation'?'观测更新':n.type==='plan'?'计划记录':'训练实验'}</span></div><div class="trace-meta">${esc(trace)}</div>`;
  $('node-detail').querySelectorAll('[data-reference]').forEach(button=>button.addEventListener('click',()=>select(byId.get(button.dataset.reference).index)));
}

function renderPlayback(){
  const n=nodes[current];const shown=overview?nodes.length-1:current;$('progress-label').textContent=overview?'完整研究过程 · '+nodes.length+' 个节点':categoryFor(n)+' · '+n.code+' '+n.title+(n.terminal?' · AA-LCR 78.67%':'');$('progress-count').textContent=String(shown+1).padStart(2,'0')+' / '+nodes.length;
  $('timeline').value=shown;$('timeline').style.setProperty('--fill',(shown/(nodes.length-1)*100)+'%');$('timeline').setAttribute('aria-valuetext',overview?'完整研究过程':`${current+1}/${nodes.length}，${nodeName(n)}`);
  $('play').setAttribute('aria-label',playing?'暂停演化回放':current===nodes.length-1?'重新播放演化':'播放演化');$('play').setAttribute('aria-pressed',String(playing));
  $('play-symbol').innerHTML=playing?'<path d="M7 5v10M13 5v10"/>':'<path d="M7 4.5 15 10 7 15.5Z" fill="currentColor" stroke="none"/>';
  $('view-all').setAttribute('aria-pressed',String(!mainOnly));$('view-path').setAttribute('aria-pressed',String(mainOnly));
  const activePhase=overview?-1:n.phase;
  root.querySelectorAll('[data-phase]').forEach(b=>b.classList.toggle('active',Number(b.dataset.chapter)===activePhase));
  scoreChart.render({current,overview,detailOpen,playing,reducedMotion:reduceMotion.matches});
}
function render(){renderGraph();renderDetail();renderPlayback();}
function stop(){playing=false;clearTimeout(timer);timer=null;}
function select(index,{manual=true,open=true}={}){
  if(manual){stop();following=false;}
  current=Math.max(0,Math.min(nodes.length-1,Number(index)||0));
  if(manual)options.onNodeChange?.(nodes[current].id);
  const wasOpen=detailOpen;detailOpen=open;$('inspector').hidden=!detailOpen;
  render();$('node-detail').scrollTop=0;
  if(detailOpen)camera.scale=Math.max(camera.scale,mobile?.4:.5);
  applyCamera();focusIfCovered();
  hideTooltip();$('search-results').hidden=true;
}
function closeDetail(){detailOpen=false;$('inspector').hidden=true;renderGraph();applyCamera();renderPlayback();}
function schedule(){
  clearTimeout(timer);if(!playing)return;
  timer=setTimeout(()=>{
    if(current>=nodes.length-1){stop();renderPlayback();return;}
    select(current+1,{manual:false,open:detailOpen});
    if(current===nodes.length-1){stop();overview=true;render();}else schedule();
  },(nodes[current].kind==='observation'?3800:2300)/speed);
}
function zoom(amount){
  const p=detailOpen?positions.get(nodes[current].id):{x:(width/2-camera.x)/camera.scale,y:(height/2-camera.y)/camera.scale},old=camera.scale;
  camera.scale=Math.min(3.2,Math.max(fitted()*.65,camera.scale*amount));camera.x-=p.x*(camera.scale-old);camera.y-=p.y*(camera.scale-old);following=false;
  applyCamera();focusIfCovered();renderPlayback();
}

function showTooltip(n,event){if(pointer)return;$('tooltip').innerHTML=`<strong>${categoryFor(n)} · ${n.code} ${esc(n.title)}</strong><span>${esc(n.summary)}</span>`;$('tooltip').hidden=false;moveTooltip(event);}
function moveTooltip(event){if($('tooltip').hidden)return;const r=$('stage').getBoundingClientRect();$('tooltip').style.left=Math.max(8,Math.min(width-$('tooltip').offsetWidth-8,event.clientX-r.left+15))+'px';$('tooltip').style.top=Math.max(8,Math.min(height-$('tooltip').offsetHeight-8,event.clientY-r.top-65))+'px';}
function hideTooltip(){$('tooltip').hidden=true;}
function search(){
  query=$('search').value.trim().toLowerCase();const found=nodes.filter(matches);
  $('search-results').innerHTML=found.length?found.map(n=>`<button type="button" data-result="${n.id}"><code>${n.code}</code><span>${esc(nodeName(n))}</span></button>`).join(''):'<p>没有匹配的策略节点</p>';
  $('search-results').hidden=!query;$('search').setAttribute('aria-expanded',String(Boolean(query)));
  $('search-results').querySelectorAll('[data-result]').forEach(b=>b.addEventListener('click',()=>{const index=byId.get(b.dataset.result).index;$('search').value='';query='';$('search').setAttribute('aria-expanded','false');select(index);}));renderGraph();applyCamera();
}

$('timeline').addEventListener('input',event=>{overview=false;select(event.target.value,{open:true});});
$('detail-close').addEventListener('click',closeDetail);
$('restart').addEventListener('click',()=>{stop();current=0;overview=false;detailOpen=true;following=true;$('inspector').hidden=false;query='';$('search').value='';search();render();fit();});
$('play').addEventListener('click',()=>{if(playing)stop();else{following=false;if(overview||current===nodes.length-1){current=0;overview=false;detailOpen=true;$('inspector').hidden=false;render();fit();}playing=true;schedule();}renderPlayback();});
$('speed').addEventListener('click',()=>{speed=speed===1?2:speed===2?.5:1;$('speed').textContent=speed+'×';$('speed').setAttribute('aria-label','播放速度 '+speed+' 倍');if(playing)schedule();});
$('view-all').addEventListener('click',()=>{stop();mainOnly=false;overview=true;following=false;closeDetail();render();fit();});
$('view-path').addEventListener('click',()=>{mainOnly=true;renderGraph();applyCamera();renderPlayback();});
$('zoom-out').addEventListener('click',()=>zoom(1/1.2));$('zoom-in').addEventListener('click',()=>zoom(1.2));$('zoom-fit').addEventListener('click',()=>{fit();focusIfCovered();});
$('search').addEventListener('input',search);$('search').addEventListener('focus',()=>{if($('search').value)search();});
root.querySelectorAll('[data-phase]').forEach(b=>b.addEventListener('click',()=>{overview=false;select(byId.get(b.dataset.phase).index);}));
function setExpanded(value){expanded=value;$('component-shell').classList.toggle('expanded',value);root.host.classList.toggle('is-expanded',value);options.onExpandedChange?.(value);$('expand').setAttribute('aria-label',value?'退出全屏观测台':'全屏观测台');configure();}
$('expand').addEventListener('click',()=>setExpanded(!expanded));
root.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-wrap')){$('search-results').hidden=true;$('search').setAttribute('aria-expanded','false');}});

$('graph').addEventListener('pointerdown',e=>{
  if(e.button!==0||e.pointerType==='touch')return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y};dragged=false;hideTooltip();
});
window.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(Math.hypot(dx,dy)>4){dragged=true;following=false;$('graph').classList.add('dragging');camera.x=pointer.cx+dx;camera.y=pointer.cy+dy;applyCamera();renderPlayback();}
});
window.addEventListener('pointerup',()=>{pointer=null;$('graph').classList.remove('dragging');setTimeout(()=>{dragged=false;},0);});
$('stage').addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(e.deltaY<0?1.08:1/1.08);return;}
  if(!following||reduceMotion.matches||Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.composedPath().some(el=>el?.matches?.('.inspector,.search-results,input,textarea,select')))return;
  const sign=Math.sign(e.deltaY);if((current===0&&sign<0)||(current===nodes.length-1&&sign>0))return;
  e.preventDefault();wheelDelta+=e.deltaY*(e.deltaMode===1?20:1);
  if(Math.abs(wheelDelta)>=75){const step=wheelDelta>0?1:-1;wheelDelta=0;stop();select(current+step,{manual:false,open:detailOpen});}
},{passive:false});

$('graph').addEventListener('keydown',e=>{
  let index=current;
  if(e.key==='ArrowRight')index=current+1;else if(e.key==='ArrowLeft')index=current-1;
  else if(e.key==='ArrowUp')index=byId.get(nodes[current].parent)?.index??current;
  else if(e.key==='ArrowDown')index=nodes.findIndex(n=>n.parent===nodes[current].id);
  else if(e.key==='Home')index=0;else if(e.key==='End')index=nodes.length-1;
  else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.2);return;}
  else if(e.key==='-'){e.preventDefault();zoom(1/1.2);return;}else return;
  e.preventDefault();select(index<0?current:index);nodeElements.get(nodes[current].id).focus({preventScroll:true});
});
root.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!$('search-results').hidden){$('search-results').hidden=true;$('search').setAttribute('aria-expanded','false');}
  else if(detailOpen)closeDetail();else if(expanded)setExpanded(false);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();renderPlayback();}});
new ResizeObserver(configure).observe($('stage'));
$('inspector').hidden=true;build();render();fit();
const initial=byId.get(options.initialNode);
if(initial)select(initial.index,{manual:false,open:true});
return {
  scrollState(){return {index:current,length:nodes.length,overview,detailOpen,following,expanded};},
  followScroll(index){
    stop();overview=false;following=true;
    const p=positions.get(nodes[Math.max(0,Math.min(nodes.length-1,index))].id),scale=Math.max(fitted(),.7);
    const a=area();
    camera={scale,x:(a.left+a.right)/2-p.x*scale,y:(a.top+a.bottom)/2-p.y*scale};
    select(index,{manual:false,open:true});
  },
  selectNode(id){const node=byId.get(id);if(!node)return false;select(node.index,{manual:false,open:true});return true;},
  pause(){stop();renderPlayback();},
  dismiss(){hideTooltip();$('search-results').hidden=true;$('search').setAttribute('aria-expanded','false');}
};

}
