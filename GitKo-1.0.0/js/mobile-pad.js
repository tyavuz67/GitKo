(function () {
  'use strict';

  const STORAGE_KEY = 'gitko_mobile_pad_v3';

  // Buraya kendi skillerini ve tuşlarını/komutlarını ekleyebilirsin
  const SKILL_CATALOG = [
    { name: 'Skill 1', key: '1' },
    { name: 'Skill 2', key: '2' },
    { name: 'Skill 3', key: '3' },
    { name: 'Skill 4', key: '4' },
    { name: 'Skill 5', key: '5' },
    { name: 'Skill 6', key: '6' },
    { name: 'Skill 7', key: '7' },
    { name: 'Skill 8', key: '8' },
    { name: 'Skill 9', key: '9' },
    { name: 'Skill 0', key: '0' },
    { name: 'Sprint', key: 'Shift' },
    { name: 'Town', key: '/town' },
    { name: 'HP Pot', key: 'F1' },
    { name: 'MP Pot', key: 'F2' },
    { name: 'Loot', key: 'F4' },
  ];

  const DEFAULT_STATE = {
    // Sayfa ilk açıldığında veya Mobile mod aktifken oyun içi kontrolü devrede
    mobileMode: true,
    locked: true,
    pickMode: false,
    activePage: 1,
    position: { right: 12, bottom: 115 },
    pages: {
      1: [
        { name: 'Skill 1', key: '1' },
        { name: 'Skill 2', key: '2' },
        { name: 'Skill 3', key: '3' },
        { name: 'Skill 4', key: '4' },
        { name: 'Skill 5', key: '5' },
        { name: 'Skill 6', key: '6' },
      ],
      2: [
        { name: 'Skill 7', key: '7' },
        { name: 'Skill 8', key: '8' },
        { name: 'Skill 9', key: '9' },
        { name: 'Skill 0', key: '0' },
        { name: 'Sprint', key: 'Shift' },
        { name: 'Town', key: '/town' },
      ],
      3: [
        { name: 'HP Pot', key: 'F1' },
        { name: 'MP Pot', key: 'F2' },
        { name: 'Loot', key: 'F4' },
        { name: 'Skill 1', key: '1' },
        { name: 'Skill 2', key: '2' },
        { name: 'Skill 3', key: '3' },
      ],
    },
  };

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved) return structuredClone(DEFAULT_STATE);
      return {
        ...DEFAULT_STATE,
        ...saved,
        position: { ...DEFAULT_STATE.position, ...(saved.position || {}) },
        pages: { ...DEFAULT_STATE.pages, ...(saved.pages || {}) },
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  const state = loadState();
  let editingSlotIndex = null;

  // Oyun içinde miyiz? Notice / Select Server / Select Character ekranlarında FALSE döner
  function isInsideActiveGame() {
    const text = document.body ? document.body.innerText || '' : '';
    const isPreGameScreen =
      text.includes('Select Server') ||
      text.includes('Select Character') ||
      text.includes('Create Character') ||
      (text.includes('Notice') && text.includes('Confirm'));

    if (isPreGameScreen) return false;

    const hasWorldHud =
      text.includes('Moradon') ||
      text.includes('EXP:') ||
      Boolean(
        document.querySelector(
          '[id*="minimap" i], [class*="minimap" i], [id*="exp" i], [class*="exp" i], [id*="hp" i]'
        )
      );

    return hasWorldHud;
  }

  function cleanUnwantedElements() {
    document.querySelectorAll('button, div, span, a, aside, section').forEach((el) => {
      const txt = (el.textContent || '').trim().toUpperCase();
      const meta = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`.toLowerCase();
      if (
        (txt === 'GM PANEL' && el.children.length === 0) ||
        meta.includes('gm-panel') ||
        meta.includes('gmpanel')
      ) {
        const box = el.closest('[id*="gm" i], [class*="gm" i], button, div') || el;
        box.remove();
      }
    });

    const hideLeft = state.mobileMode && isInsideActiveGame();
    ['#left-bar', '.left-bar', '.left-skill-bar', '.skill-bar-left', '.sidebar-left'].forEach(
      (sel) => {
        document.querySelectorAll(sel).forEach((el) => {
          el.style.display = hideLeft ? 'none' : '';
        });
      }
    );
  }

  function triggerKey(keyVal) {
    if (!keyVal) return;
    if (keyVal.startsWith('/')) {
      window.dispatchEvent(new CustomEvent('gitko:command', { detail: { command: keyVal } }));
      return;
    }

    const code =
      keyVal.length === 1 && /[a-zA-Z]/.test(keyVal)
        ? `Key${keyVal.toUpperCase()}`
        : keyVal.length === 1 && /[0-9]/.test(keyVal)
          ? `Digit${keyVal}`
          : keyVal;

    ['keydown', 'keyup'].forEach((type) => {
      const ev = new KeyboardEvent(type, {
        key: keyVal,
        code,
        bubbles: true,
        cancelable: true,
      });
      document.dispatchEvent(ev);
      window.dispatchEvent(ev);
    });
  }

  function syncBottomZRH() {
    let bar = document.getElementById('gitko-zrh-dock');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'gitko-zrh-dock';
      bar.style.cssText = `
        position: fixed;
        left: 50%;
        bottom: 84px;
        transform: translateX(-50%);
        display: none;
        align-items: center;
        gap: 10px;
        z-index: 9997;
        pointer-events: auto;
      `;

      ['Z', 'R', 'H'].forEach((k) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = k;
        btn.style.cssText = `
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: 2px solid #d4af37;
          background: rgba(16, 19, 26, 0.88);
          color: #fff;
          font-size: 15px;
          font-weight: 700;
          touch-action: manipulation;
        `;
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          triggerKey(k);
        });
        bar.appendChild(btn);
      });

      document.body.appendChild(bar);
    }

    const activeInGame = state.mobileMode && isInsideActiveGame();
    bar.style.display = activeInGame ? 'flex' : 'none';

    ['Z', 'R', 'H'].forEach((k) => {
      document
        .querySelectorAll(
          `[data-key="${k}"], [data-key="${k.toLowerCase()}"], #btn-${k.toLowerCase()}, .btn-${k.toLowerCase()}`
        )
        .forEach((old) => {
          if (!old.closest('#gitko-zrh-dock') && !old.closest('#gitko-right-pad')) {
            old.style.display = activeInGame ? 'none' : '';
          }
        });
    });
  }

  // Skill seçme penceresi
  function ensureSkillPickerModal() {
    let modal = document.getElementById('gitko-skill-picker');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'gitko-skill-picker';
      modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.72);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        padding: 16px;
      `;

      const card = document.createElement('div');
      card.style.cssText = `
        width: 100%;
        max-width: 320px;
        max-height: 75vh;
        overflow-y: auto;
        background: #171a22;
        border: 1px solid #d4af37;
        border-radius: 12px;
        padding: 12px;
        color: #fff;
      `;

      const title = document.createElement('div');
      title.id = 'gitko-picker-title';
      title.style.cssText = 'font-weight:700;font-size:14px;margin-bottom:10px;color:#ffd54f;';
      card.appendChild(title);

      const listEl = document.createElement('div');
      listEl.id = 'gitko-picker-list';
      listEl.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:6px;';
      card.appendChild(listEl);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = 'Kapat';
      closeBtn.style.cssText = `
        margin-top: 10px;
        width: 100%;
        height: 34px;
        border-radius: 8px;
        border: 1px solid #666;
        background: #262b38;
        color: #fff;
        font-weight: 700;
      `;
      closeBtn.addEventListener('click', () => {
        editingSlotIndex = null;
        modal.style.display = 'none';
      });
      card.appendChild(closeBtn);

      modal.appendChild(card);
      document.body.appendChild(modal);
    }

    if (editingSlotIndex === null) {
      modal.style.display = 'none';
      return;
    }

    const title = document.getElementById('gitko-picker-title');
    const listEl = document.getElementById('gitko-picker-list');
    title.textContent = `Sayfa ${state.activePage} - Slot ${editingSlotIndex + 1} İçin Skill Seç`;
    listEl.innerHTML = '';

    SKILL_CATALOG.forEach((sk) => {
      const optBtn = document.createElement('button');
      optBtn.type = 'button';
      optBtn.innerHTML = `<div style="font-size:12px;">${sk.name}</div><div style="font-size:10px;opacity:.75;">[${sk.key}]</div>`;
      optBtn.style.cssText = `
        height: 40px;
        border-radius: 8px;
        border: 1px solid rgba(212,175,55,0.45);
        background: #232836;
        color: #fff;
        font-weight: 600;
      `;
      optBtn.addEventListener('click', () => {
        state.pages[state.activePage][editingSlotIndex] = { ...sk };
        saveState();
        editingSlotIndex = null;
        modal.style.display = 'none';
        renderPadSlots();
      });
      listEl.appendChild(optBtn);
    });

    modal.style.display = 'flex';
  }

  function syncRightPad() {
    let pad = document.getElementById('gitko-right-pad');
    if (!pad) {
      pad = document.createElement('div');
      pad.id = 'gitko-right-pad';
      pad.style.cssText = `
        position: fixed;
        right: ${state.position.right}px;
        bottom: ${state.position.bottom}px;
        width: 184px;
        padding: 8px;
        border-radius: 12px;
        background: rgba(14, 17, 23, 0.84);
        border: 1px solid rgba(212, 175, 55, 0.65);
        color: #fff;
        z-index: 9998;
        user-select: none;
        touch-action: none;
        display: none;
      `;

      const topRow = document.createElement('div');
      topRow.style.cssText =
        'display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:8px;';

      const pageWrap = document.createElement('div');
      pageWrap.style.cssText = 'display:flex;gap:4px;';

      [1, 2, 3].forEach((p) => {
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.dataset.p = String(p);
        pBtn.textContent = String(p);
        pBtn.style.cssText =
          'width:25px;height:24px;border-radius:6px;border:1px solid #777;font-size:12px;font-weight:700;';
        pBtn.addEventListener('click', () => {
          state.activePage = p;
          saveState();
          renderPadSlots();
        });
        pageWrap.appendChild(pBtn);
      });

      const actionWrap = document.createElement('div');
      actionWrap.style.cssText = 'display:flex;gap:4px;';

      const pickBtn = document.createElement('button');
      pickBtn.type = 'button';
      pickBtn.id = 'gitko-pick-toggle';
      pickBtn.textContent = 'Seç';
      pickBtn.style.cssText =
        'padding:0 6px;height:24px;border-radius:6px;border:1px solid #ffd54f;font-size:11px;font-weight:700;';
      pickBtn.addEventListener('click', () => {
        state.pickMode = !state.pickMode;
        saveState();
        updatePadHeader();
      });

      const lockBtn = document.createElement('button');
      lockBtn.type = 'button';
      lockBtn.id = 'gitko-lock-toggle';
      lockBtn.style.cssText =
        'padding:0 6px;height:24px;border-radius:6px;border:1px solid #d4af37;font-size:11px;font-weight:700;';
      lockBtn.addEventListener('click', () => {
        state.locked = !state.locked;
        saveState();
        updatePadHeader();
      });

      actionWrap.appendChild(pickBtn);
      actionWrap.appendChild(lockBtn);
      topRow.appendChild(pageWrap);
      topRow.appendChild(actionWrap);
      pad.appendChild(topRow);

      const grid = document.createElement('div');
      grid.id = 'gitko-right-grid';
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:6px;';
      pad.appendChild(grid);

      let dragging = false;
      let sx = 0;
      let sy = 0;
      let sr = state.position.right;
      let sb = state.position.bottom;

      pad.addEventListener('pointerdown', (e) => {
        if (state.locked || e.target.closest('button')) return;
        dragging = true;
        sx = e.clientX;
        sy = e.clientY;
        sr = state.position.right;
        sb = state.position.bottom;
        pad.setPointerCapture(e.pointerId);
      });

      pad.addEventListener('pointermove', (e) => {
        if (!dragging || state.locked) return;
        state.position.right = Math.max(4, Math.min(window.innerWidth - 190, sr - (e.clientX - sx)));
        state.position.bottom = Math.max(4, Math.min(window.innerHeight - 175, sb - (e.clientY - sy)));
        pad.style.right = `${state.position.right}px`;
        pad.style.bottom = `${state.position.bottom}px`;
      });

      pad.addEventListener('pointerup', () => {
        if (!dragging) return;
        dragging = false;
        saveState();
      });

      document.body.appendChild(pad);
    }

    const activeInGame = state.mobileMode && isInsideActiveGame();
    pad.style.display = activeInGame ? 'block' : 'none';
    updatePadHeader();
    renderPadSlots();
  }

  function updatePadHeader() {
    const pad = document.getElementById('gitko-right-pad');
    const lockBtn = document.getElementById('gitko-lock-toggle');
    const pickBtn = document.getElementById('gitko-pick-toggle');
    if (!pad || !lockBtn || !pickBtn) return;

    lockBtn.textContent = state.locked ? 'Kilitli' : 'Oynat';
    lockBtn.style.background = state.locked ? '#262b38' : '#d4af37';
    lockBtn.style.color = state.locked ? '#ffd54f' : '#111';

    pickBtn.style.background = state.pickMode ? '#ffd54f' : '#262b38';
    pickBtn.style.color = state.pickMode ? '#111' : '#ffd54f';

    pad.style.outline = state.locked ? 'none' : '2px dashed #ffd54f';
  }

  function renderPadSlots() {
    const pad = document.getElementById('gitko-right-pad');
    const grid = document.getElementById('gitko-right-grid');
    if (!pad || !grid) return;

    [1, 2, 3].forEach((p) => {
      const b = pad.querySelector(`[data-p="${p}"]`);
      if (!b) return;
      const active = state.activePage === p;
      b.style.background = active ? '#d4af37' : '#222631';
      b.style.color = active ? '#111' : '#ddd';
    });

    grid.innerHTML = '';
    const slots = state.pages[state.activePage] || [];
    slots.forEach((slot, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.innerHTML = `
        <div style="font-size:11px;line-height:1.15;">${slot.name}</div>
        <div style="font-size:9px;opacity:.75;">[${slot.key}] ${state.pickMode ? '✎' : ''}</div>
      `;
      btn.style.cssText = `
        height: 40px;
        border-radius: 8px;
        border: 1px solid ${state.pickMode ? '#ffd54f' : 'rgba(255,255,255,0.22)'};
        background: rgba(38, 44, 58, 0.92);
        color: #fff;
        font-weight: 600;
        touch-action: manipulation;
      `;
      btn.addEventListener('pointerdown', (e) => {
        if (!state.locked) return;
        e.preventDefault();
        if (state.pickMode) {
          editingSlotIndex = idx;
          ensureSkillPickerModal();
          return;
        }
        triggerKey(slot.key);
      });
      grid.appendChild(btn);
    });
  }

  // Sayfadaki mevcut "Mobile" geçiş butonuna tıklanmasını yakala
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target.closest('button, a, label, [role="button"], div');
      if (!el || el.closest('#gitko-right-pad') || el.closest('#gitko-skill-picker')) return;
      const t = (el.textContent || '').trim().toLowerCase();
      const cls = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`.toLowerCase();
      if (t === 'mobile' || t === 'mobil' || cls.includes('mobile-toggle') || cls.includes('btn-mobile')) {
        state.mobileMode = !state.mobileMode;
        saveState();
        tick();
      }
    },
    true
  );

  function tick() {
    cleanUnwantedElements();
    syncBottomZRH();
    syncRightPad();
    ensureSkillPickerModal();
  }

  function init() {
    tick();
    const obs = new MutationObserver(() => tick());
    obs.observe(document.body, { childList: true, subtree: true });
    setInterval(tick, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
      
