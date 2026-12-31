'use strict';
/* 兌換樹的自訂排序。spirit.html 與 classic.html 共用。
   只管「一排卡片怎麼移、順序記在哪」；有哪些排序方式、怎麼比大小由各頁決定。
   卡片要有 data-code（先祖代碼）。 */
const TreeSort = {
    /* 每一組各記一份順序：{ 分組: [先祖代碼, …] } */
    store(key) {
        let all = {};
        try { all = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) {}
        if (typeof all !== 'object' || Array.isArray(all)) all = {};
        return {
            get: g => Array.isArray(all[g]) ? all[g] : null,
            set(g, codes) {
                all[g] = codes;
                try { localStorage.setItem(key, JSON.stringify(all)); return true; } catch (_) { return false; }
            },
        };
    },
    /* 照記下的順序排；之後才新增的先祖接在最後 */
    apply(codes, order) {
        const at = new Map((order || []).map((c, i) => [c, i]));
        const rank = c => at.has(c) ? at.get(c) : 1e6;
        return [...codes].sort((a, b) => rank(a) - rank(b));
    },
    /* 替一排卡片加上 ◀ ⠿ ▶。⠿ 按住左右拖，滑鼠和觸控都行；◀ ▶ 一次移一格，也能用鍵盤。
         box       卡片的容器          labels  { l, r, drag }
         place     (卡片, 控制列) => 把控制列放進卡片
         onChange  (目前的代碼順序) => 存起來                                        */
    attach({ box, labels, place, onChange }) {
        const cards = () => [...box.children].filter(c => c.dataset.code);
        if (cards().length < 2) return;
        const refresh = () => cards().forEach(c => {
            c.querySelector('.mv-l').disabled = !c.previousElementSibling;
            c.querySelector('.mv-r').disabled = !c.nextElementSibling;
        });
        const save = () => { onChange(cards().map(c => c.dataset.code)); refresh(); };
        cards().forEach(card => {
            const row = document.createElement('div');
            row.className = 'sort';
            const btn = (txt, label, cls) => {
                const b = document.createElement('button');
                b.type = 'button'; b.textContent = txt; b.title = label; b.className = cls;
                b.setAttribute('aria-label', label);
                row.appendChild(b);
                return b;
            };
            const l = btn('◀', labels.l, 'mv-l'), g = btn('⠿', labels.drag, 'grip'), r = btn('▶', labels.r, 'mv-r');
            const step = (dir, b) => {
                const o = dir < 0 ? card.previousElementSibling : card.nextElementSibling;
                if (!o) return;
                dir < 0 ? card.after(o) : card.before(o);          // 移鄰居不移自己，焦點才不會掉
                save();
                card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                if (!b.disabled) b.focus({ preventScroll: true });
            };
            l.onclick = () => step(-1, l);
            r.onclick = () => step(1, r);
            let x = null, timer = null;
            const mid = e => { const q = e.getBoundingClientRect(); return q.left + q.width / 2; };
            const move = () => {
                const L = card.previousElementSibling, R = card.nextElementSibling;
                if (L && x < mid(L)) card.after(L);
                else if (R && x > mid(R)) card.before(R);
            };
            g.addEventListener('pointerdown', e => {
                if (e.button) return;
                e.preventDefault();
                g.setPointerCapture(e.pointerId);
                x = e.clientX;
                card.classList.add('dragging');
                timer = setInterval(() => {                         // 拖到邊緣自動捲
                    const q = box.getBoundingClientRect(), d = x < q.left + 60 ? -14 : x > q.right - 60 ? 14 : 0;
                    if (d) { box.scrollLeft += d; move(); }
                }, 16);
            });
            g.addEventListener('pointermove', e => { if (x !== null) { x = e.clientX; move(); } });
            const end = () => {
                if (x === null) return;
                x = null; clearInterval(timer);
                card.classList.remove('dragging');
                save();
            };
            g.addEventListener('pointerup', end);
            g.addEventListener('pointercancel', end);
            place(card, row);
        });
        refresh();
    },
};
/* 「設定」「更多」這類收合面板：一次只開一個，再按一次收起來 */
function togglePanel(id) {
    document.querySelectorAll('.panel-btn').forEach(b => {
        const p = document.getElementById(b.getAttribute('aria-controls'));
        const open = p.id === id && p.hidden;
        p.hidden = !open;
        b.setAttribute('aria-expanded', open);
    });
}
