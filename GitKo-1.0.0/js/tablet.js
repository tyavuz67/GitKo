// (8.2) Tam tablet.js: Lobi/Karakter seçim anahtarı + siyah ekran koruması + canlı skill aynası
const ANAHTAR = 'ko-gm-tablet';
const PAD_DEPO_ANAHTAR = 'ko-mobile-skill-pad-v11';
const TOPLAM_SAYFA = 8;

const padState = (() => {
  const def = {
    locked: true,
    ezhOpen: true,
    activePage: 1,
    scale: 1,
    ezhPos: { right: 12, top: 4 },
    clusterPos: { right: 16, top: 120 },
    slotEsleme: [0, 1, 2, 3, 4, 5, 6, 7],
  };
  try {
    const raw = JSON.parse(localStorage.getItem(PAD_DEPO_ANAHTAR) || 'null');
    if (!raw) return def;
    return {
      ...def,
      ...raw,
      ezhPos: { ...def.ezhPos, ...(raw.ezhPos || {}) },
      clusterPos: { ...def.clusterPos, ...(raw.clusterPos || {}) },
      slotEsleme: Array.isArray(raw.slotEsleme) && raw.slotEsleme.length === 8 ? raw.slotEsleme : def.slotEsleme,
    };
  } catch {
    return def;
  }
})();

function padDurumYaz() {
  try { localStorage.setItem(PAD_DEPO_ANAHTAR, JSON.stringify(padState)); } catch {}
}

let aktifState = null;
let aynaTimer = null;
let suruklenenSlotIdx = null;
let gercekSolBarEl = null;

export const tabletAcik = () => {
  try { return localStorage.getItem(ANAHTAR) === '1'; } catch { return false; }
};

export const tamEkranda = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

export function tamEkranDegis() {
  const d = document, e = d.documentElement;
  try {
    if (tamEkranda()) return (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
    const r = (e.requestFullscreen || e.webkitRequestFullscreen)?.call(e, { navigationUI: 'hide' });
    r?.catch?.(() => {});
  } catch {}
}

function gmKutucugunuGizle() {
  document.querySelectorAll('label, button, div, span, p').forEach((el) => {
    if (el.id === 'ko-lobi-tablet-anahtar' || el.closest('#ko-ezh-grubu, #ko-dairesel-alan, #ko-lobi-tablet-anahtar')) return;
    const metin = (el.textContent || '').trim();
    if (metin.length > 0 && metin.length < 80 && /gm\s*modu\s*\(?opsiyonel\)?/i.test(metin)) {
      const cb = el.querySelector('input[type="checkbox"]') || el.closest('label')?.querySelector('input[type="checkbox"]');
      if (cb && cb.checked) {
        cb.checked = false;
        cb.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const hedef = el.closest('label') || el;
      hedef.style.setProperty('display', 'none', 'important');
    }
  });
}

function oyunIcindeMi() {
  if (document.getElementById('lobi')) return false;
  const bodyText = document.body ? document.body.innerText || '' : '';
  const lobiMetinleri = [
    'Select Server',
    'Select Character',
    'Create Character',
    'Create Hero',
    'Start Game',
    'Select Nation',
    'Solo Offline Mode',
  ];
  if (lobiMetinleri.some((m) => bodyText.includes(m))) return false;
  return bodyText.includes('EXP:') || bodyText.includes('Moradon');
}

function tusGonder(key) {
  const code = /^[0-9]$/.test(key) ? `Digit${key}` : key;
  document.activeElement?.blur?.();
  document.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true, cancelable: true }));
  document.dispatchEvent(new KeyboardEvent('keyup', { code, key, bubbles: true, cancelable: true }));
}

function lobiTabletAnahtariSenkron(goster) {
  let btn = document.getElementById('ko-lobi-tablet-anahtar');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'ko-lobi-tablet-anahtar';
    btn.type = 'button';
    btn.style.cssText = `
      position: fixed;
      left: 14px;
      bottom: 18px;
      padding: 8px 14px;
      border-radius: 10px;
      border: 1.5px solid #d4af37;
      font-size: 12px;
      font-weight: 800;
      z-index: 10002;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.75);
      touch-action: manipulation;
    `;
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const yeni = !tabletAcik();
      tabletUygula({ state: aktifState || undefined, acik: yeni });
      lobiTabletAnahtariSenkron(!oyunIcindeMi());
    });
    document.body.append(btn);
  }
  const acik = tabletAcik();
  btn.style.display = goster ? 'inline-flex' : 'none';
  btn.style.alignItems = 'center';
  btn.style.gap = '6px';
  btn.style.background = acik ? 'linear-gradient(180deg,#d4af37,#8a6b16)' : 'rgba(18, 22, 30, 0.92)';
  btn.style.color = acik ? '#111' : '#ffd54f';
  btn.textContent = acik ? 'Tablet Modu: Açık' : 'Tablet Modu: Kapalı';
}

function gercekSolBariBul() {
  if (!oyunIcindeMi()) return null;
  if (gercekSolBarEl && gercekSolBarEl.isConnected) return gercekSolBarEl;

  const vw = window.innerWidth || 1000;
  const vh = window.innerHeight || 600;
  let enIyi = null;
  let enIyiSkor = 0;

  document.querySelectorAll('div, aside, ul, nav').forEach((el) => {
    if (el.id === 'sahne' || el.closest('#ko-dairesel-alan, #ko-ezh-grubu, #ko-joy, #ko-atak, #ko-lobi-tablet-anahtar')) return;
    const r = el.getBoundingClientRect();
    const solKenarda = r.left >= 0 && r.left < vw * 0.10;
    const dikeyBar = r.width >= 20 && r.width <= 85 && r.height >= vh * 0.25 && r.height <= vh * 0.78;
    if (!solKenarda || !dikeyBar) return;

    const slotSayisi = el.querySelectorAll(':scope > div, :scope > button, :scope > li').length;
    if (slotSayisi >= 6 && slotSayisi > enIyiSkor) {
      enIyiSkor = slotSayisi;
      enIyi = el;
    }
  });

  if (enIyi) gercekSolBarEl = enIyi;
  return gercekSolBarEl;
}

function gercekSlotlariAl() {
  const bar = gercekSolBariBul();
  if (!bar) return [];
  return [...bar.querySelectorAll(':scope > div, :scope > button, :scope > li')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 12 && r.height > 12;
  });
}

function slottanIkonOku(slotEl) {
  if (!slotEl) return null;
  const img = slotEl.querySelector('img');
  if (img && img.src) return { tip: 'img', src: img.src };
  const tum = [slotEl, ...slotEl.querySelectorAll('div, span, i')];
  for (const el of tum) {
    const bg = getComputedStyle(el).backgroundImage;
    if (bg && bg !== 'none' && bg.includes('url(')) return { tip: 'bg', bg };
  }
  return null;
}

function solBariGizliTut(gizle) {
  const bar = gercekSolBarEl;
  if (!bar || !bar.isConnected) return;
  if (gizle) {
    bar.style.setProperty('opacity', '0', 'important');
    bar.style.setProperty('pointer-events', 'none', 'important');
    bar.style.setProperty('position', 'fixed', 'important');
    bar.style.setProperty('left', '-999px', 'important');
  } else {
    bar.style.removeProperty('opacity');
    bar.style.removeProperty('pointer-events');
    bar.style.removeProperty('position');
    bar.style.removeProperty('left');
  }
}

const YAY_KOORD = [
  { x: 14, y: 120 }, { x: 24, y: 74 }, { x: 52, y: 36 }, { x: 96, y: 14 },
  { x: 144, y: 18 }, { x: 64, y: 116 }, { x: 84, y: 74 }, { x: 128, y: 66 },
];

function daireselSlotlariCiz() {
  const halka = document.getElementById('ko-dairesel-halka');
  if (!halka) return;
  const gercekSlotlar = gercekSlotlariAl();
  halka.innerHTML = '';

  const kilicRBtn = document.createElement('button');
  kilicRBtn.type = 'button';
  kilicRBtn.textContent = '⚔';
  kilicRBtn.style.cssText = 'position:absolute;left:102px;top:112px;width:52px;height:52px;border-radius:50%;border:2px solid #d4af37;background:radial-gradient(circle at 35% 30%,#3a2f18,#141720);color:#ffd54f;font-size:20px;font-weight:700;touch-action:manipulation;';
  kilicRBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!padState.locked) return; e.preventDefault(); tusGonder('r'); });
  halka.append(kilicRBtn);

  const zBtn = document.createElement('button');
  zBtn.type = 'button';
  zBtn.textContent = 'Z';
  zBtn.style.cssText = 'position:absolute;left:154px;top:84px;width:44px;height:44px;border-radius:50%;border:2.5px solid #ffd54f;background:radial-gradient(circle at 35% 25%,#4a3714,#1b2232 65%,#0d1017 100%);color:#fff3c4;font-size:16px;font-weight:900;touch-action:manipulation;';
  zBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!padState.locked) return; e.preventDefault(); tusGonder('z'); });
  halka.append(zBtn);

  padState.slotEsleme.forEach((gercekIdx, idx) => {
    const pos = YAY_KOORD[idx];
    const hedefSlot = gercekSlotlar[gercekIdx];
    const ikon = slottanIkonOku(hedefSlot);
    const tusLabel = gercekIdx === 9 ? '0' : String(gercekIdx + 1);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.slotIdx = String(idx);
    btn.style.cssText = `position:absolute;left:${pos.x}px;top:${pos.y}px;width:38px;height:38px;border-radius:50%;border:2px solid rgba(212,175,55,0.9);background:radial-gradient(circle at 30% 30%,#2a3142,#12161f);color:#fff;font-size:10px;font-weight:800;overflow:hidden;padding:0;touch-action:none;`;

    if (ikon?.tip === 'img') {
      const imgEl = document.createElement('img');
      imgEl.src = ikon.src;
      imgEl.style.cssText = 'width:100%;height:100%;object-fit:cover;pointer-events:none;';
      btn.append(imgEl);
    } else if (ikon?.tip === 'bg') {
      btn.style.backgroundImage = ikon.bg;
      btn.style.backgroundSize = 'cover';
      btn.style.backgroundPosition = 'center';
    } else {
      btn.textContent = tusLabel;
    }

    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (!padState.locked) { suruklenenSlotIdx = idx; btn.style.opacity = '0.55'; return; }
      if (hedefSlot) hedefSlot.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      tusGonder(tusLabel);
    });

    btn.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (!padState.locked && suruklenenSlotIdx !== null) {
        const hedefEl = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-slot-idx]');
        const hedefIdx = hedefEl ? Number(hedefEl.dataset.slotIdx) : null;
        if (hedefIdx !== null && hedefIdx !== suruklenenSlotIdx) {
          const tmp = padState.slotEsleme[suruklenenSlotIdx];
          padState.slotEsleme[suruklenenSlotIdx] = padState.slotEsleme[hedefIdx];
          padState.slotEsleme[hedefIdx] = tmp;
          padDurumYaz();
        }
        suruklenenSlotIdx = null;
        daireselSlotlariCiz();
      }
    });

    btn.addEventListener('pointercancel', () => { suruklenenSlotIdx = null; });
    halka.append(btn);
  });
}

function daireselAlanSenkron(goster) {
  let alan = document.getElementById('ko-dairesel-alan');
  if (!alan) {
    alan = document.createElement('div');
    alan.id = 'ko-dairesel-alan';
    alan.style.cssText = `position:fixed;right:${padState.clusterPos.right}px;top:${padState.clusterPos.top}px;width:204px;z-index:9998;user-select:none;touch-action:none;display:none;`;
    alan.innerHTML = `<div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><button id="ko-dairesel-kilit-btn" type="button" style="padding:3px 7px;border-radius:7px;border:1px solid #d4af37;font-size:10px;font-weight:700;">🔒</button></div><div id="ko-dairesel-halka" style="position:relative;width:200px;height:172px;"></div>`;
    document.body.append(alan);
    alan.querySelector('#ko-dairesel-kilit-btn').addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      padState.locked = !padState.locked;
      padDurumYaz();
      daireselAlanSenkron(goster);
    });
  }
  alan.style.display = goster ? 'block' : 'none';
  if (goster) daireselSlotlariCiz();
}

export function tabletUygula({ state, acik = tabletAcik() } = {}) {
  if (state) aktifState = state;
  try { localStorage.setItem(ANAHTAR, acik ? '1' : '0'); } catch {}
  document.documentElement.classList.toggle('ko-tablet', acik);
  gmKutucugunuGizle();

  if (aynaTimer) { clearInterval(aynaTimer); aynaTimer = null; }
  const tik = () => {
    gmKutucugunuGizle();
    const iceride = oyunIcindeMi();
    lobiTabletAnahtariSenkron(!iceride);
    if (acik && iceride) {
      gercekSolBariBul();
      solBariGizliTut(true);
    } else {
      solBariGizliTut(false);
    }
    daireselAlanSenkron(acik && iceride);
  };

  tik();
  aynaTimer = setInterval(tik, 600);
  if (!acik && aktifState) aktifState.joy = null;
  dispatchEvent(new CustomEvent('ko-tablet', { detail: acik }));
}
