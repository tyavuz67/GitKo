// (7.11) GM tablet modu: dokunmatik ekranda oyunu klavye / fare olmadan yönetmek için.
const ANAHTAR = 'ko-gm-tablet';
const PAD_DEPO_ANAHTAR = 'ko-mobile-skill-pad-v6';
const TOPLAM_SAYFA = 8;

// Soldaki dikey skill bar için olası seçiciler (gerekirse oyundaki gerçek id/class eklenebilir)
const SOL_BAR_SECICILER = [
  '#skill-bar',
  '#skillbar',
  '#sol-skill',
  '#sol-skill-bar',
  '#left-skill',
  '#left-skillbar',
  '#quickslot-left',
  '.skill-bar',
  '.skillbar',
  '.sol-skill',
  '[id*="skill" i][class*="left" i]',
  '[id*="left" i][class*="skill" i]',
  '[class*="skill-slot" i]',
  '[class*="skillslot" i]',
];

const SKILL_VE_POT_HAVUZU = [
  // Temel / Sınıf Skill tuşları
  { name: 'Skill 1 (Stroke)', key: '1', badge: '1', tip: 'skill' },
  { name: 'Skill 2 (Slash)', key: '2', badge: '2', tip: 'skill' },
  { name: 'Skill 3 (Crash)', key: '3', badge: '3', tip: 'skill' },
  { name: 'Skill 4 (Dribble)', key: '4', badge: '4', tip: 'skill' },
  { name: 'Skill 5 (Defense)', key: '5', badge: '5', tip: 'skill' },
  { name: 'Skill 6', key: '6', badge: '6', tip: 'skill' },
  { name: 'Skill 7', key: '7', badge: '7', tip: 'skill' },
  { name: 'Skill 8', key: '8', badge: '8', tip: 'skill' },
  { name: 'Skill 9', key: '9', badge: '9', tip: 'skill' },
  { name: 'Skill 0', key: '0', badge: '0', tip: 'skill' },
  // F tuşları (pot / skill kısayolları)
  { name: 'HP Pot (F1)', key: 'F1', badge: 'HP', tip: 'pot' },
  { name: 'MP Pot (F2)', key: 'F2', badge: 'MP', tip: 'pot' },
  { name: 'F3', key: 'F3', badge: 'F3', tip: 'skill' },
  { name: 'F4', key: 'F4', badge: 'F4', tip: 'skill' },
  { name: 'F5', key: 'F5', badge: 'F5', tip: 'skill' },
  { name: 'F6', key: 'F6', badge: 'F6', tip: 'skill' },
];

function sayfaVarsayilan(sayfaNo) {
  if (sayfaNo === 2) {
    return [
      { name: 'Skill 1', key: '1', badge: '1', tip: 'skill' },
      { name: 'Skill 2', key: '2', badge: '2', tip: 'skill' },
      { name: 'Skill 3', key: '3', badge: '3', tip: 'skill' },
      { name: 'Skill 4', key: '4', badge: '4', tip: 'skill' },
      { name: 'Skill 5', key: '5', badge: '5', tip: 'skill' },
      { name: 'HP Pot (F1)', key: 'F1', badge: 'HP', tip: 'pot' },
      { name: 'MP Pot (F2)', key: 'F2', badge: 'MP', tip: 'pot' },
      { name: 'Skill 6', key: '6', badge: '6', tip: 'skill' },
    ];
  }
  const start = ((sayfaNo - 1) * 2) % 10;
  return Array.from({ length: 8 }, (_, idx) => {
    const val = String((start + idx) % 10);
    return { name: `Skill ${val}`, key: val, badge: val, tip: 'skill' };
  });
}

function varsayilanDurum() {
  const pages = {};
  for (let p = 1; p <= TOPLAM_SAYFA; p++) pages[p] = sayfaVarsayilan(p);
  return {
    locked: true,
    kPanelOpen: false,
    activeCategory: 'All',
    activePage: 2,
    scale: 1,
    clusterPos: { right: 16, top: 118 },
    pages,
  };
}

function padDurumOku() {
  const def = varsayilanDurum();
  try {
    const raw = JSON.parse(localStorage.getItem(PAD_DEPO_ANAHTAR) || 'null');
    if (!raw) return def;
    const pages = { ...def.pages };
    for (let p = 1; p <= TOPLAM_SAYFA; p++) {
      if (Array.isArray(raw.pages?.[p]) && raw.pages[p].length) {
        pages[p] = raw.pages[p];
      }
    }
    const parsedScale = Number(raw.scale);
    const scale = Number.isFinite(parsedScale) ? Math.max(0.7, Math.min(1.35, parsedScale)) : 1;
    return {
      ...def,
      ...raw,
      activePage: Math.max(1, Math.min(TOPLAM_SAYFA, Number(raw.activePage) || 2)),
      scale,
      clusterPos: { ...def.clusterPos, ...(raw.clusterPos || {}) },
      pages,
    };
  } catch {
    return def;
  }
}

function padDurumYaz() {
  try {
    localStorage.setItem(PAD_DEPO_ANAHTAR, JSON.stringify(padState));
  } catch {}
}

const padState = padDurumOku();
let secilenSlotIdx = null;
const gizlenenSolBarlar = new Map();

export const tabletAcik = () => {
  try {
    return localStorage.getItem(ANAHTAR) === '1';
  } catch {
    return false;
  }
};

let jest = null, kumanda = null, hover = null, joyApi = null, mobilPanelTemizle = null;

function oyunIcindeMi() {
  if (document.getElementById('lobi')) return false;
  const bodyText = document.body ? document.body.innerText || '' : '';
  const lobiMetinleri = [
    'Select Server',
    'Select Character',
    'Create Character',
    'Select Nation',
    'Solo Offline Mode',
  ];
  if (lobiMetinleri.some((m) => bodyText.includes(m))) return false;

  return (
    bodyText.includes('EXP:') ||
    bodyText.includes('Moradon') ||
    Boolean(
      document.querySelector(
        '[id*="minimap" i], [class*="minimap" i], [id*="exp" i], [class*="exp" i], [id*="hp" i]'
      )
    )
  );
}

function tus(code, key) {
  const ev = { code, key, bubbles: true, cancelable: true };
  document.activeElement?.blur?.();
  document.dispatchEvent(new KeyboardEvent('keydown', ev));
  document.dispatchEvent(new KeyboardEvent('keyup', ev));
}

function skillTusuGonder(deger) {
  if (!deger) return;
  if (/^F[1-9]$/.test(deger)) return tus(deger, deger);
  if (/^[0-9]$/.test(deger)) return tus(`Digit${deger}`, deger);
  return tus(deger, deger);
}

export const tamEkranda = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export function tamEkranDegis() {
  const d = document, e = d.documentElement;
  try {
    if (tamEkranda()) return (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
    const r = (e.requestFullscreen || e.webkitRequestFullscreen)?.call(e, { navigationUI: 'hide' });
    r?.catch?.(() => {});
  } catch {}
}

// Soldaki skill barı gizle / geri aç
function solSkillBarSenkron(gizle) {
  let styleTag = document.getElementById('ko-sol-skill-gizle-stil');
  if (gizle) {
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'ko-sol-skill-gizle-stil';
      styleTag.textContent = `
        html.ko-tablet ${SOL_BAR_SECICILER.join(', html.ko-tablet ')} {
          display: none !important;
          visibility: hidden !important;
          pointer-events: none !important;
        }
      `;
      document.head.append(styleTag);
    }

    document.querySelectorAll(SOL_BAR_SECICILER.join(',')).forEach((el) => {
      if (el.closest('#ko-dairesel-alan, #ko-k-skill-panel, #ko-ezh-grubu')) return;
      if (!gizlenenSolBarlar.has(el)) {
        gizlenenSolBarlar.set(el, {
          display: el.style.display || '',
          visibility: el.style.visibility || '',
        });
      }
      el.style.setProperty('display', 'none', 'important');
      el.style.setProperty('visibility', 'hidden', 'important');
    });
  } else {
    styleTag?.remove();
    gizlenenSolBarlar.forEach((onceki, el) => {
      if (el && el.isConnected) {
        el.style.display = onceki.display;
        el.style.visibility = onceki.visibility;
      }
    });
    gizlenenSolBarlar.clear();
  }
}

export function tabletUygula({ state, acik = tabletAcik() } = {}) {
  try { localStorage.setItem(ANAHTAR, acik ? '1' : '0'); } catch {}
  document.documentElement.classList.toggle('ko-tablet', acik);
  const vp = document.querySelector('meta[name=viewport]');
  if (vp) {
    vp.content = acik
      ? 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'
      : 'width=device-width,initial-scale=1';
  }
  if (acik && state) {
    jestKur(state);
    kumandaKur(state);
    hoverKur();
    mobilKontrollerKur();
  } else if (!acik) {
    jest?.(); jest = null;
    kumanda?.(); kumanda = null;
    hover?.(); hover = null;
    mobilPanelTemizle?.(); mobilPanelTemizle = null;
    solSkillBarSenkron(false);
    if (state) state.joy = null;
  }
  dispatchEvent(new CustomEvent('ko-tablet', { detail: acik }));
}

function jestKur(state) {
  if (jest) return;
  const cv = document.getElementById('sahne'); if (!cv) return;
  const P = new Map(); let onceki = null, uzun = null, mod = null, sonTik = null, sonDokunus = 0;
  let J = null;
  const ozet = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const uzunIptal = () => { clearTimeout(uzun); uzun = null; };
  const fare = (tip, button, x, y, extra = {}) => cv.dispatchEvent(new PointerEvent(tip, { pointerId: 9071, pointerType: 'mouse', isPrimary: false, button, buttons: tip === 'pointerdown' ? (button === 2 ? 2 : 1) : 0, clientX: x, clientY: y, bubbles: true, cancelable: true, ...extra }));
  const tikla = (button, x, y) => { fare('pointerdown', button, x, y); fare('pointerup', button, x, y); };
  const indir = (e) => {
    if (e.pointerType !== 'touch') return;
    e.stopImmediatePropagation(); e.preventDefault(); sonDokunus = performance.now();
    if (!J && joyApi && (!P.size || mod === 'kamera') && e.clientX < innerWidth * 0.4) {
      J = { id: e.pointerId, x0: e.clientX, y0: e.clientY, oyna: false }; joyApi.bas(e.clientX, e.clientY); return;
    }
    P.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY });
    if (P.size === 1) {
      mod = null; uzunIptal();
      const id = e.pointerId, x = e.clientX, y = e.clientY;
      uzun = setTimeout(() => { uzun = null; if (P.size === 1 && P.has(id) && !mod) { mod = 'sag'; tikla(2, x, y); navigator.vibrate?.(15); } }, 550);
    } else { uzunIptal(); mod = 'iki'; onceki = ozet(); }
  };
  const oynat = (e) => {
    if (J && e.pointerId === J.id) { e.stopImmediatePropagation(); e.preventDefault(); if (!J.oyna && Math.hypot(e.clientX - J.x0, e.clientY - J.y0) > 8) J.oyna = true; if (J.oyna) joyApi?.it(e.clientX, e.clientY); return; }
    const p = P.get(e.pointerId); if (!p) return;
    e.stopImmediatePropagation(); e.preventDefault();
    p.x = e.clientX; p.y = e.clientY;
    if (P.size >= 2 && onceki) {
      const s = ozet();
      if (onceki.d > 10 && s.d > 10) state.camDist = Math.max(3, Math.min(12, state.camDist * (onceki.d / s.d)));
      state.camYaw += (s.x - onceki.x) * 0.006;
      state.camPitch = Math.max(0.05, Math.min(1.4, state.camPitch + (s.y - onceki.y) * 0.004));
      onceki = s; return;
    }
    if (!mod && Math.hypot(p.x - p.x0, p.y - p.y0) > 10) { mod = 'kamera'; uzunIptal(); }
    if (mod === 'kamera') {
      state.camYaw += (p.x - p.lx) * 0.0065;
      state.camPitch = Math.max(0.05, Math.min(1.4, state.camPitch + (p.y - p.ly) * 0.0045));
    }
    p.lx = p.x; p.ly = p.y;
  };
  const kaldir = (e) => {
    if (J && e.pointerId === J.id) {
      e.stopImmediatePropagation(); const j = J; J = null; joyApi?.birak();
      if (!j.oyna && e.type === 'pointerup') tikla(0, j.x0, j.y0);
      return;
    }
    const p = P.get(e.pointerId); if (!p) return;
    e.stopImmediatePropagation(); P.delete(e.pointerId);
    if (P.size === 1) { onceki = null; const q = [...P.values()][0]; q.lx = q.x; q.ly = q.y; return; }
    if (P.size) return;
    uzunIptal(); onceki = null;
    if (mod === null && e.type === 'pointerup') {
      const t = performance.now(), cift = sonTik && t - sonTik.t < 380 && Math.hypot(p.x0 - sonTik.x, p.y0 - sonTik.y) < 32;
      tikla(0, p.x0, p.y0);
      if (cift) { cv.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, clientX: p.x0, clientY: p.y0, button: 0, detail: 2 })); sonTik = null; }
      else sonTik = { t, x: p.x0, y: p.y0 };
    }
    mod = null;
  };
  const dbl = (e) => { if (e.isTrusted && performance.now() - sonDokunus < 800) e.stopImmediatePropagation(); };
  const ac = [['pointerdown', indir], ['pointermove', oynat], ['pointerup', kaldir], ['pointercancel', kaldir], ['dblclick', dbl]];
  for (const [t, f] of ac) cv.addEventListener(t, f, true);
  jest = () => { uzunIptal(); J = null; joyApi?.birak(); for (const [t, f] of ac) cv.removeEventListener(t, f, true); };
}

function kumandaKur(state) {
  if (kumanda) return;
  const joy = document.createElement('div'); joy.id = 'ko-joy'; joy.innerHTML = '<i></i>';
  const tuslar = document.createElement('div'); tuslar.id = 'ko-atak';
  tuslar.innerHTML = '<button data-k="KeyZ" title="Target (Z)">Z</button><button data-k="KeyR" class="r" title="Attack (R)">R</button>';
  const top = joy.firstChild; let mx = 0, my = 0;
  const R = () => (joy.offsetWidth || 150) * 0.38;
  const birak = () => { state.joy = null; top.style.transform = ''; joy.classList.remove('aktif'); };
  joyApi = {
    bas(x, y) { mx = x; my = y; joy.style.left = x + 'px'; joy.style.top = y + 'px'; top.style.transform = ''; joy.classList.add('aktif'); },
    it(x, y) {
      const dx = x - mx, dy = y - my, r = R(), L = Math.hypot(dx, dy), k = L > r ? r / L : 1;
      top.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      state.joy = L < r * 0.18 ? null : { x: dx * k / r, y: -dy * k / r };
    },
    birak,
  };
  tuslar.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]'); e.stopPropagation(); e.preventDefault(); if (!b) return;
    b.classList.add('basili'); setTimeout(() => b.classList.remove('basili'), 140);
    tus(b.dataset.k, b.dataset.k.slice(3).toLowerCase()); navigator.vibrate?.(8);
  });
  tuslar.addEventListener('click', (e) => e.stopPropagation());
  document.body.append(joy, tuslar);
  kumanda = () => { birak(); joyApi = null; joy.remove(); tuslar.remove(); };
}

function hoverKur() {
  if (hover) return;
  let bas = null;
  const indir = (e) => { if (e.pointerType === 'touch') bas = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
  const kaldir = (e) => {
    if (e.pointerType !== 'touch' || !bas || bas.id !== e.pointerId) return;
    const b = bas; bas = null; if (Math.hypot(e.clientX - b.x, e.clientY - b.y) > 10) return;
    setTimeout(() => {
      const el = document.elementFromPoint(e.clientX, e.clientY); if (!el || el.id === 'sahne') return;
      if (el.closest('.inv-esya') && !el.closest('.ko-drop') || el.closest('#ko-joy, #ko-atak, #ko-dairesel-alan, #ko-ezh-grubu, #ko-k-skill-panel')) return;
      const o = { pointerId: 9072, pointerType: 'mouse', isPrimary: true, clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true, buttons: 0 };
      el.dispatchEvent(new PointerEvent('pointerover', o)); el.dispatchEvent(new PointerEvent('pointermove', o));
      el.dispatchEvent(new MouseEvent('mouseover', o)); el.dispatchEvent(new MouseEvent('mousemove', o));
    }, 0);
  };
  addEventListener('pointerdown', indir, true); addEventListener('pointerup', kaldir, true);
  hover = () => { removeEventListener('pointerdown', indir, true); removeEventListener('pointerup', kaldir, true); };
}

function olcekUygula() {
  const alan = document.getElementById('ko-dairesel-alan');
  if (alan) {
    alan.style.transform = `scale(${padState.scale})`;
    alan.style.transformOrigin = 'top right';
  }
}

// Sağ üst grup: Göz (👁), Tam Ekran (⛶), H ve Boyut kaydırıcısı
function ezhGrubuSenkron(goster) {
  let grup = document.getElementById('ko-ezh-grubu');
  if (!grup) {
    grup = document.createElement('div');
    grup.id = 'ko-ezh-grubu';
    grup.style.cssText = `
      position: fixed;
      right: 12px;
      top: 48px;
      display: none;
      align-items: center;
      gap: 6px;
      z-index: 9999;
    `;

    const yanKutu = document.createElement('div');
    yanKutu.id = 'ko-ezh-yan-kutu';
    yanKutu.style.cssText = `
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(14, 17, 24, 0.88);
      border: 1.5px solid rgba(212, 175, 55, 0.7);
    `;

    const yuvarlakBtn = (etiket, baslik, onBas) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = etiket;
      b.title = baslik;
      b.style.cssText = `
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1.5px solid #d4af37;
        background: rgba(20, 25, 36, 0.95);
        color: #ffd54f;
        font-size: 13px;
        font-weight: 700;
        touch-action: manipulation;
      `;
      b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        onBas();
      });
      return b;
    };

    const boyutKaydirici = document.createElement('input');
    boyutKaydirici.type = 'range';
    boyutKaydirici.min = '0.7';
    boyutKaydirici.max = '1.35';
    boyutKaydirici.step = '0.05';
    boyutKaydirici.value = String(padState.scale);
    boyutKaydirici.title = 'Skill bar boyutu';
    boyutKaydirici.style.cssText = `
      width: 64px;
      height: 16px;
      accent-color: #ffd54f;
      cursor: pointer;
    `;
    boyutKaydirici.addEventListener('pointerdown', (e) => e.stopPropagation());
    boyutKaydirici.addEventListener('input', (e) => {
      padState.scale = Number(e.target.value) || 1;
      padDurumYaz();
      olcekUygula();
    });

    const boyutEtiket = document.createElement('span');
    boyutEtiket.textContent = 'Boyut';
    boyutEtiket.style.cssText = 'font-size:10px;font-weight:700;color:#ffd54f;padding:2px 6px;border-radius:6px;background:rgba(28,33,45,0.9);border:1px solid rgba(212,175,55,0.45);';

    yanKutu.append(
      yuvarlakBtn('👁', 'Arayüzü gizle / göster', () => {
        document.documentElement.classList.toggle('ko-tablet-ui-gizli');
      }),
      yuvarlakBtn('⛶', 'Tam ekran', () => {
        tamEkranDegis();
      }),
      yuvarlakBtn('H', 'H menüsü', () => {
        tus('KeyH', 'h');
      }),
      boyutKaydirici,
      boyutEtiket
    );

    grup.append(yanKutu);
    document.body.append(grup);
  }

  grup.style.display = goster ? 'flex' : 'none';
  olcekUygula();
}

// K tuşu ile açılan Skill & Pot Seçici Penceresi (sağdaki tuş alanının solunda)
function kSkillPanelSenkron() {
  let panel = document.getElementById('ko-k-skill-panel');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'ko-k-skill-panel';
    panel.style.cssText = `
      position: fixed;
      right: 226px;
      top: 50%;
      transform: translateY(-50%);
      width: 248px;
      display: none;
      flex-direction: column;
      border-radius: 10px;
      background: linear-gradient(180deg, #1d1a14, #101218);
      border: 2px solid #d4af37;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.85);
      color: #fff;
      z-index: 10000;
      user-select: none;
      overflow: hidden;
    `;

    const ustBar = document.createElement('div');
    ustBar.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 10px;
      background: linear-gradient(90deg, #3a2d14, #1c1810, #3a2d14);
      border-bottom: 1px solid rgba(212, 175, 55, 0.55);
    `;

    const baslik = document.createElement('span');
    baslik.id = 'ko-k-panel-baslik';
    baslik.style.cssText = 'font-size:11px;font-weight:800;color:#ffd54f;letter-spacing:0.3px;';

    const carpiBtn = document.createElement('button');
    carpiBtn.type = 'button';
    carpiBtn.textContent = '✕';
    carpiBtn.title = 'Kapat (K)';
    carpiBtn.style.cssText = `
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 1px solid #d4af37;
      background: #2b1714;
      color: #ffd54f;
      font-size: 10px;
      font-weight: 800;
    `;
    carpiBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      padState.kPanelOpen = false;
      secilenSlotIdx = null;
      tus('KeyK', 'k');
      kSkillPanelSenkron();
    });

    ustBar.append(baslik, carpiBtn);
    panel.append(ustBar);

    const sekmeler = document.createElement('div');
    sekmeler.id = 'ko-k-panel-sekmeler';
    sekmeler.style.cssText = 'display:flex;gap:4px;padding:6px 8px;background:rgba(12,14,20,0.9);border-bottom:1px solid rgba(212,175,55,0.25);';
    panel.append(sekmeler);

    const liste = document.createElement('div');
    liste.id = 'ko-k-panel-liste';
    liste.style.cssText = 'display:flex;flex-direction:column;gap:5px;padding:8px;max-height:215px;overflow-y:auto;';
    panel.append(liste);

    const altBar = document.createElement('div');
    altBar.style.cssText = 'padding:6px 8px;background:rgba(12,14,20,0.92);border-top:1px solid rgba(212,175,55,0.25);display:flex;justify-content:center;';

    const kapatBtn = document.createElement('button');
    kapatBtn.type = 'button';
    kapatBtn.textContent = 'Kapat (K)';
    kapatBtn.style.cssText = `
      width: 100%;
      height: 26px;
      border-radius: 6px;
      border: 1px solid #b55239;
      background: linear-gradient(180deg, #522219, #2b110c);
      color: #ffe0d8;
      font-size: 11px;
      font-weight: 800;
    `;
    kapatBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      padState.kPanelOpen = false;
      secilenSlotIdx = null;
      tus('KeyK', 'k');
      kSkillPanelSenkron();
    });

    altBar.append(kapatBtn);
    panel.append(altBar);
    document.body.append(panel);
  }

  if (!padState.kPanelOpen || secilenSlotIdx === null) {
    panel.style.display = 'none';
    return;
  }

  const baslik = document.getElementById('ko-k-panel-baslik');
  const sekmeler = document.getElementById('ko-k-panel-sekmeler');
  const liste = document.getElementById('ko-k-panel-liste');

  baslik.textContent = `K SEÇİCİ • Sayfa ${padState.activePage}/${TOPLAM_SAYFA} • Yuva ${secilenSlotIdx + 1}`;
  sekmeler.innerHTML = '';

  [
    { id: 'All', label: 'Tümü' },
    { id: 'skill', label: 'Skill' },
    { id: 'pot', label: 'Pot' },
  ].forEach((sek) => {
    const aktif = padState.activeCategory === sek.id;
    const sekBtn = document.createElement('button');
    sekBtn.type = 'button';
    sekBtn.textContent = sek.label;
    sekBtn.style.cssText = `
      flex: 1;
      height: 22px;
      border-radius: 5px;
      border: 1px solid ${aktif ? '#ffd54f' : 'rgba(212,175,55,0.35)'};
      background: ${aktif ? '#d4af37' : '#1b202c'};
      color: ${aktif ? '#111' : '#ffd54f'};
      font-size: 10px;
      font-weight: 800;
    `;
    sekBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      padState.activeCategory = sek.id;
      kSkillPanelSenkron();
    });
    sekmeler.append(sekBtn);
  });

  liste.innerHTML = '';
  const filtrelenen = SKILL_VE_POT_HAVUZU.filter(
    (item) => padState.activeCategory === 'All' || item.tip === padState.activeCategory
  );

  filtrelenen.forEach((sk) => {
    const satir = document.createElement('button');
    satir.type = 'button';
    satir.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 5px 8px;
      border-radius: 6px;
      border: 1px solid rgba(212, 175, 55, 0.45);
      background: linear-gradient(90deg, #242938, #171b24);
      color: #fff;
      touch-action: manipulation;
    `;

    const solGrup = document.createElement('span');
    solGrup.style.cssText = 'display:flex;align-items:center;gap:8px;';

    const ikon = document.createElement('span');
    ikon.textContent = sk.badge;
    ikon.style.cssText = `
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border: 1.5px solid ${sk.tip === 'pot' ? '#6be6a8' : '#ffd54f'};
      background: radial-gradient(circle at 30% 30%, ${sk.tip === 'pot' ? '#1c3b2c' : '#3a311e'}, #12151d);
      color: ${sk.tip === 'pot' ? '#a6ffd2' : '#ffd54f'};
      font-size: 9px;
      font-weight: 800;
    `;

    const ad = document.createElement('span');
    ad.textContent = sk.name;
    ad.style.cssText = 'font-size:11px;font-weight:700;color:#f3e5ab;';

    solGrup.append(ikon, ad);

    const ataEtiket = document.createElement('span');
    ataEtiket.textContent = 'Koy';
    ataEtiket.style.cssText = 'font-size:10px;font-weight:800;color:#ffd54f;';

    satir.append(solGrup, ataEtiket);
    satir.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      padState.pages[padState.activePage][secilenSlotIdx] = { ...sk };
      padDurumYaz();
      secilenSlotIdx = null;
      padState.kPanelOpen = false;
      panel.style.display = 'none';
      tus('KeyK', 'k');
      daireselSlotlariCiz();
      navigator.vibrate?.(10);
    });

    liste.append(satir);
  });

  panel.style.display = 'flex';
}

// Karesiz sağ dairesel skill yay koordinatları
const YAY_KOORD = [
  { x: 14, y: 120 },
  { x: 24, y: 74 },
  { x: 52, y: 36 },
  { x: 96, y: 14 },
  { x: 144, y: 18 },
  { x: 64, y: 116 },
  { x: 84, y: 74 },
  { x: 128, y: 66 },
];

function daireselSlotlariCiz() {
  const sayfaEtiket = document.getElementById('ko-dairesel-sayfa-yazi');
  const halka = document.getElementById('ko-dairesel-halka');
  if (!sayfaEtiket || !halka) return;

  sayfaEtiket.textContent = `${padState.activePage}/${TOPLAM_SAYFA}`;
  halka.innerHTML = '';

  // Sağ altta ana çift kılıç (R) butonu
  const kilicRBtn = document.createElement('button');
  kilicRBtn.type = 'button';
  kilicRBtn.textContent = '⚔';
  kilicRBtn.title = 'Attack (R)';
  kilicRBtn.style.cssText = `
    position: absolute;
    left: 102px;
    top: 112px;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    border: 2px solid #d4af37;
    background: radial-gradient(circle at 35% 30%, #3a2f18, #141720);
    color: #ffd54f;
    font-size: 20px;
    font-weight: 700;
    box-shadow: 0 4px 14px rgba(0,0,0,0.75);
    touch-action: manipulation;
  `;
  kilicRBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!padState.locked) return;
    e.preventDefault();
    tus('KeyR', 'r');
    navigator.vibrate?.(8);
  });
  halka.append(kilicRBtn);

  // Daha afilli, altın çerçeveli ve ışıltılı Z hedefleme butonu
  const zBtn = document.createElement('button');
  zBtn.type = 'button';
  zBtn.textContent = 'Z';
  zBtn.title = 'Target (Z)';
  zBtn.style.cssText = `
    position: absolute;
    left: 154px;
    top: 84px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 2.5px solid #ffd54f;
    background: radial-gradient(circle at 35% 25%, #4a3714, #1b2232 65%, #0d1017 100%);
    color: #fff3c4;
    font-size: 16px;
    font-weight: 900;
    text-shadow: 0 0 8px rgba(255, 213, 79, 0.9);
    box-shadow: 0 0 0 2px rgba(212, 175, 55, 0.35), 0 0 14px rgba(255, 213, 79, 0.45), 0 5px 14px rgba(0, 0, 0, 0.85);
    touch-action: manipulation;
  `;
  zBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!padState.locked) return;
    e.preventDefault();
    tus('KeyZ', 'z');
    navigator.vibrate?.(10);
  });
  halka.append(zBtn);

  // 8 skill/pot yuvası:
  // Kısa basışta atanmış skill/pot tuşunu gönderir; uzun basışta (450ms) K açıp skill/pot koyar.
  const slots = padState.pages[padState.activePage] || sayfaVarsayilan(padState.activePage);
  slots.slice(0, 8).forEach((slot, idx) => {
    const pos = YAY_KOORD[idx] || { x: 20, y: 20 };
    const isPot = slot.tip === 'pot';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = `${slot.name} (${slot.key}) - Koymak için basılı tut`;
    btn.textContent = slot.badge || slot.key;
    btn.style.cssText = `
      position: absolute;
      left: ${pos.x}px;
      top: ${pos.y}px;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1.5px solid ${isPot ? '#6be6a8' : 'rgba(212, 175, 55, 0.88)'};
      background: radial-gradient(circle at 30% 30%, ${isPot ? '#1c3b2c' : '#2a3142'}, #12161f);
      color: ${isPot ? '#b8ffd9' : '#fff'};
      font-size: 10px;
      font-weight: 800;
      box-shadow: 0 3px 10px rgba(0,0,0,0.72);
      touch-action: manipulation;
    `;

    let basiliTimer = null;
    let uzunBasildi = false;

    const temizleTimer = () => {
      if (basiliTimer) {
        clearTimeout(basiliTimer);
        basiliTimer = null;
      }
    };

    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (!padState.locked) return;
      e.preventDefault();
      uzunBasildi = false;
      temizleTimer();

      // Basılı tutunca K açılır ve bu yuvaya skill/pot koyma ekranı gelir
      basiliTimer = setTimeout(() => {
        basiliTimer = null;
        uzunBasildi = true;
        secilenSlotIdx = idx;
        padState.kPanelOpen = true;
        tus('KeyK', 'k');
        kSkillPanelSenkron();
        navigator.vibrate?.(12);
      }, 420);
    });

    btn.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      if (!padState.locked) return;
      e.preventDefault();
      temizleTimer();
      if (!uzunBasildi) {
        skillTusuGonder(slot.key);
        navigator.vibrate?.(6);
      }
    });

    btn.addEventListener('pointercancel', temizleTimer);
    btn.addEventListener('pointerleave', temizleTimer);

    halka.append(btn);
  });
}

// Karesiz şeffaf dairesel skill alanı (Seç butonu kaldırıldı)
function daireselAlanSenkron(goster) {
  let alan = document.getElementById('ko-dairesel-alan');
  if (!alan) {
    alan = document.createElement('div');
    alan.id = 'ko-dairesel-alan';
    alan.style.cssText = `
      position: fixed;
      right: ${padState.clusterPos.right}px;
      top: ${padState.clusterPos.top}px;
      width: 204px;
      background: transparent;
      border: none;
      z-index: 9998;
      user-select: none;
      touch-action: none;
      display: none;
    `;

    const ust = document.createElement('div');
    ust.style.cssText = 'display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-bottom:4px;';

    const sayfaGrubu = document.createElement('div');
    sayfaGrubu.style.cssText = `
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(14, 17, 24, 0.85);
      border: 1px solid rgba(212, 175, 55, 0.55);
    `;

    const oncekiBtn = document.createElement('button');
    oncekiBtn.type = 'button';
    oncekiBtn.textContent = '<';
    oncekiBtn.style.cssText = 'border:none;background:transparent;color:#ffd54f;font-size:11px;font-weight:800;padding:0 2px;';
    oncekiBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      padState.activePage = padState.activePage <= 1 ? TOPLAM_SAYFA : padState.activePage - 1;
      padDurumYaz();
      daireselSlotlariCiz();
    });

    const sayfaYazi = document.createElement('span');
    sayfaYazi.id = 'ko-dairesel-sayfa-yazi';
    sayfaYazi.style.cssText = 'font-size:10px;font-weight:700;color:#fff;';

    const sonrakiBtn = document.createElement('button');
    sonrakiBtn.type = 'button';
    sonrakiBtn.textContent = '>';
    sonrakiBtn.style.cssText = 'border:none;background:transparent;color:#ffd54f;font-size:11px;font-weight:800;padding:0 2px;';
    sonrakiBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      padState.activePage = padState.activePage >= TOPLAM_SAYFA ? 1 : padState.activePage + 1;
      padDurumYaz();
      daireselSlotlariCiz();
    });

    sayfaGrubu.append(oncekiBtn, sayfaYazi, sonrakiBtn);

    const kilitBtn = document.createElement('button');
    kilitBtn.type = 'button';
    kilitBtn.id = 'ko-dairesel-kilit-btn';
    kilitBtn.style.cssText = 'padding:3px 7px;border-radius:7px;border:1px solid #d4af37;font-size:10px;font-weight:700;';
    kilitBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      padState.locked = !padState.locked;
      padDurumYaz();
      daireselAlanSenkron(goster);
    });

    ust.append(sayfaGrubu, kilitBtn);
    alan.append(ust);

    const halka = document.createElement('div');
    halka.id = 'ko-dairesel-halka';
    halka.style.cssText = 'position:relative;width:200px;height:172px;';
    alan.append(halka);

    let surukleniyor = false, sx = 0, sy = 0, sr = padState.clusterPos.right, st = padState.clusterPos.top;
    alan.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (padState.locked || e.target.closest('button')) return;
      surukleniyor = true;
      sx = e.clientX;
      sy = e.clientY;
      sr = padState.clusterPos.right;
      st = padState.clusterPos.top;
      alan.setPointerCapture(e.pointerId);
    });
    alan.addEventListener('pointermove', (e) => {
      if (!surukleniyor || padState.locked) return;
      padState.clusterPos.right = Math.max(4, Math.min(window.innerWidth - 210, sr - (e.clientX - sx)));
      padState.clusterPos.top = Math.max(4, Math.min(window.innerHeight - 200, st + (e.clientY - sy)));
      alan.style.right = `${padState.clusterPos.right}px`;
      alan.style.top = `${padState.clusterPos.top}px`;
    });
    alan.addEventListener('pointerup', () => {
      if (!surukleniyor) return;
      surukleniyor = false;
      padDurumYaz();
    });

    document.body.append(alan);
  }

  alan.style.display = goster ? 'block' : 'none';
  alan.style.outline = padState.locked ? 'none' : '1.5px dashed rgba(255, 213, 79, 0.6)';

  const kilitBtn = document.getElementById('ko-dairesel-kilit-btn');
  if (kilitBtn) {
    kilitBtn.textContent = padState.locked ? '🔒' : '🔓';
    kilitBtn.title = padState.locked ? 'Konum kilitli' : 'Sürükleyerek taşı';
    kilitBtn.style.background = padState.locked ? 'rgba(20, 25, 36, 0.9)' : '#d4af37';
    kilitBtn.style.color = padState.locked ? '#ffd54f' : '#111';
  }

  daireselSlotlariCiz();
  olcekUygula();
}

function mobilKontrollerKur() {
  if (mobilPanelTemizle) return;
  let guncellemeBekliyor = false;

  const guncelle = () => {
    guncellemeBekliyor = false;
    const aktifOyun = tabletAcik() && oyunIcindeMi();
    solSkillBarSenkron(aktifOyun);
    ezhGrubuSenkron(aktifOyun);
    daireselAlanSenkron(aktifOyun);
    kSkillPanelSenkron();
    const eskiAtak = document.getElementById('ko-atak');
    if (eskiAtak) eskiAtak.style.display = aktifOyun ? 'none' : '';
  };

  const zamanla = () => {
    if (guncellemeBekliyor) return;
    guncellemeBekliyor = true;
    requestAnimationFrame(guncelle);
  };

  guncelle();
  const iv = setInterval(guncelle, 1200);
  window.addEventListener('popstate', zamanla);
  window.addEventListener('hashchange', zamanla);

  mobilPanelTemizle = () => {
    clearInterval(iv);
    window.removeEventListener('popstate', zamanla);
    window.removeEventListener('hashchange', zamanla);
    solSkillBarSenkron(false);
    document.getElementById('ko-ezh-grubu')?.remove();
    document.getElementById('ko-dairesel-alan')?.remove();
    document.getElementById('ko-k-skill-panel')?.remove();
    const eskiAtak = document.getElementById('ko-atak');
    if (eskiAtak) eskiAtak.style.display = '';
  };
}
