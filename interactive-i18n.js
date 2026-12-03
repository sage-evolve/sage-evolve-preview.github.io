import { t, onLanguageChange } from './i18n.js?v=bilingual-20261203';
import translations from './interactive-translations.mjs?v=interactive-en-20261203';

const hasChinese = value => /\p{Script=Han}/u.test(value);
const punctuation = value => value.replace(/。/g, '. ').replace(/[，、]/g, ', ').replace(/；/g, '; ').replace(/：/g, ': ').replace(/（/g, '(').replace(/）/g, ')');
const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const originals = new WeakMap();
const roots = new WeakMap();
const attributes = ['aria-label', 'aria-valuetext', 'aria-description', 'title', 'alt', 'placeholder'];
// Page headings already belong to the static translator. Full source documents
// retain their original language; the surrounding reader controls are localized.
const excluded = 'script, style, noscript, [data-original-source], .math-case-heading, .math-case-background, .reading-case-heading, .reading-case-intro';
const phrases = Object.entries(translations).filter(([key]) => !/\{\d+\}/.test(key)).sort((a, b) => b[0].length - a[0].length);
const templates = Object.entries(translations).filter(([key]) => /\{\d+\}/.test(key)).map(([key, en]) => {
  const indices = [];
  let pattern = '', offset = 0;
  for (const match of key.matchAll(/\{(\d+)\}/g)) {
    pattern += escapePattern(key.slice(offset, match.index)) + '(.*?)';
    indices.push(match[1]);
    offset = match.index + match[0].length;
  }
  pattern += escapePattern(key.slice(offset));
  return { pattern: new RegExp('^' + pattern + '$', 's'), indices, en, specificity: key.replace(/\{\d+\}/g, '').length };
}).sort((a, b) => b.specificity - a.specificity);

export function englishText(value, depth = 0) {
  if (!hasChinese(value)) return punctuation(value);
  const text = value.trim();
  let translated = translations[text];
  if (translated === undefined && depth < 6) {
    for (const template of templates) {
      const match = text.match(template.pattern);
      if (!match) continue;
      const slots = Object.fromEntries(template.indices.map((id, index) => [id, englishText(match[index + 1], depth + 1)]));
      translated = template.en.replace(/\{(\d+)\}/g, (_, id) => slots[id] ?? '');
      break;
    }
  }
  if (translated === undefined) {
    // Composite labels combine authored phrases with stable node IDs, scores,
    // or source references. Replace complete phrases, longest first.
    translated = text;
    for (const [zh, en] of phrases) if (translated.includes(zh)) translated = translated.split(zh).join(en);
  }
  return punctuation(value.slice(0, value.indexOf(text)) + translated + value.slice(value.indexOf(text) + text.length));
}

function recordValue(node, key, value) {
  let fields = originals.get(node);
  if (!fields) { fields = new Map(); originals.set(node, fields); }
  let record = fields.get(key);
  // Authored renderers may update existing nodes between frames. Preserve the
  // new source value while ignoring our own previous translation.
  if (!record || record.last !== value) { record = { source: value, last: value }; fields.set(key, record); }
  record.last = t(false, true) ? englishText(record.source) : record.source;
  return record.last;
}

export function originalText(node) {
  if (node.nodeType === 3) return originals.get(node)?.get('text')?.source ?? node.nodeValue;
  return [...node.childNodes].map(originalText).join('');
}

export function cloneOriginal(node) {
  const clone = node.cloneNode(true);
  function restore(source, target) {
    if (source.nodeType === 3) target.nodeValue = originalText(source);
    else if (source.nodeType === 1) {
      for (const name of attributes) {
        const value = originals.get(source)?.get(name)?.source;
        if (value !== undefined) target.setAttribute(name, value);
      }
    }
    [...source.childNodes].forEach((child, index) => restore(child, target.childNodes[index]));
  }
  restore(node, clone);
  return clone;
}

export function localizeInteractiveRoot(root, onTranslated = () => {}) {
  if (roots.has(root)) return roots.get(root);
  let changed = false;
  const observer = new MutationObserver(records => update(records));
  const options = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes };
  function visit(node) {
    if (node.nodeType === 3) {
      if (node.parentElement?.closest(excluded)) return;
      const next = recordValue(node, 'text', node.nodeValue);
      if (next !== node.nodeValue) { node.nodeValue = next; changed = true; }
      return;
    }
    if (node.nodeType === 1) {
      if (node.closest(excluded)) return;
      for (const name of attributes) {
        if (!node.hasAttribute(name)) continue;
        const current = node.getAttribute(name);
        const next = recordValue(node, name, current);
        if (next !== current) { node.setAttribute(name, next); changed = true; }
      }
    }
    for (const child of node.childNodes) visit(child);
  }
  function update(records) {
    observer.disconnect();
    changed = false;
    if (records) {
      for (const record of records) {
        if (record.type === 'childList') {
          for (const node of record.addedNodes) visit(node);
        } else visit(record.target);
      }
    } else visit(root);
    observer.observe(root, options);
    if (changed) onTranslated();
  }
  function refresh() {
    const host = root.host || root;
    host.setAttribute('lang', t('zh-CN', 'en'));
    update();
  }
  roots.set(root, refresh);
  onLanguageChange(refresh);
  refresh();
  return refresh;
}

for (const selector of ['#math-demo', '#reading-case', '#demo-dialog']) {
  const root = document.querySelector(selector);
  if (root) localizeInteractiveRoot(root);
}
