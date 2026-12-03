import { t, onLanguageChange } from './i18n.js?v=bilingual-20261203';
import { demos } from './content.js';

const steps = [
  { label:'能力诊断', title:'从能力缺口出发', description:'通过多维能力矩阵，定位值得优化的薄弱能力。' },
  { label:'实验规划', title:'形成可检验的优化假设', description:'结合历史经验，明确训练干预、预算与验收条件。' },
  { label:'数据构建', title:'构建针对性的学习信号', description:'围绕目标能力构建数据，通过质量验证后用于训练。' },
  { label:'模型训练', title:'更新模型能力', description:'执行受控的后训练实验，保留可追溯的模型版本。' },
  { label:'效果验证', title:'验证提升是否真实发生', description:'用固定锚点与独立测试，检验优化收益。' },
  { label:'覆盖诊断', title:'重新检查观测覆盖', description:'检查覆盖不足与观测饱和，寻找新的改进空间。' },
  { label:'能力探索', title:'探索尚未覆盖的能力', description:'引入新的子能力、复杂约束与观测材料。' },
  { label:'难度升级', title:'继续触及能力边界', description:'提升任务复杂度，暴露有改进价值的能力缺口。' },
  { label:'观测更新', title:'更新观测任务', description:'验证并更新观测题库，同时保留固定锚点。' },
  { label:'缺口反馈', title:'把新观测结果送回能力诊断', description:'重新定位薄弱能力，再由实验规划制定针对性策略。' }
];

const engine = document.querySelector('#engine');
const nodeGroup = document.querySelector('#diagram-nodes');
const compactMap = document.querySelector('#compact-loop-map');
const SVG_NS = 'http://www.w3.org/2000/svg';
const angles = [36,108,180,252,324,216,288,360,432,504];
const stepPoints = angles.map((angle,index)=>({
  x:(index<5?280:840)+198*Math.cos(angle*Math.PI/180),
  y:244+164*Math.sin(angle*Math.PI/180)
}));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let bridgePhase = null;
let playing = !reduceMotion.matches;
let inView = false;
let speed = 1;
let elapsed = 0;
let lastFrame = 0;
let animationId = null;
let modelRounds = 0;
const duration = 500;
const bridgeDuration = 325;

for (let i=0;i<2;i++) {
  const loop=document.createElement('div');
  loop.className=`compact-loop ${i===0?'compact-model':'compact-observation'}`;
  const header=document.createElement('div');header.className='compact-loop-header';
  const icon=document.createElement('span');icon.className='compact-orbit';icon.setAttribute('aria-hidden','true');icon.textContent='◎';
  const title=document.createElement('strong');title.textContent=i===0?t('模型优化循环','Model optimization loop'):t('动态观测循环','Dynamic observation loop');
  header.append(icon,title);loop.append(header);compactMap.append(loop);
}
const compactLoops=[...compactMap.children];

function svgElement(tag, attrs, content) {
  const el = document.createElementNS(SVG_NS,tag);
  Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,String(value)));
  if(content)el.textContent=content;
  return el;
}

steps.forEach((step,index)=>{
  const {x,y}=stepPoints[index];
  const group=svgElement('g',{class:`diagram-node ${index>=5?'obs-node':'model-node'}`,transform:`translate(${x} ${y})`,role:'button',tabindex:'0','aria-label':`${index<5?'模型优化':'动态观测'}：${step.label}`,'aria-pressed':index===0?'true':'false','data-step':index});
  group.append(svgElement('rect',{x:-72,y:-27,width:144,height:54,rx:8}),svgElement('text',{x:0,y:6,'text-anchor':'middle',class:'node-title'},step.label));
  const select=()=>{setPlaying(false);modelRounds=0;setStep(index);};
  group.addEventListener('click',select);
  group.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();select();}});
  nodeGroup.append(group);
  const compactButton=document.createElement('button');
  compactButton.className='compact-node';compactButton.type='button';
  compactButton.textContent=step.label;
  compactButton.setAttribute('aria-label',`${index<5?'模型优化':'动态观测'}：${step.label}`);
  compactButton.addEventListener('click',select);
  compactLoops[index<5?0:1].append(compactButton);
});

// Cross-loop paths are attached to semantic endpoints, independent of layout.
function connectBridge(id,source,target,bend){
  const start={x:stepPoints[source].x+(source<5?72:-72),y:stepPoints[source].y};
  const end={x:stepPoints[target].x+(target<5?72:-72),y:stepPoints[target].y};
  const direction=Math.sign(end.x-start.x);
  document.querySelector(id).setAttribute('d',`M${start.x} ${start.y} C${start.x+direction*30} ${start.y+bend} ${end.x-direction*30} ${end.y+bend} ${end.x} ${end.y}`);
}
connectBridge('#plateau-bridge',4,5,-38);
connectBridge('#feedback-bridge',9,0,38);
angles.forEach((angle,index)=>{
  const center=index<5?280:840;
  const from=(angle+31)*Math.PI/180,to=(angle+40)*Math.PI/180;
  const marker=index<5?'arrow-model':'arrow-observation';
  document.querySelector('#loop-directions').append(svgElement('path',{
    d:`M${center+198*Math.cos(from)} ${244+164*Math.sin(from)} A198 164 0 0 1 ${center+198*Math.cos(to)} ${244+164*Math.sin(to)}`,
    class:'loop-direction',stroke:index<5?'#4c7fb9':'#7d82b7','marker-end':`url(#${marker})`
  }));
});

const nodes=[...document.querySelectorAll('.diagram-node')];
const compactButtons=[...document.querySelectorAll('.compact-node')];
nodeGroup.before(document.querySelector('#signal-halo'),document.querySelector('#signal-particle'));
function setStep(index){
  current=(index+steps.length)%steps.length;elapsed=0;
  bridgePhase=null;
  engine.classList.remove('plateau-phase','feedback-phase');
  engine.classList.toggle('observation-mode',current>=5);
  nodes.forEach((node,i)=>{node.classList.toggle('active',i===current);node.setAttribute('aria-pressed',String(i===current));});
  compactButtons.forEach((button,i)=>{button.classList.toggle('active',i===current);button.setAttribute('aria-pressed',String(i===current));});
  compactLoops.forEach((loop,i)=>loop.classList.toggle('is-active',i===(current<5?0:1)));
  updateParticle(0);
}

function setBridge(phase){
  bridgePhase=phase;elapsed=0;
  engine.classList.toggle('plateau-phase',phase==='plateau');
  engine.classList.toggle('feedback-phase',phase==='feedback');
  engine.classList.toggle('observation-mode',phase==='plateau');
  nodes.forEach(node=>{node.classList.remove('active');node.setAttribute('aria-pressed','false');});
  compactButtons.forEach(button=>{button.classList.remove('active');button.setAttribute('aria-pressed','false');});
  compactLoops.forEach(loop=>loop.classList.remove('is-active'));
  updateParticle(0);
}

function advance(){
  if(bridgePhase==='plateau')setStep(5);
  else if(bridgePhase==='feedback'){modelRounds=0;setStep(0);}
  else if(current===4){
    modelRounds+=1;
    if(modelRounds===2)setBridge('plateau');
    else setStep(0);
  }
  else if(current===9)setBridge('feedback');
  else setStep(current+1);
}

function setPlaying(value){
  playing=value;
  engine.classList.toggle('is-playing',playing&&inView);
  const toggle=document.querySelector('#play-toggle');
  toggle.setAttribute('aria-pressed',String(playing));
  toggle.setAttribute('aria-label',playing?t('暂停双循环动画','Pause dual-loop animation'):t('播放双循环动画','Play dual-loop animation'));
  document.querySelector('#play-icon').textContent=playing?'Ⅱ':'▷';
  document.querySelector('#play-label').textContent=playing?t('暂停','Pause'):t('播放','Play');
  reconcileAnimation();
}

function updateParticle(fraction){
  let x,y,color;
  if(bridgePhase){
    const path=document.querySelector(bridgePhase==='plateau'?'#plateau-bridge':'#feedback-bridge');
    const point=path.getPointAtLength(path.getTotalLength()*fraction);
    x=point.x;y=point.y;color=bridgePhase==='plateau'?'#7d82b7':'#3b73bb';
  }else{
    // Terminal nodes hand off to their bridge instead of circling past its source.
    const joinsBridge=current===9||(current===4&&modelRounds===1);
    const angle=(angles[current]+(joinsBridge?0:72*fraction))*Math.PI/180;
    x=(current<5?280:840)+198*Math.cos(angle);
    y=244+164*Math.sin(angle);
    color=current<5?'#3b73bb':'#7d82b7';
  }
  ['#signal-particle','#signal-halo'].forEach(id=>{const el=document.querySelector(id);el.setAttribute('cx',String(x));el.setAttribute('cy',String(y));el.setAttribute('fill',color);});
}

function animate(time){
  if(!(playing&&inView)){animationId=null;return;}
  if(lastFrame)elapsed+=Math.min(time-lastFrame,100)*speed;
  lastFrame=time;
  while(elapsed>=(bridgePhase?bridgeDuration:duration)){
    const remaining=elapsed-(bridgePhase?bridgeDuration:duration);
    advance();elapsed=remaining;
  }
  if(!reduceMotion.matches)updateParticle(elapsed/(bridgePhase?bridgeDuration:duration));
  animationId=requestAnimationFrame(animate);
}
function reconcileAnimation(){
  const shouldAnimate=playing&&inView&&!document.hidden;
  if(shouldAnimate&&animationId===null){lastFrame=0;animationId=requestAnimationFrame(animate);}
  else if(!shouldAnimate&&animationId!==null){cancelAnimationFrame(animationId);animationId=null;lastFrame=0;}
}

document.querySelector('#play-toggle').addEventListener('click',()=>setPlaying(!playing));
document.querySelector('#step-next').addEventListener('click',()=>{setPlaying(false);advance();});
document.querySelector('#engine-reset').addEventListener('click',()=>{setPlaying(false);modelRounds=0;setStep(0);});
document.querySelector('#speed-toggle').addEventListener('click',event=>{
  speed=speed===1?1.5:speed===1.5?2:1;
  event.currentTarget.textContent=`${speed}×`;
  event.currentTarget.setAttribute('aria-label',t(`切换动画速度，当前 ${speed} 倍速`, `Change animation speed; currently ${speed}×`));
});
new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;engine.classList.toggle('is-playing',playing&&inView);reconcileAnimation();},{threshold:.15}).observe(engine);
reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches)setPlaying(false);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(animationId!==null)cancelAnimationFrame(animationId);animationId=null;lastFrame=0;}else reconcileAnimation();});
setStep(0);setPlaying(playing);

const dialog=document.querySelector('#demo-dialog');
document.querySelectorAll('[data-demo]').forEach(button=>button.addEventListener('click',()=>{
  const demo=demos[button.dataset.demo];
  document.querySelector('#dialog-title').textContent=demo.title;
  document.querySelector('#dialog-stages').replaceChildren(...demo.stages.map(stage=>{
    const row=document.createElement('div');row.className='dialog-stage';
    const heading=document.createElement('strong');heading.textContent=stage.title;
    const copy=document.createElement('p');copy.textContent=stage.copy;
    row.append(heading,copy);return row;
  }));
  dialog.showModal();document.body.classList.add('dialog-open');
}));
function closeDialog(){dialog.close();}
document.querySelector('#dialog-close').addEventListener('click',closeDialog);
document.querySelector('#dialog-done').addEventListener('click',closeDialog);
dialog.addEventListener('click',event=>{const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeDialog();});
dialog.addEventListener('close',()=>document.body.classList.remove('dialog-open'));

const toc=document.querySelector('#page-toc');
const tocToggle=document.querySelector('#toc-toggle');
const tocClose=document.querySelector('#toc-close');
const tocBackdrop=document.querySelector('#toc-backdrop');
const tocLinks=[...toc.querySelectorAll('.toc-link')];
const tocSections=tocLinks.map(link=>document.querySelector(link.hash));
const narrowScreen=window.matchMedia('(max-width: 1280px)');
let tocOpen=false;
let tocFrame=null;

function setTocOpen(open,restoreFocus=false){
  tocOpen=open&&narrowScreen.matches;
  document.body.classList.toggle('toc-open',tocOpen);
  tocToggle.setAttribute('aria-expanded',String(tocOpen));
  tocBackdrop.hidden=!tocOpen;
  toc.inert=narrowScreen.matches&&!tocOpen;
  if(tocOpen){
    toc.setAttribute('role','dialog');toc.setAttribute('aria-modal','true');
    (toc.querySelector('[aria-current="location"]')||tocLinks[0]).focus();
  }else{
    toc.removeAttribute('role');toc.removeAttribute('aria-modal');
    if(restoreFocus&&narrowScreen.matches)tocToggle.focus();
  }
}
tocToggle.addEventListener('click',()=>setTocOpen(!tocOpen));
tocClose.addEventListener('click',()=>setTocOpen(false,true));
tocBackdrop.addEventListener('click',()=>setTocOpen(false,true));
tocLinks.forEach(link=>link.addEventListener('click',()=>{
  if(!narrowScreen.matches)return;
  setTocOpen(false);
  const section=document.querySelector(link.hash);
  section.setAttribute('tabindex','-1');section.focus({preventScroll:true});
}));
document.addEventListener('keydown',event=>{
  if(!tocOpen)return;
  if(event.key==='Escape'){event.preventDefault();setTocOpen(false,true);}
  if(event.key==='Tab'){
    const first=tocClose,last=tocLinks[tocLinks.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  }
});
narrowScreen.addEventListener('change',()=>setTocOpen(false));
setTocOpen(false);

function updateToc(){
  tocFrame=null;
  const headerHeight=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'))||84;
  const marker=headerHeight+Math.min(220,window.innerHeight*.25);
  let active=tocSections[0];
  for(const section of tocSections)if(section.getBoundingClientRect().top<=marker)active=section;
  if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2)active=tocSections[tocSections.length-1];
  const activeHash=`#${active.id}`;
  const parentHash=tocLinks.find(link=>link.hash===activeHash)?.dataset.tocParent;
  tocLinks.forEach(link=>{
    const selected=link.hash===activeHash;
    link.classList.toggle('active',selected);
    link.classList.toggle('toc-parent-active',link.hash===parentHash);
    if(selected)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  });
}
function scheduleToc(){if(tocFrame===null)tocFrame=requestAnimationFrame(updateToc);}
window.addEventListener('scroll',scheduleToc,{passive:true});
window.addEventListener('resize',scheduleToc);
window.addEventListener('hashchange',scheduleToc);
updateToc();

const stepLabelsEn = ['Diagnosis', 'Experiment design', 'Data construction', 'Model training', 'Validation', 'Coverage diagnosis', 'Capability discovery', 'Difficulty scaling', 'Observation update', 'Gap feedback'];
function updateEngineLanguage() {
  compactLoops.forEach((loop, index) => {
    loop.querySelector('strong').textContent = index === 0 ? t('模型优化循环', 'Model optimization loop') : t('动态观测循环', 'Dynamic observation loop');
  });
  nodes.forEach((node, index) => {
    const label = t(steps[index].label, stepLabelsEn[index]);
    const loop = index < 5 ? t('模型优化', 'Model optimization') : t('动态观测', 'Dynamic observation');
    node.querySelector('text').textContent = label;
    node.setAttribute('aria-label', `${loop}: ${label}`);
    compactButtons[index].textContent = label;
    compactButtons[index].setAttribute('aria-label', `${loop}: ${label}`);
  });
  document.querySelector('#speed-toggle').setAttribute('aria-label', t(`切换动画速度，当前 ${speed} 倍速`, `Change animation speed; currently ${speed}×`));
  setPlaying(playing);
}
onLanguageChange(updateEngineLanguage);
updateEngineLanguage();
