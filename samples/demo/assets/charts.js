// 見本の図: 折れ線とドーナツ。色はテーマの変数だけを使うので、テーマを替えても描き直しは要らない
(() => {
  const { minus } = window.mine_app;
  const { escape_html } = window.keiso_sample;

  // 目盛りの刻みを 1・2・5 の倍数から選ぶ
  const nice_step = (range, count) => {
    const raw = range / count;
    const base = 10 ** Math.floor(Math.log10(raw));
    return base * [1, 2, 5, 10].find((m) => m * base >= raw);
  };

  // box: 図を入れる要素 / note: 読み取った値を出す要素
  // series: { points: [{ label, full, value }], prev: [値] または null, prev_name, unit, digits, summary, label_every }
  const line_chart = (box, note, first) => {
    let series = first;
    let width = 0;
    let shown = -1;
    const HEIGHT = 240;
    const M = { left: 36, right: 14, top: 26, bottom: 26 };
    const fmt = (v) => minus(v.toFixed(series.digits));
    let place = null;

    const show_note = (i) => {
      shown = i;
      const guide = box.querySelector('.dm-line__guide');
      if (i < 0) { guide.setAttribute('visibility', 'hidden'); note.textContent = series.summary; return; }
      const p = series.points[i];
      guide.setAttribute('visibility', 'visible');
      guide.querySelector('line').setAttribute('x1', place.x(i));
      guide.querySelector('line').setAttribute('x2', place.x(i));
      guide.querySelector('rect').setAttribute('x', place.x(i) - 4);
      guide.querySelector('rect').setAttribute('y', place.y(p.value) - 4);
      note.textContent = `${p.full}　${fmt(p.value)} ${series.unit}${series.prev ? `（${series.prev_name} ${fmt(series.prev[i])} ${series.unit}）` : ''}`;
    };

    const draw = () => {
      width = Math.max(240, box.clientWidth);
      const values = [...series.points.map((p) => p.value), ...(series.prev || [])];
      const low = Math.min(...values);
      const high = Math.max(...values);
      const step = nice_step(Math.max(high - low, 1), 4);
      const min = Math.floor(low / step) * step;
      const max = Math.ceil(high / step) * step;
      const count = series.points.length;
      place = {
        x: (i) => Number((M.left + ((width - M.left - M.right) * i) / (count - 1)).toFixed(1)),
        y: (v) => Number((M.top + ((HEIGHT - M.top - M.bottom) * (max - v)) / (max - min)).toFixed(1)),
      };
      const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
      const path = (list) => list.map((v, i) => `${place.x(i)},${place.y(v)}`).join(' ');
      const end = count - 1;
      const end_value = series.points[end].value;
      // ラベルは最後の点から等しい間隔で置き、狭い幅では間引く
      const every = series.label_every * (width < 420 ? 2 : 1);
      const labels = series.points.map((p, i) => ({ ...p, i })).filter((p) => (end - p.i) % every === 0);
      // 線が上から下りてくるときは、値を点の下に置いて線と重ねない
      const falling = series.points[end - 1].value > end_value && place.y(end_value) + 18 < HEIGHT - M.bottom;
      const last_label_y = falling || place.y(end_value) - 10 < M.top - 8 ? place.y(end_value) + 18 : place.y(end_value) - 10;
      box.innerHTML = `<svg class="dm-line" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${escape_html(series.title)}。${escape_html(series.summary)}">
        ${ticks.map((t) => `<line class="dm-line__grid" x1="${M.left}" x2="${width - M.right}" y1="${place.y(t)}" y2="${place.y(t)}"/><text class="dm-line__axis" x="${M.left - 8}" y="${place.y(t) + 4}" text-anchor="end">${minus(Number(t.toFixed(1)))}</text>`).join('')}
        ${labels.map((p) => `<text class="dm-line__axis" x="${place.x(p.i)}" y="${HEIGHT - 6}" text-anchor="${p.i === end ? 'end' : p.i === 0 ? 'start' : 'middle'}">${p.label}</text>`).join('')}
        ${series.prev ? `<polyline class="dm-line__series dm-line__series--prev" points="${path(series.prev)}"/>` : ''}
        <polyline class="dm-line__series" points="${path(series.points.map((p) => p.value))}"/>
        ${series.points.slice(0, end).map((p, i) => `<circle class="dm-line__point" cx="${place.x(i)}" cy="${place.y(p.value)}" r="${count > 12 ? 2 : 3}"/>`).join('')}
        <circle class="dm-line__point dm-line__point--last" cx="${place.x(end)}" cy="${place.y(end_value)}" r="4"/>
        <text class="dm-line__last" x="${width - M.right}" y="${last_label_y}" text-anchor="end">${fmt(end_value)} ${series.unit}</text>
        <g class="dm-line__guide" visibility="hidden"><line y1="${M.top}" y2="${HEIGHT - M.bottom}"/><rect width="8" height="8"/></g></svg>`;
      show_note(-1);
    };

    const nearest = (e) => {
      const x = e.clientX - box.getBoundingClientRect().left;
      const end = series.points.length - 1;
      return Math.max(0, Math.min(end, Math.round(((x - M.left) / (width - M.left - M.right)) * end)));
    };
    box.addEventListener('pointermove', (e) => { const i = nearest(e); if (i !== shown) show_note(i); });
    box.addEventListener('pointerdown', (e) => show_note(nearest(e)));
    box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show_note(-1); });
    new ResizeObserver(() => { if (Math.abs(box.clientWidth - width) >= 1 && box.clientWidth > 0) draw(); }).observe(box);
    draw();
    return { update: (next) => { series = next; draw(); } };
  };

  // 太い輪を項目ごとの弧に分け、境目を細く空ける。弧か凡例をなぞると、その項目の量を真ん中に出す
  const donut = (root, { title, items, unit }) => {
    const total = items.reduce((sum, x) => sum + x.value, 0);
    const percent = (x) => Math.round((x.value / total) * 100);
    const number = (v) => v.toLocaleString('ja-JP');
    const GAP = (0.7 / (2 * Math.PI * 16)) * 360;
    let from = 0;
    const arcs = items.map((x, i) => {
      const deg = (x.value / total) * 360;
      const el = `<circle class="dm-donut__arc" data-cat="${i}" data-extra-color="${x.color}" cx="21" cy="21" r="16" pathLength="360" stroke-dasharray="${(deg - GAP).toFixed(2)} 360" stroke-dashoffset="${(-(from + GAP / 2)).toFixed(2)}" transform="rotate(-90 21 21)"/>`;
      from += deg;
      return el;
    }).join('');
    const center = `<span class="k-dot">${number(total)}</span><span class="k-num">${unit}</span>`;
    root.className = 'dm-donut';
    root.innerHTML = `<div class="dm-donut__ring"><svg viewBox="0 0 42 42" role="img" aria-label="${title}。合計 ${number(total)} ${unit}。${items.map((x) => `${x.name} ${number(x.value)} ${unit}（${percent(x)}%）`).join('、')}">${arcs}</svg><div class="dm-donut__center" aria-hidden="true">${center}</div></div>
      <ul aria-label="${title}の内訳">${items.map((x, i) => `<li tabindex="0" data-cat="${i}" data-extra-color="${x.color}"><span class="k-swatch-dot"></span><span>${x.name}</span><span class="k-num">${number(x.value)} · ${percent(x)}%</span></li>`).join('')}</ul>`;
    const label = root.querySelector('.dm-donut__center');
    const focus_item = (i) => {
      root.classList.toggle('is-focusing', i !== null);
      root.querySelectorAll('[data-cat]').forEach((el) => el.classList.toggle('is-on', i !== null && Number(el.dataset.cat) === i));
      label.innerHTML = i === null ? center : `<span class="k-dot">${number(items[i].value)}</span><span class="dm-donut__name">${items[i].name}</span>`;
    };
    const on_enter = (e) => { const el = e.target.closest('[data-cat]'); if (el) focus_item(Number(el.dataset.cat)); };
    root.addEventListener('pointerover', on_enter);
    root.addEventListener('focusin', on_enter);
    root.addEventListener('pointerleave', () => focus_item(null));
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) focus_item(null); });
  };

  window.mine_charts = { line_chart, donut };
})();
