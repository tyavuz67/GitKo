(() => {
  const GM_KEYS = ["gitko_gm", "isGM", "gm_mode", "admin_mode"];
  GM_KEYS.forEach((k) => localStorage.setItem(k, "true"));

  // Mevcut localStorage verilerinde kullanıcı/karakter nesnelerine GM bayrağı ekle
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const raw = localStorage.getItem(key);
    if (!raw || (!raw.startsWith("{") && !raw.startsWith("["))) continue;
    try {
      const parsed = JSON.parse(raw);
      const markGM = (obj) => {
        if (!obj || typeof obj !== "object") return;
        if ("isGM" in obj || "gm" in obj || "role" in obj || "user" in obj || "char" in obj || "character" in obj) {
          if ("isGM" in obj) obj.isGM = true;
          if ("gm" in obj) obj.gm = true;
          if ("role" in obj) obj.role = "GM";
          if (obj.user && typeof obj.user === "object") { obj.user.isGM = true; obj.user.gm = true; obj.user.role = "GM"; }
          if (obj.char && typeof obj.char === "object") { obj.char.isGM = true; obj.char.gm = true; }
          if (obj.character && typeof obj.character === "object") { obj.character.isGM = true; obj.character.gm = true; }
        }
      };
      if (Array.isArray(parsed)) parsed.forEach(markGM);
      else markGM(parsed);
      localStorage.setItem(key, JSON.stringify(parsed));
    } catch (_) {}
  }

  // Mobil viewport ve duyarlı (responsive) CSS kuralları
  if (!document.querySelector('meta[name="viewport"]')) {
    const meta = document.createElement("meta");
    meta.name = "viewport";
    meta.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no";
    document.head.appendChild(meta);
  }

  const style = document.createElement("style");
  style.id = "tyavuz67-gm-mobile-style";
  style.textContent = `
    #gm-quick-toggle {
      position: fixed;
      top: 10px;
      right: 10px;
      z-index: 99999;
      background: #b91c1c;
      color: #fff;
      border: 2px solid #fbbf24;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 700;
      touch-action: manipulation;
      box-shadow: 0 4px 12px rgba(0,0,0,0.45);
    }
    #gm-quick-drawer {
      display: none;
      position: fixed;
      top: 52px;
      right: 10px;
      width: min(92vw, 310px);
      max-height: 75vh;
      overflow-y: auto;
      z-index: 99999;
      background: rgba(15, 23, 42, 0.96);
      color: #f8fafc;
      border: 1px solid #fbbf24;
      border-radius: 10px;
      padding: 12px;
      font-family: sans-serif;
      font-size: 13px;
    }
    #gm-quick-drawer.open { display: block; }
    #gm-quick-drawer button {
      width: 100%;
      margin-top: 6px;
      padding: 9px 10px;
      border-radius: 6px;
      border: 1px solid #475569;
      background: #1e293b;
      color: #fff;
      font-size: 13px;
      text-align: left;
      touch-action: manipulation;
    }
    @media (max-width: 768px) {
      html, body {
        max-width: 100vw;
        overflow-x: hidden;
      }
      canvas {
        max-width: 100vw !important;
        height: auto !important;
        touch-action: none;
      }
      table, .panel, .sidebar, .menu, .hud {
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      button, a, input, select {
        min-height: 36px;
      }
    }
  `;
  document.head.appendChild(style);

  // Hızlı GM menüsü ekle
  const btn = document.createElement("button");
  btn.id = "gm-quick-toggle";
  btn.type = "button";
  btn.textContent = "GM PANEL";

  const drawer = document.createElement("div");
  drawer.id = "gm-quick-drawer";
  drawer.innerHTML = `
    <div><strong>GM Durumu:</strong> Aktif (tyavuz67)</div>
    <button type="button" id="gm-btn-heal">HP / MP Tam Doldur</button>
    <button type="button" id="gm-btn-max">Level / Stat / Para Artır</button>
    <button type="button" id="gm-btn-reload">GM Bayrağını Kaydet ve Yenile</button>
  `;

  btn.addEventListener("click", () => drawer.classList.toggle("open"));

  drawer.querySelector("#gm-btn-heal")?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("gm:heal"));
    if (window.player) {
      if (typeof window.player.hp === "number" && typeof window.player.maxHp === "number") window.player.hp = window.player.maxHp;
      if (typeof window.player.mp === "number" && typeof window.player.maxMp === "number") window.player.mp = window.player.maxMp;
    }
  });

  drawer.querySelector("#gm-btn-max")?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("gm:boost"));
    if (window.player) {
      if (typeof window.player.level === "number") window.player.level = Math.max(window.player.level, 83);
      if (typeof window.player.coins === "number") window.player.coins += 100000000;
      if (typeof window.player.gold === "number") window.player.gold += 100000000;
    }
  });

  drawer.querySelector("#gm-btn-reload")?.addEventListener("click", () => {
    localStorage.setItem("gitko_gm", "true");
    location.reload();
  });

  document.body.appendChild(btn);
  document.body.appendChild(drawer);
})();

(() => {
  const yerlestir = () => {
    const btns = [...document.querySelectorAll('button, div, a, span')].filter((el) => {
      const t = (el.textContent || '').trim().toUpperCase();
      return t === 'GM PANEL' || t === 'GM';
    });
    btns.forEach((b, i) => {
      b.style.position = 'fixed';
      b.style.top = '12px';
      b.style.right = i === 0 ? '140px' : '12px';
      b.style.left = 'auto';
      b.style.zIndex = '99999';
    });
  };
  yerlestir();
  new MutationObserver(yerlestir).observe(document.body, { childList: true, subtree: true });
})();

