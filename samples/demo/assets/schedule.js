// 予定: 月のカレンダー・選んだ日の時間軸・予定を足すダイアログ
(() => {
  const { $, icon, hm, day_name, set_query, show_toast, bind_dialog } = window.mine_app;
  const { escape_html, pad2 } = window.keiso_sample;
  const { PLANS, PLAN_KINDS, HOLIDAYS, TODAY, NOW } = window.mine_data;
  const HOUR = 48;
  const NOW_MIN = Number(NOW.slice(11, 13)) * 60 + Number(NOW.slice(14, 16));
  const to_date = (key) => new Date(`${key}T00:00`);
  const to_key = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const add_days = (key, n) => { const d = to_date(key); d.setDate(d.getDate() + n); return to_key(d); };
  const wanted = new URLSearchParams(location.search).get('day') || '';
  const is_day = /^\d{4}-\d{2}-\d{2}$/.test(wanted) && !Number.isNaN(to_date(wanted).getTime()) && to_key(to_date(wanted)) === wanted;
  let plans = [...PLANS];
  let day = is_day ? wanted : TODAY;
  let month = day.slice(0, 7);

  const plans_of = (key) => plans.filter((p) => p.date === key).sort((a, b) => a.start - b.start || b.end - a.end);
  const dot = (kind) => `<span class="k-swatch-dot" data-extra-color="${PLAN_KINDS[kind]}"></span>`;

  // ── 月のカレンダー ──
  const cell_html = (key, weekday) => {
    const items = plans_of(key);
    const holiday = HOLIDAYS[key];
    const classes = [!key.startsWith(month) && 'is-outside', (weekday === 0 || weekday === 6) && 'is-weekend', weekday === 0 && 'is-sunday', holiday && 'is-holiday'].filter(Boolean).join(' ');
    const label = `${Number(key.slice(5, 7))} 月 ${Number(key.slice(8))} 日（${day_name(key)}）${holiday ? `、${holiday}` : ''}、予定 ${items.length} 件`;
    const room = holiday ? 1 : 2;
    return `<td class="${classes}"${key === TODAY ? ' aria-current="date"' : ''}><button class="dm-day" type="button" data-day="${key}" aria-pressed="${key === day}" tabindex="${key === day ? 0 : -1}" aria-label="${label}">
      <span class="k-cal__day">${Number(key.slice(8))}</span>${holiday ? `<span class="k-cal__name">${holiday}</span>` : ''}
      <span class="dm-day__plans">${items.slice(0, room).map((p) => `<span class="dm-day__plan">${dot(p.kind)}<span>${escape_html(p.title)}</span></span>`).join('')}</span>${items.length > room ? `<span class="dm-day__more">+${items.length - room}</span>` : ''}</button></td>`;
  };
  const render_cal = () => {
    const [y, m] = month.split('-').map(Number);
    const lead = new Date(y, m - 1, 1).getDay();
    const weeks = Math.ceil((lead + new Date(y, m, 0).getDate()) / 7);
    $('js-cal-title').textContent = `${y} 年 ${m} 月`;
    $('js-cal-sub').textContent = `予定 ${plans.filter((p) => p.date.startsWith(month)).length} 件`;
    $('js-cal-today').setAttribute('aria-disabled', String(month === TODAY.slice(0, 7)));
    $('js-cal').innerHTML = Array.from({ length: weeks }, (_, w) => `<tr>${Array.from({ length: 7 }, (_v, i) => cell_html(to_key(new Date(y, m - 1, 1 - lead + w * 7 + i)), i)).join('')}</tr>`).join('');
    // 選んだ日がこの月の表に無いときは、1 日から Tab キーで入れるようにする
    if (!$('js-cal').querySelector('[tabindex="0"]')) $('js-cal').querySelector(`[data-day="${month}-01"]`).tabIndex = 0;
  };

  // ── その日の時間軸 ──
  // 重なる予定のかたまりごとに、空いている一番左の列へ置く
  const place_plans = (items) => {
    const placed = [];
    let group = [];
    let group_end = -1;
    const flush = () => {
      const columns = Math.max(0, ...group.map((g) => g.column + 1));
      placed.push(...group.map((g) => ({ ...g, columns })));
      group = [];
    };
    items.forEach((plan) => {
      if (plan.start >= group_end) flush();
      const used = group.filter((g) => g.plan.end > plan.start).map((g) => g.column);
      let column = 0;
      while (used.includes(column)) column += 1;
      group.push({ plan, column });
      group_end = Math.max(group_end, plan.end);
    });
    flush();
    return placed;
  };
  const render_day = (scroll = true) => {
    const items = plans_of(day);
    const diff = Math.round((to_date(day) - to_date(TODAY)) / 86400000);
    const px = (min) => (min * HOUR) / 60;
    $('js-day-title').textContent = `${day} ${['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][to_date(day).getDay()]}`;
    $('js-day-sub').textContent = diff === 0 ? '今日' : diff > 0 ? `${diff} 日後` : `${-diff} 日前`;
    $('js-day-today').setAttribute('aria-disabled', String(diff === 0));
    $('js-day-note').textContent = items.length === 0 ? 'この日の予定はありません。「予定を足す」で作れます。' : `予定 ${items.length} 件。押すと詳しい中身を開きます。`;
    $('js-day-inner').style.height = `${HOUR * 24}px`;
    $('js-day-scale').innerHTML = Array.from({ length: 23 }, (_, i) => `<span class="k-daygrid__tick" style="top: ${HOUR * (i + 1)}px;">${pad2(i + 1)}:00</span>`).join('');
    const col = $('js-day-col');
    col.style.setProperty('--k-hour', `${HOUR}px`);
    col.style.setProperty('--k-step', `${HOUR / 2}px`);
    col.setAttribute('aria-label', `${day} の予定`);
    col.innerHTML = place_plans(items).map(({ plan, column, columns }) => {
      const height = Math.max(16, px(plan.end - plan.start));
      return `<button class="k-event${height < 34 ? ' is-short' : ''}" type="button" data-plan="${plan.id}" aria-haspopup="dialog" style="top: ${px(plan.start)}px; height: ${height}px; left: calc((100% - 8px) * ${column} / ${columns} + 4px); width: calc((100% - 8px) / ${columns} - 4px);" aria-label="${hm(plan.start)}〜${hm(plan.end)} ${escape_html(plan.title)}"><span class="k-event__time">${dot(plan.kind)}${hm(plan.start)}–${hm(plan.end)}</span><span class="k-event__title">${escape_html(plan.title)}</span></button>`;
    }).join('') + (day === TODAY ? `<span class="k-nowline" style="top: ${px(NOW_MIN)}px;" aria-hidden="true"></span>` : '');
    const from = day === TODAY ? NOW_MIN - 60 : (items[0] ? items[0].start - 60 : 8 * 60);
    if (scroll) $('js-day').scrollTop = px(Math.max(0, from));
  };

  const go_day = (key, focus = false) => {
    day = key;
    month = key.slice(0, 7);
    set_query('day', key === TODAY ? '' : key);
    render_cal();
    render_day();
    if (focus) $('js-cal').querySelector(`[data-day="${key}"]`).focus();
  };
  const go_month = (n) => {
    const [y, m] = month.split('-').map(Number);
    month = to_key(new Date(y, m - 1 + n, 1)).slice(0, 7);
    render_cal();
  };
  const enabled = (btn) => btn.getAttribute('aria-disabled') !== 'true';
  $('js-cal-prev').addEventListener('click', () => go_month(-1));
  $('js-cal-next').addEventListener('click', () => go_month(1));
  $('js-cal-today').addEventListener('click', (e) => { if (enabled(e.currentTarget)) { month = TODAY.slice(0, 7); render_cal(); } });
  $('js-day-prev').addEventListener('click', () => go_day(add_days(day, -1)));
  $('js-day-next').addEventListener('click', () => go_day(add_days(day, 1)));
  $('js-day-today').addEventListener('click', (e) => { if (enabled(e.currentTarget)) go_day(TODAY); });
  $('js-cal').addEventListener('click', (e) => { const btn = e.target.closest('[data-day]'); if (btn) go_day(btn.dataset.day, true); });
  $('js-cal').addEventListener('keydown', (e) => {
    const btn = e.target.closest('[data-day]');
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!btn || move === undefined) return;
    e.preventDefault();
    go_day(add_days(btn.dataset.day, move), true);
  });

  // ── 予定の中身 ──
  const plan_dialog = bind_dialog($('js-plan-dialog'));
  $('js-day-col').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-plan]');
    if (!btn) return;
    const plan = plans.find((p) => p.id === Number(btn.dataset.plan));
    $('js-plan-title').textContent = plan.title;
    $('js-plan-body').innerHTML = `<div class="dm-actions"><span class="k-tag" data-extra-color="${PLAN_KINDS[plan.kind]}">${plan.kind}</span></div><dl class="k-kv"><dt>Date</dt><dd class="k-num">${plan.date}（${day_name(plan.date)}）</dd><dt>Time</dt><dd class="k-num">${hm(plan.start)}–${hm(plan.end)}</dd></dl>${plan.note ? `<p>${escape_html(plan.note)}</p>` : ''}`;
    plan_dialog.open(btn, $('js-plan-dialog').querySelector('.k-btn--primary'));
  });

  // ── 予定を足す ──
  // sending は押された瞬間に立てる印。連打の 2 回目以降を受け付けない（本物のアプリではサーバー側でも防ぐこと）
  let sending = false;
  const save = $('js-add-save');
  const name = $('js-add-name');
  const start = $('js-add-start');
  const end = $('js-add-end');
  const add_dialog = bind_dialog($('js-add-dialog'), { can_close: () => !sending });
  const minutes = (text) => (/^\d{2}:\d{2}$/.test(text) ? Number(text.slice(0, 2)) * 60 + Number(text.slice(3)) : null);
  const show_errors = ({ name_error, time_error }) => {
    name.setAttribute('aria-invalid', String(name_error));
    $('js-add-name-error').hidden = !name_error;
    const start_empty = minutes(start.value) === null;
    start.setAttribute('aria-invalid', String(time_error !== '' && start_empty));
    end.setAttribute('aria-invalid', String(time_error !== '' && !start_empty));
    $('js-add-time-error').hidden = time_error === '';
    $('js-add-time-text').textContent = time_error;
  };
  const time_error_of = () => {
    const from = minutes(start.value);
    const to = minutes(end.value);
    if (from === null) return '開始の時刻を入れてください。';
    if (to === null) return '終了の時刻を入れてください。';
    return to <= from ? '終了は、開始より後の時刻にしてください。' : '';
  };
  $('js-add-kind').insertAdjacentHTML('beforeend', Object.keys(PLAN_KINDS).map((k) => `<label><input type="radio" name="kind" value="${k}">${k}</label>`).join(''));
  $('js-add').addEventListener('click', (e) => {
    $('js-add-form').reset();
    start.value = '13:00';
    end.value = '14:00';
    $('js-add-kind').querySelector('input').checked = true;
    show_errors({ name_error: false, time_error: '' });
    $('js-add-title').textContent = `${day}（${day_name(day)}）に予定を足す`;
    add_dialog.open(e.currentTarget, name);
  });
  $('js-add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (sending) return;
    const title = name.value.trim();
    const time_error = time_error_of();
    show_errors({ name_error: title === '', time_error });
    if (title === '') { name.focus(); return; }
    if (time_error !== '') { (minutes(start.value) === null ? start : end).focus(); return; }
    sending = true;
    save.setAttribute('aria-busy', 'true');
    const plan = { id: Math.max(...plans.map((p) => p.id)) + 1, date: day, start: minutes(start.value), end: minutes(end.value), title, kind: $('js-add-kind').querySelector(':checked').value, note: '' };
    setTimeout(() => {
      plans = [...plans, plan];
      sending = false;
      save.removeAttribute('aria-busy');
      add_dialog.close();
      render_cal();
      render_day(false);
      $('js-day').scrollTop = Math.max(0, ((plan.start - 60) * HOUR) / 60);
      show_toast('success', `「${title}」を足しました`, `${plan.date} ${hm(plan.start)}–${hm(plan.end)}。見本なので、読み込み直すと消えます。`);
    }, 700);
  });

  $('js-legend').innerHTML = Object.keys(PLAN_KINDS).map((k) => `<li>${dot(k)}${k}</li>`).join('');
  render_cal();
  render_day();
})();
