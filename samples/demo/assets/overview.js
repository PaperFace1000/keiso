// 概況: 結論の数字・いまの値・知らせ・気温の推移・電力の内訳・最近の出来事・今日の予定
(() => {
  const { $, icon, status_html, minus, dot_number, hm, instrument_of } = window.mine_app;
  const { line_chart, donut } = window.mine_charts;
  const { escape_html, pad2 } = window.keiso_sample;
  const { SERIES, UPTIME, POWER, LIMITS, INSTRUMENTS, RECORDS, PLANS, PLAN_KINDS, TODAY, STATUS } = window.mine_data;
  const last = (list) => list[list.length - 1];
  const signed = (v, digits) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(digits)}`;

  // 結論の数字
  $('js-lead').innerHTML = `<span class="k-label">Uptime / 2026-11</span>
    <span class="k-dot k-stat__value">${UPTIME.percent}<small>%</small></span>
    <span class="k-stat__delta k-role-success">${signed(UPTIME.percent - UPTIME.prev_percent, 1)} pt　前月 ${UPTIME.prev_percent}%</span>
    <p>今月の稼働率。${UPTIME.from.slice(5)} から ${UPTIME.to.slice(5)} までの ${UPTIME.planned.toLocaleString('ja-JP')} 回の観測のうち、${UPTIME.received.toLocaleString('ja-JP')} 回を記録できました。</p>`;

  // 2 番手の数字。大きい数字は結論と合わせて 4 個までなので、電池は使っている量を見せる目盛りにする
  const same_time = '前日の同時刻から';
  const temp = last(SERIES.temp);
  const wind = last(SERIES.wind);
  const humidity = last(SERIES.humidity);
  const battery = last(SERIES.battery);
  const stat = (label, value, digits, unit, note) => `<div class="k-stat"><span class="k-label">${label}</span><span class="k-dot k-stat__value">${dot_number(value, digits)}<small>${unit}</small></span><span class="k-stat__delta">${note}</span></div>`;
  $('js-second').innerHTML = [
    stat('Temp / 気温', temp, 1, '℃', `${signed(temp - SERIES.temp[0], 1)} ℃　${same_time}`),
    stat('Wind / 風速', wind, 1, 'm/s', `${signed(wind - SERIES.wind[0], 1)} m/s　${same_time}`),
    stat('Humidity / 湿度', humidity, 0, '%', `${signed(humidity - SERIES.humidity[0], 0)} pt　${same_time}`),
    `<div class="k-stat dm-over__battery"><span class="k-label">Battery / 電池</span><div class="k-meter"><div class="k-meter__track"><div class="k-meter__fill" style="width: ${battery}%;"></div></div><span class="k-meter__value">${battery}%</span></div><span class="k-stat__delta">${signed(battery - SERIES.battery[0], 0)} pt　${same_time}</span></div>`,
  ].join('');

  // 知らせ: 異常 → 注意の順
  $('js-notices').innerHTML = ['alert', 'warning'].flatMap((key) => INSTRUMENTS.filter((i) => i.status === key)).map((i) => {
    const s = STATUS[i.status];
    return `<div class="k-notice ${s.role}" role="${i.status === 'alert' ? 'alert' : 'status'}">${icon(i.status === 'alert' ? 'octagon-alert' : 'triangle-alert')}<span class="k-notice__title k-bracket">${s.name}</span><div class="k-notice__body"><strong>${escape_html(i.name)}</strong><p>${escape_html(i.notice)}</p><a class="k-btn k-btn--sm" href="instruments.html?no=${i.no}">${escape_html(i.name)}を見る</a></div></div>`;
  }).join('');

  // 気温の推移
  const hour_point = (value, i) => {
    const hour = 9 + i;
    const date = hour < 24 ? '11-25' : '11-26';
    return { value, label: `${pad2(hour % 24)}:40`, full: `${date} ${pad2(hour % 24)}:40` };
  };
  const day_point = (value, i, all) => {
    const d = new Date(`${TODAY}T00:00`);
    d.setDate(d.getDate() - (all.length - 1 - i));
    const text = `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    return { value, label: text, full: `${text}${i === all.length - 1 ? '（09:40 まで）' : ''}` };
  };
  const summary = (points) => {
    const low = points.reduce((a, b) => (b.value < a.value ? b : a));
    const high = points.reduce((a, b) => (b.value > a.value ? b : a));
    return `最高 ${minus(high.value.toFixed(1))} ℃（${high.full}）・最低 ${minus(low.value.toFixed(1))} ℃（${low.full}）`;
  };
  const make_range = (title, points, prev, prev_name, label_every) => ({ title, points, prev, prev_name, label_every, unit: '℃', digits: 1, summary: summary(points) });
  const daily = SERIES.temp_daily;
  const RANGES = {
    day: make_range('気温の推移（℃・24 時間）', SERIES.temp.map(hour_point), SERIES.temp_prev, '前の 24 時間', 4),
    week: make_range('1 日の平均気温（℃・7 日）', daily.slice(-7).map(day_point), daily.slice(-14, -7), '前の 7 日', 1),
    month: make_range('1 日の平均気温（℃・30 日）', daily.slice(-30).map(day_point), daily.slice(-60, -30), '前の 30 日', 5),
  };
  const show_title = (range) => { $('js-temp-title').textContent = range.title; $('js-temp-prev').textContent = range.prev_name; };
  show_title(RANGES.day);
  const chart = line_chart($('js-temp'), $('js-temp-note'), RANGES.day);
  $('js-temp-range').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-range]');
    if (!btn) return;
    $('js-temp-range').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    show_title(RANGES[btn.dataset.range]);
    chart.update(RANGES[btn.dataset.range]);
  });

  donut($('js-power'), { title: '11-25 に使った電力', unit: 'Wh', items: POWER.map((p) => ({ name: p.name, color: p.color, value: p.wh })) });

  // 最近の出来事: 観測の値を除いた新しい 6 件
  $('js-recent').innerHTML = RECORDS.filter((r) => r.kind !== '観測').slice(0, 6).map((r) => `<li><a class="k-row dm-row--status dm-row--wrap" href="records.html?id=${r.id}">${status_html(r.status)}<span class="k-row__main"><span class="k-row__title">${escape_html(r.text)}</span><span class="k-row__meta">${escape_html(instrument_of(r.no).name)}・${escape_html(r.value)}</span></span><time class="dm-row__time" datetime="${r.at}">${r.at.slice(5).replace('T', ' ')}</time></a></li>`).join('');

  const plans = PLANS.filter((p) => p.date === TODAY);
  $('js-today-count').textContent = String(plans.length);
  $('js-today').innerHTML = plans.map((p) => `<li><a class="k-row dm-row--wrap" href="schedule.html?day=${p.date}"><span class="k-row__main"><span class="k-row__title">${escape_html(p.title)}</span><span class="k-row__meta k-num">${hm(p.start)}–${hm(p.end)}</span></span><span class="k-tag" data-extra-color="${PLAN_KINDS[p.kind]}">${p.kind}</span></a></li>`).join('');
  $('js-second').querySelector('.dm-over__battery').title = `${LIMITS.battery}% を下回ると注意になります`;
})();
