// Page-level wheel presentation. The tree and score chart share one controller.
export function attachStrategyScroll({host,root,controller,win=window,doc=document,media=matchMedia('(prefers-reduced-motion: reduce)')}){
  let focused=false,cursor=null,lastIndex=null,lastDirection=0,frame=0,lastPaint=-Infinity,wheelIntent=null;
  const clock=()=>win.performance.now();
  const available=()=>!media.matches&&!controller.scrollState().expanded&&!doc.body.matches('.toc-open,.dialog-open')&&host.clientWidth>600;
  const topInset=()=> (parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--header-height'))||64)+12;
  function pointerInside(x,y){
    const rect=host.getBoundingClientRect();
    return x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom;
  }
  function focusGeometry(){
    const rect=host.getBoundingClientRect(),inset=topInset();
    const space=win.innerHeight-inset-16;
    const top=inset+Math.max(0,(space-rect.height)/2);
    return {distance:rect.top-top,fits:rect.height<=space};
  }
  function center(){
    if(controller.scrollState().expanded||media.matches||host.clientWidth<=600)return false;
    const geometry=focusGeometry();if(!geometry.fits)return false;
    if(Math.abs(geometry.distance)>1)win.scrollTo({top:win.scrollY+geometry.distance,behavior:'instant'});
    return true;
  }
  const release=()=>{focused=false;cursor=null;wheelIntent=null;host.dataset.scrollFocused='false';if(frame)win.cancelAnimationFrame(frame);frame=0;};
  function refresh(){
    const stage=root.getElementById('stage');
    if(controller.scrollState().expanded||media.matches||host.clientWidth<=600){host.style.removeProperty('--policy-stage-height');release();return;}
    const chrome=host.offsetHeight-stage.offsetHeight;
    const available=Math.floor(win.innerHeight-topInset()-16-chrome);
    if(available>=240)host.style.setProperty('--policy-stage-height',Math.min(420,available)+'px');
    else host.style.removeProperty('--policy-stage-height');
    if(focused)center();
  }
  function paint(now){
    frame=0;
    if(!focused)return;
    const state=controller.scrollState(),target=Math.max(0,Math.min(state.length-1,Math.round(cursor)));
    const index=lastIndex+Math.sign(target-lastIndex);
    // Reveal queued detents individually instead of jumping to the final target.
    if(index!==lastIndex&&now-lastPaint<80){frame=win.requestAnimationFrame(paint);return;}
    if(index!==lastIndex||!state.following||state.overview)controller.followScroll(index);
    if(index!==lastIndex)lastPaint=now;
    lastIndex=index;
    if(index!==target)frame=win.requestAnimationFrame(paint);
  }
  function advance(direction,amount){
    const state=controller.scrollState();
    if(cursor===null||(!frame&&(!state.following||state.index!==lastIndex))){
      cursor=state.overview&&!state.detailOpen?(direction>0?0:state.length-1):state.index;
      lastIndex=Math.round(cursor);lastPaint=-Infinity;
    }
    // Drop sub-node momentum when a reader reverses direction.
    if(lastDirection&&lastDirection!==direction){cursor=state.index;lastIndex=state.index;lastPaint=-Infinity;}
    lastDirection=direction;
    if((direction>0&&lastIndex>=state.length-1)||(direction<0&&lastIndex<=0)){release();return false;}
    focused=true;host.dataset.scrollFocused='true';
    center();
    cursor=Math.max(0,Math.min(state.length-1,lastIndex+6,Math.max(lastIndex-6,cursor+amount)));
    if(!frame)frame=win.requestAnimationFrame(paint);
    return true;
  }
  function wheel(event){
    const path=event.composedPath();
    // Only the module owns wheel input; the surrounding article stays native.
    if(!path.includes(host)){release();return;}
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||!event.deltaY||Math.abs(event.deltaX)>=Math.abs(event.deltaY)){wheelIntent=null;return;}
    if(!available()){release();return;}
    const editing=path.some(el=>el?.matches?.('.search-results,.phase-picker,input,textarea,select,[contenteditable="true"]'));
    const reading=path.some(el=>el?.matches?.('.node-detail')&&el.scrollHeight>el.clientHeight+1&&(event.deltaY>0?el.scrollTop+el.clientHeight<el.scrollHeight-1:el.scrollTop>1));
    if(editing||reading){release();return;}
    const {distance,fits}=focusGeometry();
    if(!fits){release();return;}
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?win.innerHeight:1),direction=Math.sign(delta);
    // Browser acceleration and inertial scroll can cross the center after this
    // wheel event. Remember the approach for the actual scroll handler too.
    wheelIntent={direction,distance,at:clock(),x:event.clientX,y:event.clientY};
    const ready=Math.abs(distance)<=32;
    const crossing=direction>0?distance>0&&delta>=distance-8:distance<0&&delta<=distance+8;
    if(!focused&&!ready&&!crossing)return;
    const state=controller.scrollState();
    const travel=Math.max(1800,Math.min(2600,win.innerHeight*2.4));
    // Large pixel deltas and line/page wheel events represent one detent here.
    // Fine trackpad deltas retain their original proportional accumulation.
    const amount=event.deltaMode?direction:Math.max(-1,Math.min(1,delta/travel*(state.length-1)));
    if(advance(direction,amount)&&event.cancelable){event.preventDefault();event.stopPropagation();}
  }
  function onScroll(){
    const g=focusGeometry();
    if(!available()||!g.fits){release();return;}
    const intent=wheelIntent;
    // An inertial scroll must not pull the article back after the pointer is
    // outside the module, even when the previous wheel began inside it.
    if(intent&&!pointerInside(intent.x,intent.y)){release();return;}
    const recent=intent&&clock()-intent.at<500;
    if(focused){
      // Non-cancelable events in a wheel sequence must not move the page past
      // the centered presentation. Explicit navigation clears the intent.
      if(recent)center();else if(Math.abs(g.distance)>140)release();
      return;
    }
    if(!recent)return;
    const crossed=intent.direction>0?intent.distance>32&&g.distance<=32:intent.distance<-32&&g.distance>=-32;
    if(crossed)advance(intent.direction,intent.direction);
  }
  win.addEventListener('wheel',wheel,{capture:true,passive:false});
  host.addEventListener('pointerleave',release);
  win.addEventListener('pointermove',event=>{
    if(!event.composedPath().includes(host)){release();return;}
    if(wheelIntent){wheelIntent.x=event.clientX;wheelIntent.y=event.clientY;}
  },{passive:true});
  // Explicit navigation always leaves the presentation without being pulled back.
  win.addEventListener('keydown',event=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Escape'].includes(event.key))release();},{capture:true});
  win.addEventListener('pointerdown',()=>{release();cursor=null;},{capture:true});
  win.addEventListener('scroll',onScroll,{passive:true});
  win.addEventListener('hashchange',release);win.addEventListener('blur',release);win.addEventListener('resize',refresh);
  media.addEventListener('change',refresh);
  const observer=new ResizeObserver(refresh);observer.observe(host);
  refresh();
  return {refresh,release,center};
}
