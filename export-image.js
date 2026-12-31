'use strict';
/* 把兌換樹匯出成 PNG。spirit.html 與 classic.html 共用，沒有外部套件。

   做法：照畫面上的 DOM 量位置，再用 canvas 重畫一次（文字、底色、框線、圖、連線）。
   只支援這兩頁用得到的樣式，不是通用的網頁截圖工具；卡片加了新樣式，匯出沒跟上時改這裡。

   圖片來自 skyinfo-image，畫進 canvas 要能跨來源讀取（回應要有 Access-Control-Allow-Origin）。
   所以每張圖都用 crossOrigin 重新載入；載不到的留空格，最後回報張數，不會整張匯出失敗。

   exportTreeImage({ title, totals, cards, name })
     totals  總計列的元素，可省略      cards  卡片元素陣列
   回傳 { missing: 載不到的圖數 }                                                        */
(() => {
const px = v => parseFloat(v) || 0;
const visible = c => c && c !== 'transparent' && !/^rgba\(.*, 0\)$/.test(c);

function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/* 走訪元素，收集「畫什麼、畫在哪」。座標相對 origin。這一步是同步的，量完才等圖片載入。 */
function collect(root) {
    const o = root.getBoundingClientRect(), ops = [];
    const walk = (el, alpha, clip) => {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        const a = alpha * parseFloat(cs.opacity);
        const b = el.getBoundingClientRect();
        const r = { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height };
        const base = { a, clip };

        if (el.namespaceURI === 'http://www.w3.org/2000/svg') {
            if (el.tagName === 'line') {
                const s = el.ownerSVGElement.getBoundingClientRect(), n = k => +el.getAttribute(k);
                ops.push({ ...base, t: 'line', x1: s.left - o.left + n('x1'), y1: s.top - o.top + n('y1'),
                    x2: s.left - o.left + n('x2'), y2: s.top - o.top + n('y2'), c: cs.stroke, lw: px(cs.strokeWidth) });
            }
            for (const c of el.children) walk(c, a, clip);
            return;
        }
        const radius = cs.borderTopLeftRadius.endsWith('%')
            ? Math.min(r.w, r.h) * px(cs.borderTopLeftRadius) / 100 : px(cs.borderTopLeftRadius);
        if (visible(cs.backgroundColor)) ops.push({ ...base, t: 'bg', ...r, r: radius, c: cs.backgroundColor });
        const side = s => ({ w: cs[`border${s}Style`] === 'none' ? 0 : px(cs[`border${s}Width`]),
            c: cs[`border${s}Color`], dash: cs[`border${s}Style`] === 'dashed' });
        const T = side('Top'), R = side('Right'), B = side('Bottom'), L = side('Left');
        if (T.w && T.w === R.w && T.w === B.w && T.w === L.w && T.c === L.c) {
            ops.push({ ...base, t: 'box', x: r.x + T.w / 2, y: r.y + T.w / 2, w: r.w - T.w, h: r.h - T.w,
                r: radius, c: T.c, lw: T.w, dash: T.dash });
        } else {
            const ln = (s, x1, y1, x2, y2) => s.w && visible(s.c) &&
                ops.push({ ...base, t: 'line', x1, y1, x2, y2, c: s.c, lw: s.w, dash: s.dash });
            ln(T, r.x, r.y + T.w / 2, r.x + r.w, r.y + T.w / 2);
            ln(B, r.x, r.y + r.h - B.w / 2, r.x + r.w, r.y + r.h - B.w / 2);
            ln(L, r.x + L.w / 2, r.y, r.x + L.w / 2, r.y + r.h);
            ln(R, r.x + r.w - R.w / 2, r.y, r.x + r.w - R.w / 2, r.y + r.h);
        }

        if (el.tagName === 'IMG') {
            const pl = px(cs.paddingLeft) + L.w, pt = px(cs.paddingTop) + T.w;
            // 染色（url(#tint-rrggbb)）、乘色（url(#mul-rrggbb)）與淺色主題的壓暗（brightness）自己做，不用 ctx.filter：Safari 不支援
            const tint = /tint-([0-9a-f]{6})/i.exec(cs.filter), mul = /mul-([0-9a-f]{6})(-solid)?/i.exec(cs.filter), br = /brightness\(([\d.]+)\)/.exec(cs.filter);
            ops.push({ ...base, t: 'img', src: el.currentSrc || el.src, x: r.x + pl, y: r.y + pt,
                w: r.w - pl - px(cs.paddingRight) - R.w, h: r.h - pt - px(cs.paddingBottom) - B.w,
                tint: tint ? '#' + tint[1] : '', mul: mul ? '#' + mul[1] : '', solid: !!(mul && mul[2]), dim: br ? 1 - br[1] : 0 });
            return;
        }
        const inner = cs.overflowX === 'hidden' ? r : clip;
        const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        for (const c of el.childNodes) {
            if (c.nodeType === 1) { walk(c, a, inner); continue; }
            if (c.nodeType !== 3 || !c.data.trim()) continue;
            // 一個文字節點可能折成好幾行：逐字量，同一個 top 的併成一行
            const rg = document.createRange(), lines = [];
            let i = 0;
            for (const ch of c.data) {
                rg.setStart(c, i); rg.setEnd(c, i += ch.length);
                const q = rg.getClientRects()[0];
                if (!q || !q.width) continue;
                const last = lines[lines.length - 1];
                if (last && Math.abs(last.top - q.top) < 2) last.s += ch;
                else lines.push({ top: q.top, left: q.left, s: ch });
            }
            lines.forEach(l => ops.push({ ...base, clip: inner, t: 'text', s: l.s, x: l.left - o.left, y: l.top - o.top,
                font, c: cs.color }));
        }
        const af = getComputedStyle(el, '::after').content;
        if (/^".+"$/.test(af)) ops.push({ ...base, t: 'text', s: af.slice(1, -1), x: r.x + r.w / 2, y: r.y + r.h / 2,
            font, c: cs.color, mid: true });
    };
    walk(root, 1, null);
    return { ops, w: o.width, h: o.height };
}

function loadAll(urls) {
    const map = new Map();
    return Promise.all([...urls].map(u => new Promise(done => {
        const im = new Image(), t = setTimeout(done, 15000);
        im.onload = () => { clearTimeout(t); map.set(u, im); done(); };
        im.onerror = () => { clearTimeout(t); done(); };
        if (!u.startsWith('data:')) im.crossOrigin = 'anonymous';
        im.src = u;
    }))).then(() => map);
}

/* 白色線稿上色：先畫圖，再用 source-atop 把顏色蓋在有畫到的像素上 */
function drawImg(ctx, op, im, scale) {
    const k = Math.min(op.w / im.naturalWidth, op.h / im.naturalHeight) || 0;
    const w = im.naturalWidth * k, h = im.naturalHeight * k;
    if (!(w > 0 && h > 0)) return;
    const x = op.x + (op.w - w) / 2, y = op.y + (op.h - h) / 2;
    if (!op.tint && !op.dim && !op.mul) { ctx.drawImage(im, x, y, w, h); return; }
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    // 半透明的圖（斗篷）疊幾次，不透明度就上去了
    const shape = () => { for (let i = 0; i < (op.solid ? 6 : 1); i++) sg.drawImage(im, 0, 0, c.width, c.height); };
    const sc = document.createElement('canvas'), sg = sc.getContext('2d');
    sc.width = c.width; sc.height = c.height; sg.imageSmoothingQuality = 'high'; shape();
    g.drawImage(sc, 0, 0);
    if (op.mul) {      // 乘色會連透明的地方一起填滿，再用原圖的形狀裁回來
        g.globalCompositeOperation = 'multiply'; g.fillStyle = op.mul; g.fillRect(0, 0, c.width, c.height);
        g.globalCompositeOperation = 'destination-in'; g.drawImage(sc, 0, 0);
        ctx.drawImage(c, x, y, w, h);
        return;
    }
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = op.tint || `rgba(0,0,0,${op.dim})`;
    g.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(c, x, y, w, h);
}

function paint(ctx, part, dx, dy, imgs, scale) {
    for (const op of part.ops) {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.globalAlpha = op.a;
        if (op.clip) { ctx.beginPath(); ctx.rect(op.clip.x, op.clip.y, op.clip.w, op.clip.h); ctx.clip(); }
        if (op.t === 'bg') { rr(ctx, op.x, op.y, op.w, op.h, op.r); ctx.fillStyle = op.c; ctx.fill(); }
        else if (op.t === 'box' || op.t === 'line') {
            ctx.strokeStyle = op.c; ctx.lineWidth = op.lw;
            if (op.dash) ctx.setLineDash([op.lw * 3, op.lw * 3]);
            if (op.t === 'box') rr(ctx, op.x, op.y, op.w, op.h, op.r);
            else { ctx.beginPath(); ctx.moveTo(op.x1, op.y1); ctx.lineTo(op.x2, op.y2); }
            ctx.stroke();
        } else if (op.t === 'text') {
            ctx.font = op.font; ctx.fillStyle = op.c;
            if (op.mid) { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(op.s, op.x, op.y); }
            else ctx.fillText(op.s, op.x, op.y + ctx.measureText(op.s).fontBoundingBoxAscent);
        } else if (op.t === 'img' && imgs.has(op.src)) drawImg(ctx, op, imgs.get(op.src), scale);
        ctx.restore();
    }
}

/* 卡片折行：試幾種寬度，挑整張圖最接近 4:3 的 */
function pack(parts, gap) {
    let best = null;
    const widest = Math.max(...parts.map(p => p.w));
    for (let n = 1; n <= parts.length; n++) {
        const max = Math.max(widest, parts.slice(0, n).reduce((s, p) => s + p.w + gap, -gap));
        const rows = [];
        parts.forEach(p => {
            const r = rows[rows.length - 1];
            if (r && r.w + gap + p.w <= max + 0.5) { r.items.push(p); r.w += gap + p.w; r.h = Math.max(r.h, p.h); }
            else rows.push({ items: [p], w: p.w, h: p.h });
        });
        const w = Math.max(...rows.map(r => r.w)), h = rows.reduce((s, r) => s + r.h + gap, -gap);
        const score = Math.abs(Math.log(w / h / (4 / 3)));
        if (!best || score < best.score) best = { rows, w, h, score };
    }
    return best;
}

window.exportTreeImage = async ({ title, totals, cards, name }) => {
    // 量的時候藏起按鈕與輸入框。量完立刻還原，中間瀏覽器沒有機會重繪，畫面不會閃
    document.body.classList.add('exporting');
    let parts, head;
    try {
        parts = cards.map(collect);
        head = totals && totals.children.length ? collect(totals) : null;
    } finally { document.body.classList.remove('exporting'); }

    // 季節背景：畫面上有顯示才畫（#seasonBg 由 site.js 建立）。載不到就只是沒有背景，不影響其他部分
    const bgEl = document.getElementById('seasonBg');
    const bgCs = bgEl && getComputedStyle(bgEl), bgOn = bgCs && bgCs.display !== 'none' && bgEl.dataset.src;
    const bgIm = bgOn ? (await loadAll(new Set([bgEl.dataset.src]))).get(bgEl.dataset.src) : null;
    const bgScale = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bg-size')) || 80) / 80;

    const imgs = await loadAll(new Set([...parts, ...(head ? [head] : [])]
        .flatMap(p => p.ops.filter(o => o.t === 'img').map(o => o.src))));
    const all = [...parts, ...(head ? [head] : [])].flatMap(p => p.ops).filter(o => o.t === 'img');

    const cs = getComputedStyle(document.body), PAD = 24, GAP = 18;
    const grid = pack(parts, GAP);
    const titleH = title ? 44 : 0, headH = head ? head.h + 18 : 0, footH = 30;
    const W = Math.ceil(Math.max(grid.w, head ? head.w : 0, 260) + PAD * 2);
    const H = Math.ceil(grid.h + titleH + headH + footH + PAD * 2);
    // 解析度：整組 3 倍、單隻 4 倍。總像素有上限 —— iOS 的 canvas 約 1600 萬，超過會變空白；
    // 其他裝置放寬到 6000 萬（畫布約佔 240 MB 記憶體）。做不出來就退回 1600 萬再試一次。
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
    const fit = max => Math.min(cards.length === 1 ? 4 : 3, Math.sqrt(max / (W * H)), 16000 / Math.max(W, H));
    const render = scale => new Promise((ok, no) => {
        const cv = document.createElement('canvas');
        cv.width = Math.floor(W * scale); cv.height = Math.floor(H * scale);
        const ctx = cv.getContext('2d');
        ctx.scale(scale, scale);
        ctx.imageSmoothingQuality = 'high';      // 原圖縮很多，預設的低品質會糊
        ctx.fillStyle = cs.backgroundColor;
        ctx.fillRect(0, 0, W, H);
        if (bgIm) {
            // 放在正中間。整組以短邊為準；單隻先祖又窄又高，改以高度的六成為準，不然只剩一小塊
            const bw = Math.max(Math.min(W, H), Math.max(W, H) * 0.6) * bgScale, bh = bw * bgIm.naturalHeight / bgIm.naturalWidth;
            ctx.globalAlpha = 0.6;                   // 跟 site.css 的 #seasonBg 一樣
            ctx.drawImage(bgIm, (W - bw) / 2, (H - bh) / 2, bw, bh);
            ctx.globalAlpha = 1;
        }
        ctx.fillStyle = cs.color;
        ctx.textAlign = 'center';
        let y = PAD;
        if (title) { ctx.font = `bold 24px ${cs.fontFamily}`; ctx.fillText(title, W / 2, y + 24); y += titleH; }
        ctx.textAlign = 'left';
        if (head) { paint(ctx, head, (W - head.w) / 2, y, imgs, scale); y += headH; }
        for (const r of grid.rows) {
            let x = (W - r.w) / 2;
            for (const p of r.items) { paint(ctx, p, x, y, imgs, scale); x += p.w + GAP; }
            y += r.h + GAP;
        }
        ctx.textAlign = 'center'; ctx.globalAlpha = 0.6; ctx.font = `12px ${cs.fontFamily}`;
        ctx.fillText('Powered by kevinvoid3.github.io/skytrust', W / 2, H - PAD + 4);

        cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/png');
    });
    const blob = await (ios ? render(fit(16e6)) : render(fit(60e6)).catch(() => render(fit(16e6))));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${String(name).replace(/[^\p{L}\p{N}_-]+/gu, '_')}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return { missing: new Set(all.map(o => o.src).filter(s => !imgs.has(s))).size };
};
})();
