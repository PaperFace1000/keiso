// 機器: 左の一覧（絞り込み・検索）と、右の詳しい中身（概要・記録・設定）。再起動は確認 → 処理中 → トースト
(() => {
  const { $, icon, status_html, badge_html, value_text, date_time, instrument_of, set_query, show_toast, bind_dialog, bind_tabs } = window.mine_app;
  const { line_chart } = window.mine_charts;
  const { escape_html, pad2 } = window.keiso_sample;
  const { INSTRUMENTS, STATUS, RECORDS, SERIES } = window.mine_data;
  const params = new URLSearchParams(location.search);
  const list = $('js-list');
  const split = $('js-split');
  const status_select = $('js-status');
  const word_input = $('js-word');
  const memos = new Map();
  let picked = instrument_of(params.get('no')) || INSTRUMENTS[0];
  let tab_key = ['summary', 'log', 'setup'].includes(params.get('tab')) ? params.get('tab') : 'summary';
  let rebooting = null;
  if (params.has('no')) split.classList.add('is-picked');

  // ── 一覧 ──
  const normal = (text) => text.normalize('NFKC').toLowerCase().replace(/\s/g, '');
  const matched = () => {
    const word = normal(word_input.value);
    return INSTRUMENTS.filter((i) => (status_select.value === '' || i.status === status_select.value) && normal(`${i.name}${i.place}${i.group}`).includes(word));
  };
  status_select.innerHTML = `<option value="">すべて（${INSTRUMENTS.length}）</option>${Object.entries(STATUS).filter(([key]) => INSTRUMENTS.some((i) => i.status === key)).map(([key, s]) => `<option value="${key}">${s.label}（${INSTRUMENTS.filter((i) => i.status === key).length}）</option>`).join('')}`;
  const row_html = (i) => `<li><a class="k-row" href="instruments.html?no=${i.no}" data-no="${i.no}"${i === picked ? ' aria-current="true"' : ''}>${icon(i.icon)}<span class="k-row__main"><span class="k-row__title">${escape_html(i.name)}</span><span class="k-row__meta">${escape_html(i.place)}・${escape_html(value_text(i))}</span></span>${status_html(i.status)}</a></li>`;
  const render_list = () => {
    const items = matched();
    const filtering = status_select.value !== '' || word_input.value.trim() !== '';
    list.innerHTML = items.map(row_html).join('');
    list.hidden = items.length === 0;
    $('js-empty').hidden = items.length > 0;
    $('js-empty-text').textContent = word_input.value.trim() === '' ? 'この状態の機器はありません。' : `「${word_input.value.trim()}」に合う機器はありません。言葉を短くするか、条件を消してください。`;
    $('js-count').textContent = filtering ? `${items.length} / ${INSTRUMENTS.length} 台` : '';
    $('js-clear').hidden = !filtering;
  };

  // ── 詳しい中身 ──
  const SERIES_OF = {
    temp: { title: '気温（℃・24 時間）', unit: '℃', digits: 1, step: 1, label_every: 4 },
    wind: { title: '平均の風速（m/s・24 時間）', unit: 'm/s', digits: 1, step: 3, label_every: 2 },
    humidity: { title: '湿度（%・24 時間）', unit: '%', digits: 0, step: 3, label_every: 2 },
    battery: { title: '電池の残量（%・24 時間）', unit: '%', digits: 0, step: 3, label_every: 2 },
  };
  const render_summary = () => {
    const panel = $('js-panel-summary');
    const s = STATUS[picked.status];
    const notice_icon = { alert: 'octagon-alert', warning: 'triangle-alert', idle: 'info' }[picked.status];
    const chart = SERIES_OF[picked.series];
    panel.innerHTML = `${picked.notice ? `<div class="k-notice ${s.role}" role="status">${icon(notice_icon)}<span class="k-notice__title">${s.name}</span><p class="k-notice__body">${escape_html(picked.notice)}</p></div>` : ''}
      <dl class="k-kv"><dt>Value</dt><dd class="k-num">${escape_html(value_text(picked))}</dd><dt>Place</dt><dd>${escape_html(picked.place)}</dd><dt>Group</dt><dd>${escape_html(picked.group)}</dd><dt>Last seen</dt><dd class="k-num">${date_time(picked.seen)}</dd><dt>Power</dt><dd class="k-num">${picked.power}</dd><dt>Since</dt><dd class="k-num">${picked.since}</dd></dl>
      ${chart ? `<figure class="k-chart"><div class="k-chart__head"><h3>${chart.title}</h3></div><div class="dm-chart__box" id="js-chart"></div><figcaption class="k-chart__note dm-chart__note" id="js-chart-note"></figcaption></figure>` : ''}`;
    if (!chart) return;
    const values = SERIES[picked.series];
    const points = values.map((value, i) => {
      const hour = 9 + i * chart.step;
      const time = `${pad2(hour % 24)}:40`;
      return { value, label: time, full: `${hour < 24 ? '11-25' : '11-26'} ${time}` };
    });
    const text = (v) => `${v.toFixed(chart.digits).replace('-', '−')} ${chart.unit}`;
    line_chart($('js-chart'), $('js-chart-note'), { ...chart, points, prev: null, summary: `最高 ${text(Math.max(...values))}・最低 ${text(Math.min(...values))}` });
  };
  const render_log = () => {
    const logs = RECORDS.filter((r) => r.no === picked.no);
    $('js-panel-log').innerHTML = logs.length === 0
      ? `<div class="k-empty k-empty--sm">${icon('clipboard-list', 30)}<span>この 1 週間の記録はありません。</span></div>`
      : `<ol class="k-timeline" aria-label="${escape_html(picked.name)}の記録">${logs.slice(0, 8).map((r) => `<li><time datetime="${r.at}">${r.at.slice(5).replace('T', ' ')}</time><div class="k-timeline__body"><p>${escape_html(r.text)}　<span class="k-muted k-num">${escape_html(r.value)}</span></p></div>${status_html(r.status)}</li>`).join('')}</ol>
        <div><a class="k-btn k-btn--sm" href="records.html?no=${picked.no}">この機器の記録をすべて見る（${logs.length} 件）</a></div>`;
  };
  const render_head = () => {
    const busy = rebooting === picked.no;
    const button = $('js-reboot');
    $('js-name').textContent = picked.name;
    $('js-badge').innerHTML = busy ? '<span class="k-status k-role-info k-status--live">Restarting</span>' : badge_html(picked.status);
    if (busy) button.setAttribute('aria-busy', 'true'); else button.removeAttribute('aria-busy');
    button.disabled = picked.status === 'idle' || (rebooting !== null && !busy);
    $('js-reboot-hint').hidden = !button.disabled;
    $('js-reboot-hint').textContent = picked.status === 'idle' ? '停止中の機器は再起動できません。' : 'ほかの機器を再起動しています。終わるまで待ってください。';
    $('js-memo').value = memos.get(picked.no) || '';
  };
  const render_detail = () => { render_head(); render_summary(); render_log(); };

  const pick = (item) => {
    picked = item;
    split.classList.add('is-picked');
    set_query('no', item.no);
    list.querySelectorAll('[data-no]').forEach((el) => { if (el.dataset.no === item.no) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
    render_detail();
  };
  const is_narrow = () => matchMedia('(max-width: 899px)').matches;
  list.addEventListener('click', (e) => {
    const row = e.target.closest('[data-no]');
    if (!row || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    pick(instrument_of(row.dataset.no));
    if (is_narrow()) { window.scrollTo(0, 0); $('js-name').focus(); }
  });
  // ↑↓ で選び直す。狭い画面では中身へ移ってしまうので、行を移るだけにする
  list.addEventListener('keydown', (e) => {
    const rows = [...list.querySelectorAll('[data-no]')];
    const i = rows.indexOf(document.activeElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (i < 0 || to === undefined) return;
    e.preventDefault();
    const row = rows[Math.max(0, Math.min(rows.length - 1, to))];
    row.focus();
    if (!is_narrow()) pick(instrument_of(row.dataset.no));
  });
  $('js-back').addEventListener('click', () => {
    split.classList.remove('is-picked');
    set_query('no', '');
    const row = list.querySelector(`[data-no="${picked.no}"]`) || list.querySelector('[data-no]');
    if (row) row.focus();
  });
  status_select.addEventListener('change', render_list);
  word_input.addEventListener('input', render_list);
  word_input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); word_input.value = ''; render_list(); } });
  $('js-clear').addEventListener('click', () => { status_select.value = ''; word_input.value = ''; render_list(); word_input.focus(); });

  // ── 再起動 ──
  const dialog = bind_dialog($('js-reboot-dialog'));
  $('js-reboot').addEventListener('click', (e) => {
    if (rebooting !== null) return;
    $('js-reboot-title').textContent = `「${picked.name}」を再起動しますか`;
    $('js-reboot-body').textContent = '終わるまでの約 40 秒、この機器の値は記録されません。ほかの機器は止まりません。（見本では 2 秒で終わります）';
    dialog.open(e.currentTarget, $('js-reboot-cancel'));
  });
  $('js-reboot-ok').addEventListener('click', () => {
    if (rebooting !== null) return;
    const target = picked;
    rebooting = target.no;
    dialog.close();
    render_head();
    setTimeout(() => {
      rebooting = null;
      render_head();
      if (target.status === 'alert') show_toast('warning', `「${target.name}」はまだ応答しません`, '再起動の合図は送りました。11-28 の現地の点検で配線を確かめてください。');
      else show_toast('success', `「${target.name}」を再起動しました`, '次の受信は 09:50 の予定です。');
    }, 2000);
  });

  // ── 設定 ──
  $('js-setup').addEventListener('submit', (e) => {
    e.preventDefault();
    const save = $('js-setup-save');
    if (save.getAttribute('aria-busy') === 'true') return;
    save.setAttribute('aria-busy', 'true');
    const target = picked;
    memos.set(target.no, $('js-memo').value);
    setTimeout(() => {
      save.removeAttribute('aria-busy');
      show_toast('success', `「${target.name}」の設定を保存しました`, '見本なので、読み込み直すと元に戻ります。');
    }, 800);
  });

  render_list();
  render_detail();
  bind_tabs($('js-tabs'), (key) => {
    // はじめの描画で、URL に無い tab を書き足さない
    if (key !== tab_key) { tab_key = key; set_query('tab', key === 'summary' ? '' : key); }
  }).select(tab_key, false);
})();
