import { experiment } from './policy-data.mjs';

(() => {
  'use strict';
  const root = document.getElementById('policy-observatory');
  if (!root) return;
  const nodes = experiment.nodes;
  const byId = new Map(nodes.map(n => [n.id, n]));
  const children = new Map(nodes.map(n => [n.id, nodes.filter(c => c.parent === n.id)]));
  const $ = id => root.querySelector('#policy-' + id);
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const colors = {improved:'#348c76',regressed:'#bd7c89',neutral:'#8b9bb5',baseline:'#7d95ba',planned:'#b28a45'};
  const outcomeNames = {improved:'改进',regressed:'回退',neutral:'中性',baseline:'基线',planned:'计划中'};
  const kindNames = {ROOT:'起点',CHILD:'训练策略',REPLICATION:'抽样复现',CONTROL:'评测对照'};
  const graphStates = {COMPLETED:'完成',INVALID:'失效',PLANNED:'计划中'};
  const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = value => Number(value).toFixed(2);
  const bestPath = new Set();
  for (let n=byId.get('011');n;n=byId.get(n.parent)) bestPath.add(n.id);
  let selected = 'baseline';
  let progress = nodes.length;
  let playing = false;
  let speed = 1;
  let bestOnly = false;
  let search = '';
  let lastStep = 0;
  let raf = 0;
  let inView = false;
  let camera = {x:0,y:0,scale:1};
  let pointer = null;
  let moved = false;
  let expanded = false;
  let lastFocusedNode = null;
  let detailOpen = true;
  let viewport = {width:1100,height:590};
  let followingScroll = true;
  let scrollEnabled = false;
  let scrollCursor = 1;
  let wheelFocused = false;
  let anchorY = 0;
  let scrollFrame = 0;
  let geometryFrame = 0;
  let lastScrollY = window.scrollY;
  const nodeElements = new Map();
  const edgeElements = new Map();
  const positions = new Map();
  const svg = (tag, attrs={}, parent) => {
    const el = document.createElementNS(NS,tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    if (parent) parent.appendChild(el);
    return el;
  };
  function placeNodes() {
    let leaf=0;
    function visit(n, depth) {
      const cs=children.get(n.id);
      let y;
      if (!cs.length) y=50+(leaf++)*29;
      else {const ys=cs.map(c=>visit(c,depth+1));y=ys.reduce((a,b)=>a+b,0)/ys.length;}
      positions.set(n.id,{x:40+depth*54,y,depth});
      return y;
    }
    visit(nodes[0],0);
  }
  function edgePath(a,b) {
    const dx=(b.x-a.x)*.58;
    return `M${a.x},${a.y} C${a.x+dx},${a.y} ${b.x-dx},${b.y} ${b.x},${b.y}`;
  }
  function drawGraph() {
    placeNodes();
    const edges=$('edge-layer'),layer=$('node-layer');
    for(const n of nodes) {
      const pos=positions.get(n.id);
      if(n.parent) {
        const path=svg('path',{d:edgePath(positions.get(n.parent),pos),class:'edge ghost','data-edge':n.id,pathLength:'1000'},edges);
        edgeElements.set(n.id,path);
      }
      const g=svg('g',{class:'node ghost','data-node':n.id,role:'button',tabindex:n.id===selected?'0':'-1','aria-label':`${n.label}，${n.title}，${n.score===null?'无单轮评分':fmt(n.score)+'%'}，${outcomeNames[n.outcome]}`,'aria-pressed':'false','aria-controls':'policy-inspector','aria-expanded':'false'},layer);
      svg('circle',{cx:pos.x,cy:pos.y,r:16,class:'hit-area'},g);
      svg('circle',{cx:pos.x,cy:pos.y,r:13,class:'node-halo'},g);
      const core=svg('circle',{cx:pos.x,cy:pos.y,r:n.id==='011'?7:5.4,class:'node-core',fill:n.graphStatus==='PLANNED'||n.graphStatus==='INVALID'?'#ffffff':colors[n.outcome]},g);
      if(n.graphStatus==='PLANNED'||n.graphStatus==='INVALID'){core.setAttribute('stroke',colors[n.outcome]);core.style.stroke=colors[n.outcome];core.style.strokeWidth='1.5';core.setAttribute('stroke-dasharray',n.graphStatus==='INVALID'?'2 2':'0');}
      const sideLabel=byId.get(n.parent)&&children.get(n.parent).length>1&&!children.get(n.id).length;
      const label=svg('text',{x:pos.x+(sideLabel?13:0),y:pos.y+(sideLabel?4:23),'text-anchor':sideLabel?'start':'middle',class:'node-tag'},g);label.textContent=n.id==='baseline'?'BASE':n.id;
      const title=svg('title',{},g);title.textContent=`${n.label} · ${n.title}${n.score!==null?' · '+fmt(n.score)+'%':''}`;
      g.addEventListener('click',()=>{if(!moved)selectNode(n.id);});
      g.addEventListener('keydown',ev=>{
        if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();selectNode(n.id);}
      });
      g.addEventListener('pointerenter',ev=>showTooltip(n,ev));
      g.addEventListener('pointermove',ev=>moveTooltip(ev));
      g.addEventListener('pointerleave',hideTooltip);
      g.addEventListener('focus',()=>{lastFocusedNode=n.id;});
      g.addEventListener('blur',hideTooltip);
      nodeElements.set(n.id,g);
    }
    configureViewport();
  }
  function configureViewport(){
    const rect=$('graph').getBoundingClientRect();
    viewport={width:rect.width||920,height:rect.height||440};
    $('graph').setAttribute('viewBox',`0 0 ${viewport.width} ${viewport.height}`);
    if(followingScroll&&scrollEnabled)updateScrollCamera();else resetCamera();
  }
  function ancestors(id){const set=new Set();for(let n=byId.get(id);n;n=byId.get(n.parent))set.add(n.id);return set;}
  function matchesSearch(n){return !search||[n.id,n.label,n.title,n.summary,n.change,n.result].join(' ').toLowerCase().includes(search);}
  function renderGraph(){
    const lineage=ancestors(selected);
    nodes.forEach(n=>{
      const g=nodeElements.get(n.id),visible=n.sequence<progress;
      g.classList.toggle('ghost',!visible);
      g.classList.toggle('is-selected',detailOpen&&n.id===selected);
      g.classList.toggle('is-best',n.id==='011');
      g.classList.toggle('is-current',followingScroll&&n.sequence===progress-1);
      g.classList.toggle('is-dim',(bestOnly&&!bestPath.has(n.id))||!matchesSearch(n));
      g.setAttribute('aria-pressed',String(detailOpen&&n.id===selected));
      g.setAttribute('aria-expanded',String(detailOpen&&n.id===selected));
      g.setAttribute('tabindex',n.id===selected?'0':'-1');
      const arrival=followingScroll&&scrollEnabled?Math.max(0,Math.min(1,scrollCursor-n.sequence)):1;
      g.style.opacity=arrival>0&&arrival<1?String(.15+.85*arrival):'';
      const edge=edgeElements.get(n.id);
      if(edge){
        edge.classList.toggle('ghost',!visible);
        edge.classList.toggle('best-edge',bestPath.has(n.id)&&n.outcome==='improved');
        edge.classList.toggle('active-edge',lineage.has(n.id)&&visible);
        edge.classList.toggle('advancing',playing&&n.sequence===progress-1);
        edge.style.opacity=(bestOnly&&!bestPath.has(n.id))||!matchesSearch(n)?'.05':'';
        edge.style.strokeDasharray=arrival>0&&arrival<1?'1000':'';
        edge.style.strokeDashoffset=arrival>0&&arrival<1?String((1-arrival)*1000):'';
      }
    });
    $('graph').classList.toggle('paused-animation',!playing);
    $('graph-empty').hidden=!search||nodes.some(matchesSearch);
  }
  function renderDetail(){
    const n=byId.get(selected),p=byId.get(n.parent),cs=children.get(n.id);
    $('inspector').classList.toggle('align-left',positions.get(selected).x*camera.scale+camera.x>viewport.width*.65);
    const aggregate=n.id==='020';
    const score=aggregate?64.67:n.score;
    let delta='',deltaClass='',deltaLabel='';
    if(score!==null&&!aggregate&&n.id!=='baseline'){
      const reference=p?.score??experiment.baseline;
      const amount=n.parentDelta??(score-reference);
      delta=(amount>=0?'+':'')+amount.toFixed(2)+' pp';
      deltaClass=amount>0?'positive':amount<0?'negative':'';
      deltaLabel=p?.score!==null&&p?.score!==undefined?'较父节点':'较初始基线';
    }else if(n.id==='baseline'){delta='56.67%';deltaLabel='初始基线';}else if(aggregate){delta='n = 21';deltaLabel='合并评测';}
    const discrepancy=(n.graphStatus==='PLANNED'&&n.execution==='已完成')||n.id==='005';
    $('node-detail').innerHTML=`
      <div class="detail-kicker"><span class="detail-id">${e(n.label)}</span><span class="status-pill ${n.outcome}">${e(outcomeNames[n.outcome])}</span></div>
      <h3>${e(n.title)}</h3><p class="detail-summary">${e(n.summary)}</p>
      <div class="metric-row"><div><div class="metric-value ${score===null?'no-metric':''}">${score===null?'暂无评分':fmt(score)+'<small>%</small>'}</div><div class="metric-label">${aggregate?'POOLED-21 合并中心':'AA-LCR ACCURACY'}</div></div><div class="metric-delta ${deltaClass}">${e(delta)}<small>${e(deltaLabel)}</small></div></div>
      <div class="detail-section result"><h4>观察结果</h4><p>${e(n.result)}</p></div>
      <details class="detail-more"><summary>策略与原始记录</summary>
      <div class="detail-section"><h4>策略改动</h4><p>${e(n.change)}</p></div>
      <div class="detail-section lineage-section"><h4>决策血缘</h4><div class="lineage">${p?`<span class="relation-label">父</span><button data-select="${e(p.id)}">${e(p.label)}</button>`:'<span class="relation-label">实验起点</span>'}${cs.length?`<span class="relation-label">子</span>${cs.map(c=>`<button data-select="${e(c.id)}">${e(c.label)}</button>`).join('')}`:''}</div></div>
      <div class="node-meta">${discrepancy?'<p class="status-discrepancy">源平台的图谱标记与迭代执行状态尚未同步，以下分别保留。</p>':''}<p>${e(kindNames[n.kind])} · 图谱 ${e(graphStates[n.graphStatus])} · 执行 ${e(n.execution)}</p><p>创建于 ${e(n.created)}</p></div>
      <details class="original-details"><summary>平台策略原文</summary>${n.originalHypothesis?`<p>${e(n.originalHypothesis)}</p>`:''}<p>${e(n.originalChange)}</p>${n.variable?`<code>改动变量：${e(n.variable)}</code>`:''}<p><code>${e(n.fullId)}</code></p></details></details>`;
    $('node-detail').querySelectorAll('[data-select]').forEach(b=>b.addEventListener('click',()=>selectNode(b.dataset.select)));
  }
  function renderPlayback(){
    const n=nodes[progress-1];
    $('timeline').value=progress;
    $('timeline').style.setProperty('--fill',((progress-1)/(nodes.length-1)*100)+'%');
    $('timeline').setAttribute('aria-valuetext',`${progress}/30，${n.label}，${n.title}`);
    $('progress-label').textContent=(n.id==='baseline'?'BASELINE':n.label.toUpperCase())+' · '+n.title;
    $('progress-count').innerHTML=String(progress).padStart(2,'0')+' <i>/ 30</i>';
    $('play').setAttribute('aria-label',playing?'暂停演化回放':progress===nodes.length?'重新播放演化':'播放演化');
    $('play').classList.toggle('playing',playing);
    $('play-symbol').innerHTML=playing?'<path d="M7 5v10M13 5v10"/>':'<path d="M7 4.5 15 10 7 15.5Z" fill="currentColor" stroke="none"/>';
    $('replay-state').textContent=scrollEnabled?(followingScroll?'随滚动演化':'恢复跟随'):'AA-LCR';
    $('replay-state').setAttribute('aria-pressed',String(followingScroll&&scrollEnabled));
    $('replay-state').disabled=!scrollEnabled||expanded;
    $('replay-state').classList.toggle('paused',!playing);
  }
  function render(){renderGraph();renderDetail();renderPlayback();}
  function setPlaying(value){
    if(value)followingScroll=false;
    playing=value;lastStep=0;
    if(raf){cancelAnimationFrame(raf);raf=0;}
    renderGraph();renderPlayback();
    if(playing && inView && !document.hidden)raf=requestAnimationFrame(tick);
  }
  function tick(time){
    if(!playing || !inView || document.hidden){raf=0;lastStep=0;return;}
    if(!lastStep)lastStep=time;
    if(time-lastStep>=1050/speed){
      lastStep=time;
      progress=Math.min(nodes.length,progress+1);selected=nodes[progress-1].id;
      render();
      nodeElements.get(selected).classList.add('revealed');
      edgeElements.get(selected)?.classList.add('emerging');
      if(progress===nodes.length){setPlaying(false);return;}
    }
    raf=requestAnimationFrame(tick);
  }
  function selectNode(id,{scroll=false}={}){
    if(!byId.has(id))return;
    followingScroll=false;setPlaying(false);selected=id;progress=Math.max(progress,byId.get(id).sequence+1);
    detailOpen=true;$('inspector').hidden=false;
    render();$('node-detail').scrollTop=0;hideTooltip();closeSearch();
    if(camera.scale>fittedScale()*1.1)focusCamera(id);
    const url=new URL(location.href);url.searchParams.set('policy-node',id);history.replaceState(null,'',url);
    if(scroll)root.scrollIntoView({behavior:reduceMotion.matches?'instant':'smooth',block:'start'});
  }
  function resetReplay(){
    nodeElements.forEach(el=>el.classList.remove('revealed'));
    edgeElements.forEach(el=>el.classList.remove('emerging'));
    followingScroll=false;closeDetail(false);progress=1;selected='baseline';resetCamera();render();
  }
  function seek(value){followingScroll=false;progress=Math.min(nodes.length,Math.max(1,Number(value)));selected=nodes[progress-1].id;setPlaying(false);render();$('node-detail').scrollTop=0;}
  function closeDetail(restoreFocus=true){
    detailOpen=false;$('inspector').hidden=true;renderGraph();
    if(restoreFocus)nodeElements.get(selected)?.focus({preventScroll:true});
    const url=new URL(location.href);url.searchParams.delete('policy-node');history.replaceState(null,'',url);
  }
  function moveTooltip(ev){
    const tip=$('node-tooltip');if(tip.hidden)return;
    const r=$('stage').getBoundingClientRect();
    tip.style.left=Math.max(8,Math.min(r.width-223,ev.clientX-r.left+15))+'px';
    tip.style.top=Math.max(8,Math.min(r.height-tip.offsetHeight-8,ev.clientY-r.top-75))+'px';
  }
  function showTooltip(n,ev){
    if(pointer)return;
    $('node-tooltip').innerHTML=`<b>${e(n.label)}</b><strong>${e(n.title)}</strong><span>${n.score===null?'无单轮评分':fmt(n.score)+'%'} · ${e(outcomeNames[n.outcome])}</span>`;
    $('node-tooltip').hidden=false;moveTooltip(ev);
  }
  function hideTooltip(){$('node-tooltip').hidden=true;}
  function updateCamera(){$('camera').setAttribute('transform',`translate(${camera.x} ${camera.y}) scale(${camera.scale})`);}
  function graphBounds(){
    const ps=[...positions.values()];
    return {left:Math.min(...ps.map(p=>p.x))-22,right:Math.max(...ps.map(p=>p.x))+37,top:Math.min(...ps.map(p=>p.y))-24,bottom:Math.max(...ps.map(p=>p.y))+34};
  }
  function fittedScale(){const b=graphBounds();return Math.min((viewport.width-40)/(b.right-b.left),(viewport.height-32)/(b.bottom-b.top));}
  function resetCamera(){
    const b=graphBounds(),scale=fittedScale();
    camera={x:(viewport.width-(b.right+b.left)*scale)/2,y:(viewport.height-(b.bottom+b.top)*scale)/2,scale};updateCamera();
  }
  function focusCamera(id){
    const p=positions.get(id);
    camera.x=viewport.width*.5-p.x*camera.scale;
    camera.y=viewport.height*.5-p.y*camera.scale;
    updateCamera();
  }
  function zoom(multiplier){
    followingScroll=false;renderPlayback();
    const p=positions.get(selected),old=camera.scale;
    camera.scale=Math.min(3.8,Math.max(fittedScale()*.65,camera.scale*multiplier));
    camera.x-=(p.x)*(camera.scale-old);camera.y-=(p.y)*(camera.scale-old);updateCamera();hideTooltip();
  }
  function graphPoint(ev){
    const pt=$('graph').createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;
    return pt.matrixTransform($('graph').getScreenCTM().inverse());
  }
  function openSearch(){
    const query=$('search').value.trim().toLowerCase();search=query;
    $('search-clear').hidden=!query;
    const matches=nodes.filter(matchesSearch);
    $('search-results').innerHTML=matches.length?matches.map(n=>`<button data-result="${e(n.id)}"><code>${e(n.label)}</code><span>${e(n.title)}</span></button>`).join(''):'<div class="search-no-result">没有匹配的策略，试试“数值”或“011”。</div>';
    $('search-results').hidden=!query;
    $('search').setAttribute('aria-expanded',String(!!query));
    $('search-results').querySelectorAll('[data-result]').forEach(b=>b.addEventListener('click',()=>selectNode(b.dataset.result,{scroll:false})));
    renderGraph();
  }
  function closeSearch(){$('search-results').hidden=true;$('search').setAttribute('aria-expanded','false');}
  function updateScrollCamera(){
    const t=(scrollCursor-1)/(nodes.length-1),b=graphBounds(),base=positions.get('baseline');
    const scale=fittedScale()*(1+.25*(1-t));
    const endX=(viewport.width-(b.right+b.left)*scale)/2;
    const endY=(viewport.height-(b.bottom+b.top)*scale)/2;
    camera={scale,x:(viewport.width*.08-base.x*scale)*(1-t)+endX*t,y:(viewport.height*.42-base.y*scale)*(1-t)+endY*t};
    updateCamera();
  }
  function syncScroll(){
    if(!scrollEnabled||!followingScroll||expanded)return;
    scrollCursor=Math.max(1,Math.min(nodes.length,scrollCursor));
    progress=Math.min(nodes.length,Math.ceil(scrollCursor));
    const current=nodes[progress-1].id,selectionChanged=selected!==current;
    selected=current;
    updateScrollCamera();renderGraph();if(selectionChanged)renderDetail();renderPlayback();hideTooltip();
  }
  function focusGeometry(){
    const rect=root.getBoundingClientRect();
    const headerHeight=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'))||84;
    const top=headerHeight+12;
    return {distance:rect.top-top,anchor:window.scrollY+rect.top-top,
      ready:Math.abs(rect.top-top)<Math.min(140,(window.innerHeight-headerHeight)*.18),
      fits:root.clientWidth>600&&rect.height<=window.innerHeight-headerHeight-20};
  }
  function releaseScrollFocus(){wheelFocused=false;root.dataset.scrollFocused='false';}
  function syncPageScroll(){
    scrollFrame=0;
    if(!scrollEnabled||expanded||!followingScroll)return;
    const geometry=focusGeometry();
    if(wheelFocused){
      if(!geometry.fits){releaseScrollFocus();return;}
      anchorY=geometry.anchor;
      if(Math.abs(window.scrollY-anchorY)>1)window.scrollTo({top:anchorY,behavior:'instant'});
      return;
    }
    const rect=root.getBoundingClientRect();
    if(root.clientWidth<=600){
      const range=window.innerHeight*.8+rect.height;
      scrollCursor=1+Math.max(0,Math.min(1,(window.innerHeight*.8-rect.top)/range))*(nodes.length-1);
    }else if(rect.bottom<=84)scrollCursor=nodes.length;
    else if(rect.top>=window.innerHeight)scrollCursor=1;
    syncScroll();
  }
  function configureScroll(){
    geometryFrame=0;
    if(expanded)return;
    scrollEnabled=!reduceMotion.matches&&window.innerHeight>=520;
    if(scrollEnabled){
      const headerHeight=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'))||84;
      const chrome=root.offsetHeight-$('stage').offsetHeight;
      const preferred=root.clientWidth<600?260:430;
      root.style.setProperty('--policy-stage-height',Math.min(preferred,Math.max(180,window.innerHeight-headerHeight-28-chrome))+'px');
    }else{
      releaseScrollFocus();root.style.removeProperty('--policy-stage-height');
      progress=nodes.length;
    }
    if(!focusGeometry().fits)releaseScrollFocus();
    configureViewport();
    if(scrollEnabled&&followingScroll)syncScroll();else render();
  }
  function scheduleGeometry(){if(!geometryFrame)geometryFrame=requestAnimationFrame(configureScroll);}
  function resumeScroll(){
    if(!followingScroll){scrollCursor=progress;followingScroll=true;}
    if(playing)setPlaying(false);
  }
  $('replay-state').addEventListener('click',()=>{resumeScroll();syncScroll();});
  window.addEventListener('wheel',ev=>{
    if(ev.ctrlKey||ev.metaKey||!ev.deltaY||Math.abs(ev.deltaY)<=Math.abs(ev.deltaX))return;
    if(!scrollEnabled||expanded||document.body.matches('.toc-open,.dialog-open')){releaseScrollFocus();return;}
    if(ev.target.closest?.('.inspector,.search-results,input,textarea,select,[contenteditable="true"]')){releaseScrollFocus();return;}
    const delta=ev.deltaY*(ev.deltaMode===1?16:ev.deltaMode===2?window.innerHeight:1);
    const direction=Math.sign(delta),geometry=focusGeometry();
    if(!geometry.fits){releaseScrollFocus();return;}
    const crossing=direction>0?geometry.distance>0&&delta>=geometry.distance-8:geometry.distance<0&&delta<=geometry.distance+8;
    if(!wheelFocused&&!geometry.ready&&!crossing)return;
    resumeScroll();
    if((direction>0&&scrollCursor>=nodes.length)||(direction<0&&scrollCursor<=1)){
      releaseScrollFocus();return;
    }
    if(ev.cancelable)ev.preventDefault();
    ev.stopPropagation();
    wheelFocused=true;root.dataset.scrollFocused='true';
    anchorY=geometry.anchor;
    if(Math.abs(window.scrollY-anchorY)>1)window.scrollTo({top:anchorY,behavior:'instant'});
    const travel=Math.max(1000,Math.min(1600,window.innerHeight*1.5));
    scrollCursor=Math.max(1,Math.min(nodes.length,scrollCursor+delta/travel*(nodes.length-1)));
    if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;syncScroll();});
  },{capture:true,passive:false});
  // Explicit navigation can leave the wheel presentation at any point.
  window.addEventListener('keydown',ev=>{
    if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Escape'].includes(ev.key))releaseScrollFocus();
  },{capture:true});
  window.addEventListener('pointerdown',ev=>{
    if(ev.clientX>=document.documentElement.clientWidth||ev.target.closest?.('a[href]'))releaseScrollFocus();
  },{capture:true});
  window.addEventListener('hashchange',releaseScrollFocus);
  window.addEventListener('blur',releaseScrollFocus);
  $('play').addEventListener('click',()=>{
    if(!playing&&progress===nodes.length)resetReplay();
    setPlaying(!playing);
  });
  $('restart').addEventListener('click',()=>{resetReplay();setPlaying(true);});
  $('timeline').addEventListener('input',ev=>seek(ev.target.value));
  $('speed').addEventListener('click',()=>{
    const speeds=[.5,1,2,4];speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];$('speed').textContent=speed+'×';$('speed').setAttribute('aria-label',`播放速度 ${speed} 倍`);
  });
  $('view-all').addEventListener('click',()=>setView(false));
  $('view-best').addEventListener('click',()=>setView(true));
  function setView(best){bestOnly=best;$('view-all').classList.toggle('active',!best);$('view-best').classList.toggle('active',best);$('view-all').setAttribute('aria-pressed',String(!best));$('view-best').setAttribute('aria-pressed',String(best));renderGraph();}
  $('zoom-in').addEventListener('click',()=>zoom(1.25));
  $('zoom-out').addEventListener('click',()=>zoom(.8));
  $('zoom-reset').addEventListener('click',()=>{followingScroll=false;resetCamera();renderPlayback();});
  $('search').addEventListener('input',openSearch);
  $('search').addEventListener('focus',()=>{if($('search').value.trim())openSearch();});
  $('search').addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){closeSearch();$('search').blur();}
    if(ev.key==='ArrowDown'){ev.preventDefault();$('search-results').querySelector('button')?.focus();}
    if(ev.key==='Enter'){const match=nodes.find(matchesSearch);if(search&&match)selectNode(match.id);}
  });
  $('search-results').addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){$('search').focus();closeSearch();}
    if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){
      ev.preventDefault();const bs=[...$('search-results').querySelectorAll('button')],i=bs.indexOf(document.activeElement);bs[(i+(ev.key==='ArrowDown'?1:-1)+bs.length)%bs.length]?.focus();
    }
  });
  $('search-clear').addEventListener('click',()=>{$('search').value='';search='';openSearch();$('search').focus();});
  document.addEventListener('pointerdown',ev=>{if(!ev.target.closest('.search-wrap'))closeSearch();});
  $('detail-close').addEventListener('click',()=>closeDetail());
  $('expand').addEventListener('click',()=>{
    expanded=!expanded;document.body.classList.toggle('policy-expanded',expanded);$('expand').setAttribute('aria-label',expanded?'退出全屏观测台':'全屏观测台');
    if(expanded){releaseScrollFocus();followingScroll=false;setPlaying(false);progress=nodes.length;render();}else scheduleGeometry();
  });
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){closeSearch();hideTooltip();if(detailOpen)closeDetail();else if(expanded){expanded=false;document.body.classList.remove('policy-expanded');$('expand').setAttribute('aria-label','全屏观测台');$('expand').focus();scheduleGeometry();}}
  });
  $('graph').addEventListener('keydown',ev=>{
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key)){
      ev.preventDefault();const n=byId.get(lastFocusedNode??selected);let id;
      if(ev.key==='ArrowLeft')id=n.parent;
      if(ev.key==='ArrowRight')id=children.get(n.id)[0]?.id;
      if(ev.key==='ArrowUp'||ev.key==='ArrowDown'){const step=ev.key==='ArrowUp'?-1:1;id=nodes[(n.sequence+step+nodes.length)%nodes.length].id;}
      if(id){selectNode(id);nodeElements.get(id).focus();}
    }
    if(ev.key==='+'||ev.key==='='){ev.preventDefault();zoom(1.25);}
    if(ev.key==='-'){ev.preventDefault();zoom(.8);}
    if(ev.key==='0'){ev.preventDefault();followingScroll=false;resetCamera();renderPlayback();}
  });
  $('graph').addEventListener('pointerdown',ev=>{
    moved=false;if(ev.button!==0||ev.pointerType==='touch')return;const point=graphPoint(ev);pointer={id:ev.pointerId,x:point.x,y:point.y,startX:point.x,startY:point.y,cameraX:camera.x,cameraY:camera.y};
  });
  $('graph').addEventListener('pointermove',ev=>{
    if(!pointer||pointer.id!==ev.pointerId)return;const p=graphPoint(ev);
    if(Math.abs(p.x-pointer.startX)+Math.abs(p.y-pointer.startY)>5){followingScroll=false;renderPlayback();moved=true;hideTooltip();$('graph').classList.add('dragging');camera.x=pointer.cameraX+p.x-pointer.x;camera.y=pointer.cameraY+p.y-pointer.y;updateCamera();}
  });
  window.addEventListener('pointerup',()=>{pointer=null;$('graph').classList.remove('dragging');});
  $('graph').addEventListener('pointercancel',()=>{pointer=null;moved=false;$('graph').classList.remove('dragging');});
  $('graph').addEventListener('wheel',ev=>{
    if(!ev.ctrlKey&&!ev.metaKey)return;
    followingScroll=false;renderPlayback();
    ev.preventDefault();const p=graphPoint(ev),factor=ev.deltaY<0?1.09:.92,old=camera.scale;camera.scale=Math.max(fittedScale()*.65,Math.min(3.8,old*factor));camera.x=p.x-(p.x-camera.x)*(camera.scale/old);camera.y=p.y-(p.y-camera.y)*(camera.scale/old);updateCamera();hideTooltip();
  },{passive:false});
  window.addEventListener('scroll',()=>{
    const y=window.scrollY;
    if(Math.abs(y-lastScrollY)<1)return;
    lastScrollY=y;
    if(!scrollEnabled||expanded)return;
    if(!scrollFrame)scrollFrame=requestAnimationFrame(syncPageScroll);
  },{passive:true});
  window.addEventListener('resize',scheduleGeometry,{passive:true});
  window.addEventListener('load',scheduleGeometry,{once:true});
  if(document.fonts)document.fonts.ready.then(scheduleGeometry);
  new ResizeObserver(scheduleGeometry).observe(root.closest('.page-content')||document.body);
  document.addEventListener('visibilitychange',()=>{lastStep=0;if(!document.hidden && playing && inView && !raf)raf=requestAnimationFrame(tick);});
  let previousSize = '';
  new ResizeObserver(()=>{const size=$('graph').clientWidth+':'+$('graph').clientHeight;if(size!==previousSize){previousSize=size;configureViewport();}}).observe($('graph'));
  reduceMotion.addEventListener('change',()=>{followingScroll=true;setPlaying(false);configureScroll();});
  drawGraph();
  const initial=new URL(location.href).searchParams.get('policy-node');
  if(initial&&byId.has(initial)){scrollCursor=nodes.length;followingScroll=false;selected=initial;}
  else if(reduceMotion.matches){progress=30;selected='011';}
  $('inspector').hidden=false;
  render();
  configureScroll();
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;lastStep=0;if(inView && playing && !raf && !document.hidden)raf=requestAnimationFrame(tick);else if(!inView && raf){cancelAnimationFrame(raf);raf=0;}},{threshold:.15}).observe(root);
})();
