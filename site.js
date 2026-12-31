'use strict';
/* 五頁共用，放在 <head>：畫面出現之前先套好主題與顯示選項，才不會先閃一下淺色。
   「離線版」會把這支一起包進單檔。 */
(() => {
    const root = document.documentElement;
    const get = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
    root.setAttribute('data-theme', get('sky_tool_theme') === 'light' ? 'light' : 'dark');   // 沒選過的預設深色
    root.classList.toggle('notext', get('sky_tool_notext') === '1');         // 只留圖示與價格，預設關
    root.classList.toggle('seasonbg', get('sky_tool_seasonbg') !== '0');     // 季節背景圖，預設開
    root.style.setProperty('--bg-size', Math.min(200, Math.max(30, +get('sky_tool_bgsize') || 80)));
    root.classList.toggle('hideprice', get('sky_tool_hideprice') !== '0');   // 換到的不顯示價格，跟遊戲一樣，預設開
})();
function toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('sky_tool_theme', next); } catch (_) {}
}
/* 季節背景：Sky_UI 每次遊戲更新會自動推上季卡宣傳圖，這裡直接用，新季節不用改任何東西。
   載得到就用，載不到（還沒有圖、離線）就維持原本的底色。大小由「背景大小」滑桿控制。 */
const SEASON_BG_BASE = 'https://voidcipher3.github.io/Sky_UI/UI/Standalone/';
const SEASON_BG_NAME = { '06': 'UISeasonPassPreoderPromoAP06' };      // 檔名跟其他季不一樣的才列
let seasonBgWant = '';
function setSeasonBg(group) {
    const m = /^season_(\d+)$/.exec(group || ''), n = m ? m[1].padStart(2, '0') : '';
    if (n === seasonBgWant) return;                       // 每次重畫都會呼叫，同一季不用重來
    seasonBgWant = n;
    const root = document.documentElement;
    const clear = () => { const old = document.getElementById('seasonBg'); if (old) old.remove(); root.classList.remove('has-bg'); };
    if (!n) { clear(); return; }
    const src = `${SEASON_BG_BASE}${SEASON_BG_NAME[n] || `UISeasonPassPromoAP${n}`}.png`, im = new Image();
    im.onload = () => {
        if (seasonBgWant !== n) return;                   // 載入途中又換了季節
        clear();
        const el = document.createElement('div');
        el.id = 'seasonBg';
        el.dataset.src = src;                             // export-image.js 要用
        el.style.backgroundImage = `url("${src}")`;
        document.body.prepend(el);
        root.classList.add('has-bg');
    };
    im.onerror = () => { if (seasonBgWant === n) clear(); };
    im.src = src;
}
/* 顯示選項各頁共用：<input type="checkbox" data-view="notext"> 放著就會動。
   切換後呼叫該頁的 onViewChange()（有的話），給需要重算版面的頁面用 */
document.addEventListener('DOMContentLoaded', () => {
    const size = document.getElementById('bgSize');
    if (size) {
        size.value = document.documentElement.style.getPropertyValue('--bg-size');
        size.addEventListener('input', () => {
            document.documentElement.style.setProperty('--bg-size', size.value);
            try { localStorage.setItem('sky_tool_bgsize', size.value); } catch (_) {}
        });
    }
    document.querySelectorAll('input[data-view]').forEach(box => {
        const name = box.dataset.view;
        box.checked = document.documentElement.classList.contains(name);
        box.addEventListener('change', () => {
            document.documentElement.classList.toggle(name, box.checked);
            try { localStorage.setItem('sky_tool_' + name, box.checked ? '1' : '0'); } catch (_) {}
            if (typeof onViewChange === 'function') onViewChange();
        });
    });
});
