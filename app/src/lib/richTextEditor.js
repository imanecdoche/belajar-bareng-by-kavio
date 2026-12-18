import { detectSentenceErrors } from './grammarEngine';

export const TEXT_PRESETS = [
  { id: 'H1', label: 'H1', fontSize: 64, fontWeight: 800 },
  { id: 'H2', label: 'H2', fontSize: 48, fontWeight: 700 },
  { id: 'H3', label: 'H3', fontSize: 36, fontWeight: 600 },
  { id: 'P', label: 'P', fontSize: 28, fontWeight: 500 },
];

export const FONT_FAMILIES = [
  { id: 'sans', label: 'Sans', css: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" },
  { id: 'serif', label: 'Serif', css: "Georgia, Cambria, 'Times New Roman', serif" },
  { id: 'mono', label: 'Mono', css: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace" },
];

export const FONT_WEIGHTS = [
  { value: 400, label: 'R', title: 'Regular (400)' },
  { value: 500, label: 'M', title: 'Medium (500)' },
  { value: 600, label: 'SB', title: 'SemiBold (600)' },
  { value: 700, label: 'B', title: 'Bold (700)' },
];

export const TEXT_COLORS = [
  { id: 'black', label: 'Hitam', hex: '#121824' },
  { id: 'blue', label: 'Biru', hex: '#0052FF' },
  { id: 'red', label: 'Merah', hex: '#DC2626' },
  { id: 'green', label: 'Hijau', hex: '#059669' },
  { id: 'amber', label: 'Kuning', hex: '#D97706' },
  { id: 'purple', label: 'Ungu', hex: '#7C3AED' },
];

export function resolveFontCss(fontFamilyId = 'sans') {
  return (FONT_FAMILIES.find((f) => f.id === fontFamilyId) || FONT_FAMILIES[0]).css;
}

export function plainTextToHtml(text = '') {
  const str = String(text || '');
  if (!str) return '';
  const escaped = str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped
    .split('\n')
    .map((line) => `<p>${line || '<br>'}</p>`)
    .join('');
}

// innerText inserts an extra newline between <p> elements. A template stores
// one paragraph per line, including a single <br> for an intentional blank.
export function readEditorText(editor) {
  const text = el => {
    if (!el.querySelector('p')) return el.innerText;
    const lines = [];
    let inline = '';
    for (const node of el.childNodes) {
      if (node.nodeType === 1 && node.matches('p, div, ol, ul, li')) {
        if (inline) lines.push(inline);
        inline = '';
        const empty = node.childNodes.length === 1 && node.firstChild.nodeName === 'BR';
        lines.push(empty ? '' : text(node));
      } else if (node.nodeName === 'BR') {
        inline += '\n';
      } else {
        inline += node.textContent || '';
      }
    }
    if (inline) lines.push(inline);
    return lines.join('\n');
  };
  return text(editor).replace(/\u200b/g, '');
}

const ALLOWED_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'BR',
  'P',
  'DIV',
  'OL',
  'UL',
  'LI',
  'SPAN',
  'FONT',
]);

const ALLOWED_CLASSES = new Set([
  'bb-ol',
  'bb-ul',
  'bb-sublist',
  'bb-arrow-list',
  'bb-blank',
  'bb-error',
  'bb-error-strike',
  'bb-error-fix',
  'bb-error-attempt',
]);
const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,6}|rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\))$/;
const SAFE_BLANK_ID_RE = /^[a-zA-Z0-9_-]{3,40}$/;

export function sanitizeRichHtml(html = '') {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return plainTextToHtml(html);

  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';

  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 1) {
        if (!ALLOWED_TAGS.has(child.tagName)) {
          const textNode = doc.createTextNode(child.textContent || '');
          node.replaceChild(textNode, child);
          continue;
        }
        const isBlankSpan =
          child.tagName === 'SPAN' &&
          (child.classList.contains('bb-blank') || child.classList.contains('bb-error'));
        for (const attr of [...child.attributes]) {
          if (attr.name === 'class') {
            const safeClasses = attr.value
              .split(/\s+/)
              .filter((c) => ALLOWED_CLASSES.has(c));
            if (safeClasses.length > 0) {
              child.setAttribute('class', safeClasses.join(' '));
            } else {
              child.removeAttribute('class');
            }
          } else if (isBlankSpan && attr.name === 'data-blank-id') {
            if (!SAFE_BLANK_ID_RE.test(attr.value.trim())) {
              child.removeAttribute('data-blank-id');
            }
          } else if (isBlankSpan && attr.name === 'data-hint') {
            child.setAttribute('data-hint', String(attr.value || '').slice(0, 60));
          } else if (isBlankSpan && attr.name === 'data-wrong') {
            child.setAttribute('data-wrong', String(attr.value || '').slice(0, 60));
          } else if (isBlankSpan && attr.name === 'data-reason') {
            child.setAttribute('data-reason', String(attr.value || '').slice(0, 220));
          } else if (isBlankSpan && attr.name === 'contenteditable') {
            child.setAttribute('contenteditable', 'false');
          } else if (attr.name === 'start' && child.tagName === 'OL') {
            const num = parseInt(attr.value, 10);
            if (Number.isFinite(num) && num > 0) {
              child.setAttribute('start', String(num));
            } else {
              child.removeAttribute('start');
            }
          } else if (attr.name === 'color' && child.tagName === 'FONT') {
            if (!SAFE_COLOR_RE.test(attr.value.trim())) {
              child.removeAttribute('color');
            }
          } else if (attr.name === 'style') {
            const match = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(attr.value);
            const col = match ? match[1].trim() : '';
            if (col && SAFE_COLOR_RE.test(col)) {
              child.setAttribute('style', `color: ${col}`);
            } else {
              child.removeAttribute('style');
            }
          } else {
            child.removeAttribute(attr.name);
          }
        }
        walk(child);
      }
    }
  };

  walk(root);
  return root.innerHTML;
}

function getCaretContainerBlock(editorEl, node) {
  let cur = node;
  while (cur && cur !== editorEl) {
    if (
      cur.nodeType === 1 &&
      (cur.tagName === 'LI' || cur.tagName === 'P' || cur.tagName === 'DIV')
    ) {
      return cur;
    }
    cur = cur.parentNode;
  }
  return null;
}

function getTextBeforeCaretInBlock(editorEl, blockEl, range) {
  const r = document.createRange();
  r.selectNodeContents(blockEl || editorEl);
  r.setEnd(range.startContainer, range.startOffset);
  return r.toString();
}

function placeCaretAtStart(el) {
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.setStart(el, 0);
  range.collapse(true);
  sel.removeAllRanges();
  sel.addRange(range);
}

/**
 * Microsoft Word-style rich text key handling inside a contentEditable whiteboard text box.
 * Returns true if the key event was handled directly.
 */
function replaceTextSliceWithBlankSpan(node, startIdx, endIdx, sel) {
  const txt = node.textContent || '';
  const before = txt.slice(0, startIdx);
  const after = txt.slice(endIdx);
  const parent = node.parentNode;
  if (!parent) return false;

  const blankSpan = document.createElement('span');
  blankSpan.className = 'bb-blank';
  blankSpan.setAttribute('contenteditable', 'false');
  blankSpan.setAttribute(
    'data-blank-id',
    `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  blankSpan.textContent = '...';

  const trailingText = after.startsWith(' ') ? after : ` ${after}`;
  const afterNode = document.createTextNode(trailingText);

  if (before) {
    node.textContent = before;
    parent.insertBefore(blankSpan, node.nextSibling);
    parent.insertBefore(afterNode, blankSpan.nextSibling);
  } else {
    parent.insertBefore(blankSpan, node);
    parent.insertBefore(afterNode, node);
    parent.removeChild(node);
  }

  const nextRange = document.createRange();
  nextRange.setStart(afterNode, 1);
  nextRange.collapse(true);
  sel.removeAllRanges();
  sel.addRange(nextRange);
  return true;
}

/**
 * Handles mobile/IME soft-keyboard input where keydown reports e.key === 'Unidentified'
 * or auto-replaces "..." with Unicode ellipsis "…".
 */
export function handleRichTextInput(editorEl, onSync) {
  if (!editorEl) return false;
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const range = sel.getRangeAt(0);
  if (!range.collapsed) return false;
  const node = range.startContainer;
  if (!node || node.nodeType !== 3 || !editorEl.contains(node)) return false;
  if (node.parentElement?.closest('.bb-blank, .bb-error')) return false;

  const off = range.startOffset;
  const beforeCaret = (node.textContent || '').slice(0, off);
  if (beforeCaret.endsWith('...') || beforeCaret.endsWith('___')) {
    if (replaceTextSliceWithBlankSpan(node, off - 3, off, sel)) {
      onSync?.();
      return true;
    }
  } else if (beforeCaret.endsWith('\u2026')) {
    if (replaceTextSliceWithBlankSpan(node, off - 1, off, sel)) {
      onSync?.();
      return true;
    }
  }
  return false;
}

export function handleRichTextKeyDown(e, editorEl, onSync) {
  if (!editorEl || e.isComposing || e.nativeEvent?.isComposing) return false;

  // Ctrl/Cmd + B / I / U
  if (e.ctrlKey || e.metaKey) {
    const k = e.key.toLowerCase();
    if (k === 'b') {
      e.preventDefault();
      document.execCommand('bold');
      onSync?.();
      return true;
    }
    if (k === 'i') {
      e.preventDefault();
      document.execCommand('italic');
      onSync?.();
      return true;
    }
    if (k === 'u') {
      e.preventDefault();
      document.execCommand('underline');
      onSync?.();
      return true;
    }
    return false;
  }

  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const range = sel.getRangeAt(0);

  if (!e.altKey) {
    const node = range.startContainer;
    const off = range.startOffset;

    // Trigger "..." or "___" -> inline interactive blank slot
    if (
      range.collapsed &&
      node.nodeType === 3 &&
      ((e.key === '.' && off >= 2 && node.textContent.slice(off - 2, off) === '..') ||
        (e.key === '_' && off >= 2 && node.textContent.slice(off - 2, off) === '__'))
    ) {
      e.preventDefault();
      if (replaceTextSliceWithBlankSpan(node, off - 2, off, sel)) {
        onSync?.();
      }
      return true;
    }

    // Backspace immediately after a .bb-blank reverts it to plain "..."
    if (e.key === 'Backspace' && range.collapsed) {
      let targetBlank = null;
      let stripLeadingSpace = false;
      if (
        node.nodeType === 3 &&
        off === 0 &&
        node.previousSibling?.nodeType === 1 &&
        node.previousSibling.classList?.contains('bb-blank')
      ) {
        targetBlank = node.previousSibling;
      } else if (
        node.nodeType === 3 &&
        off === 1 &&
        node.textContent[0] === ' ' &&
        node.previousSibling?.nodeType === 1 &&
        node.previousSibling.classList?.contains('bb-blank')
      ) {
        targetBlank = node.previousSibling;
        stripLeadingSpace = true;
      } else if (
        node.nodeType === 1 &&
        off > 0 &&
        node.childNodes[off - 1]?.nodeType === 1 &&
        node.childNodes[off - 1].classList?.contains('bb-blank')
      ) {
        targetBlank = node.childNodes[off - 1];
      }

      if (targetBlank && targetBlank.parentNode) {
        e.preventDefault();
        if (stripLeadingSpace) {
          node.textContent = node.textContent.slice(1);
        }
        const dots = document.createTextNode('...');
        targetBlank.parentNode.replaceChild(dots, targetBlank);
        const nextRange = document.createRange();
        nextRange.setStart(dots, 3);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        onSync?.();
        return true;
      }
    }

    // Optional hint syntax: typing "(hint)" immediately after a blank sets data-hint
    if (e.key === ')' && range.collapsed && node.nodeType === 3) {
      const prevBlank =
        node.previousSibling?.nodeType === 1 &&
        node.previousSibling.classList?.contains('bb-blank')
          ? node.previousSibling
          : null;
      if (prevBlank) {
        const beforeText = node.textContent.slice(0, off);
        const hintMatch = /^\s*\(([^()]{1,48})$/.exec(beforeText);
        if (hintMatch) {
          e.preventDefault();
          prevBlank.setAttribute('data-hint', hintMatch[1].trim());
          let afterText = node.textContent.slice(off);
          if (afterText.startsWith(')')) afterText = afterText.slice(1);
          node.textContent = afterText.startsWith(' ') ? afterText : ` ${afterText}`;
          const nextRange = document.createRange();
          nextRange.setStart(node, 1);
          nextRange.collapse(true);
          sel.removeAllRanges();
          sel.addRange(nextRange);
          onSync?.();
          return true;
        }
      }
    }

    const AUTO_PAIRS = { '"': '"', "'": "'", '(': ')', '{': '}', '[': ']' };
    const CLOSING_CHARS = new Set(['"', "'", ')', '}', ']']);

    // Case A: Space between an empty pair ("|" -> " |") removes closing symbol
    if (e.key === ' ' && range.collapsed && node.nodeType === 3 && off > 0 && off < node.textContent.length) {
      const txt = node.textContent;
      const prevChar = txt[off - 1];
      const nextChar = txt[off];
      if (AUTO_PAIRS[prevChar] === nextChar) {
        e.preventDefault();
        node.textContent = txt.slice(0, off) + ' ' + txt.slice(off + 1);
        const nextRange = document.createRange();
        nextRange.setStart(node, off + 1);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        onSync?.();
        return true;
      }
    }

    // Case B: Backspace between an empty pair deletes both symbols
    if (e.key === 'Backspace' && range.collapsed && node.nodeType === 3 && off > 0 && off < node.textContent.length) {
      const txt = node.textContent;
      const prevChar = txt[off - 1];
      const nextChar = txt[off];
      if (AUTO_PAIRS[prevChar] === nextChar) {
        e.preventDefault();
        node.textContent = txt.slice(0, off - 1) + txt.slice(off + 1);
        const nextRange = document.createRange();
        nextRange.setStart(node, off - 1);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        onSync?.();
        return true;
      }
    }

    // Case C: Overtype existing closing symbol
    if (CLOSING_CHARS.has(e.key) && range.collapsed && node.nodeType === 3 && off < node.textContent.length) {
      const txt = node.textContent;
      if (txt[off] === e.key) {
        e.preventDefault();
        const nextRange = document.createRange();
        nextRange.setStart(node, off + 1);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        return true;
      }
    }

    // An apostrophe after a word belongs to a contraction or possessive.
    // Read across inline formatting boundaries, e.g. <b>I</b>'m.
    if (e.key === "'" && range.collapsed) {
      const block = getCaretContainerBlock(editorEl, node);
      if (/[\p{L}\p{N}]$/u.test(getTextBeforeCaretInBlock(editorEl, block, range))) return false;
    }

    // Case D: Opening symbol (" ' ( { [) auto-pairs or wraps selected text
    const closeChar = AUTO_PAIRS[e.key];
    if (closeChar) {
      e.preventDefault();
      if (!range.collapsed) {
        const selectedText = range.toString();
        range.deleteContents();
        const wrappedNode = document.createTextNode(`${e.key}${selectedText}${closeChar}`);
        range.insertNode(wrappedNode);
        const nextRange = document.createRange();
        nextRange.setStart(wrappedNode, wrappedNode.textContent.length);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      } else if (node.nodeType === 3) {
        const txt = node.textContent;
        node.textContent = txt.slice(0, off) + e.key + closeChar + txt.slice(off);
        const nextRange = document.createRange();
        nextRange.setStart(node, off + 1);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      } else {
        const pairNode = document.createTextNode(`${e.key}${closeChar}`);
        range.insertNode(pairNode);
        const nextRange = document.createRange();
        nextRange.setStart(pairNode, 1);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
      onSync?.();
      return true;
    }
  }

  // Space: auto-convert "1. ", "- ", "> " into formatted list
  if (e.key === ' ') {
    const block = getCaretContainerBlock(editorEl, range.startContainer);
    if (block && block.tagName === 'LI') return false;

    const beforeText = getTextBeforeCaretInBlock(editorEl, block, range).replace(/\u00a0/g, ' ');
    const isNum = /^(\d+)\.$/.exec(beforeText);
    const isBullet = beforeText === '-';
    const isArrow = beforeText === '>';

    if (isNum || isBullet || isArrow) {
      e.preventDefault();
      let listEl;
      if (isNum) {
        listEl = document.createElement('ol');
        listEl.className = 'bb-ol';
        const startNum = parseInt(isNum[1], 10);
        if (startNum > 1) listEl.setAttribute('start', String(startNum));
      } else if (isBullet) {
        listEl = document.createElement('ul');
        listEl.className = 'bb-ul';
      } else {
        listEl = document.createElement('ul');
        listEl.className = 'bb-arrow-list';
      }

      const li = document.createElement('li');
      li.innerHTML = '<br>';
      listEl.appendChild(li);

      if (block && block !== editorEl) {
        block.parentNode.replaceChild(listEl, block);
      } else {
        // Text was directly inside editorEl without wrapper <p>/<div>
        const delRange = document.createRange();
        delRange.selectNodeContents(editorEl);
        delRange.setEnd(range.startContainer, range.startOffset);
        delRange.deleteContents();
        editorEl.insertBefore(listEl, editorEl.firstChild);
      }

      placeCaretAtStart(li);
      onSync?.();
      return true;
    }
  }

  // Tab / Shift+Tab inside list items (Word-style indent to sub-bullet / outdent)
  if (e.key === 'Tab') {
    e.preventDefault();
    const block = getCaretContainerBlock(editorEl, range.startContainer);
    if (!block || block.tagName !== 'LI') return true;

    const parentList = block.parentElement;
    if (!parentList) return true;

    if (!e.shiftKey) {
      const prevLi = block.previousElementSibling;
      if (prevLi && prevLi.tagName === 'LI') {
        let subList = prevLi.querySelector(':scope > ul.bb-sublist');
        if (!subList) {
          subList = document.createElement('ul');
          subList.className = 'bb-ul bb-sublist';
          prevLi.appendChild(subList);
        }
        subList.appendChild(block);
        placeCaretAtStart(block);
        onSync?.();
      }
    } else {
      const grandParentLi = parentList.parentElement;
      if (grandParentLi && grandParentLi.tagName === 'LI' && grandParentLi.parentElement) {
        grandParentLi.parentElement.insertBefore(block, grandParentLi.nextSibling);
        if (parentList.children.length === 0) {
          parentList.remove();
        }
        placeCaretAtStart(block);
        onSync?.();
      }
    }
    return true;
  }

  // Enter inside an empty list item cancels numbering/bulleting (Word behavior)
  if (e.key === 'Enter' && !e.shiftKey) {
    const block = getCaretContainerBlock(editorEl, range.startContainer);
    if (block && block.tagName === 'LI') {
      const hasSublist = Boolean(block.querySelector('ul, ol'));
      const textOnly = block.textContent.replace(/\u200b/g, '').trim();
      if (!textOnly && !hasSublist) {
        e.preventDefault();
        const parentList = block.parentElement;
        const grandParentLi = parentList?.parentElement;

        // If inside a nested sublist, outdent back to outer list
        if (grandParentLi && grandParentLi.tagName === 'LI' && grandParentLi.parentElement) {
          grandParentLi.parentElement.insertBefore(block, grandParentLi.nextSibling);
          if (parentList.children.length === 0) {
            parentList.remove();
          }
          placeCaretAtStart(block);
          onSync?.();
          return true;
        }

        // Otherwise exit the list into a clean paragraph below
        const p = document.createElement('p');
        p.innerHTML = '<br>';
        if (parentList && parentList.parentNode) {
          parentList.parentNode.insertBefore(p, parentList.nextSibling);
          block.remove();
          if (parentList.children.length === 0) {
            parentList.remove();
          }
          placeCaretAtStart(p);
          onSync?.();
          return true;
        }
      }
    }
  }

  return false;
}

export function hydrateRichHtmlWithBlanks(
  html = '',
  blankStates = {},
  { isTeacher = false, selfPeerId = null, hideErrorsForStudent = false } = {}
) {
  const clean = sanitizeRichHtml(html);
  if (!clean || typeof DOMParser === 'undefined') return clean;

  const doc = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return clean;

  const blanks = root.querySelectorAll('.bb-blank');
  for (const el of blanks) {
    const blankId = el.getAttribute('data-blank-id') || '';
    const hint = el.getAttribute('data-hint') || '';
    const st = (blankId && blankStates?.[blankId]) || {};

    el.textContent = st.value ? st.value : isTeacher && hint ? hint : '......';
    el.classList.add('bb-blank--interactive');
    if (st.value) el.classList.add('bb-blank--filled');
    if (!st.value && isTeacher && hint) el.classList.add('bb-blank--hint');
    if (st.lockedByPeerId) el.classList.add('bb-blank--typing');
    if (!isTeacher && st.lockedByPeerId && st.lockedByPeerId !== selfPeerId) {
      el.classList.add('bb-blank--locked-other');
    }
    if (st.status === 'correct') el.classList.add('bb-blank--correct');
    if (st.status === 'retry') el.classList.add('bb-blank--retry');

    if (st.lockedByPeerId) {
      el.setAttribute('data-meta', `${st.lockedByName || 'Siswa'} mengetik...`);
    } else if (isTeacher && st.value && st.updatedByName) {
      el.setAttribute('data-meta', st.updatedByName);
    } else {
      el.removeAttribute('data-meta');
    }
  }

  const errorEls = root.querySelectorAll('.bb-error');
  for (const el of errorEls) {
    const blankId = el.getAttribute('data-blank-id') || '';
    const wrong = el.getAttribute('data-wrong') || el.textContent || '';
    const st = (blankId && blankStates?.[blankId]) || {};

    el.textContent = '';
    el.classList.add('bb-error--interactive');
    if (st.value === '__DELETE__') {
      el.classList.add(
        st.status === 'correct'
          ? 'bb-error--fixed'
          : st.status === 'retry'
          ? 'bb-error--retry'
          : 'bb-error--typing'
      );
      const strike = doc.createElement('s');
      strike.className = 'bb-error-strike';
      strike.textContent = wrong;
      el.appendChild(strike);
    } else if (st.status === 'correct' && st.value) {
      el.classList.add('bb-error--fixed');
      const strike = doc.createElement('s');
      strike.className = 'bb-error-strike';
      strike.textContent = wrong;
      const fix = doc.createElement('span');
      fix.className = 'bb-error-fix';
      fix.textContent = st.value;
      el.appendChild(strike);
      el.appendChild(fix);
    } else if (st.value) {
      el.classList.add(st.status === 'retry' ? 'bb-error--retry' : 'bb-error--typing');
      const strike = doc.createElement('s');
      strike.className = 'bb-error-strike';
      strike.textContent = wrong;
      const attempt = doc.createElement('span');
      attempt.className = 'bb-error-attempt';
      attempt.textContent = st.value;
      el.appendChild(strike);
      el.appendChild(attempt);
    } else {
      el.classList.add(!isTeacher && hideErrorsForStudent ? 'bb-error--stealth' : 'bb-error--pending');
      el.textContent = wrong;
    }

    if (st.lockedByPeerId) el.classList.add('bb-blank--typing');
    if (!isTeacher && st.lockedByPeerId && st.lockedByPeerId !== selfPeerId) {
      el.classList.add('bb-blank--locked-other');
    }

    if (st.lockedByPeerId) {
      el.setAttribute('data-meta', `${st.lockedByName || 'Siswa'} memperbaiki...`);
    } else if (isTeacher && st.value && st.updatedByName) {
      el.setAttribute('data-meta', st.updatedByName);
    } else {
      el.removeAttribute('data-meta');
    }
  }

  return root.innerHTML;
}

export function applyGrammarErrorsToHtml(html = '') {
  if (!html || typeof DOMParser === 'undefined') return { html, errorCount: 0 };
  const clean = sanitizeRichHtml(html);
  const doc = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return { html: clean, errorCount: 0 };

  let errorCount = 0;
  const candidateBlocks = [...root.querySelectorAll('p, li, div')].filter(
    (el) => !el.querySelector('p, li')
  );
  const blocks = candidateBlocks.length > 0 ? candidateBlocks : [root];

  for (const block of blocks) {
    const walker = doc.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.parentElement?.closest('.bb-blank, .bb-error')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.textContent) textNodes.push(n);
    }
    if (textNodes.length === 0) continue;

    let fullText = '';
    const nodeRanges = [];
    for (const tn of textNodes) {
      const start = fullText.length;
      fullText += tn.textContent;
      nodeRanges.push({ node: tn, start, end: fullText.length });
    }

    const errors = detectSentenceErrors(fullText);
    if (errors.length === 0) continue;

    // Apply from end to start so earlier offsets remain valid
    for (let eIdx = errors.length - 1; eIdx >= 0; eIdx -= 1) {
      const err = errors[eIdx];
      const targetRange = nodeRanges.find((r) => err.start >= r.start && err.end <= r.end);
      if (!targetRange) continue;
      const tn = targetRange.node;
      const localStart = err.start - targetRange.start;
      const localEnd = err.end - targetRange.start;
      const txt = tn.textContent;
      const before = txt.slice(0, localStart);
      const word = txt.slice(localStart, localEnd);
      const after = txt.slice(localEnd);

      const errSpan = doc.createElement('span');
      errSpan.className = 'bb-error';
      errSpan.setAttribute('contenteditable', 'false');
      errSpan.setAttribute(
        'data-blank-id',
        `err_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
      );
      errSpan.setAttribute('data-wrong', word);
      errSpan.setAttribute('data-hint', err.expected.join('/'));
      errSpan.setAttribute('data-reason', err.reason || '');
      errSpan.textContent = word;

      const parent = tn.parentNode;
      if (!parent) continue;
      if (after) {
        const afterNode = doc.createTextNode(after);
        parent.insertBefore(afterNode, tn.nextSibling);
      }
      parent.insertBefore(errSpan, tn.nextSibling);
      if (before) {
        tn.textContent = before;
        targetRange.end = targetRange.start + before.length;
      } else {
        parent.removeChild(tn);
      }
      errorCount += 1;
    }
  }

  return { html: root.innerHTML, errorCount };
}

export function removeErrorMarkerFromHtml(html = '', targetBlankId = '') {
  if (!html || !targetBlankId || typeof DOMParser === 'undefined') return html;
  const clean = sanitizeRichHtml(html);
  const doc = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return clean;
  const targetEl = root.querySelector(`.bb-error[data-blank-id="${targetBlankId}"]`);
  if (!targetEl) return clean;
  const wrongText = targetEl.getAttribute('data-wrong') || targetEl.textContent || '';
  const textNode = doc.createTextNode(wrongText);
  targetEl.parentNode?.replaceChild(textNode, targetEl);
  return root.innerHTML;
}

export function extractBlankSentenceContext(html = '', targetBlankId = '') {
  if (!html || !targetBlankId || typeof DOMParser === 'undefined') return null;
  const clean = sanitizeRichHtml(html);
  const doc = new DOMParser().parseFromString(`<div>${clean}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return null;

  const targetEl = root.querySelector(
    `.bb-blank[data-blank-id="${targetBlankId}"], .bb-error[data-blank-id="${targetBlankId}"]`
  );
  if (!targetEl) return null;

  const hint = targetEl.getAttribute('data-hint') || '';
  const wrong = targetEl.getAttribute('data-wrong') || '';
  const reason = targetEl.getAttribute('data-reason') || '';
  const isError = targetEl.classList.contains('bb-error');
  const blockEl = targetEl.closest('p, li, div') || root;

  for (const el of blockEl.querySelectorAll('.bb-blank, .bb-error')) {
    const id = el.getAttribute('data-blank-id') || '';
    const fallback = el.classList.contains('bb-error')
      ? el.getAttribute('data-wrong') || el.textContent || ''
      : ' ... ';
    const marker = doc.createTextNode(id === targetBlankId ? ' ___BLANK___ ' : fallback);
    el.parentNode?.replaceChild(marker, el);
  }

  const sentence = (blockEl.textContent || '').replace(/\s+/g, ' ').trim();
  return { sentence, hint, wrong, reason, isError };
}

export function findBlankContextInItems(items = [], targetBlankId = '') {
  if (!targetBlankId) return null;
  for (const item of items) {
    if (item.type !== 'text') continue;
    const html = item.html || plainTextToHtml(item.text || '');
    const ctx = extractBlankSentenceContext(html, targetBlankId);
    if (ctx) return { item, ...ctx };
  }
  return null;
}
