const NS='http://www.w3.org/2000/svg';
const plot={left:29,right:286,top:8,bottom:120,width:300,height:128};
const isFixedScore=n=>n.protocol==='AA-LCR'&&Number.isFinite(n.score);
export function scoreSeries(nodes){
  const points=nodes.flatMap((n,index)=>isFixedScore(n)?[{...n,index}]:[]);
  const segments=points.length?[points]:[];
  return {points,segments};
}
export function scoreFrame(nodes,current,overview,detailOpen){
  const through=overview?nodes.length-1:current;
  const scores=nodes.slice(0,through+1).filter(isFixedScore);
  const latest=scores.at(-1),baseline=nodes.find(isFixedScore).score;
  const selected=detailOpen?nodes[current]:null;
  const note=!selected?`${baseline.toFixed(2)}% → ${latest.score.toFixed(2)}%`:isFixedScore(selected)?`${selected.code} · AA-LCR ${selected.score.toFixed(2)}%`:`${selected.code} · ${selected.type==='skill'?'技能记录':'观测 / 计划'} · 无新增评分`;
  return {through,focus:detailOpen?current:through,latest,delta:latest.score-baseline,note,selected};
}
function element(tag,attrs,parent,text){
  const el=document.createElementNS(NS,tag);for(const [key,value]of Object.entries(attrs))el.setAttribute(key,value);
  if(text!==undefined)el.textContent=text;parent.appendChild(el);return el;
}
export function createScoreChart(root,nodes,onSelect){
  const {points,segments}=scoreSeries(nodes),chart=root.querySelector('svg');
  const x=index=>plot.left+index/(nodes.length-1)*(plot.right-plot.left);
  const y=score=>plot.bottom-(score-30)/55*(plot.bottom-plot.top);
  const defs=element('defs',{},chart),clip=element('clipPath',{id:'score-reveal-clip',clipPathUnits:'userSpaceOnUse'},defs);
  const reveal=element('rect',{class:'score-reveal',x:0,y:0,width:plot.width,height:plot.height},clip);
  const axis=element('g',{'aria-hidden':'true'},chart);
  [30,55,80].forEach(value=>{
    element('line',{class:'score-grid',x1:plot.left,x2:plot.right,y1:y(value),y2:y(value)},axis);
    element('text',{class:'score-axis',x:plot.left-8,y:y(value)+4,'text-anchor':'end'},axis,String(value));
  });
  element('path',{class:'score-axis-line',d:`M${plot.left},${plot.top} V${plot.bottom} H${plot.right}`},axis);
  const upgradeIndex=nodes.findIndex(n=>n.observationRole==='upgrade');
  const observationMarker=element('g',{class:'score-observation-marker'},axis);
  if(upgradeIndex>=0){
    element('line',{class:'score-observation-line',x1:x(upgradeIndex),x2:x(upgradeIndex),y1:plot.top+5,y2:plot.bottom},observationMarker);
    element('text',{class:'score-observation-label',x:x(upgradeIndex),y:10,'text-anchor':'middle'},observationMarker,'观测细化');
  }
  element('line',{class:'score-baseline',x1:plot.left,x2:plot.right,y1:y(points[0].score),y2:y(points[0].score)},axis);
  const path=segments.map(segment=>segment.map((p,i)=>i?`H${x(p.index)} V${y(p.score)}`:`M${x(p.index)},${y(p.score)}`).join(' ')).join(' ');
  element('path',{class:'score-ghost',d:path,'aria-hidden':'true'},chart);
  element('path',{class:'score-line',d:path,'clip-path':'url(#score-reveal-clip)','aria-hidden':'true'},chart);
  const cursor=element('line',{class:'score-cursor',x1:0,x2:0,y1:plot.top,y2:plot.bottom,'aria-hidden':'true'},chart);
  const groups=new Map();
  points.forEach((point,i)=>{
    const group=element('g',{class:'score-point','data-score-node':point.id,role:'button',tabindex:'-1',transform:`translate(${x(point.index)} ${y(point.score)})`,'aria-label':`${point.code}，${point.title}，AA-LCR ${point.score.toFixed(2)}%，定位实验`},chart);
    const half=(x(1)-x(0))*.46;
    element('rect',{class:'score-point-hit',x:-half,y:-8,width:half*2,height:16},group);
    element('circle',{class:'score-point-dot',r:point.terminal?4:2.5},group);
    element('title',{},group,`${point.code} · ${point.title} · ${point.score.toFixed(2)}%`);
    group.addEventListener('click',()=>onSelect(point.index));
    group.addEventListener('keydown',event=>{
      let target=i;
      if(event.key==='ArrowRight')target=Math.min(points.length-1,i+1);
      else if(event.key==='ArrowLeft')target=Math.max(0,i-1);
      else if(event.key==='Home')target=0;else if(event.key==='End')target=points.length-1;
      else if(event.key!=='Enter'&&event.key!==' ')return;
      event.preventDefault();event.stopPropagation();onSelect(points[target].index);groups.get(points[target].id).focus({preventScroll:true});
    });
    groups.set(point.id,group);
  });
  const marker=element('circle',{class:'score-focus',r:5,'aria-hidden':'true'},chart);
  let previousThrough=-1;
  return {
    render({current,overview,detailOpen,playing,reducedMotion}){
      const frame=scoreFrame(nodes,current,overview,detailOpen);
      observationMarker.toggleAttribute('hidden',upgradeIndex<0||frame.through<upgradeIndex);
      root.dataset.animating=String(playing&&!reducedMotion&&frame.through>previousThrough);
      root.dataset.through=String(frame.through);root.dataset.focusNode=frame.selected?.id||'';
      reveal.style.width=(x(frame.through)+.4)+'px';
      cursor.style.transform=`translateX(${x(frame.focus)}px)`;
      cursor.toggleAttribute('hidden',!detailOpen);
      const selectedFixed=frame.selected&&isFixedScore(frame.selected);
      marker.toggleAttribute('hidden',!selectedFixed);
      if(selectedFixed)marker.style.transform=`translate(${x(frame.focus)}px, ${y(frame.selected.score)}px)`;
      const tabStop=selectedFixed?frame.selected.id:frame.latest.id;
      groups.forEach((group,id)=>{
        const future=points.find(p=>p.id===id).index>frame.through;
        group.toggleAttribute('hidden',future);group.classList.toggle('selected',id===frame.selected?.id);
        group.setAttribute('tabindex',id===tabStop&&!future?'0':'-1');
        group.setAttribute('aria-pressed',String(id===frame.selected?.id));
      });
      const gain=root.querySelector('.score-gain');
      gain.textContent=`${frame.delta>=0?'+':''}${frame.delta.toFixed(2)} pp`;
      gain.classList.toggle('negative',frame.delta<0);
      gain.setAttribute('aria-label',`AA-LCR 最近读数较起点变化 ${frame.delta.toFixed(2)} 个百分点`);
      chart.setAttribute('aria-label',`AA-LCR 实验分数曲线，起点 44.00%，最近读数 ${frame.latest.score.toFixed(2)}%。${frame.note}。观测细化前后均采用同一 AA-LCR 评分协议。`);
      previousThrough=frame.through;
    }
  };
}
