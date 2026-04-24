(function () {
  'use strict';

  // v3: scan existing .segment elements, inject interactive UI;
  // build TOC; handle Part1/Part2 tab switching with URL hash sync;
  // reading progress bar.

  const slug = document.body.dataset.slug || 'unknown';
  const STORE_PREFIX = `deep-reading:${slug}`;

  // ===== Storage helpers =====
  function loadStore(suffix, fallback) {
    try {
      const raw = localStorage.getItem(`${STORE_PREFIX}:${suffix}`);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function saveStore(suffix, value) {
    try { localStorage.setItem(`${STORE_PREFIX}:${suffix}`, JSON.stringify(value)); }
    catch (e) { console.error('localStorage save failed', e); }
  }

  // ===== Per-segment UI injection =====
  function enhanceSegment(section) {
    const segId = section.dataset.segId;
    if (!segId) {
      console.warn('segment missing data-seg-id, skipping', section);
      return;
    }

    let header = section.querySelector(':scope > .seg-header');
    if (!header) {
      header = document.createElement('div');
      header.className = 'seg-header';
      section.insertBefore(header, section.firstChild);
    }

    if (!header.querySelector('.seg-actions')) {
      const actions = document.createElement('div');
      actions.className = 'seg-actions';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'seg-checkbox';
      cb.dataset.segId = segId;
      actions.appendChild(cb);

      const impBtn = document.createElement('button');
      impBtn.className = 'seg-important-toggle';
      impBtn.innerHTML = '📌';
      impBtn.title = '标记整段为重点';
      impBtn.addEventListener('click', () => toggleImportant(segId, section));
      actions.appendChild(impBtn);

      header.appendChild(actions);
    }

    const importantSet = new Set(loadStore('important', []));
    if (importantSet.has(segId)) section.classList.add('important');

    const originalEl = section.querySelector('.seg-original');
    if (originalEl) {
      if (!originalEl.dataset.plainText) {
        originalEl.dataset.plainText = originalEl.textContent;
      }
      const all = loadStore('highlights', {});
      if (all[segId] && all[segId].length) {
        reapplyHighlightsToElement(originalEl, all[segId]);
      }
    }

    if (!section.querySelector(':scope > .seg-reflection')) {
      const reflEl = document.createElement('div');
      reflEl.className = 'seg-reflection';

      const reflBtn = document.createElement('button');
      reflBtn.className = 'seg-reflection-toggle';
      reflBtn.innerHTML = '💭 感悟';

      const reflTA = document.createElement('textarea');
      reflTA.placeholder = '在这里写你对这段的感悟、疑问、联想……（自动保存）';

      const existing = loadStore(`reflection:${segId}`, '');
      reflTA.value = typeof existing === 'string' ? existing : '';
      if (reflTA.value) reflEl.classList.add('has-content');

      reflBtn.addEventListener('click', () => {
        reflEl.classList.toggle('expanded');
        if (reflEl.classList.contains('expanded')) reflTA.focus();
      });
      reflTA.addEventListener('blur', () => {
        const v = reflTA.value.trim();
        saveStore(`reflection:${segId}`, v);
        reflEl.classList.toggle('has-content', !!v);
      });

      reflEl.appendChild(reflBtn);
      reflEl.appendChild(reflTA);
      section.appendChild(reflEl);
    }
  }

  function toggleImportant(segId, sectionEl) {
    const set = new Set(loadStore('important', []));
    if (set.has(segId)) { set.delete(segId); sectionEl.classList.remove('important'); }
    else { set.add(segId); sectionEl.classList.add('important'); }
    saveStore('important', [...set]);
    updateTOCImportant();
  }

  // ===== TOC building (v4: simplified — section level + pinned segments only) =====
  function buildTOC() {
    const tocList = document.getElementById('toc-list');
    if (!tocList) return;
    tocList.innerHTML = '';

    const segments = [...document.querySelectorAll('section.segment')];
    if (!segments.length) return;

    const importantSet = new Set(loadStore('important', []));

    // Group segments by section label (preserving order of first occurrence)
    const sectionOrder = [];
    const sectionGroups = new Map(); // sectionLabel -> { firstSegId, pinnedSegs: [{segId, kind}] }
    segments.forEach(seg => {
      const segId = seg.dataset.segId;
      if (!segId) return;
      const sectionLabel = seg.querySelector('.seg-section')?.textContent?.trim() || '(unsectioned)';
      const kind = seg.querySelector('.seg-kind')?.textContent?.trim() || '';
      if (!sectionGroups.has(sectionLabel)) {
        sectionGroups.set(sectionLabel, { firstSegId: segId, pinnedSegs: [] });
        sectionOrder.push(sectionLabel);
      }
      if (importantSet.has(segId)) {
        sectionGroups.get(sectionLabel).pinnedSegs.push({ segId, kind });
      }
    });

    // Render: one entry per section, with pinned segments indented underneath
    sectionOrder.forEach(sectionLabel => {
      const info = sectionGroups.get(sectionLabel);
      const sectionLi = document.createElement('li');
      sectionLi.className = 'toc-section';
      sectionLi.dataset.firstSegId = info.firstSegId;

      const a = document.createElement('a');
      a.className = 'toc-section-link';
      a.href = `#${info.firstSegId}`;
      a.textContent = sectionLabel;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        jumpToSegment(info.firstSegId);
      });
      sectionLi.appendChild(a);
      tocList.appendChild(sectionLi);

      info.pinnedSegs.forEach(({ segId, kind }) => {
        const li = document.createElement('li');
        li.className = 'toc-item toc-important';
        li.dataset.segId = segId;

        const pa = document.createElement('a');
        pa.href = `#${segId}`;
        pa.textContent = `${segId}${kind ? ' · ' + kind : ''}`;
        pa.addEventListener('click', (e) => {
          e.preventDefault();
          jumpToSegment(segId);
        });
        li.appendChild(pa);
        tocList.appendChild(li);
      });
    });
  }

  function updateTOCImportant() {
    // Re-build TOC because pinned segments need to appear/disappear from the tree
    buildTOC();
  }

  function jumpToSegment(segId) {
    setActivePart('part2');
    history.replaceState(null, '', `#${segId}`);
    requestAnimationFrame(() => {
      const target = document.querySelector(`section.segment[data-seg-id="${CSS.escape(segId)}"]`);
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.classList.remove('flash-target');
      void target.offsetWidth;
      target.classList.add('flash-target');
      setTimeout(() => target.classList.remove('flash-target'), 1500);
      document.querySelectorAll('.toc-item').forEach(i => i.classList.toggle('toc-current', i.dataset.segId === segId));
    });
  }

  // ===== Tab switching =====
  function setActivePart(part, updateHash = true) {
    document.body.dataset.activePart = part;
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('tab-active', btn.dataset.part === part);
    });
    if (updateHash && !location.hash.startsWith('#s-')) {
      history.replaceState(null, '', `#${part}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function applyHashRoute() {
    const hash = location.hash.replace(/^#/, '');
    if (hash === 'part2') {
      setActivePart('part2', false);
    } else if (hash.startsWith('s-')) {
      // jumping to a specific segment → switch to part2 first
      setActivePart('part2', false);
      requestAnimationFrame(() => {
        const target = document.querySelector(`section.segment[data-seg-id="${CSS.escape(hash)}"]`);
        target?.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    } else {
      setActivePart('part1', false);
    }
  }

  // ===== Highlight system =====
  function reapplyHighlightsToElement(el, ranges) {
    const text = el.dataset.plainText || el.textContent;
    el.dataset.plainText = text;
    el.innerHTML = '';
    if (!ranges.length) {
      el.appendChild(document.createTextNode(text));
      return;
    }
    const sorted = ranges.slice().sort((a, b) => a.start - b.start);
    let cursor = 0;
    sorted.forEach(r => {
      if (r.start > cursor) el.appendChild(document.createTextNode(text.slice(cursor, r.start)));
      if (r.end > r.start) {
        const mark = document.createElement('mark');
        mark.className = `hl-${r.color}`;
        mark.textContent = text.slice(r.start, r.end);
        el.appendChild(mark);
      }
      cursor = Math.max(cursor, r.end);
    });
    if (cursor < text.length) el.appendChild(document.createTextNode(text.slice(cursor)));
  }

  function getTextOffset(container, node, offset) {
    let total = 0;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
    let n;
    while ((n = walker.nextNode())) {
      if (n === node) return total + offset;
      total += n.length;
    }
    return -1;
  }

  function showHighlightMenu(range, segEl) {
    let menu = document.getElementById('highlight-menu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'highlight-menu';
      menu.className = 'hl-menu';
      menu.innerHTML = `
        <button data-color="yellow" title="标黄">🖍️ 标黄</button>
        <button data-color="red" title="标红 (重点)">📌 标红</button>
        <button data-action="clear" title="取消高亮">✖ 取消</button>
      `;
      menu.addEventListener('mousedown', (e) => e.preventDefault());
      menu.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        if (btn.dataset.action === 'clear') applyHighlight('clear');
        else if (btn.dataset.color) applyHighlight(btn.dataset.color);
      });
      document.body.appendChild(menu);
    }
    const rect = range.getBoundingClientRect();
    menu.style.top = `${window.scrollY + rect.top - 40}px`;
    menu.style.left = `${window.scrollX + rect.left}px`;
    menu.hidden = false;
    menu.dataset.segId = segEl.dataset.segId;
  }

  function hideHighlightMenu() {
    const menu = document.getElementById('highlight-menu');
    if (menu) menu.hidden = true;
  }

  function handleSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) { hideHighlightMenu(); return; }
    const range = sel.getRangeAt(0);
    const startAnc = range.startContainer.parentElement?.closest('.seg-original');
    const endAnc = range.endContainer.parentElement?.closest('.seg-original');
    if (!startAnc || startAnc !== endAnc) { hideHighlightMenu(); return; }
    showHighlightMenu(range, startAnc);
  }

  function applyHighlight(color) {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const segEl = range.startContainer.parentElement?.closest('.seg-original');
    if (!segEl) return;
    const segId = segEl.dataset.segId;
    if (!segId) return;

    const startOffset = getTextOffset(segEl, range.startContainer, range.startOffset);
    const endOffset = getTextOffset(segEl, range.endContainer, range.endOffset);
    if (startOffset < 0 || endOffset <= startOffset) return;

    const all = loadStore('highlights', {});
    const list = all[segId] || [];
    if (color === 'clear') {
      all[segId] = list.filter(r => r.end <= startOffset || r.start >= endOffset);
    } else {
      const filtered = list.filter(r => !(r.start === startOffset && r.end === endOffset && r.color === color));
      filtered.push({ start: startOffset, end: endOffset, color });
      all[segId] = mergeRanges(filtered);
    }
    saveStore('highlights', all);

    reapplyHighlightsToElement(segEl, all[segId]);
    sel.removeAllRanges();
    hideHighlightMenu();
  }

  function mergeRanges(ranges) {
    if (!ranges.length) return ranges;
    const sorted = ranges.slice().sort((a, b) => a.start - b.start);
    const merged = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      const last = merged[merged.length - 1];
      const cur = sorted[i];
      if (cur.start <= last.end && cur.color === last.color) {
        last.end = Math.max(last.end, cur.end);
      } else {
        merged.push(cur);
      }
    }
    return merged;
  }

  // ===== Select mode & export =====
  function toggleSelectMode() {
    document.body.classList.toggle('select-mode');
    const btn = document.getElementById('btn-select-mode');
    const isOn = document.body.classList.contains('select-mode');
    btn.classList.toggle('active', isOn);
    btn.textContent = isOn ? '☑ 选择' : '☐ 选择';
  }

  function exportSelected() {
    const checked = document.querySelectorAll('.seg-checkbox:checked');
    if (!checked.length) {
      alert('请先切换到选择模式并勾选段落');
      return;
    }
    const title = document.querySelector('.paper-title')?.textContent || 'paper';
    const lines = [
      `# ${title} — 精读笔记导出`,
      '',
      `> 来源: ${location.href}`,
      `> 导出时间: ${new Date().toLocaleString()}`,
      '',
      '---',
      '',
    ];

    checked.forEach(cb => {
      const segId = cb.dataset.segId;
      const section = cb.closest('.segment');
      if (!section) return;
      const original = section.querySelector('.seg-original')?.dataset.plainText
        || section.querySelector('.seg-original')?.textContent
        || '';
      const sectionLabel = section.querySelector('.seg-section')?.textContent || '';
      const kind = section.querySelector('.seg-kind')?.textContent || '';
      const reflection = loadStore(`reflection:${segId}`, '');

      lines.push(`## [${segId}] ${sectionLabel} · ${kind}`);
      lines.push('');
      lines.push('### 原文');
      lines.push('');
      lines.push('> ' + original.split('\n').join('\n> '));
      lines.push('');

      section.querySelectorAll('.seg-cards details').forEach(det => {
        const cls = [...det.classList].find(c => c.startsWith('card-')) || 'card';
        const labelMap = {
          'card-analysis': '💡 段落分析',
          'card-translation': '🌐 中文翻译',
          'card-example': '📐 难点 / 小例子',
          'card-theorem': '📖 定理分析',
          'card-formula': '🧮 公式拆解',
        };
        const label = labelMap[cls] || cls;
        const body = det.querySelector('.card-body')?.textContent || '';
        if (body.trim()) {
          lines.push(`### ${label}`);
          lines.push('');
          lines.push(body);
          lines.push('');
        }
      });

      if (typeof reflection === 'string' && reflection.trim()) {
        lines.push(`### 💭 我的感悟`);
        lines.push('');
        lines.push(reflection);
        lines.push('');
      }

      lines.push('---');
      lines.push('');
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.href = url;
    a.download = `${slug}-notes-${ts}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function clearReflections() {
    if (!confirm('确定要清空所有段落的感悟吗？此操作不可撤销。')) return;
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`${STORE_PREFIX}:reflection:`)) keys.push(k);
    }
    keys.forEach(k => localStorage.removeItem(k));
    document.querySelectorAll('.seg-reflection textarea').forEach(ta => { ta.value = ''; });
    document.querySelectorAll('.seg-reflection').forEach(r => r.classList.remove('has-content', 'expanded'));
  }

  function clearHighlights() {
    if (!confirm('确定要清除所有高亮吗？')) return;
    localStorage.removeItem(`${STORE_PREFIX}:highlights`);
    document.querySelectorAll('.seg-original').forEach(el => {
      const text = el.dataset.plainText || el.textContent;
      el.innerHTML = '';
      el.appendChild(document.createTextNode(text));
    });
  }

  function renderMath() {
    if (typeof renderMathInElement !== 'function') {
      setTimeout(renderMath, 50);
      return;
    }
    renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false },
      ],
      throwOnError: false,
      ignoredClasses: ['seg-reflection'],
    });
  }

  // ===== Reading progress =====
  function updateReadingProgress() {
    const bar = document.getElementById('reading-progress');
    if (!bar) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    bar.style.width = `${pct}%`;
  }

  // ===== Init =====
  function init() {
    document.querySelectorAll('section.segment').forEach(enhanceSegment);
    buildTOC();
    renderMath();

    document.getElementById('tab-part1')?.addEventListener('click', () => setActivePart('part1'));
    document.getElementById('tab-part2')?.addEventListener('click', () => setActivePart('part2'));
    window.addEventListener('hashchange', applyHashRoute);
    applyHashRoute();

    document.getElementById('btn-select-mode')?.addEventListener('click', toggleSelectMode);
    document.getElementById('btn-export')?.addEventListener('click', exportSelected);
    document.getElementById('btn-clear-reflections')?.addEventListener('click', clearReflections);
    document.getElementById('btn-clear-highlights')?.addEventListener('click', clearHighlights);

    document.addEventListener('mouseup', () => {
      setTimeout(handleSelection, 10);
    });
    document.addEventListener('mousedown', (e) => {
      const menu = document.getElementById('highlight-menu');
      if (menu && !menu.contains(e.target)) hideHighlightMenu();
    });

    window.addEventListener('scroll', updateReadingProgress, { passive: true });
    updateReadingProgress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
