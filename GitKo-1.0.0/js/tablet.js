// (7.11) GM tablet modu (GM paneli → Ayarlar → Tablet modu): dokunmatik ekranda oyunu klavye / fare olmadan yönetmek için.
const ANAHTAR = 'ko-gm-tablet';
const PAD_DEPO_ANAHTAR = 'ko-mobile-skill-pad-v2';
const TOPLAM_SAYFA = 8;

const SKILL_HAVUZU = [
  { name: 'HP Pot', key: 'F1', badge: 'HP' },
  { name: 'MP Pot', key: 'F2', badge: 'MP' },
  { name: 'Town', key: '/town', badge: 'TP' },
  { name: 'Sprint', key: 'Shift', badge: '>>' },
  { name: 'Loot', key: 'F4', badge: '★' },
  { name: 'Skill 1', key: '1', badge: 'S1' },
  { name: 'Skill 2', key: '2', badge: 'S2' },
  { name: 'Skill 3', key: '3', badge: 'S3' },
  { name: 'Skill 4', key: '4', badge: 'S4' },
  { name: 'Skill 5', key: '5', badge: 'S5' },
  { name: 'Skill 6', key: '6', badge: 'S6' },
  { name: 'Skill 7', key: '7', badge: 'S7' },
  { name: 'Skill 8', key: '8', badge: 'S8' },
  { name: 'Skill 9', key: '9', badge: 'S9' },
  { name: 'Skill 0', key: '0', badge: 'S0' },
];

const F_TUSLARI = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9'];

function sayfaVarsayilan(sayfaNo) {
  if (sayfaNo === 1) {
    return [
      { name: 'HP Pot', key: 'F1', badge: 'HP' },
      { name: 'MP Pot', key: 'F2', badge: 'MP' },
      { name: 'Town', key: '/town', badge: 'TP' },
      { name: 'Sprint', key: 'Shift', badge: '>>' },
      { name: 'Loot', key: 'F4', badge: '★' },
      { name: 'Skill 1', key: '1', badge: 'S1' },
      { name: 'Skill 2', key: '2', badge: 'S2' },
      { name: 'Skill 3', key: '3', badge: 'S3' },
    ];
  }
  const base = ((sayfaNo - 1) * 4) % 9 + 1;
  return [1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
    const n = ((base + i - 2) % 9) + 1;
    return { name: `Skill ${n}`, key: String(n), badge: `S${n}` };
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
    hpKey: 'F1',
    mpKey: 'F2',
    clusterPos: { right: 24, top: 145 },
    potPos: { left: 165, top: 175 },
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
    return {
      ...def,
      ...raw,
      activePage: Math.max(1, Math.min(TOPLAM_SAYFA, Number(raw.activePage) || 1)),
      hpKey: F_TUSLARI.includes(raw.hpKey) ? raw.hpKey : 'F1',
      mpKey: F_TUSLARI.includes(raw.mpKey) ? raw.mpKey : 'F2',
      clusterPos: { ...def.clusterPos, ...(raw.clusterPos || {}) },
      potPos: { ...def.potPos, ...(raw.potPos || {}) },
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

function sohbetKomutuGonder(komut) {
  window.dispatchEvent(new CustomEvent('gitko:command', { detail: { command: komut } }));
  const input = document.getElementById('sohbet-giris') ||
    document.querySelector('input[placeholder*="sohbet" i], input[placeholder*="chat" i], input[id*="chat" i]');
  if (input) {
    input.closest('[hidden]')?.removeAttribute('hidden');
    input.focus();
    input.value = komut;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    input.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter', key: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    setTimeout(() => {
      if (document.activeElement === input) input.blur();
    }, 60);
  }
}

function komutVeyaTusGonder(deger) {
  if (!deger) return;
  if (deger.startsWith('/')) {
    sohbetKomutuGonder(deger);
    return;
  }
  if (deger === 'Shift') return tus('ShiftLeft', 'Shift');
  if (/^F[1-9]$/.test(deger)) return tus(deger, deger);
  if (/^[0-9]$/.test(deger)) return tus(`Digit${deger}`, deger);
  if (/^[a-zA-Z]$/.test(deger)) return tus(`Key${deger.toUpperCase()}`, deger.toLowerCase());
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
    seritKur(state);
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
      if (el.closest('.inv-esya') && !el.closest('.ko-drop') || el.closest('#ko-tablet-serit, #ko-joy, #ko-atak, #ko-dairesel-kutu, #ko-pot-kutu, #ko-ezh-grubu')) return;
      const o = { pointerId: 9072, pointerType: 'mouse', isPrimary: true, clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true, buttons: 0 };
      el.dispatchEvent(new PointerEvent('pointerover', o)); el.dispatchEvent(new PointerEvent('pointermove', o));
      el.dispatchEvent(new MouseEvent('mouseover', o)); el.dispatchEvent(new MouseEvent('mousemove', o));
    }, 0);
  };
  addEventListener('pointerdown', indir, true); addEventListener('pointerup', kaldir, true);
  hover = () => { removeEventListener('pointerdown', indir, true); removeEventListener('pointerup', kaldir, true); };
}

// Göz (👁), Büyüt (⛶) ve H tuşlarını yan yana aç/kapat
function ezhGrubuSenkron(goster) {
  let grup = document.getElementById('ko-ezh-grubu');
  if (!grup) {
    grup = document.createElement('div');
    grup.id = 'ko-ezh-grubu';
    grup.style.cssText = `
      position: fixed;
      right: 12px;
      top: 52px;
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
    `;

    const yuvarlakBtn = (etiket, baslik, onBas, ekStil = '') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = etiket;
      b.title = baslik;
      b.style.cssText = `
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1.5px solid #d4af37;
        background: rgba(16, 20, 28, 0.92);
        color: #ffd54f;
        font-size: 13px;
        font-weight: 700;
        touch-action: manipulation;
        ${ekStil}
      `;
      b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        onBas();
      });
      return b;
    };

    // Göz, Büyüt (Tam ekran) ve H yan yana
    yanKutu.append(
      yuvarlakBtn('👁', 'Arayüzü gizle / göster', () => {
        document.documentElement.classList.toggle('ko-tablet-ui-gizli');
      }),
      yuvarlakBtn('⛶', 'Ekranı büyüt / tam ekran', () => {
        tamEkranDegis();
      }),
      yuvarlakBtn('H', 'H menüsü', () => {
        tus('KeyH', 'h');
      })
    );

    const anaTetik = document.createElement('button');
    anaTetik.type = 'button';
    anaTetik.id = 'ko-ezh-tetik';
    anaTetik.textContent = '👁/H';
    anaTetik.title = 'Göz, Büyüt ve H tuşlarını aç/kapat';
    anaTetik.style.cssText = `
      height: 30px;
      padding: 0 9px;
      border-radius: 8px;
      border: 1px solid #d4af37;
      font-size: 11px;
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
}

// Ayrı Pot & Mana Top Alanı (F1 - F9 ayarlı)
function potManaKutuSenkron(goster) {
  let kutu = document.getElementById('ko-pot-kutu');
  if (!kutu) {
    kutu = document.createElement('div');
    kutu.id = 'ko-pot-kutu';
    kutu.style.cssText = `
      position: fixed;
      left: ${padState.potPos.left}px;
      top: ${padState.potPos.top}px;
      display: none;
      flex-direction: column;
      gap: 8px;
      padding: 8px;
      border-radius: 14px;
      background: rgba(14, 17, 24, 0.84);
      border: 1px solid rgba(212, 175, 55, 0.55);
      z-index: 9998;
      user-select: none;
      touch-action: none;
    `;

    const fSeciciOlustur = (mevcutDeger, onDegis) => {
      const sel = document.createElement('select');
      sel.style.cssText = `
        height: 24px;
        border-radius: 6px;
        border: 1px solid #d4af37;
        background: #1d2230;
        color: #ffd54f;
        font-size: 11px;
        font-weight: 700;
        padding: 0 4px;
      `;
      F_TUSLARI.forEach((ft) => {
        const opt = document.createElement('option');
        opt.value = ft;
        opt.textContent = ft;
        if (ft === mevcutDeger) opt.selected = true;
        sel.append(opt);
      });
      sel.addEventListener('pointerdown', (e) => e.stopPropagation());
      sel.addEventListener('change', (e) => {
        e.stopPropagation();
        onDegis(e.target.value);
      });
      return sel;
    };

    // HP Pot satırı
    const hpSatir = document.createElement('div');
    hpSatir.style.cssText = 'display:flex;align-items:center;gap:6px;';
    const hpBtn = document.createElement('button');
    hpBtn.type = 'button';
    hpBtn.id = 'ko-hp-pot-btn';
    hpBtn.innerHTML = '<span>HP</span><small id="ko-hp-pot-tus"></small>';
    hpBtn.style.cssText = `
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: 2px solid #ff4d4f;
      background: radial-gradient(circle at 35% 30%, #7a1418, #260709);
      color: #fff;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      touch-action: manipulation;
    `;
    hpBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (!padState.locked) return;
      e.preventDefault();
      komutVeyaTusGonder(padState.hpKey);
      navigator.vibrate?.(8);
    });
    const hpSel = fSeciciOlustur(padState.hpKey, (yeniTus) => {
      padState.hpKey = yeniTus;
      padDurumYaz();
      potManaKutuSenkron(goster);
    });
    hpSatir.append(hpBtn, hpSel);

    // MP Pot satırı
    const mpSatir = document.createElement('div');
    mpSatir.style.cssText = 'display:flex;align-items:center;gap:6px;';
    const mpBtn = document.createElement('button');
    mpBtn.type = 'button';
    mpBtn.id = 'ko-mp-pot-btn';
    mpBtn.innerHTML = '<span>MP</span><small id="ko-mp-pot-tus"></small>';
    mpBtn.style.cssText = `
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: 2px solid #38bdf8;
      background: radial-gradient(circle at 35% 30%, #0e4a7a, #061b2e);
      color: #fff;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      touch-action: manipulation;
    `;
    mpBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (!padState.locked) return;
      e.preventDefault();
      komutVeyaTusGonder(padState.mpKey);
      navigator.vibrate?.(8);
    });
    const mpSel = fSeciciOlustur(padState.mpKey, (yeniTus) => {
      padState.mpKey = yeniTus;
      padDurumYaz();
      potManaKutuSenkron(goster);
    });
    mpSatir.append(mpBtn, mpSel);

    kutu.append(hpSatir, mpSatir);

    let surukleniyor = false, sx = 0, sy = 0, sl = padState.potPos.left, st = padState.potPos.top;
    kutu.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (padState.locked || e.target.closest('button, select')) return;
      surukleniyor = true;
      sx = e.clientX;
      sy = e.clientY;
      sl = padState.potPos.left;
      st = padState.potPos.top;
      kutu.setPointerCapture(e.pointerId);
    });
    kutu.addEventListener('pointermove', (e) => {
      if (!surukleniyor || padState.locked) return;
      padState.potPos.left = Math.max(4, Math.min(window.innerWidth - 115, sl + (e.clientX - sx)));
      padState.potPos.top = Math.max(4, Math.min(window.innerHeight - 120, st + (e.clientY - sy)));
      kutu.style.left = `${padState.potPos.left}px`;
      kutu.style.top = `${padState.potPos.top}px`;
    });
    kutu.addEventListener('pointerup', () => {
      if (!surukleniyor) return;
      surukleniyor = false;
      padDurumYaz();
    });

    document.body.append(kutu);
  }

  kutu.style.display = goster ? 'flex' : 'none';
  kutu.style.outline = padState.locked ? 'none' : '2px dashed #ffd54f';
  const hpTus = document.getElementById('ko-hp-pot-tus');
  const mpTus = document.getElementById('ko-mp-pot-tus');
  if (hpTus) hpTus.textContent = padState.hpKey;
  if (mpTus) mpTus.textContent = padState.mpKey;
}

// Skill seçme penceresi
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
      max-width: 330px;
      max-height: 78vh;
      overflow-y: auto;
      background: #161a24;
      border: 1px solid #d4af37;
      border-radius: 12px;
      padding: 12px;
      color: #fff;
    `;

    const baslik = document.createElement('div');
    baslik.id = 'ko-skill-secici-baslik';
    baslik.style.cssText = 'font-size:13px;font-weight:700;color:#ffd54f;margin-bottom:8px;';
    kart.append(baslik);

    const liste = document.createElement('div');
    liste.id = 'ko-skill-secici-liste';
    liste.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:6px;';
    kart.append(liste);

    const kapat = document.createElement('button');
    kapat.type = 'button';
    kapat.textContent = 'Kapat';
    kapat.style.cssText = `
      margin-top: 10px;
      width: 100%;
      height: 34px;
      border-radius: 8px;
      border: 1px solid #666;
      background: #252b39;
      color: #fff;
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
    btn.innerHTML = `<div style="font-size:11px;">${sk.name}</div><div style="font-size:9px;opacity:.75;">[${sk.key}]</div>`;
    btn.style.cssText = `
      height: 38px;
      border-radius: 8px;
      border: 1px solid rgba(212,175,55,0.45);
      background: #222837;
      color: #fff;
      font-weight: 600;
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

// 2. resimdeki dairesel küme koordinatları (merkez etrafında dairesel dağılım)
const DAIRE_KOORD = [
  { x: 18, y: 12 },
  { x: 66, y: 8 },
  { x: 114, y: 18 },
  { x: 12, y: 58 },
  { x: 124, y: 64 },
  { x: 24, y: 104 },
  { x: 70, y: 112 },
  { x: 116, y: 104 },
];

function daireselSlotlariCiz() {
  const sayfaEtiket = document.getElementById('ko-dairesel-sayfa-yazi');
  const halka = document.getElementById('ko-dairesel-halka');
  if (!sayfaEtiket || !halka) return;

  sayfaEtiket.textContent = `${padState.activePage}/${TOPLAM_SAYFA}`;
  halka.innerHTML = '';

  // Ortadaki ana atak/vuruş (R) dairesi
  const merkezBtn = document.createElement('button');
  merkezBtn.type = 'button';
  merkezBtn.textContent = '⚔';
  merkezBtn.title = 'Attack (R)';
  merkezBtn.style.cssText = `
    position: absolute;
    left: 64px;
    top: 54px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 2px solid #d4af37;
    background: radial-gradient(circle at 35% 30%, #3a2f18, #141720);
    color: #ffd54f;
    font-size: 18px;
    font-weight: 700;
    touch-action: manipulation;
  `;
  merkezBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!padState.locked) return;
    e.preventDefault();
    tus('KeyR', 'r');
    navigator.vibrate?.(8);
  });
  halka.append(merkezBtn);

  const slots = padState.pages[padState.activePage] || sayfaVarsayilan(padState.activePage);
  slots.slice(0, 8).forEach((slot, idx) => {
    const pos = DAIRE_KOORD[idx] || { x: 20, y: 20 };
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = `${slot.name} (${slot.key})`;
    btn.innerHTML = `<span style="font-size:10px;line-height:1;">${slot.badge || slot.name.slice(0, 2)}</span><small style="font-size:8px;opacity:.8;">${slot.key}</small>`;
    btn.style.cssText = `
      position: absolute;
      left: ${pos.x}px;
      top: ${pos.y}px;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1.5px solid ${padState.pickMode ? '#ffd54f' : 'rgba(212, 175, 55, 0.7)'};
      background: radial-gradient(circle at 30% 30%, #2a3142, #12161f);
      color: #fff;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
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
      komutVeyaTusGonder(slot.key);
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
      width: 172px;
      padding: 6px;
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
    ust.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:3px;margin-bottom:4px;';

    const sayfaGrubu = document.createElement('div');
    sayfaGrubu.style.cssText = 'display:flex;align-items:center;gap:2px;';

    const oncekiBtn = document.createElement('button');
    oncekiBtn.type = 'button';
    oncekiBtn.textContent = '<';
    oncekiBtn.style.cssText = 'width:20px;height:20px;border-radius:5px;border:1px solid #777;background:#202634;color:#ffd54f;font-size:11px;font-weight:700;';
    oncekiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.activePage = padState.activePage <= 1 ? TOPLAM_SAYFA : padState.activePage - 1;
      padDurumYaz();
      daireselSlotlariCiz();
    });

    const sayfaYazi = document.createElement('span');
    sayfaYazi.id = 'ko-dairesel-sayfa-yazi';
    sayfaYazi.style.cssText = 'font-size:10px;font-weight:700;color:#ffd54f;padding:0 2px;';

    const sonrakiBtn = document.createElement('button');
    sonrakiBtn.type = 'button';
    sonrakiBtn.textContent = '>';
    sonrakiBtn.style.cssText = 'width:20px;height:20px;border-radius:5px;border:1px solid #777;background:#202634;color:#ffd54f;font-size:11px;font-weight:700;';
    sonrakiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.activePage = padState.activePage >= TOPLAM_SAYFA ? 1 : padState.activePage + 1;
      padDurumYaz();
      daireselSlotlariCiz();
    });

    sayfaGrubu.append(oncekiBtn, sayfaYazi, sonrakiBtn);

    const sagGrubu = document.createElement('div');
    sagGrubu.style.cssText = 'display:flex;align-items:center;gap:3px;';

    const secBtn = document.createElement('button');
    secBtn.type = 'button';
    secBtn.id = 'ko-dairesel-sec-btn';
    secBtn.textContent = 'Seç';
    secBtn.style.cssText = 'padding:0 5px;height:20px;border-radius:5px;border:1px solid #ffd54f;font-size:10px;font-weight:700;';
    secBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.pickMode = !padState.pickMode;
      padDurumYaz();
      daireselKutuSenkron(goster);
    });

    const kilitBtn = document.createElement('button');
    kilitBtn.type = 'button';
    kilitBtn.id = 'ko-dairesel-kilit-btn';
    kilitBtn.style.cssText = 'padding:0 5px;height:20px;border-radius:5px;border:1px solid #d4af37;font-size:10px;font-weight:700;';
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
    halka.style.cssText = 'position:relative;width:158px;height:152px;margin:0 auto;';
    kutu.append(halka);

    // Alt satır: Z ve R
    const zrSatir = document.createElement('div');
    zrSatir.style.cssText = 'display:flex;justify-content:center;gap:12px;margin-top:4px;';
    [
      ['Z', 'KeyZ', 'z'],
      ['R', 'KeyR', 'r'],
    ].forEach(([etiket, kod, kucuk]) => {
      const zrBtn = document.createElement('button');
      zrBtn.type = 'button';
      zrBtn.textContent = etiket;
      zrBtn.style.cssText = `
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 1.5px solid #d4af37;
        background: rgba(18, 22, 32, 0.92);
        color: #fff;
        font-size: 13px;
        font-weight: 700;
        touch-action: manipulation;
      `;
      zrBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (!padState.locked) return;
        e.preventDefault();
        tus(kod, kucuk);
        navigator.vibrate?.(8);
      });
      zrSatir.append(zrBtn);
    });
    kutu.append(zrSatir);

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
      padState.clusterPos.right = Math.max(4, Math.min(window.innerWidth - 180, sr - (e.clientX - sx)));
      padState.clusterPos.top = Math.max(4, Math.min(window.innerHeight - 235, st + (e.clientY - sy)));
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
}

function mobilKontrollerKur() {
  if (mobilPanelTemizle) return;
  let guncellemeBekliyor = false;

  const guncelle = () => {
    guncellemeBekliyor = false;
    const aktifOyun = tabletAcik() && oyunIcindeMi();
    ezhGrubuSenkron(aktifOyun);
    daireselKutuSenkron(aktifOyun);
    potManaKutuSenkron(aktifOyun);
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
    document.getElementById('ko-pot-kutu')?.remove();
    document.getElementById('ko-skill-secici-modal')?.remove();
    const eskiAtak = document.getElementById('ko-atak');
    if (eskiAtak) eskiAtak.style.display = '';
  };
}
