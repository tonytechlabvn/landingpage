// Admin Content CMS — client-side renderer for list-object fields
// + serializer that builds JSON before HTMX PATCH submission.
//
// Why client-rendered list-objects:
//   - Server only sends data; JS hydrates repeating UI from itemFields schema.
//   - Avoids massive Nunjucks loops; supports add/remove/reorder cleanly.
//   - Matches CSP (no inline scripts; this file lives at /static/js/).

(function () {
  'use strict';

  // -------- Render utilities --------

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'dataset') Object.assign(node.dataset, attrs[k]);
        else if (k.startsWith('on') && typeof attrs[k] === 'function') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== false && attrs[k] != null) node.setAttribute(k, attrs[k]);
      }
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach((c) => {
        if (c == null || c === false) return;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return node;
  }

  function escapeAttr(s) {
    return String(s == null ? '' : s).replace(/"/g, '&quot;');
  }

  // -------- Field renderers (subfield within an item) --------

  function renderSubField(sub, value) {
    const wrap = el('div', { class: 'cms-sub mb-3' });
    const label = el('label', { class: 'block text-xs font-semibold text-slate-300 mb-1' });
    label.textContent = sub.label;
    if (sub.kind === 'html') {
      const tag = el('span', { class: 'ml-1 text-[9px] px-1 py-0.5 rounded bg-blue-500/20 text-blue-300 align-middle' });
      tag.textContent = 'HTML';
      label.appendChild(tag);
    }
    wrap.appendChild(label);
    if (sub.help) {
      const help = el('p', { class: 'text-[10px] text-slate-500 mb-1' });
      help.textContent = sub.help;
      wrap.appendChild(help);
    }

    let input;
    if (sub.kind === 'textarea' || sub.kind === 'html') {
      input = el('textarea', {
        rows: 2,
        class: 'w-full bg-darker border border-white/10 rounded px-2 py-1.5 text-xs text-white focus:border-neon focus:outline-none resize-y',
        'data-sub': sub.name,
        'data-sub-kind': sub.kind,
      });
      input.value = value == null ? '' : String(value);
    } else if (sub.kind === 'select') {
      input = el('select', {
        class: 'bg-darker border border-white/10 rounded px-2 py-1.5 text-xs text-white focus:border-neon focus:outline-none',
        'data-sub': sub.name,
        'data-sub-kind': sub.kind,
      });
      (sub.options || []).forEach((opt) => {
        const o = el('option', { value: opt });
        o.textContent = opt;
        if (value === opt) o.selected = true;
        input.appendChild(o);
      });
    } else if (sub.kind === 'boolean') {
      const lbl = el('label', { class: 'flex items-center gap-2 cursor-pointer' });
      input = el('input', {
        type: 'checkbox',
        class: 'w-4 h-4 accent-neon',
        'data-sub': sub.name,
        'data-sub-kind': sub.kind,
      });
      if (value) input.checked = true;
      lbl.appendChild(input);
      const sp = el('span', { class: 'text-xs text-slate-300' });
      sp.textContent = 'Bật';
      lbl.appendChild(sp);
      wrap.appendChild(lbl);
      return wrap;
    } else if (sub.kind === 'list-string') {
      input = el('textarea', {
        rows: Math.max(2, (Array.isArray(value) ? value.length : 0) + 1),
        placeholder: 'Mỗi dòng một mục...',
        class: 'w-full bg-darker border border-white/10 rounded px-2 py-1.5 text-xs text-white focus:border-neon focus:outline-none resize-y',
        'data-sub': sub.name,
        'data-sub-kind': sub.kind,
      });
      input.value = Array.isArray(value) ? value.join('\n') : (value || '');
      wrap.appendChild(input);
      const hint = el('p', { class: 'text-[10px] text-slate-500 mt-0.5' });
      hint.textContent = 'Mỗi dòng = 1 item.';
      wrap.appendChild(hint);
      return wrap;
    } else if (sub.kind === 'list-object') {
      // nested list of objects (depth 2)
      input = el('div', {
        class: 'cms-nested-list space-y-2 pl-3 border-l-2 border-purple-500/30',
        'data-sub': sub.name,
        'data-sub-kind': 'list-object',
      });
      input.dataset.itemFields = JSON.stringify(sub.itemFields || []);
      const nestedItems = el('div', { class: 'cms-nested-items space-y-2' });
      input.appendChild(nestedItems);
      (Array.isArray(value) ? value : []).forEach((nv) => {
        nestedItems.appendChild(buildItemCard(sub.itemFields || [], nv, /* nested */ true));
      });
      const addBtn = el('button', {
        type: 'button',
        class: 'cms-add-nested text-[11px] px-2 py-1 bg-accent/10 border border-accent/30 text-accent rounded hover:bg-accent/20 transition',
      });
      addBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Thêm';
      addBtn.addEventListener('click', () => {
        nestedItems.appendChild(buildItemCard(sub.itemFields || [], {}, true));
      });
      input.appendChild(addBtn);
      wrap.appendChild(input);
      return wrap;
    } else {
      // text default
      input = el('input', {
        type: 'text',
        class: 'w-full bg-darker border border-white/10 rounded px-2 py-1.5 text-xs text-white focus:border-neon focus:outline-none',
        'data-sub': sub.name,
        'data-sub-kind': sub.kind || 'text',
        value: escapeAttr(value),
      });
    }
    wrap.appendChild(input);
    return wrap;
  }

  function buildItemCard(itemFields, itemValue, nested) {
    const titleField = itemFields[0] && itemFields[0].name;
    const card = el('div', {
      class: 'cms-item glass-card border border-white/10 rounded-lg p-3 bg-white/[0.02]',
    });

    const header = el('div', { class: 'flex items-center justify-between gap-2 mb-2' });
    const handle = el('div', { class: 'flex items-center gap-2' });
    handle.innerHTML =
      '<i class="fa-solid fa-grip-vertical text-slate-600 text-xs cursor-move cms-drag"></i>' +
      '<span class="text-xs text-slate-400 cms-item-title">' +
      escapeAttr(itemValue[titleField] || '(mục mới)') +
      '</span>';
    header.appendChild(handle);

    const removeBtn = el('button', {
      type: 'button',
      class: 'cms-remove-item text-[11px] px-2 py-1 bg-danger/10 border border-danger/30 text-danger rounded hover:bg-danger/20 transition',
      title: 'Xoá mục này',
    });
    removeBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
    removeBtn.addEventListener('click', () => {
      if (confirm('Xoá mục này?')) card.remove();
    });
    header.appendChild(removeBtn);
    card.appendChild(header);

    const body = el('div', { class: 'cms-item-body grid md:grid-cols-2 gap-2' + (nested ? ' grid-cols-1' : '') });
    itemFields.forEach((sub) => {
      const sv = itemValue[sub.name];
      const subWrap = renderSubField(sub, sv);
      // textarea/list/list-object → full-width
      if (
        sub.kind === 'textarea' || sub.kind === 'html' ||
        sub.kind === 'list-string' || sub.kind === 'list-object'
      ) {
        subWrap.classList.add('md:col-span-2');
      }
      body.appendChild(subWrap);
    });
    card.appendChild(body);
    return card;
  }

  // -------- Hydrate list-object fields on page load --------

  function hydrateListObject(container) {
    if (container.dataset.hydrated === '1') return;
    container.dataset.hydrated = '1';
    const itemFields = JSON.parse(container.dataset.itemFields || '[]');
    const itemsWrap = container.querySelector('.cms-items');
    if (!itemsWrap) return;
    const existing = Array.from(itemsWrap.children);
    itemsWrap.innerHTML = '';
    existing.forEach((stub) => {
      let val = {};
      try {
        val = JSON.parse(stub.dataset.item || '{}');
      } catch (_) {}
      itemsWrap.appendChild(buildItemCard(itemFields, val, false));
    });

    const addBtn = container.querySelector('.cms-add-item');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        itemsWrap.appendChild(buildItemCard(itemFields, {}, false));
      });
    }
  }

  // -------- Serializer: form → string for HTMX --------

  function readSubValue(node, kind) {
    if (kind === 'boolean') return node.checked;
    if (kind === 'list-string') {
      return node.value
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    }
    if (kind === 'list-object') {
      const items = [];
      const itemNodes = node.querySelectorAll(':scope > .cms-nested-items > .cms-item');
      itemNodes.forEach((item) => {
        items.push(readObjectFromCard(item));
      });
      return items;
    }
    return node.value;
  }

  function readObjectFromCard(card) {
    const obj = {};
    const subs = card.querySelectorAll(':scope > .cms-item-body > .cms-sub [data-sub]');
    subs.forEach((node) => {
      const name = node.dataset.sub;
      const kind = node.dataset.subKind || 'text';
      obj[name] = readSubValue(node, kind);
    });
    return obj;
  }

  function serializeField(form) {
    const kind = form.dataset.kind;
    const input = form.querySelector('[data-cms-input]');
    if (!input) return '';
    if (kind === 'boolean') return input.checked ? 'true' : 'false';
    if (kind === 'list-string') {
      const arr = input.value.split('\n').map((s) => s.trim()).filter((s) => s.length > 0);
      return JSON.stringify(arr);
    }
    if (kind === 'list-object') {
      const items = [];
      const cards = input.querySelectorAll(':scope > .cms-items > .cms-item');
      cards.forEach((card) => {
        items.push(readObjectFromCard(card));
      });
      return JSON.stringify(items);
    }
    // text/textarea/html/select → raw string
    return input.value;
  }

  // -------- HTMX request interceptor (CSP-safe; no eval) --------
  // Inject the serialized `value` into the request body before HTMX sends it.
  // Triggered for every form with class .content-field on the page.
  document.body.addEventListener('htmx:configRequest', (evt) => {
    const el = evt.detail.elt;
    if (!el || !el.classList || !el.classList.contains('content-field')) return;
    evt.detail.parameters['value'] = serializeField(el);
  });

  // -------- Init --------

  function initAll(root) {
    (root || document).querySelectorAll('.cms-list-object').forEach(hydrateListObject);

    // tab scrollspy
    document.querySelectorAll('.group-tab').forEach((tab) => {
      tab.addEventListener('click', (e) => {
        const id = tab.getAttribute('href');
        if (id && id.startsWith('#')) {
          e.preventDefault();
          const target = document.querySelector(id);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  // After HTMX swap: re-init the affected sub-tree.
  document.addEventListener('htmx:afterSwap', (evt) => {
    const tgt = evt.target;
    if (tgt && tgt.classList && tgt.classList.contains('content-field')) initAll(tgt);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAll());
  } else {
    initAll();
  }
})();
