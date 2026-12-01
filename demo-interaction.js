import { advanceDemo } from './demo-interaction.mjs?v=shared-frame-1';

export function createDemoReader({ host, id, onOpen = () => {}, onClose = () => {} }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'demo-reader'; dialog.id = id;
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.innerHTML = `<header class="demo-reader-header"><div><span>演示已暂停 · 阅读材料</span><h3 id="${id}-title"></h3></div><button type="button" data-demo-close aria-label="关闭阅读，返回演示">关闭</button></header><div class="demo-reader-scroll" tabindex="0"></div>`;
  host.append(dialog);
  const content = dialog.querySelector('.demo-reader-scroll');
  const close = dialog.querySelector('[data-demo-close]');
  let opener;
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('demo-reader-open');
    onClose();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  return {
    dialog, content,
    show(title, value, trigger) {
      onOpen(); if (trigger) opener = trigger;
      dialog.querySelector('h3').textContent = title;
      if (typeof value === 'string') content.innerHTML = value;
      else content.replaceChildren(value);
      content.scrollTop = 0;
      if (!dialog.open) { document.body.classList.add('demo-reader-open'); dialog.showModal(); }
      close.focus({ preventScroll: true });
    },
    close() { if (dialog.open) dialog.close(); }
  };
}

export function mountDemoTransport({ layout, toolbar, board, duration, getTime, seek, pause, labelAt }) {
  layout.classList.add('demo-interactive');
  const transport = document.createElement('div');
  transport.className = 'demo-transport';
  transport.innerHTML = '<output class="demo-position"></output><input type="range" min="0" max="1000" step="1" value="0" aria-label="演示进度，可拖动或用方向键调整"><span class="demo-percent">0%</span>';
  const controlbar=document.createElement('footer');
  controlbar.className='demo-controlbar';
  controlbar.setAttribute('aria-label','完整演示播放与进度');
  const controls=toolbar.querySelector('.reading-controls,.player-controls');
  if(controls)controlbar.append(controls);
  controlbar.append(transport);
  layout.append(controlbar);
  const range = transport.querySelector('input');
  const position = transport.querySelector('output');
  const percent = transport.querySelector('.demo-percent');
  const hint = document.createElement('div'); hint.className = 'demo-scroll-guide';
  hint.innerHTML = '<span class="demo-guide-wheel">在演示区内上下滚动，控制演示进度</span><span class="demo-guide-touch">点击播放完整演示，或拖动下方进度条</span>';
  layout.append(hint);
  let interacted = false;
  function dismiss() { interacted = true; layout.dataset.interacted = 'true'; }
  function update() {
    const ratio = getTime() / duration, label = labelAt(getTime());
    range.value = String(Math.round(ratio * 1000));
    range.style.setProperty('--demo-progress', `${ratio * 100}%`);
    range.setAttribute('aria-valuetext', `${label}，${Math.round(ratio * 100)}%`);
    position.textContent = label; percent.textContent = `${Math.round(ratio * 100)}%`;
    transport.title = `${label} · 拖动调整进度`;
    if (getTime() > 0 && !interacted) dismiss();
  }
  range.addEventListener('input', () => { pause(); dismiss(); seek(Number(range.value) / 1000 * duration); update(); });
  layout.addEventListener('click', event => { if (event.target.closest('button')) dismiss(); });
  layout.addEventListener('wheel', event => {
    if (event.defaultPrevented || document.querySelector('dialog[open]') || event.target.closest('input,select,textarea,[data-demo-native-scroll]')) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    // Hidden native timeline scroll containers can retain wheel input at their
    // edges. Explicitly hand outward gestures to the document at both endpoints.
    if (getTime() <= 0 && event.deltaY < 0 || getTime() >= duration && event.deltaY > 0) {
      event.preventDefault(); event.stopPropagation(); pause();
      window.scrollBy({top:event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1),behavior:'instant'});
      return;
    }
    const rect = layout.getBoundingClientRect();
    const visible = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 72);
    if (visible < Math.min(rect.height, innerHeight - 72) * .6) return;
    const next = advanceDemo({ time: getTime(), duration, deltaY: event.deltaY, deltaX: event.deltaX, deltaMode: event.deltaMode, viewport: innerHeight, ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey });
    if (!next.consumed) return;
    event.preventDefault(); event.stopPropagation();
    const room=innerHeight-96;
    if(rect.height<=room && (rect.top<84 || rect.bottom>innerHeight-12)) window.scrollBy({top:rect.top-(84+(room-rect.height)/2),behavior:'instant'});
    pause(); dismiss(); seek(next.time); update();
  }, { passive: false, capture: true });
  board.addEventListener('keydown', event => {
    if (event.target !== board || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
    const times = { ArrowDown: getTime() + duration / 80, ArrowUp: getTime() - duration / 80, PageDown: getTime() + duration / 12, PageUp: getTime() - duration / 12, Home: 0, End: duration };
    if (!(event.key in times)) return;
    event.preventDefault(); pause(); dismiss(); seek(Math.max(0, Math.min(duration, times[event.key]))); update();
  });
  update();
  return { update };
}
