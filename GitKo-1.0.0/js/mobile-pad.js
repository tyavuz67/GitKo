
(function () {
  'use strict';

  const STORAGE_KEY = 'gitko_1_0_0_mobile_state_v2';

  const DEFAULT_STATE = {
    // Tıklı değilse mobil mod aktif olmaz
    mobileEnabled: false,
    locked: true,
    activePage: 1,
    position: { right: 14, bottom: 88 },
    pages: {
      1: [
        { label: 'Skill 1', key: '1' },
        { label: 'Skill 2', key: '2' },
        { label: 'Skill 3', key: '3' },
        { label: 'Skill 4', key: '4' },
        { label: 'Skill 5', key: '5' },
        { label: 'Skill 6', key: '6' },
      ],
      2: [
        { label: 'Buff 1', key: '7' },
        { label: 'Buff 2', key: '8' },
        { label: 'Heal', key: '9' },
        { label: 'Minor', key: '0' },
        { label: 'Sprint', key: 'Shift' },
        { label: 'Town', key: '/town' },
      ],
      3: [
        { label: 'HP Pot', key: 'F1' },
        { label: 'MP Pot', key: 'F2' },
        { label: 'Pet Feed', key: 'F3' },
        { label: 'Loot', key: 'F4' },
        { label: 'Combo A', key: 'F5' },
        { label: 'Combo B', key: 'F6' },
      ],
    },
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_STATE,
        ...parsed,
        position: { ...DEFAULT_STATE.position, ...(parsed.position || {}) },
        pages: { ...DEFAULT_STATE.pages, ...(parsed.pages || {}) },
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  const state = loadState();

  // Oyun içinde miyiz? (Giriş / Karakter seçme ekranında true dönmez)
  function isInGameWorld() {
    const bodyText = document.body ? document.body.innerText || '' : '';
    const hasSelectChar =
      bodyText.includes('Select Character') || bodyText.includes('Create Character');
    if (hasSelectChar) return false;

    const hasGameHud =
      Boolean(document.querySelector('[class*="exp" i], [id*="exp" i], [class*="minimap" i], [id*="minimap" i], [class*="hp" i]')) ||
      bodyText.includes('EXP:') ||
      bodyText.includes('Moradon');

    return hasGameHud;
  }

  function cleanUnwantedUI() {
    // GM Panel kaldırma
    document.querySelectorAll('button, div, span, a, aside, section').forEach((el) => {
      const text = (el.textContent || '').trim().toUpperCase();
      const meta = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`.toLowerCase();
      if (
        (text === 'GM PANEL' && el.children.length === 0) ||
        meta.includes('gm-panel') ||
        meta.includes('gmpanel')
      ) {
        const container = el.closest('[id*="gm" i], [class*="gm" i], button, div') || el;
        container.remove();
      }
    });

    // Sol barı yalnızca mobil mod aktif ve oyun içindeyken gizle
    const shouldHideLeft = state.mobileEnabled && isInGameWorld();
    ['#left-bar', '.left-bar', '.left-skill-bar', '.skill-bar-left', '.sidebar-left'].forEach(
      (sel) => {
        document.querySelectorAll(sel).forEach((el) => {
          el.style.display = shouldHideLeft ? 'none' : '';
        });
      }
    );
  }

  function sendAction(keyOrCmd) {
    if (!keyOrCmd) return;

    if (keyOrCmd.startsWith('/')) {
      window.dispatchEvent(new CustomEvent('gitko:command', { detail: { command: keyOrCmd } }));
      return;
    }

    const code =
      keyOrCmd.length === 1 && /[a-zA-Z]/.test(keyOrCmd)
        ? `Key${keyOrCmd.toUpperCase()}`
        : keyOrCmd.length === 1 && /[0-9]/.test(keyOrCmd)
          ? `Digit${keyOrCmd}`
          : keyOrCmd;

    ['keydown', 'keyup'].forEach((eventType) => {
      const ev = new KeyboardEvent(eventType, {
        key: keyOrCmd,
        code,
        bubbles: true,
        cancelable: true,
      });
      document.dispatchEvent(ev);
      window.dispatchEvent(ev);
    });
  }

  function ensureBottomZRH() {
    let bar = document.getElementById('gitko-bottom-zrh');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'gitko-bottom-zrh';
      bar.style.cssText = `
        position: fixed;
        left: 50%;
        bottom: 34px;
        transform: translateX(-50%);
        display: none;
        align-items: center;
        gap: 10px;
        z-index: 9998;
        pointer-events: auto;
      `;

      ['Z', 'R', 'H'].forEach((keyLabel) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = keyLabel;
        btn.style.cssText = `
          width: 46px;
          height: 46px;
          border-radius: 50%;
          border: 2px solid #d4af37;
          background: rgba(18, 20, 26, 0.88);
          color: #ffffff;
          font-size: 15px;
          font-weight: 700;
          touch-action: manipulation;
        `;
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          sendAction(keyLabel);
        });
        bar.appendChild(btn);
      });

      document.body.appendChild(bar);
    }

    const show = state.mobileEnabled && isInGameWorld();
    bar.style.display = show ? 'flex' : 'none';

    ['Z', 'R', 'H'].forEach((keyLabel) => {
      document
        .querySelectorAll(
          `[data-key="${keyLabel}"], [data-key="${keyLabel.toLowerCase()}"], #btn-${keyLabel.toLowerCase()}, .btn-${keyLabel.toLowerCase()}`
        )
        .forEach((existing) => {
          if (!existing.closest('#gitko-bottom-zrh') && !existing.closest('#gitko-mobile-pad')) {
            existing.style.display = show ? 'none' : '';
          }
        });
    });
  }

  function ensureMobilePad() {
    let pad = document.getElementById('gitko-mobile-pad');
    if (!pad) {
      pad = document.createElement('div');
      pad.id = 'gitko-mobile-pad';
      pad.style.cssText = `
        position: fixed;
        right: ${state.position.right}px;
        bottom: ${state.position.bottom}px;
        width: 176px;
        padding: 8px;
        border-radius: 12px;
        background: rgba(15, 17, 23, 0.84);
        border: 1px solid rgba(212, 175, 55, 0.6);
        color: #fff;
        z-index: 9999;
        user-select: none;
        touch-action: none;
        display: none;
      `;

      const topBar = document.createElement('div');
      topBar.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        margin-bottom: 8px;
      `;

      const pageButtonsWrap = document.createElement('div');
      pageButtonsWrap.style.cssText = 'display: flex; gap: 4px;';

      [1, 2, 3].forEach((pageNum) => {
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.dataset.page = String(pageNum);
        pBtn.textContent = String(pageNum);
        pBtn.style.cssText = `
          width: 26px;
          height: 24px;
          border-radius: 6px;
          border: 1px solid #777;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        `;
        pBtn.addEventListener('click', () => {
          state.activePage = pageNum;
          saveState();
          renderSkills();
        });
        pageButtonsWrap.appendChild(pBtn);
      });

      const lockToggleBtn = document.createElement('button');
      lockToggleBtn.type = 'button';
      lockToggleBtn.id = 'gitko-pad-lock-btn';
      lockToggleBtn.style.cssText = `
        padding: 2px 7px;
        height: 24px;
        border-radius: 6px;
        border: 1px solid #d4af37;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
      `;
      lockToggleBtn.addEventListener('click', () => {
        state.locked = !state.locked;
        saveState();
        applyLockState();
      });

      topBar.appendChild(pageButtonsWrap);
      topBar.appendChild(lockToggleBtn);
      pad.appendChild(topBar);

      const grid = document.createElement('div');
      grid.id = 'gitko-pad-grid';
      grid.style.cssText = `
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 6px;
      `;
      pad.appendChild(grid);

      let isDragging = false;
      let startX = 0;
      let startY = 0;
      let initialRight = state.position.right;
      let initialBottom = state.position.bottom;

      pad.addEventListener('pointerdown', (e) => {
        if (state.locked || e.target.closest('button')) return;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        initialRight = state.position.right;
        initialBottom = state.position.bottom;
        pad.setPointerCapture(e.pointerId);
      });

      pad.addEventListener('pointermove', (e) => {
        if (!isDragging || state.locked) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        state.position.right = Math.max(4, Math.min(window.innerWidth - 180, initialRight - dx));
        state.position.bottom = Math.max(4, Math.min(window.innerHeight - 170, initialBottom - dy));
        pad.style.right = `${state.position.right}px`;
        pad.style.bottom = `${state.position.bottom}px`;
      });

      pad.addEventListener('pointerup', () => {
        if (!isDragging) return;
        isDragging = false;
        saveState();
      });

      document.body.appendChild(pad);
    }

    pad.style.display = state.mobileEnabled && isInGameWorld() ? 'block' : 'none';
    applyLockState();
    renderSkills();
  }

  function applyLockState() {
    const pad = document.getElementById('gitko-mobile-pad');
    const lockToggleBtn = document.getElementById('gitko-pad-lock-btn');
    if (!pad || !lockToggleBtn) return;
    lockToggleBtn.textContent = state.locked ? 'Kilitli' : 'Oynat';
    lockToggleBtn.style.background = state.locked ? '#262a34' : '#d4af37';
    lockToggleBtn.style.color = state.locked ? '#ffd54f' : '#111111';
    pad.style.outline = state.locked ? 'none' : '2px dashed #ffd54f';
  }

  function renderSkills() {
    const pad = document.getElementById('gitko-mobile-pad');
    const grid = document.getElementById('gitko-pad-grid');
    if (!pad || !grid) return;

    [1, 2, 3].forEach((pageNum) => {
      const btn = pad.querySelector(`[data-page="${pageNum}"]`);
      if (!btn) return;
      const isCurrent = state.activePage === pageNum;
      btn.style.background = isCurrent ? '#d4af37' : '#222630';
      btn.style.color = isCurrent ? '#111111' : '#dddddd';
    });

    grid.innerHTML = '';
    const list = state.pages[state.activePage] || [];
    list.forEach((item) => {
      const skillBtn = document.createElement('button');
      skillBtn.type = 'button';
      skillBtn.innerHTML = `
        <div style="font-size:11px;line-height:1.15;">${item.label}</div>
        <div style="font-size:9px;opacity:0.75;">[${item.key}]</div>
      `;
      skillBtn.style.cssText = `
        height: 40px;
        border-radius: 8px;
        border: 1px solid rgba(255,255,255,0.22);
        background: rgba(38, 43, 56, 0.92);
        color: #ffffff;
        font-weight: 600;
        touch-action: manipulation;
      `;
      skillBtn.addEventListener('pointerdown', (e) => {
        if (!state.locked) return;
        e.preventDefault();
        sendAction(item.key);
      });
      grid.appendChild(skillBtn);
    });
  }

  function refreshAll() {
    cleanUnwantedUI();
    ensureBottomZRH();
    ensureMobilePad();
  }

  // Sayfadaki mevcut "Mobile" / "Mobil" butonuna veya kutusuna tıklanmasını yakala
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target.closest('button, a, label, [role="button"], div');
      if (!target || target.closest('#gitko-mobile-pad')) return;
      const txt = (target.textContent || '').trim().toLowerCase();
      const idClass = `${target.id || ''} ${typeof target.className === 'string' ? target.className : ''}`.toLowerCase();

      if (txt === 'mobile' || txt === 'mobil' || idClass.includes('mobile-toggle') || idClass.includes('btn-mobile')) {
        state.mobileEnabled = !state.mobileEnabled;
        saveState();
        refreshAll();
      }
    },
    true
  );

  function start() {
    refreshAll();
    const observer = new MutationObserver(() => {
      refreshAll();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(refreshAll, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
