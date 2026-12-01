export function overlaps(a,b,gap=3){
  return a.x<b.x+b.width+gap&&a.x+a.width+gap>b.x&&a.y<b.y+b.height+gap&&a.y+a.height+gap>b.y;
}

// All geometry is in screen pixels, so clearance remains stable while zooming.
export function resolveLabels(items,obstacles,viewport){
  const occupied=[...obstacles],placed=new Map();
  for(const item of [...items].sort((a,b)=>b.priority-a.priority)){
    const candidates=typeof item.candidates==='function'?item.candidates(placed):item.candidates;
    for(const candidate of candidates){
      const box={x:candidate.x-(candidate.anchor==='middle'?item.width/2:candidate.anchor==='end'?item.width:0),y:candidate.y+item.topOffset,width:item.width,height:item.height};
      if(box.x<5||box.y<5||box.x+box.width>viewport.width-5||box.y+box.height>viewport.height-5)continue;
      if(occupied.some(other=>overlaps(box,other)))continue;
      placed.set(item.key,{...candidate,box});occupied.push(box);break;
    }
  }
  return placed;
}

export function layoutTreeLabels({nodes,nodeElements,positions,camera,width,height,mobile,current,detailOpen,overview,context,overlays}){
  const {scale:s}=camera,items=[],currentIndex=nodes.findIndex(n=>n.id===current);
  const point=n=>{const p=positions.get(n.id);return {x:p.x*s+camera.x,y:p.y*s+camera.y};};
  const obstacles=nodes.map(n=>{const p=point(n),r=detailOpen&&n.id===current?7:6;return {x:p.x-r,y:p.y-r,width:r*2,height:r*2};});
  obstacles.push(...overlays);
  const add=(el,origin,priority,candidates)=>{
    if(!el.textContent){el.style.visibility='hidden';return;}
    const box=el.getBBox();
    items.push({key:el,el,origin,priority,width:box.width*s,height:box.height*s,topOffset:(box.y-Number(el.getAttribute('y')))*s,candidates});
  };
  for(const [index,n]of nodes.entries()){
    const g=nodeElements.get(n.id),p=point(n),leaf=positions.get(n.id).leaf;
    g.querySelector('.node-label-leader')?.setAttribute('hidden','');
    const selected=detailOpen&&n.id===current,future=!overview&&index>currentIndex,dim=g.classList.contains('dimmed');
    const penalty=dim?1400:0;
    const code=g.querySelector('.node-code'),name=g.querySelector('.node-name');
    const base=el=>({x:p.x+Number(el.getAttribute('x'))*s,y:p.y+Number(el.getAttribute('y'))*s,anchor:el.getAttribute('text-anchor')||'start',leader:el.dataset.labelLeader==='true'});
    const sideLabel=leaf&&!mobile;
    const codeBase=mobile?(leaf?{x:p.x,y:p.y+22,anchor:'middle'}:{x:p.x+14,y:p.y+4,anchor:'start'}):base(code);
    const nameBase=mobile&&leaf?{x:p.x,y:p.y-16,anchor:'middle'}:base(name);
    add(code,p,(selected?3000:future?1000:n.key?2600:2200)-penalty,[codeBase,
      ...(mobile?[
        {x:p.x-14,y:p.y+4,anchor:'end'},
        {x:p.x+14,y:p.y+4,anchor:'start'},
        {x:p.x,y:p.y-17,anchor:'middle'},
        {x:p.x,y:p.y+35,anchor:'middle'},
        {x:p.x+14,y:p.y+22,anchor:'start'},
        {x:p.x-14,y:p.y+22,anchor:'end'},
        {x:p.x+14,y:p.y-17,anchor:'start'},
        {x:p.x-14,y:p.y-17,anchor:'end'}
      ]:sideLabel?[{x:p.x-12,y:p.y+4,anchor:'end'}]:[
        {x:p.x,y:p.y-17,anchor:'middle'},
        {x:p.x,y:p.y+35,anchor:'middle'},
        {x:p.x,y:p.y-36,anchor:'middle'}])]);
    let priority=(selected?2900:n.key?1900:1500)-penalty;
    if(future)priority=500;
    const candidates=placed=>{
      if(sideLabel){
        const codePlacement=placed.get(code),right=codePlacement&&codePlacement.box.x>=p.x;
        return [
          {x:right?codePlacement.box.x+codePlacement.box.width+8:p.x+12,y:codePlacement?.y??p.y+4,anchor:'start'},
          {x:p.x-14,y:p.y+4,anchor:'end'},
          {x:p.x,y:p.y-19,anchor:'middle'},
          {x:p.x,y:p.y+37,anchor:'middle'}
        ];
      }
      const codePlacement=placed.get(code);
      const inline=mobile&&selected&&codePlacement?[
        {x:codePlacement.box.x+codePlacement.box.width+8,y:codePlacement.y,anchor:'start'},
        {x:codePlacement.box.x-8,y:codePlacement.y,anchor:'end'}
      ]:[];
      return [...inline,nameBase,
        {x:p.x,y:p.y+47,anchor:'middle'},
        {x:p.x,y:p.y-37,anchor:'middle'},
        {x:p.x,y:p.y+59,anchor:'middle'},
        {x:p.x+14,y:p.y+4,anchor:'start'},
        {x:p.x-14,y:p.y+4,anchor:'end'},
        ...(mobile&&selected?[48,76,100].flatMap(dx=>[
          {x:p.x-dx,y:p.y+4,anchor:'end',leader:true},
          {x:p.x+dx,y:p.y+4,anchor:'start',leader:true},
          {x:p.x-dx,y:p.y-20,anchor:'end',leader:true},
          {x:p.x+dx,y:p.y+26,anchor:'start',leader:true}
        ]):[])];
    };
    add(name,p,priority,candidates);
  }
  for(const el of context){
    if(el.style.display==='none'||!el.textContent)continue;
    const origin={x:camera.x,y:camera.y},base={x:camera.x+Number(el.getAttribute('x'))*s,y:camera.y+Number(el.getAttribute('y'))*s,anchor:el.getAttribute('text-anchor')||'start'};
    const annotation=el.classList.contains('observation-edge-label');
    add(el,origin,annotation?700:1200,[base,...(annotation?[-20,20,-40,40].map(dy=>({...base,y:base.y+dy})):[])]);
  }
  const placed=resolveLabels(items,obstacles,{width,height});
  for(const item of items){
    const choice=placed.get(item.key);
    item.el.style.visibility=choice?'visible':'hidden';
    if(!choice)continue;
    item.el.setAttribute('x',(choice.x-item.origin.x)/s);
    item.el.setAttribute('y',(choice.y-item.origin.y)/s);
    item.el.setAttribute('text-anchor',choice.anchor);
    item.el.dataset.labelLeader=String(Boolean(choice.leader));
    if(choice.leader){
      const line=item.el.parentElement.querySelector('.node-label-leader');
      const edgeX=Math.max(choice.box.x,Math.min(item.origin.x,choice.box.x+choice.box.width));
      const edgeY=Math.max(choice.box.y,Math.min(item.origin.y,choice.box.y+choice.box.height));
      line.removeAttribute('hidden');line.setAttribute('x1',0);line.setAttribute('y1',0);
      line.setAttribute('x2',(edgeX-item.origin.x)/s);line.setAttribute('y2',(edgeY-item.origin.y)/s);
      line.style.strokeWidth=String(1/s);
    }
  }
}
