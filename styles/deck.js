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
  nav.innerHTML = '<button aria-label="上一頁">‹</button><button aria-label="下一頁">›</button>';
  nav.children[0].onclick = () => go(cur - 1);
  nav.children[1].onclick = () => go(cur + 1);
  document.body.append(nav);
  let mt;
  addEventListener('mousemove', () => {
    document.body.classList.add('mouse');
    clearTimeout(mt);
    mt = setTimeout(() => document.body.classList.remove('mouse'), 2000);
  });

  const hint = document.createElement('div');
  hint.className = 'deck-hint';
  hint.textContent = '← → 翻頁　·　F 全螢幕';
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

  go((parseInt(location.hash.slice(1)) || 1) - 1);
}
