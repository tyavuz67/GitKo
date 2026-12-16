// (7.11) GM tablet modu (GM paneli → Ayarlar → Tablet modu): dokunmatik ekranda oyunu klavye / fare olmadan yönetmek için.
//  - Sağ kenarda yüzen düğme şeridi: GM paneli · Sohbet / komut (ekran klavyesi açılır) · H menüsü · Esc · Arayüzü gizle
//  - Oyun ekranı: dokun = tıkla, tek parmak sürükle = kamera, basılı tut = sağ tık, iki parmak = yakınlaş / döndür; sol altta joystick, sağ altta Z / R
//  - <html class="ko-tablet">: büyük dokunma hedefleri, sayfa yakınlaştırma / kaydırma kapalı (client.css)
const ANAHTAR = 'ko-gm-tablet';
export const tabletAcik = () => { try { return localStorage.getItem(ANAHTAR) === '1'; } catch { return false; } };
let serit = null, jest = null, kumanda = null, hover = null, joyApi = null;

function tus(code, key) {
  const ev = { code, key, bubbles: true, cancelable: true };
  document.activeElement?.blur?.();
  document.dispatchEvent(new KeyboardEvent('keydown', ev)); document.dispatchEvent(new KeyboardEvent('keyup', ev));
}

// tam ekran (iPad Safari: webkit önekli)
export const tamEkranda = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export function tamEkranDegis() {
  const d = document, e = d.documentElement;
  try {
    if (tamEkranda()) return (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
    const r = (e.requestFullscreen || e.webkitRequestFullscreen)?.call(e, { navigationUI: 'hide' });
    r?.catch?.(() => {});
  } catch {}
}

// state verilmezse (lobi / sunucu listesi) yalnız görünüm sınıfı; oyunda (GM) düğme şeridi ve iki parmak kamera jesti de kurulur
export function tabletUygula({ state, acik = tabletAcik() } = {}) {
  try { localStorage.setItem(ANAHTAR, acik ? '1' : '0'); } catch {}
  document.documentElement.classList.toggle('ko-tablet', acik);
  const vp = document.querySelector('meta[name=viewport]');
  if (vp) vp.content = acik ? 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover' : 'width=device-width,initial-scale=1';
  if (acik && state) { seritKur(state); jestKur(state); kumandaKur(state); hoverKur(); } else if (!acik) { serit?.remove(); serit = null; jest?.(); jest = null; kumanda?.(); kumanda = null; hover?.(); hover = null; if (state) state.joy = null; }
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

// oyun tuvali dokunma jestleri (tablet modu):
//  - dokunuş = sol tık (yürü / NPC / mob / oyuncu seç), çift dokunuş = çift tık (moba saldır, NPC)
//  - tek parmakla basılı sürükleme = kamera yatay + dikey döner (karakter yürümez)
//  - kıpırdamadan basılı tutma (0,55 sn) = sağ tık (NPC / oyuncu menüsü, GM: kule / NPC düzenleme, sağ tık yeteneği)
//  - iki parmak: kıstır / aç = yakınlaş / uzaklaş, birlikte kaydır = döndür / eğ
function jestKur(state) {
  if (jest) return;
  const cv = document.getElementById('sahne'); if (!cv) return;
  const P = new Map(); let onceki = null, uzun = null, mod = null, sonTik = null, sonDokunus = 0;
  let J = null;   // joystick parmağı (ekranın sol %40'ı): { id, x0, y0, oyna }
  const ozet = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const uzunIptal = () => { clearTimeout(uzun); uzun = null; };
  const fare = (tip, button, x, y, extra = {}) => cv.dispatchEvent(new PointerEvent(tip, { pointerId: 9071, pointerType: 'mouse', isPrimary: false, button, buttons: tip === 'pointerdown' ? (button === 2 ? 2 : 1) : 0, clientX: x, clientY: y, bubbles: true, cancelable: true, ...extra }));
  const tikla = (button, x, y) => { fare('pointerdown', button, x, y); fare('pointerup', button, x, y); };
  const indir = (e) => {
    if (e.pointerType !== 'touch') return;
    e.stopImmediatePropagation(); e.preventDefault(); sonDokunus = performance.now();
    if (!J && joyApi && (!P.size || mod === 'kamera') && e.clientX < innerWidth * 0.4) {   // sol bölüm: joystick dokunulan yerde belirir (sağ elle kamera aynı anda çevrilebilir)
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
    if (mod === 'kamera') {   // tek parmak: kamera hem yatayda hem dikeyde (fare sağ tuş sürüklemesi gibi, biraz daha hızlı)
      state.camYaw += (p.x - p.lx) * 0.0065;
      state.camPitch = Math.max(0.05, Math.min(1.4, state.camPitch + (p.y - p.ly) * 0.0045));
    }
    p.lx = p.x; p.ly = p.y;
  };
  const kaldir = (e) => {
    if (J && e.pointerId === J.id) {   // joystick parmağı kalktı: gizlenir; kıpırdamadıysa dokunuş (tıklama) sayılır
      e.stopImmediatePropagation(); const j = J; J = null; joyApi?.birak();
      if (!j.oyna && e.type === 'pointerup') tikla(0, j.x0, j.y0);
      return;
    }
    const p = P.get(e.pointerId); if (!p) return;
    e.stopImmediatePropagation(); P.delete(e.pointerId);
    if (P.size === 1) { onceki = null; const q = [...P.values()][0]; q.lx = q.x; q.ly = q.y; return; }   // ikinci parmak kalktı: kalan parmak kamerayı çevirir
    if (P.size) return;
    uzunIptal(); onceki = null;
    if (mod === null && e.type === 'pointerup') {   // dokunuş
      const t = performance.now(), cift = sonTik && t - sonTik.t < 380 && Math.hypot(p.x0 - sonTik.x, p.y0 - sonTik.y) < 32;
      tikla(0, p.x0, p.y0);
      if (cift) { cv.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, clientX: p.x0, clientY: p.y0, button: 0, detail: 2 })); sonTik = null; }
      else sonTik = { t, x: p.x0, y: p.y0 };
    }
    mod = null;
  };
  const dbl = (e) => { if (e.isTrusted && performance.now() - sonDokunus < 800) e.stopImmediatePropagation(); };   // tarayıcının dokunuştan ürettiği çift tık: kendi çift dokunuşumuz yeter
  const ac = [['pointerdown', indir], ['pointermove', oynat], ['pointerup', kaldir], ['pointercancel', kaldir], ['dblclick', dbl]];
  for (const [t, f] of ac) cv.addEventListener(t, f, true);
  jest = () => { uzunIptal(); J = null; joyApi?.birak(); for (const [t, f] of ac) cv.removeEventListener(t, f, true); };
}

// (7.11) sol altta joystick (kameraya göre yön: yukarı = kameradan ileri; main.js state.joy), sağ altta Z (en yakın hedef) ve R (vuruş)
function kumandaKur(state) {
  if (kumanda) return;
  const joy = document.createElement('div'); joy.id = 'ko-joy'; joy.innerHTML = '<i></i>';
  const tuslar = document.createElement('div'); tuslar.id = 'ko-atak';
  tuslar.innerHTML = '<button data-k="KeyZ" title="Target (Z)">Z</button><button data-k="KeyR" class="r" title="Attack (R)">R</button>';
  // (7.11) joystick yalnız ekranın sol bölümüne dokununca, dokunulan yerde görünür; parmak kalkınca gizlenir (jestKur yönetir)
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

// (7.11) dokunmatikte "üzerine gelince" ipuçları (dükkân, depo, takas, pazar, görev ödülü vb. eşya bilgileri): dokunulan yere
//   fare hareketi gönderilir → ipucu açılır; başka yere dokununca kapanır. Çanta eşyaları envanter.js'te (dokun → bilgi).
function hoverKur() {
  if (hover) return;
  let bas = null;
  const indir = (e) => { if (e.pointerType === 'touch') bas = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
  const kaldir = (e) => {
    if (e.pointerType !== 'touch' || !bas || bas.id !== e.pointerId) return;
    const b = bas; bas = null; if (Math.hypot(e.clientX - b.x, e.clientY - b.y) > 10) return;
    setTimeout(() => {
      const el = document.elementFromPoint(e.clientX, e.clientY); if (!el || el.id === 'sahne') return;
      if (el.closest('.inv-esya') && !el.closest('.ko-drop') || el.closest('#ko-tablet-serit, #ko-joy, #ko-atak')) return;
      const o = { pointerId: 9072, pointerType: 'mouse', isPrimary: true, clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true, buttons: 0 };
      el.dispatchEvent(new PointerEvent('pointerover', o)); el.dispatchEvent(new PointerEvent('pointermove', o));
      el.dispatchEvent(new MouseEvent('mouseover', o)); el.dispatchEvent(new MouseEvent('mousemove', o));
    }, 0);
  };
  addEventListener('pointerdown', indir, true); addEventListener('pointerup', kaldir, true);
  hover = () => { removeEventListener('pointerdown', indir, true); removeEventListener('pointerup', kaldir, true); };
}
 0.0045));
    }
    p.lx = p.x; p.ly = p.y;
  };
  const kaldir = (e) => {
    if (J && e.pointerId === J.id) {   // joystick parmağı kalktı: gizlenir; kıpırdamadıysa dokunuş (tıklama) sayılır
      e.stopImmediatePropagation(); const j = J; J = null; joyApi?.birak();
      if (!j.oyna && e.type === 'pointerup') tikla(0, j.x0, j.y0);
      return;
    }
    const p = P.get(e.pointerId); if (!p) return;
    e.stopImmediatePropagation(); P.delete(e.pointerId);
    if (P.size === 1) { onceki = null; const q = [...P.values()][0]; q.lx = q.x; q.ly = q.y; return; }   // ikinci parmak kalktı: kalan parmak kamerayı çevirir
    if (P.size) return;
    uzunIptal(); onceki = null;
    if (mod === null && e.type === 'pointerup') {   // dokunuş
      const t = performance.now(), cift = sonTik && t - sonTik.t < 380 && Math.hypot(p.x0 - sonTik.x, p.y0 - sonTik.y) < 32;
      tikla(0, p.x0, p.y0);
      if (cift) { cv.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, clientX: p.x0, clientY: p.y0, button: 0, detail: 2 })); sonTik = null; }
      else sonTik = { t, x: p.x0, y: p.y0 };
    }
    mod = null;
  };
  const dbl = (e) => { if (e.isTrusted && performance.now() - sonDokunus < 800) e.stopImmediatePropagation(); };   // tarayıcının dokunuştan ürettiği çift tık: kendi çift dokunuşumuz yeter
  const ac = [['pointerdown', indir], ['pointermove', oynat], ['pointerup', kaldir], ['pointercancel', kaldir], ['dblclick', dbl]];
  for (const [t, f] of ac) cv.addEventListener(t, f, true);
  jest = () => { uzunIptal(); J = null; joyApi?.birak(); for (const [t, f] of ac) cv.removeEventListener(t, f, true); };
}

// (7.11) sol altta joystick (kameraya göre yön: yukarı = kameradan ileri; main.js state.joy), sağ altta Z (en yakın hedef) ve R (vuruş)
function kumandaKur(state) {
  if (kumanda) return;
  const joy = document.createElement('div'); joy.id = 'ko-joy'; joy.innerHTML = '<i></i>';
  const tuslar = document.createElement('div'); tuslar.id = 'ko-atak';
  tuslar.innerHTML = '<button data-k="KeyZ" title="Target (Z)">Z</button><button data-k="KeyR" class="r" title="Attack (R)">R</button>';
  // (7.11) joystick yalnız ekranın sol bölümüne dokununca, dokunulan yerde görünür; parmak kalkınca gizlenir (jestKur yönetir)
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

// (7.11) dokunmatikte "üzerine gelince" ipuçları (dükkân, depo, takas, pazar, görev ödülü vb. eşya bilgileri): dokunulan yere
//   fare hareketi gönderilir → ipucu açılır; başka yere dokununca kapanır. Çanta eşyaları envanter.js'te (dokun → bilgi).
function hoverKur() {
  if (hover) return;
  let bas = null;
  const indir = (e) => { if (e.pointerType === 'touch') bas = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
  const kaldir = (e) => {
    if (e.pointerType !== 'touch' || !bas || bas.id !== e.pointerId) return;
    const b = bas; bas = null; if (Math.hypot(e.clientX - b.x, e.clientY - b.y) > 10) return;
    setTimeout(() => {
      const el = document.elementFromPoint(e.clientX, e.clientY); if (!el || el.id === 'sahne') return;
      if (el.closest('.inv-esya') && !el.closest('.ko-drop') || el.closest('#ko-tablet-serit, #ko-joy, #ko-atak, #ko-mobil-skill-kutu, #ko-ezh-tetik, #ko-ezh-kutu')) return;
      const o = { pointerId: 9072, pointerType: 'mouse', isPrimary: true, clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true, buttons: 0 };
      el.dispatchEvent(new PointerEvent('pointerover', o)); el.dispatchEvent(new PointerEvent('pointermove', o));
      el.dispatchEvent(new MouseEvent('mouseover', o)); el.dispatchEvent(new MouseEvent('mousemove', o));
    }, 0);
  };
  addEventListener('pointerdown', indir, true); addEventListener('pointerup', kaldir, true);
  hover = () => { removeEventListener('pointerdown', indir, true); removeEventListener('pointerup', kaldir, true); };
}

// Sağ üstte tek aç/kapa tuşu ile Göz (👁), Büyütme (⛶) ve H grubunu yönetir
function ezhGrubuSenkron(goster) {
  let tetik = document.getElementById('ko-ezh-tetik');
  let kutu = document.getElementById('ko-ezh-kutu');

  if (!tetik) {
    tetik = document.createElement('button');
    tetik.id = 'ko-ezh-tetik';
    tetik.type = 'button';
    tetik.textContent = '👁/H';
    tetik.title = 'Göz, Büyütme ve H tuşlarını aç/kapat';
    tetik.style.cssText = `
      position: fixed;
      right: 12px;
      top: 52px;
      height: 28px;
      padding: 0 9px;
      border-radius: 8px;
      border: 1px solid #d4af37;
      background: rgba(16, 20, 28, 0.9);
      color: #ffd54f;
      font-size: 11px;
      font-weight: 700;
      z-index: 9999;
      display: none;
      touch-action: manipulation;
    `;
    tetik.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      padState.ezhOpen = !padState.ezhOpen;
      padDurumYaz();
      ezhGrubuSenkron(oyunIcindeMi() && tabletAcik());
    });
    document.body.append(tetik);
  }

  if (!kutu) {
    kutu = document.createElement('div');
    kutu.id = 'ko-ezh-kutu';
    kutu.style.cssText = `
      position: fixed;
      right: 60px;
      top: 49px;
      display: none;
      align-items: center;
      gap: 6px;
      z-index: 9998;
    `;

    const yuvarlakBtn = (etiket, baslik, onBas) => {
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
        color: #fff;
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

    // Göz: arayüz gizle/göster
    kutu.append(
      yuvarlakBtn('👁', 'Arayüzü gizle / göster', () => {
        document.documentElement.classList.toggle('ko-tablet-ui-gizli');
      })
    );
    // Büyütme: tam ekran
    kutu.append(
      yuvarlakBtn('⛶', 'Tam ekran', () => {
        tamEkranDegis();
      })
    );
    // H tuşu
    kutu.append(
      yuvarlakBtn('H', 'H menüsü', () => {
        tus('KeyH', 'h');
      })
    );

    document.body.append(kutu);
  }

  tetik.style.display = goster ? 'block' : 'none';
  tetik.style.background = padState.ezhOpen ? '#d4af37' : 'rgba(16, 20, 28, 0.9)';
  tetik.style.color = padState.ezhOpen ? '#111' : '#ffd54f';
  kutu.style.display = goster && padState.ezhOpen ? 'flex' : 'none';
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
      background: rgba(0, 0, 0, 0.75);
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
      max-height: 75vh;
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
  baslik.textContent = `Sayfa ${padState.activePage} - Slot ${secilenSlotIdx + 1} İçin Skill Seç`;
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
      skillSlotlariCiz();
    });
    liste.append(btn);
  });

  modal.style.display = 'flex';
}

function skillSlotlariCiz() {
  const kutu = document.getElementById('ko-mobil-skill-kutu');
  const grid = document.getElementById('ko-mobil-skill-grid');
  if (!kutu || !grid) return;

  [1, 2, 3].forEach((p) => {
    const b = kutu.querySelector(`[data-sayfa="${p}"]`);
    if (!b) return;
    const aktif = padState.activePage === p;
    b.style.background = aktif ? '#d4af37' : '#212633';
    b.style.color = aktif ? '#111' : '#ddd';
  });

  grid.innerHTML = '';
  const slots = padState.pages[padState.activePage] || [];
  slots.forEach((slot, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.innerHTML = `
      <div style="font-size:10px;line-height:1.15;">${slot.name}</div>
      <div style="font-size:9px;opacity:.75;">[${slot.key}] ${padState.pickMode ? '✎' : ''}</div>
    `;
    btn.style.cssText = `
      height: 36px;
      border-radius: 7px;
      border: 1px solid ${padState.pickMode ? '#ffd54f' : 'rgba(255,255,255,0.22)'};
      background: rgba(36, 42, 56, 0.92);
      color: #fff;
      font-weight: 600;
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
    });
    grid.append(btn);
  });
}

function padUstBilgiSenkron() {
  const kutu = document.getElementById('ko-mobil-skill-kutu');
  const kilitBtn = document.getElementById('ko-pad-kilit-btn');
  const secBtn = document.getElementById('ko-pad-sec-btn');
  if (!kutu || !kilitBtn || !secBtn) return;

  kilitBtn.textContent = padState.locked ? 'Kilitli' : 'Oynat';
  kilitBtn.style.background = padState.locked ? '#242a38' : '#d4af37';
  kilitBtn.style.color = padState.locked ? '#ffd54f' : '#111';

  secBtn.style.background = padState.pickMode ? '#ffd54f' : '#242a38';
  secBtn.style.color = padState.pickMode ? '#111' : '#ffd54f';

  kutu.style.outline = padState.locked ? 'none' : '2px dashed #ffd54f';
}

// Sağ tarafta 1-2-3 sayfa, Kilitli/Oynat, Seç, Skill slotları ve altında Z / R
function sagMobilKutuSenkron(goster) {
  let kutu = document.getElementById('ko-mobil-skill-kutu');
  if (!kutu) {
    kutu = document.createElement('div');
    kutu.id = 'ko-mobil-skill-kutu';
    kutu.style.cssText = `
      position: fixed;
      right: ${padState.pos.right}px;
      top: ${padState.pos.top}px;
      width: 176px;
      padding: 7px;
      border-radius: 12px;
      background: rgba(14, 17, 24, 0.86);
      border: 1px solid rgba(212, 175, 55, 0.65);
      color: #fff;
      z-index: 9998;
      user-select: none;
      touch-action: none;
      display: none;
    `;

    const ustSatir = document.createElement('div');
    ustSatir.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:6px;';

    const sayfaKutu = document.createElement('div');
    sayfaKutu.style.cssText = 'display:flex;gap:3px;';
    [1, 2, 3].forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.sayfa = String(p);
      b.textContent = String(p);
      b.style.cssText =
        'width:24px;height:22px;border-radius:6px;border:1px solid #777;font-size:11px;font-weight:700;';
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        padState.activePage = p;
        padDurumYaz();
        skillSlotlariCiz();
      });
      sayfaKutu.append(b);
    });

    const modKutu = document.createElement('div');
    modKutu.style.cssText = 'display:flex;gap:3px;';

    const secBtn = document.createElement('button');
    secBtn.type = 'button';
    secBtn.id = 'ko-pad-sec-btn';
    secBtn.textContent = 'Seç';
    secBtn.style.cssText =
      'padding:0 6px;height:22px;border-radius:6px;border:1px solid #ffd54f;font-size:10px;font-weight:700;';
    secBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.pickMode = !padState.pickMode;
      padDurumYaz();
      padUstBilgiSenkron();
      skillSlotlariCiz();
    });

    const kilitBtn = document.createElement('button');
    kilitBtn.type = 'button';
    kilitBtn.id = 'ko-pad-kilit-btn';
    kilitBtn.style.cssText =
      'padding:0 6px;height:22px;border-radius:6px;border:1px solid #d4af37;font-size:10px;font-weight:700;';
    kilitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      padState.locked = !padState.locked;
      padDurumYaz();
      padUstBilgiSenkron();
    });

    modKutu.append(secBtn, kilitBtn);
    ustSatir.append(sayfaKutu, modKutu);
    kutu.append(ustSatir);

    const grid = document.createElement('div');
    grid.id = 'ko-mobil-skill-grid';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:5px;';
    kutu.append(grid);

    // Z ve R sağ mobil alanın altında yan yana
    const zrSatir = document.createElement('div');
    zrSatir.style.cssText =
      'display:flex;justify-content:center;gap:12px;margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.14);';
    [
      ['Z', 'KeyZ', 'z'],
      ['R', 'KeyR', 'r'],
    ].forEach(([etiket, kod, kucuk]) => {
      const zrBtn = document.createElement('button');
      zrBtn.type = 'button';
      zrBtn.textContent = etiket;
      zrBtn.style.cssText = `
        width: 42px;
        height: 42px;
        border-radius: 50%;
        border: 2px solid #d4af37;
        background: rgba(20, 24, 34, 0.92);
        color: #fff;
        font-size: 14px;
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

    let surukleniyor = false, sx = 0, sy = 0, sr = padState.pos.right, st = padState.pos.top;
    kutu.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (padState.locked || e.target.closest('button')) return;
      surukleniyor = true;
      sx = e.clientX;
      sy = e.clientY;
      sr = padState.pos.right;
      st = padState.pos.top;
      kutu.setPointerCapture(e.pointerId);
    });
    kutu.addEventListener('pointermove', (e) => {
      if (!surukleniyor || padState.locked) return;
      padState.pos.right = Math.max(4, Math.min(window.innerWidth - 184, sr - (e.clientX - sx)));
      padState.pos.top = Math.max(4, Math.min(window.innerHeight - 230, st + (e.clientY - sy)));
      kutu.style.right = `${padState.pos.right}px`;
      kutu.style.top = `${padState.pos.top}px`;
    });
    kutu.addEventListener('pointerup', () => {
      if (!surukleniyor) return;
      surukleniyor = false;
      padDurumYaz();
    });

    document.body.append(kutu);
  }

  kutu.style.display = goster ? 'block' : 'none';
  padUstBilgiSenkron();
  skillSlotlariCiz();
}

function mobilKontrollerKur() {
  if (mobilPanelTemizle) return;
  const guncelle = () => {
    const aktifOyun = tabletAcik() && oyunIcindeMi();
    ezhGrubuSenkron(aktifOyun);
    sagMobilKutuSenkron(aktifOyun);
    skillSeciciSenkron();
    // Çakışma olmaması için sağ kontrol alanındaki Z/R aktifken alt/sağdaki eski #ko-atak grubunu gizle
    const eskiAtak = document.getElementById('ko-atak');
    if (eskiAtak) eskiAtak.style.display = aktifOyun ? 'none' : '';
  };
  guncelle();
  const obs = new MutationObserver(guncelle);
  obs.observe(document.body, { childList: true, subtree: true });
  const iv = setInterval(guncelle, 750);
  mobilPanelTemizle = () => {
    obs.disconnect();
    clearInterval(iv);
    document.getElementById('ko-ezh-tetik')?.remove();
    document.getElementById('ko-ezh-kutu')?.remove();
    document.getElementById('ko-mobil-skill-kutu')?.remove();
    document.getElementById('ko-skill-secici-modal')?.remove();
    const eskiAtak = document.getElementById('ko-atak');
    if (eskiAtak) eskiAtak.style.display = '';
  };
}
