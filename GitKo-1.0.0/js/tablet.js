const ANAHTAR = 'ko-gm-tablet';
const PAD_DEPO = 'ko-mobile-skill-pad-v13';
const YAY_KOORD = [
  { x: 14, y: 120 }, { x: 24, y: 74 }, { x: 52, y: 36 }, { x: 96, y: 14 },
  { x: 144, y: 18 }, { x: 64, y: 116 }, { x: 84, y: 74 }, { x: 128, y: 66 },
];

const padState = (() => {
  const def = { locked: true, slotEsleme: [0, 1, 2, 3, 4, 5, 6, 7] };
  try {
    const raw = JSON.parse(localStorage.getItem(PAD_DEPO) || 'null');
    if (Array.isArray(raw?.slotEsleme) && raw.slotEsleme.length === 8) {
      return { locked: raw.locked ?? true, slotEsleme: raw.slotEsleme };
    }
  } catch {}
  return def;
})();

let aktifState = null;
let donguId = null;
let surukIdx = null;

export const tabletAcik = () => {
  try { return localStorage.getItem(ANAHTAR) === '1'; } catch { return false; }
};

export const tamEkranda = () =>
  Boolean(document.fullscreenElement || document.webkitFullscreenElement);

export function tamEkranDegis() {
  try {
    const d = document, e = d.documentElement;
    if (tamEkranda()) return (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
    return (e.requestFullscreen || e.webkitRequestFullscreen)?.call(e, { navigationUI: 'hide' })?.catch?.(() => {});
  } catch {}
}

function oyunIcindeMi() {
  if (document.getElementById('lobi')) return false;
  const txt = document.body?.innerText || '';
  if (/Select Server|Select Character|Create Character|Start Game/i.test(txt)) return false;
  const hudEl = document.getElementById('hud');
  const sahne = document.getElementById('sahne');
  return Boolean(sahne) && (!hudEl || !hudEl.hidden) && (txt.includes('EXP:') || txt.includes('Moradon') || Boolean(document.getElementById('kohud')));
}

function gmKutusuGizle() {
  document.querySelectorAll('label, div, span').forEach((el) => {
    if (el.id === 'ko-lobi-tablet-btn' || el.closest('#ko-dairesel-alan, #ko-lobi-tablet-btn')) return;
    const t = (el.textContent || '').trim();
    if (t.length > 0 && t.length < 80 && /gm\s*modu\s*\(?opsiyonel\)?/i.test(t)) {
      const hedef = el.closest('label') || el;
      hedef.style.setProperty('display', 'none', 'important');
    }
  });
}

function lobiAnahtariGuncelle(goster) {
  let btn = document.getElementById('ko-lobi-tablet-btn');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'ko-lobi-tablet-btn';
    btn.type = 'button';
    btn.style.cssText = 'position:fixed;left:14px;bottom:18px;z-index:10002;padding:8px 14px;border-radius:10px;border:1.5px solid #d4af37;font-size:12px;font-weight:800;';
    btn.addEventListener('click', () => {
      tabletUygula({ state: aktifState || undefined, acik: !tabletAcik() });
    });
    document.body.append(btn);
  }
  const acik = tabletAcik();
  btn.style.display = goster ? 'inline-flex' : 'none';
  btn.style.background = acik ? '#d4af37' : '#141821';
  btn.style.color = acik ? '#111' : '#ffd54f';
  btn.textContent = acik ? 'Tablet Modu: Açık' : 'Tablet Modu: Kapalı';
}

function kisayolSlotlariniAl() {
  const list = [];
  for (let i = 1; i <= 10; i++) {
    const el = document.querySelector(`#kohud .slot[data-i="${i}"], #kisayol .slot[data-i="${i}"]`);
    if (el) list.push(el);
  }
  return list;
}

function slotIkonSrc(slotEl) {
  if (!slotEl) return '';
  const img = slotEl.querySelector('.ikon img, img');
  if (img?.src) return img.src;
  const ikon = slotEl.querySelector('.ikon');
  const bg = ikon ? getComputedStyle(ikon).backgroundImage : '';
  const m = bg && bg !== 'none' ? /url\(["']?([^"')]+)["']?\)/.exec(bg) : null;
  return m ? m[1] : '';
}

function tusGonder(key) {
  const code = /^[0-9]$/.test(key) ? `Digit${key}` : key;
  document.activeElement?.blur?.();
  document.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true }));
  document.dispatchEvent(new KeyboardEvent('keyup', { code, key, bubbles: true, cancelable: true }));
}

function slotTetikle(slotEl, tusEtiketi) {
  const hedef = slotEl?.querySelector('button, .ikon') || slotEl;
  if (hedef) {
    hedef.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    hedef.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    hedef.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true }));
  }
  tusGonder(tusEtiketi);
}

function daireselPadGuncelle(goster) {
  let alan = document.getElementById('ko-dairesel-alan');
  if (!alan) {
    alan = document.createElement('div');
    alan.id = 'ko-dairesel-alan';
    alan.style.cssText = 'position:fixed;right:16px;top:120px;width:204px;z-index:9998;user-select:none;touch-action:none;display:none;';
    alan.innerHTML = '<div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><button id="ko-pad-kilit" type="button" style="padding:3px 7px;border-radius:7px;border:1px solid #d4af37;font-size:10px;font-weight:700;"></button></div><div id="ko-pad-halka" style="position:relative;width:200px;height:172px;"></div>';
    document.body.append(alan);
    alan.querySelector('#ko-pad-kilit').addEventListener('click', () => {
      padState.locked = !padState.locked;
      try { localStorage.setItem(PAD_DEPO, JSON.stringify(padState)); } catch {}
      daireselPadGuncelle(true);
    });
  }
  alan.style.display = goster ? 'block' : 'none';
  alan.querySelector('#ko-pad-kilit').textContent = padState.locked ? '🔒' : '🔓';
  if (!goster) return;

  const halka = alan.querySelector('#ko-pad-halka');
  const slots = kisayolSlotlariniAl();
  halka.innerHTML = '';

  const rBtn = document.createElement('button');
  rBtn.type = 'button';
  rBtn.textContent = '⚔';
  rBtn.style.cssText = 'position:absolute;left:102px;top:112px;width:52px;height:52px;border-radius:50%;border:2px solid #d4af37;background:#1a1e29;color:#ffd54f;font-size:20px;';
  rBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (padState.locked) tusGonder('r');
  });
  halka.append(rBtn);

  padState.slotEsleme.forEach((gercekIdx, idx) => {
    const pos = YAY_KOORD[idx];
    const hedef = slots[gercekIdx];
    const label = gercekIdx === 9 ? '0' : String(gercekIdx + 1);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.idx = String(idx);
    btn.style.cssText = `position:absolute;left:${pos.x}px;top:${pos.y}px;width:38px;height:38px;border-radius:50%;border:2px solid #d4af37;background:#151922;color:#fff;font-size:10px;font-weight:800;overflow:hidden;padding:0;`;

    const src = slotIkonSrc(hedef);
    if (src) {
      const im = document.createElement('img');
      im.src = src;
      im.style.cssText = 'width:100%;height:100%;object-fit:cover;pointer-events:none;';
      btn.append(im);
    } else {
      btn.textContent = label;
    }

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!padState.locked) { surukIdx = idx; return; }
      slotTetikle(hedef, label);
    });
    btn.addEventListener('pointerup', (e) => {
      if (padState.locked || surukIdx === null) return;
      const tEl = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-idx]');
      const tIdx = tEl ? Number(tEl.dataset.idx) : null;
      if (tIdx !== null && tIdx !== surukIdx) {
        [padState.slotEsleme[surukIdx], padState.slotEsleme[tIdx]] = [padState.slotEsleme[tIdx], padState.slotEsleme[surukIdx]];
        try { localStorage.setItem(PAD_DEPO, JSON.stringify(padState)); } catch {}
      }
      surukIdx = null;
      daireselPadGuncelle(true);
    });
    halka.append(btn);
  });
}

export function tabletUygula({ state, acik = tabletAcik() } = {}) {
  if (state) aktifState = state;
  try { localStorage.setItem(ANAHTAR, acik ? '1' : '0'); } catch {}
  document.documentElement.classList.toggle('ko-tablet', Boolean(acik));
  if (donguId) { clearInterval(donguId); donguId = null; }

  const adim = () => {
    try {
      gmKutusuGizle();
      const iceride = oyunIcindeMi();
      lobiAnahtariGuncelle(!iceride);
      daireselPadGuncelle(Boolean(acik && iceride));
    } catch (e) {
      console.warn('tablet adim:', e);
    }
  };

  adim();
  donguId = setInterval(adim, 600);
  if (!acik && aktifState) aktifState.joy = null;
  window.dispatchEvent(new CustomEvent('ko-tablet', { detail: Boolean(acik) }));
}
