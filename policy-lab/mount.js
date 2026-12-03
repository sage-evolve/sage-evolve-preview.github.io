import {localizeInteractiveRoot} from '../interactive-i18n.js?v=interactive-en-20261203';
import {mountStrategyLab} from './app.js?v=interactive-en-20261203';
import {attachStrategyScroll} from './page-scroll.mjs?v=demo-playbar-20261201';
const host=document.getElementById('policy-observatory');
if(host){
  const landingOnPolicy=location.hash==='#policy-exploration';
  let landingInterrupted=false;
  if(landingOnPolicy)for(const event of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(event,()=>{landingInterrupted=true;},{once:true,capture:true,passive:true});
  const shadow=host.attachShadow({mode:'open'});
  const templateUrl=new URL('./template.html?v=readable-node-caption-20261201',import.meta.url);
  const cssUrl=new URL('./styles.css?v=interactive-en-20261203',import.meta.url);
  const template=await fetch(templateUrl).then(response=>{if(!response.ok)throw new Error('Strategy template unavailable');return response.text();});
  const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href=cssUrl.href;
  const cssReady=new Promise((resolve,reject)=>{stylesheet.onload=resolve;stylesheet.onerror=reject;});
  shadow.innerHTML=template;shadow.prepend(stylesheet);
  await cssReady;
  if(document.fonts)await document.fonts.ready;
  const selectedId=()=>new URL(location.href).searchParams.get('policy-node');
  let pageScroll;
  const controller=mountStrategyLab(shadow,{
    initialNode:selectedId(),
    onNodeChange(id){const url=new URL(location.href);if(id)url.searchParams.set('policy-node',id);else url.searchParams.delete('policy-node');history.replaceState(history.state,'',url);},
    onExpandedChange(expanded){document.body.classList.toggle('strategy-lab-expanded',expanded);pageScroll?.refresh();}
  });
  localizeInteractiveRoot(shadow,()=>controller.refreshLabels());
  pageScroll=attachStrategyScroll({host,root:shadow,controller});
  host.dataset.ready='true';host.removeAttribute('aria-busy');
  // Restore explicit section links after the cover and asynchronous figures settle.
  const restoreLanding=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(landingOnPolicy&&!landingInterrupted&&location.hash==='#policy-exploration'&&!pageScroll.center())document.getElementById('policy-exploration').scrollIntoView({block:'start',behavior:'instant'});
  }));
  if(document.readyState==='complete')restoreLanding();else window.addEventListener('load',restoreLanding,{once:true});
  const centerPolicyLink=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(location.hash==='#policy-exploration')pageScroll.center();}));
  window.addEventListener('hashchange',centerPolicyLink);
  // Prevent native smooth anchor scrolling from racing the centered landing.
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const link=event.target.closest?.('a[href]');if(!link)return;
    const url=new URL(link.href,location.href);
    if(url.origin===location.origin&&url.pathname===location.pathname&&url.hash==='#policy-exploration'&&pageScroll.center()){
      event.preventDefault();
      if(location.hash!==url.hash)history.pushState(history.state,'',url);
    }
  });
  window.addEventListener('popstate',()=>{const id=selectedId();if(id)controller.selectNode(id);});
  document.addEventListener('pointerdown',event=>{if(!event.composedPath().includes(host))controller.dismiss();});
  const stage=shadow.getElementById('stage');
  let visibilityFrame=0;
  const updatePreviewVisibility=()=>{
    visibilityFrame=0;
    const rect=stage.getBoundingClientRect();
    const visibleHeight=Math.max(0,Math.min(innerHeight,rect.bottom)-Math.max(0,rect.top));
    controller.setVisible(rect.height>0&&visibleHeight>=rect.height*.5&&rect.right>0&&rect.left<innerWidth);
  };
  const schedulePreviewVisibility=()=>{if(!visibilityFrame)visibilityFrame=requestAnimationFrame(updatePreviewVisibility);};
  new IntersectionObserver(schedulePreviewVisibility,{threshold:[0,.5]}).observe(stage);
  window.addEventListener('scroll',schedulePreviewVisibility,{passive:true});
  window.addEventListener('resize',schedulePreviewVisibility);
  schedulePreviewVisibility();
}
