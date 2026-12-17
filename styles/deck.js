// 共用簡報引擎：← → / 空白鍵翻頁、F 全螢幕、#頁碼
{
  const W = 1920, H = 1080;
  const stage = document.querySelector('.stage');
  const slides = [...stage.querySelectorAll('.slide')];
  let cur = -1;

  const fit = () => {
    const s = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  };
  addEventListener('resize', fit);
  fit();

  const resetYt = y => { y.classList.remove('playing'); y.querySelector('iframe')?.remove(); };

  const go = n => {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === cur) return;
    if (cur >= 0) {
      slides[cur].querySelectorAll('video').forEach(v => v.pause());
      slides[cur].querySelectorAll('.yt.playing').forEach(resetYt);
    }
    slides.forEach((s, i) => { s.classList.toggle('on', i === n); s.classList.toggle('past', i < n); });
    cur = n;
    slides[n].querySelectorAll('video[data-auto]').forEach(v => { v.muted = true; v.play().catch(() => {}); });
    history.replaceState(null, '', '#' + (n + 1));
    document.documentElement.style.setProperty('--prog', ((n + 1) / slides.length).toFixed(4));
    document.querySelectorAll('[data-count]').forEach(e => e.textContent = `${n + 1} / ${slides.length}`);
    document.querySelectorAll('[data-now]').forEach(e => e.textContent = n + 1);
    document.dispatchEvent(new CustomEvent('slide', { detail: { n, total: slides.length, el: slides[n] } }));
  };

  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select')) return;
    const k = e.key;
    if (ovOpen()) {
      if (k === 'Escape' || k === 'g' || k === 'G') { e.preventDefault(); closeOv(); }
      return;
    }
    if (k === 'g' || k === 'G') { e.preventDefault(); openOv(); return; }
    if ((k === ' ' || k === 'Enter') && e.target.closest('button,a')) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); go(cur + 1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'f' || k === 'F') {
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    }
  });

  // 滑鼠移動時才顯示翻頁按鈕
  const nav = document.createElement('div');
  nav.className = 'deck-nav';
  nav.innerHTML = '<button class="deck-all" aria-label="所有投影片">▦ 全部</button><button aria-label="上一頁">‹</button><button aria-label="下一頁">›</button>';
  nav.children[0].onclick = () => openOv();
  nav.children[1].onclick = () => go(cur - 1);
  nav.children[2].onclick = () => go(cur + 1);
  document.body.append(nav);

  // 總覽：一列 3 張縮圖，可捲動，點縮圖跳頁（G 開關、Esc 關閉）
  const ov = document.createElement('div');
  ov.className = 'deck-ov';
  ov.hidden = true;
  document.body.append(ov);
  const ovOpen = () => !ov.hidden;
  const fitThumbs = () => ov.querySelectorAll('.deck-thumb').forEach(t => {
    t.firstChild.style.transform = `scale(${t.clientWidth / W})`;
  });
  const closeOv = () => { ov.hidden = true; ov.replaceChildren(); };
  const openOv = () => {
    const head = document.createElement('div');
    head.className = 'deck-ov-head';
    head.innerHTML = `<span>所有投影片　<small>${slides.length} 頁</small></span><button aria-label="關閉">✕</button>`;
    head.querySelector('button').onclick = closeOv;
    const grid = document.createElement('div');
    grid.className = 'deck-ov-grid';
    slides.forEach((sl, i) => {
      const t = document.createElement('button');
      t.className = 'deck-thumb' + (i === cur ? ' cur' : '');
      t.setAttribute('aria-label', `第 ${i + 1} 頁`);
      const mini = document.createElement('div');
      mini.className = 'stage deck-mini';
      mini.inert = true;
      const c = sl.cloneNode(true);
      c.classList.add('on');
      c.classList.remove('past');
      c.querySelectorAll('iframe').forEach(f => f.remove());
      c.querySelectorAll('video').forEach(v => { v.removeAttribute('autoplay'); v.preload = 'metadata'; });
      c.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      mini.append(c);
      const n = document.createElement('span');
      n.className = 'deck-thumb-n';
      n.textContent = i + 1;
      t.append(mini, n);
      t.onclick = () => { closeOv(); go(i); };
      grid.append(t);
    });
    ov.replaceChildren(head, grid);
    ov.hidden = false;
    fitThumbs();
    ov.querySelector('.cur')?.scrollIntoView({ block: 'center' });
    ov.querySelector('.cur')?.focus({ preventScroll: true });
  };
  addEventListener('resize', () => { if (ovOpen()) fitThumbs(); });
  let mt;
  addEventListener('mousemove', () => {
    document.body.classList.add('mouse');
    clearTimeout(mt);
    mt = setTimeout(() => document.body.classList.remove('mouse'), 2000);
  });

  const hint = document.createElement('div');
  hint.className = 'deck-hint';
  hint.textContent = '← → 翻頁　·　G 總覽　·　F 全螢幕';
  document.body.append(hint);
  setTimeout(() => hint.classList.add('hide'), 3500);

  // YouTube：先顯示縮圖，點了才嵌入
  document.querySelectorAll('.yt').forEach(y => {
    const id = y.dataset.id, img = y.querySelector('img');
    if (img) {
      img.onload = () => { if (img.naturalWidth <= 120) img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; };
      img.onerror = () => { img.onerror = null; img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; };
      img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
    }
    y.addEventListener('click', e => {
      if (e.target.closest('a') || y.classList.contains('playing')) return;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
      f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      y.append(f);
      y.classList.add('playing');
    });
  });

  // 像素圖：data-pix="列/列/..."、data-pal='{"K":"#000"}'
  document.querySelectorAll('[data-pix]').forEach(el => {
    const rows = el.dataset.pix.split('/'), pal = JSON.parse(el.dataset.pal), s = +el.dataset.size || 8;
    const sh = [];
    rows.forEach((r, y) => [...r].forEach((c, x) => { if (pal[c]) sh.push(`${(x + 1) * s}px ${(y + 1) * s}px 0 ${pal[c]}`); }));
    const cols = Math.max(...rows.map(r => r.length));
    Object.assign(el.style, {
      display: 'block', width: s + 'px', height: s + 'px', boxShadow: sh.join(','),
      margin: `-${s}px ${cols * s}px ${rows.length * s}px -${s}px`
    });
  });

  // 兩倍調數值 demo
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-tune]').forEach(t => {
    const lane = t.querySelector('.lane'), r = t.querySelector('.runner'), out = t.querySelector('.tv');
    const btns = [...t.querySelectorAll('button[data-v]')];
    let v = 1, x = 0, d = 1, last = 0;
    btns.forEach(b => b.onclick = () => {
      v = +b.dataset.v;
      if (out) out.textContent = b.dataset.v;
      btns.forEach(o => o.classList.toggle('on', o === b));
    });
    if (still) return;
    const step = ts => {
      const dt = last ? Math.min(.05, (ts - last) / 1000) : 0;
      last = ts;
      const max = lane.clientWidth - r.offsetWidth;
      x += d * v * 240 * dt;
      if (x > max) { x = max; d = -1; }
      if (x < 0) { x = 0; d = 1; }
      r.style.transform = `translateX(${x}px) scaleX(${d})`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  // QR code（qrcode-generator）
  if (window.qrcode) document.querySelectorAll('.qr[data-url]').forEach(q => {
    try {
      const c = qrcode(0, 'M');
      c.addData(q.dataset.url);
      c.make();
      q.innerHTML = c.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    } catch (e) { q.textContent = q.dataset.url; }
  });

  // 外部連結：點擊時複製網址並開新分頁，顯示「連結已複製」
  const toast = document.createElement('div');
  toast.className = 'deck-toast';
  toast.setAttribute('role', 'status');
  document.body.append(toast);
  let tt;
  const showToast = (msg, url) => {
    toast.innerHTML = '';
    const b = document.createElement('b'); b.textContent = msg;
    const u = document.createElement('span'); u.textContent = url;
    toast.append(b, u);
    toast.classList.add('show');
    clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove('show'), 3000);
  };
  const copyText = async t => {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    const ta = document.createElement('textarea');
    ta.value = t; ta.style.cssText = 'position:fixed;opacity:0';
    document.body.append(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || !/^https?:/i.test(a.href) || a.closest('.deck-mini')) return;
    e.preventDefault();
    e.stopPropagation();
    const url = a.href;
    window.open(url, '_blank', 'noopener');
    copyText(url).then(ok => showToast(ok ? '連結已複製' : '無法自動複製，請手動輸入', url));
  }, true);

  // 標記 data-copy 的元素：點擊（或 Enter／空白鍵）只複製網址，不開新分頁
  const copyFrom = el => copyText(el.dataset.copy).then(ok => showToast(ok ? '連結已複製' : '無法自動複製，請手動輸入', el.dataset.copy));
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-copy]');
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    copyFrom(el);
  }, true);
  document.addEventListener('keydown', e => {
    const el = e.target.closest && e.target.closest('[data-copy]');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.stopPropagation();
    copyFrom(el);
  }, true);

  go((parseInt(location.hash.slice(1)) || 1) - 1);
}
