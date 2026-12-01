import { materialDetails } from './reading-material-full.mjs?v=material-cards-1';

export function initMaterialLibrary(root,documents,onOpen) {
  const $=selector=>root.querySelector(selector);
  const grid=$('.reading-material-thumbnails'),dialog=$('.reading-material-dialog');
  const nav=$('.reading-material-nav'),content=$('.reading-material-content');
  const close=$('[data-material-close]'),previous=$('[data-material-previous]'),next=$('[data-material-next]');
  // Cached question pages can load the current script before their HTML refreshes.
  // Upgrade the older single-paragraph reader without requiring a page reload.
  let issuer=$('.reading-material-issuer'),body=$('[data-material-body]');
  if(!issuer){issuer=document.createElement('p');issuer.className='reading-material-issuer';issuer.hidden=true;$('.reading-material-subtitle').after(issuer);}
  if(body.tagName==='P'){const replacement=document.createElement('div');replacement.lang=body.lang;replacement.dataset.materialBody='';body.replaceWith(replacement);body=replacement;}
  const label=id=>`D${String(id).padStart(2,'0')}`;
  const wordCount=doc=>new Intl.NumberFormat('zh-CN').format(materialDetails[doc.id].wordCount)+' 词';
  const navButtons=[];
  let currentIndex=0,opener=null;
  const picker=document.createElement('select'); picker.className='demo-material-picker'; picker.setAttribute('aria-label','切换阅读材料');
  nav.hidden=true; $('.reading-material-dialog-header > span').after(picker);
  picker.addEventListener('change',()=>renderMaterial(Number(picker.value)));

  documents.forEach((doc,index)=>{
    const option=document.createElement('option'); option.value=index; option.textContent=`${label(doc.id)} · ${doc.shortTitle}`; picker.append(option);
    const button=document.createElement('button');button.type='button';button.className='reading-material-thumb';button.dataset.materialPreview=doc.id;
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
    button.setAttribute('aria-label',`阅读 ${label(doc.id)}，${doc.shortTitle}，完整材料，${wordCount(doc)}`);button.title=`${label(doc.id)} · ${doc.shortTitle} · ${wordCount(doc)}`;
    const cover=document.createElement('span');cover.className='reading-material-cover';cover.setAttribute('aria-hidden','true');
    const top=document.createElement('span');top.className='reading-material-card-top';
    const id=document.createElement('b');id.textContent=label(doc.id);
    const words=document.createElement('small');words.textContent=wordCount(doc);top.append(id,words);
    const caption=document.createElement('span');caption.className='reading-material-caption';caption.textContent=doc.shortTitle;
    const preview=document.createElement('span');preview.className='reading-material-card-preview';preview.lang='en';preview.textContent=materialDetails[doc.id].preview;
    cover.append(top,caption,preview);
    button.append(cover);button.addEventListener('click',()=>openMaterial(index,button));grid.append(button);

    const navButton=document.createElement('button');navButton.type='button';navButton.dataset.materialSwitch=doc.id;
    const navId=document.createElement('b');navId.textContent=label(doc.id);
    const navTitle=document.createElement('span');navTitle.textContent=doc.shortTitle;
    navButton.append(navId,navTitle);navButton.addEventListener('click',()=>renderMaterial(index));navButtons.push(navButton);nav.append(navButton);
  });

  // Touch and trackpad scrolling stay native. Mouse users can also drag the row.
  let drag=null,suppressClick=false;
  grid.addEventListener('pointerdown',event=>{
    suppressClick=false;
    if(event.pointerType==='mouse'&&event.button===0)drag={id:event.pointerId,x:event.clientX,left:grid.scrollLeft,moved:false};
  });
  grid.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    if(!(event.buttons&1)){drag=null;grid.classList.remove('is-dragging');return;}
    const distance=event.clientX-drag.x;
    if(!drag.moved&&Math.abs(distance)<6)return;
    if(!drag.moved){drag.moved=true;grid.classList.add('is-dragging');grid.setPointerCapture(event.pointerId);}
    grid.scrollLeft=drag.left-distance;event.preventDefault();
  });
  const endDrag=event=>{
    if(!drag||drag.id!==event.pointerId)return;
    suppressClick=drag.moved&&event.type==='pointerup';drag=null;
    grid.classList.remove('is-dragging');
    if(grid.hasPointerCapture(event.pointerId))grid.releasePointerCapture(event.pointerId);
  };
  grid.addEventListener('pointerup',endDrag);grid.addEventListener('pointercancel',endDrag);
  grid.addEventListener('lostpointercapture',()=>{drag=null;grid.classList.remove('is-dragging');});
  grid.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopPropagation();suppressClick=false;}},true);

  function renderMaterial(index) {
    currentIndex=index;picker.value=index;const doc=documents[index],detail=materialDetails[doc.id];
    $('#reading-material-title').textContent=doc.title;
    $('.reading-material-subtitle').textContent=doc.shortTitle;
    $('.reading-material-meta').textContent=`${label(doc.id)} · ${wordCount(doc)}`;
    issuer.hidden=!detail?.issuer;
    issuer.textContent=detail?.issuer||'';
    $('[data-material-format]').textContent='完整材料';
    // HTML is generated and sanitized from the complete supplied Markdown at
    // preparation time. No source instructions are executed by the reader.
    body.innerHTML=detail.html;
    const topics=$('.reading-material-topics');topics.hidden=true;
    navButtons.forEach((button,i)=>{if(i===index)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');});
    previous.disabled=index===0;next.disabled=index===documents.length-1;
    $('[data-material-position]').textContent=`${index+1} / ${documents.length}`;
    content.scrollTop=0;
    const active=navButtons[index],top=active.offsetTop;
    if(top<nav.scrollTop)nav.scrollTop=top;
    else if(top+active.offsetHeight>nav.scrollTop+nav.clientHeight)nav.scrollTop=top+active.offsetHeight-nav.clientHeight;
  }
  function openMaterial(index,button) {
    onOpen();opener=button;renderMaterial(index);
    document.body.classList.add('reading-material-open');dialog.showModal();
    // Position the rail only after the native modal becomes measurable.
    renderMaterial(index);close.focus({preventScroll:true});
  }
  close.addEventListener('click',()=>dialog.close());
  previous.addEventListener('click',()=>{if(currentIndex>0)renderMaterial(currentIndex-1);});
  next.addEventListener('click',()=>{if(currentIndex<documents.length-1)renderMaterial(currentIndex+1);});
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const stops=[...dialog.querySelectorAll('button:not(:disabled),select,[tabindex="0"]')].filter(node=>node.getClientRects().length);
    const first=stops[0],last=stops.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();});
  dialog.addEventListener('close',()=>{document.body.classList.remove('reading-material-open');opener?.focus({preventScroll:true});});
  return { open(id,trigger) { const index=documents.findIndex(doc=>doc.id===Number(id)); if(index>=0)openMaterial(index,trigger); } };
}
