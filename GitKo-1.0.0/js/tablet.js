// (7.11) GM tablet modu (GM paneli → Ayarlar → Tablet modu): dokunmatik ekranda oyunu klavye / fare olmadan yönetmek için.
const ANAHTAR = 'ko-gm-tablet';
const PAD_DEPO_ANAHTAR = 'ko-mobile-skill-pad-v3';
const TOPLAM_SAYFA = 8;

const SKILL_HAVUZU = [
  { name: 'Skill 1', key: '1', badge: '1' },
  { name: 'Skill 2', key: '2', badge: '2' },
  { name: 'Skill 3', key: '3', badge: '3' },
  { name: 'Skill 4', key: '4', badge: '4' },
  { name: 'Skill 5', key: '5', badge: '5' },
  { name: 'Skill 6', key: '6', badge: '6' },
  { name: 'Skill 7', key: '7', badge: '7' },
  { name: 'Skill 8', key: '8', badge: '8' },
  { name: 'Skill 9', key: '9', badge: '9' },
  { name: 'Skill 0', key: '0', badge: '0' },
  { name: 'F1', key: 'F1', badge: 'F1' },
  { name: 'F2', key: 'F2', badge: 'F2' },
  { name: 'F3', key: 'F3', badge: 'F3' },
  { name: 'F4', key: 'F4', badge: 'F4' },
  { name: 'F5', key: 'F5', badge: 'F5' },
  { name: 'F6', key: 'F6', badge: 'F6' },
  { name: 'F7', key: 'F7', badge: 'F7' },
  { name: 'F8', key: 'F8', badge: 'F8' },
  { name: 'F9', key: 'F9', badge: 'F9' },
];

function sayfaVarsayilan(sayfaNo) {
  if (sayfaNo === 1) {
    return [
      { name: 'Skill 1', key: '1', badge: '1' },
      { name: 'Skill 2', key: '2', badge: '2' },
      { name: 'Skill 3', key: '3', badge: '3' },
      { name: 'Skill 4', key: '4', badge: '4' },
      { name: 'Skill 5', key: '5', badge: '5' },
      { name: 'Skill 6', key: '6', badge: '6' },
      { name: 'F1', key: 'F1', badge: 'F1' },
      { name: 'F2', key: 'F2', badge: 'F2' },
    ];
  }
  const start = ((sayfaNo - 1) * 2) % 10;
  return Array.from({ length: 8 }, (_, idx) => {
    const val = String((start + idx) % 10);
    return { name: `Skill ${val}`, key: val, badge: val };
  });
}

function varsayilanDurum() {
  const pages = {};
  for (let p = 1; p <= TOPLAM_SAYFA; p++) pages[p] = sayfaVarsayilan(p);
  return {
    locked: true,
    pickMode: false,
    ezhOpen: true,
    activePage: 1,
    scale: 1,
    clusterPos: { right: 20, top: 132 },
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
    const scale = Number.isFinite(parsedScale) ? Math.max(0.7, Math.min(1.4, parsedScale)) : 1;
    return {
      ...def,
      ...raw,
      activePage: Math.max(1, Math.min(TOPLAM_SAYFA, Number(raw.activePage) || 1)),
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

export const tabletAcik = () => { try { return localStorage.getItem(ANAHTAR) === '1'; } catch { return false; } };
let serit = null, jest = null, kumanda = null, hover = null, joyApi = null, mobilPanelTemizle = null;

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

export function tabletUygula({ state, acik = tabletAcik() } = {}) {
  try { localStorage.setItem(ANAHTAR, acik ? '1' : '0'); } catch {}
  document.documentElement.classList.toggle('ko-tablet', acik);
  const vp = document.querySelector('meta[name=viewport]');
  if (vp) vp.content = acik ? 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover' : 'width=device-width,initial-scale=1';
  if (acik && state) {
    //seritKur(state);
    jestKur(state);
    kumandaKur(state);
    hoverKur();
    mobilKontrollerKur();
  } else if (!acik) {
    serit?.remove(); serit = null;
    jest?.(); jest = null;
    kumanda?.(); kumanda = null;
    hover?.(); hover = null;
    mobilPanelTemizle?.(); mobilPanelTemizle = null;
    if (state) state.joy = null;
  }
  dispatchEvent(new CustomEvent('ko-tablet', { detail: acik }));
}

function seritKur(state) {
  if (serit?.isConnected) return;
  serit = document.createElement('div'); serit.id = 'ko-tablet-serit';
  serit.innerHTML = [['gm', 'GM', 'GM paneli'], ['sohbet', '💬', 'Sohbet / GM komutu'], ['h', 'H', 'H menüsü (komutlar)'], ['esc', 'Esc', 'Açık pencereyi kapat'], ['tam', '⛶', 'Tam ekran'], ['ui', '👁', 'Arayüzü gizle / göster']]
    .map(([k, t, ip]) => `<button data-k="${k}" title="${ip}">${t}</button>`).join('');
  serit.addEventListener('pointerdown', (e) => e.stopPropagation());
  serit.addEventListener('click', (e) => {
    const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
    if (k === 'gm') return state?.gmWin?.toggle?.();
    if (k === 'sohbet') { const i = document.getElementById('sohbet-giris'); if (i) { i.closest('[hidden]')?.removeAttribute('hidden'); i.focus(); } return; }
    if (k === 'h') return tus('KeyH', 'h');
    if (k === 'esc') return tus('Escape', 'Escape');
    if (k === 'tam') return tamEkranDegis();
    if (k === 'ui') document.documentElement.classList.toggle('ko-tablet-ui-gizli');
  });
  document.body.append(serit);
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
      if (el.closest('.inv-esya') && !el.closest('.ko-drop') || el.closest('#ko-tablet-serit, #ko-joy, #ko-atak, #ko-dairesel-kutu, #ko-ezh-grubu')) return;
      const o = { pointerId: 9072, pointerType: 'mouse', isPrimary: true, clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true, buttons: 0 };
      el.dispatchEvent(new PointerEvent('pointerover', o)); el.dispatchEvent(new PointerEvent('pointermove', o));
      el.dispatchEvent(new MouseEvent('mouseover', o)); el.dispatchEvent(new MouseEvent('mousemove', o));
    }, 0);
  };
  addEventListener('pointerdown', indir, true); addEventListener('pointerup', kaldir, true);
  hover = () => { removeEventListener('pointerdown', indir, true); removeEventListener('pointerup', kaldir, true); };
}

function olcekUygula() {
  const kutu = document.getElementById('ko-dairesel-kutu');
  if (kutu) {
    kutu.style.transform = `scale(${padState.scale})`;
    kutu.style.transformOrigin = 'top right';
  }
  const yanKutu = document.getElementById('ko-ezh-yan-kutu');
  if (yanKutu) {
    yanKutu.style.transform = `scale(${padState.scale})`;
    yanKutu.style.transformOrigin = 'top right';
  }
}

// Sağ üst grup: Göz (👁), Büyüt (⛶), H ve Boyut kaydırıcısı yan yana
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
      gap: 5px;
      padding: 3px 6px;
      border-radius: 999px;
      background: rgba(14, 17, 24, 0.85);
      border: 1px solid rgba(212, 175, 55, 0.55);
    `;

    const yuvarlakBtn = (etiket, baslik, onBas) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = etiket;
      b.title = baslik;
      b.style.cssText = `
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 1.5px solid #d4af37;
        background: rgba(20, 25, 36, 0.95);
        color: #ffd54f;
        font-size: 12px;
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
    boyutKaydirici.title = 'Buton boyutu';
    boyutKaydirici.style.cssText = `
      width: 58px;
      height: 16px;
      accent-color: #d4af37;
      cursor: pointer;
    `;
    boyutKaydirici.addEventListener('pointerdown', (e) => e.stopPropagation());
    boyutKaydirici.addEventListener('input', (e) => {
      padState.scale = Number(e.target.value) || 1;
      padDurumYaz();
      olcekUygula();
    });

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
      boyutKaydirici
    );

    const anaTetik = document.createElement('button');
    anaTetik.type = 'button';
    anaTetik.id = 'ko-ezh-tetik';
    anaTetik.textContent = '👁/H';
    anaTetik.title = 'Göz, Büyüt ve H grubunu aç/kapat';
    anaTetik.style.cssText = `
      height: 26px;
      padding: 0 8px;
      border-radius: 7px;
      border: 1px solid #d4af37;
      font-size: 10px;
      font-weight: 700;
      touch-action: manipulation;
    `;
    anaTetik.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      padState.ezhOpen = !padState.ezhOpen;
      padDurumYaz();
      ezhGrubuSenkron(oyunIcindeMi() && tabletAcik());
    });

    grup.append(yanKutu, anaTetik);
    document.body.append(grup);
  }

  const yanKutu = document.getElementById('ko-ezh-yan-kutu');
  const anaTetik = document.getElementById('ko-ezh-tetik');
  grup.style.display = goster ? 'flex' : 'none';
  if (yanKutu) yanKutu.style.display = goster && padState.ezhOpen ? 'flex' : 'none';
  if (anaTetik) {
    anaTetik.style.background = padState.ezhOpen ? '#d4af37' : 'rgba(16, 20, 28, 0.92)';
    anaTetik.style.color = padState.ezhOpen ? '#111' : '#ffd54f';
  }
  olcekUygula();
}

// Skill seçme penceresi (0-9 ve F1-F9)
function skillSeciciSenkron() {
  let modal = document.getElementById('ko-skill-secici-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'ko-skill-secici-modal';
    modal.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.78);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 10000;
      padding: 14px;
    `;

    const kart = document.createElement('div');
    kart.style.cssText = `
      width: 100%;
      max-width: 320px;
      max-height: 78vh;
      overflow-y: auto;
      background: #161a24;
      border: 1px solid #d4af37;
      border-radius: 12px;
      padding: 10px;
      color: #fff;
    `;

    const baslik = document.createElement('div');
    baslik.id = 'ko-skill-secici-baslik';
    baslik.style.cssText = 'font-size:12px;font-weight:700;color:#ffd54f;margin-bottom:8px;';
    kart.append(baslik);

    const liste = document.createElement('div');
    liste.id = 'ko-skill-secici-liste';
    liste.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;';
    kart.append(liste);

    const kapat = document.createElement('button');
    kapat.type = 'button';
    kapat.textContent = 'Kapat';
    kapat.style.cssText = `
      margin-top: 8px;
      width: 100%;
      height: 30px;
      border-radius: 7px;
      border: 1px solid #666;
      background: #252b39;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
    `;
    kapat.addEventListener('click', () => {
      secilenSlotIdx = null;
      modal.style.display = 'none';
    });
    kart.append(kapat);

    modal.append(kart);
    document.body.append(modal);
  }

  if (secilenSlotIdx === null) {
    modal.style.display = 'none';
    return;
  }

  const baslik = document.getElementById('ko-skill-secici-baslik');
  const liste = document.getElementById('ko-skill-secici-liste');
  baslik.textContent = `Sayfa ${padState.activePage}/${TOPLAM_SAYFA} - Yuva ${secilenSlotIdx + 1}`;
  liste.innerHTML = '';

  SKILL_HAVUZU.forEach((sk) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = sk.key;
    btn.title = sk.name;
    btn.style.cssText = `
      height: 32px;
      border-radius: 7px;
      border: 1px solid rgba(212,175,55,0.5);
      background: #222837;
      color: #ffd54f;
      font-size: 11px;
      font-weight: 700;
    `;
    btn.addEventListener('click', () => {
      padState.pages[padState.activePage][secilenSlotIdx] = { ...sk };
      padDurumYaz();
      secilenSlotIdx = null;
      modal.style.display = 'none';
      daireselSlotlariCiz();
    });
    liste.append(btn);
  });

  modal.style.display = 'flex';
}

// Daire etrafında 8 küçük skill yuvası + ortada çift kılıç (R) + sağında biraz daha büyük Z
const DAIRE_KOORD = [
  { x: 14, y: 10 },
  { x: 56, y: 4 },
  { x: 98, y: 14 },
  { x: 6, y: 48 },
  { x: 106, y: 52 },
  { x: 14, y: 86 },
  { x: 54, y: 96 },
  { x: 92, y: 92 },
];

function daireselSlotlariCiz() {
  const sayfaEtiket = document.getElementById('ko-dairesel-sayfa-yazi');
  const halka = document.getElementById('ko-dairesel-halka');
  if (!sayfaEtiket || !halka) return;

  sayfaEtiket.textContent = `${padState.activePage}/${TOPLAM_SAYFA}`;
  halka.innerHTML = '';

  // Ortadaki ana çift kılıç butonu -> R (atak)
  const kilicRBtn = document.createElement('button');
  kilicRBtn.type = 'button';
  kilicRBtn.textContent = '⚔';
  kilicRBtn.title = 'Attack (R)';
  kilicRBtn.style.cssText = `
    position: absolute;
    left: 50px;
    top: 44px;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 2px solid #d4af37;
    background: radial-gradient(circle at 35% 30%, #3a2f18, #141720);
    color: #ffd54f;
    font-size: 15px;
    font-weight: 700;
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

  // Çift kılıcın hemen sağında biraz daha büyük Z butonu
  const zBtn = document.createElement('button');
  zBtn.type = 'button';
  zBtn.textContent = 'Z';
  zBtn.title = 'Target (Z)';
  zBtn.style.cssText = `
    position: absolute;
    left: 93px;
    top: 41px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 2px solid #ffd54f;
    background: radial-gradient(circle at 35% 30%, #2a3448, #11151f);
    color: #fff;
    font-size: 14px;
    font-weight: 800;
    touch-action: manipulation;
  `;
  zBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!padState.locked) return;
    e.preventDefault();
    tus('KeyZ', 'z');
    navigator.vibrate?.(8);
  });
  halka.append(zBtn);

  const slots = padState.pages[padState.activePage] || sayfaVarsayilan(padState.activePage);
  slots.slice(0, 8).forEach((slot, idx) => {
    const pos = DAIRE_KOORD[idx] || { x: 16, y: 16 };
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = `${slot.name} (${slot.key})`;
    btn.textContent = slot.badge || slot.key;
    btn.style.cssText = `
      position: absolute;
      left: ${pos.x}px;
      top: ${pos.y}px;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1.5px solid ${padState.pickMode ? '#ffd54f' : 'rgba(212, 175, 55, 0.7)'};
      background: radial-gradient(circle at 30% 30%, #2a3142, #12161f);
      color: #fff;
      font-size: 9px;
      font-weight: 700;
      touch-action: manipulation;
    `;
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (!padState.locked) return;
      e.preventDefault();
      if (padState.pickMode) {
        secilenSlotIdx = idx;
        skillSeciciSenkron();
        return;
      }
      skillTusuGonder(slot.key);
      navigator.vibrate?.(6);
    });
    halka.append(btn);
  });
}

function daireselKutuSenkron(goster) {
  let kutu = document.getElementById('ko-dairesel-kutu');
  if (!kutu) {
    kutu = document.createElement('div');
    kutu.id = 'ko-dairesel-kutu';
    kutu.style.cssText = `
      position: fixed;
      right: ${padState.clusterPos.right}px;
      top: ${padState.clusterPos.top}px;
      width: 152px;
      padding: 5px;
      border-radius: 16px;
      background: rgba(12, 15, 22, 0.72);
      border: 1px solid rgba(212, 175, 55, 0.45);
      z-index: 9998;
      user-select: none;
      touch-action: none;
      display: none;
    `;

    // Üst şerit: < 1/8 > + Seç + Kilitli/Oynat
    const ust = document.createElement('div');
    ust.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:2px;margin-bottom:3px;';

    const sayfaGrubu = document.createElement('div');
    sayfaGrubu.style.cssText = 'display:flex;align-items:center;gap:2px;';

    const oncekiBtn = document.createElement('button');
    oncekiBtn.type = 'button';
    oncekiBtn.textContent = '<';
    oncekiBtn.style.cssText = 'width:18px;height:18px;border-radius:4px;border:1px solid #777;background:#202634;color:#ffd54f;font-size:10px;font-weight:700;';
    oncekiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.activePage = padState.activePage <= 1 ? TOPLAM_SAYFA : padState.activePage - 1;
      padDurumYaz();
      daireselSlotlariCiz();
    });

    const sayfaYazi = document.createElement('span');
    sayfaYazi.id = 'ko-dairesel-sayfa-yazi';
    sayfaYazi.style.cssText = 'font-size:9px;font-weight:700;color:#ffd54f;padding:0 2px;';

    const sonrakiBtn = document.createElement('button');
    sonrakiBtn.type = 'button';
    sonrakiBtn.textContent = '>';
    sonrakiBtn.style.cssText = 'width:18px;height:18px;border-radius:4px;border:1px solid #777;background:#202634;color:#ffd54f;font-size:10px;font-weight:700;';
    sonrakiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.activePage = padState.activePage >= TOPLAM_SAYFA ? 1 : padState.activePage + 1;
      padDurumYaz();
      daireselSlotlariCiz();
    });

    sayfaGrubu.append(oncekiBtn, sayfaYazi, sonrakiBtn);

    const sagGrubu = document.createElement('div');
    sagGrubu.style.cssText = 'display:flex;align-items:center;gap:2px;';

    const secBtn = document.createElement('button');
    secBtn.type = 'button';
    secBtn.id = 'ko-dairesel-sec-btn';
    secBtn.textContent = 'Seç';
    secBtn.style.cssText = 'padding:0 4px;height:18px;border-radius:4px;border:1px solid #ffd54f;font-size:9px;font-weight:700;';
    secBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.pickMode = !padState.pickMode;
      padDurumYaz();
      daireselKutuSenkron(goster);
    });

    const kilitBtn = document.createElement('button');
    kilitBtn.type = 'button';
    kilitBtn.id = 'ko-dairesel-kilit-btn';
    kilitBtn.style.cssText = 'padding:0 4px;height:18px;border-radius:4px;border:1px solid #d4af37;font-size:9px;font-weight:700;';
    kilitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.locked = !padState.locked;
      padDurumYaz();
      daireselKutuSenkron(goster);
    });

    sagGrubu.append(secBtn, kilitBtn);
    ust.append(sayfaGrubu, sagGrubu);
    kutu.append(ust);

    const halka = document.createElement('div');
    halka.id = 'ko-dairesel-halka';
    halka.style.cssText = 'position:relative;width:142px;height:128px;margin:0 auto;';
    kutu.append(halka);

    let surukleniyor = false, sx = 0, sy = 0, sr = padState.clusterPos.right, st = padState.clusterPos.top;
    kutu.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (padState.locked || e.target.closest('button')) return;
      surukleniyor = true;
      sx = e.clientX;
      sy = e.clientY;
      sr = padState.clusterPos.right;
      st = padState.clusterPos.top;
      kutu.setPointerCapture(e.pointerId);
    });
    kutu.addEventListener('pointermove', (e) => {
      if (!surukleniyor || padState.locked) return;
      padState.clusterPos.right = Math.max(4, Math.min(window.innerWidth - 160, sr - (e.clientX - sx)));
      padState.clusterPos.top = Math.max(4, Math.min(window.innerHeight - 170, st + (e.clientY - sy)));
      kutu.style.right = `${padState.clusterPos.right}px`;
      kutu.style.top = `${padState.clusterPos.top}px`;
    });
    kutu.addEventListener('pointerup', () => {
      if (!surukleniyor) return;
      surukleniyor = false;
      padDurumYaz();
    });

    document.body.append(kutu);
  }

  kutu.style.display = goster ? 'block' : 'none';
  kutu.style.outline = padState.locked ? 'none' : '2px dashed #ffd54f';

  const kilitBtn = document.getElementById('ko-dairesel-kilit-btn');
  const secBtn = document.getElementById('ko-dairesel-sec-btn');
  if (kilitBtn) {
    kilitBtn.textContent = padState.locked ? 'Kilitli' : 'Oynat';
    kilitBtn.style.background = padState.locked ? '#242a38' : '#d4af37';
    kilitBtn.style.color = padState.locked ? '#ffd54f' : '#111';
  }
  if (secBtn) {
    secBtn.style.background = padState.pickMode ? '#ffd54f' : '#242a38';
    secBtn.style.color = padState.pickMode ? '#111' : '#ffd54f';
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
    ezhGrubuSenkron(aktifOyun);
    daireselKutuSenkron(aktifOyun);
    skillSeciciSenkron();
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
    document.getElementById('ko-ezh-grubu')?.remove();
    document.getElementById('ko-dairesel-kutu')?.remove();
    document.getElementById('ko-skill-secici-modal')?.remove();
    const eskiAtak = document.getElementById('ko-atak');
    if (eskiAtak) eskiAtak.style.display = '';
  };
}
