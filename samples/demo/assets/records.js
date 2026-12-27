// 記録: 絞り込み・並べ替え・ページ送り・詳細のダイアログ・CSV の書き出し（見本なので知らせるだけ）
(() => {
  const { $, icon, status_html, badge_html, date_time, instrument_of, show_toast, bind_dialog } = window.mine_app;
  const { escape_html } = window.keiso_sample;
  const { RECORDS, KINDS, STATUS, INSTRUMENTS } = window.mine_data;
  const PAGE_SIZE = 10;
  const params = new URLSearchParams(location.search);
  const selects = { kind: $('js-kind'), status: $('js-state'), no: $('js-no') };
  const word_input = $('js-word');
  const STATUS_ORDER = ['alert', 'warning', 'info', 'ok', 'idle'];
  const COLUMNS = [
    { key: 'at', label: '日時', value: (r) => r.at },
    { key: 'no', label: '機器', value: (r) => r.no },
    { key: 'kind', label: '種類', value: (r) => r.kind },
    { key: 'text', label: '内容', value: (r) => r.text },
    { key: 'value', label: '値', num: true },
    { key: 'status', label: '状態', value: (r) => STATUS_ORDER.indexOf(r.status) },
  ];
  let sort = { key: 'at', dir: 'descending' };
  let page = 1;

  const count_of = (key, value) => RECORDS.filter((r) => r[key] === value).length;
  const option = (value, label, count) => `<option value="${value}">${escape_html(label)}（${count}）</option>`;
  selects.kind.innerHTML = option('', 'すべての種類', RECORDS.length) + Object.keys(KINDS).map((k) => option(k, k, count_of('kind', k))).join('');
  selects.status.innerHTML = option('', 'すべての状態', RECORDS.length) + STATUS_ORDER.filter((s) => count_of('status', s) > 0).map((s) => option(s, STATUS[s].label, count_of('status', s))).join('');
  selects.no.innerHTML = option('', 'すべての機器', RECORDS.length) + INSTRUMENTS.filter((i) => count_of('no', i.no) > 0).map((i) => option(i.no, i.name, count_of('no', i.no))).join('');
  if (instrument_of(params.get('no')) && count_of('no', params.get('no')) > 0) selects.no.value = params.get('no');

  const normal = (text) => text.normalize('NFKC').toLowerCase().replace(/\s/g, '');
  const matched = () => {
    const word = normal(word_input.value);
    return RECORDS.filter((r) => Object.entries(selects).every(([key, el]) => el.value === '' || r[key] === el.value) && normal(`${r.text}${r.value}${instrument_of(r.no).name}`).includes(word));
  };
  const sorted = (rows) => {
    const get = COLUMNS.find((c) => c.key === sort.key).value;
    const sign = sort.dir === 'ascending' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = get(a);
      const y = get(b);
      if (x === y) return b.id - a.id;
      return (typeof x === 'number' ? x - y : x.localeCompare(y, 'ja')) * sign;
    });
  };

  const sort_state = (key) => (sort.key === key ? sort.dir : 'none');
  const render_sort = () => {
    document.querySelectorAll('.dm-sort').forEach((b) => b.closest('th').setAttribute('aria-sort', sort_state(b.dataset.sort)));
    $('js-sortbar').querySelectorAll('button').forEach((b) => {
      const state = sort_state(b.dataset.sort);
      b.setAttribute('aria-pressed', String(state !== 'none'));
      b.textContent = `${COLUMNS.find((c) => c.key === b.dataset.sort).label}${{ ascending: ' ▲', descending: ' ▼', none: '' }[state]}`;
    });
  };
  const page_numbers = (pages) => [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages);
  const render_pager = (total) => {
    const pages = Math.ceil(total / PAGE_SIZE);
    const step = (to, label, name) => `<button class="k-btn" type="button" data-page-to="${to}" data-step="${name}" aria-label="${label}"${to < 1 || to > pages ? ' aria-disabled="true"' : ''}>${icon(name)}</button>`;
    const numbers = page_numbers(pages);
    $('js-pager').hidden = total === 0;
    $('js-pager').innerHTML = `${step(page - 1, '前のページ', 'chevron-left')}${numbers.map((n, i) => `${i > 0 && n - numbers[i - 1] > 1 ? '<span class="k-muted" aria-hidden="true">…</span>' : ''}<button class="k-btn" type="button" data-page-to="${n}"${n === page ? ' aria-current="page"' : ''} aria-label="${n} ページ目">${n}</button>`).join('')}${step(page + 1, '次のページ', 'chevron-right')}<span class="dm-pager__info">${(page - 1) * PAGE_SIZE + 1}–${Math.min(total, page * PAGE_SIZE)} / ${total} 件</span>`;
  };
  const row_html = (r) => `<tr><td class="k-num" data-label="日時"><time datetime="${r.at}">${date_time(r.at)}</time></td><td data-label="機器">${escape_html(instrument_of(r.no).name)}</td><td data-label="種類"><span class="k-tag" data-extra-color="${KINDS[r.kind]}">${r.kind}</span></td><td data-label="内容"><button class="dm-link" type="button" data-open="${r.id}" aria-haspopup="dialog">${escape_html(r.text)}</button></td><td class="is-num" data-label="値">${escape_html(r.value)}</td><td data-label="状態">${status_html(r.status)}</td></tr>`;
  const render = () => {
    const rows = sorted(matched());
    const filtering = word_input.value.trim() !== '' || Object.values(selects).some((el) => el.value !== '');
    page = Math.max(1, Math.min(page, Math.ceil(rows.length / PAGE_SIZE)));
    $('js-rows').innerHTML = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(row_html).join('');
    $('js-table-wrap').hidden = rows.length === 0;
    $('js-sortbar').hidden = rows.length === 0;
    $('js-empty').hidden = rows.length > 0;
    $('js-empty-text').textContent = word_input.value.trim() === '' ? '選んだ条件の組み合わせに合うものがありません。条件を減らしてください。' : `「${word_input.value.trim()}」を含む記録がありません。言葉を短くするか、条件を減らしてください。`;
    $('js-count').textContent = filtering ? `${rows.length} / ${RECORDS.length} 件` : '';
    $('js-clear').hidden = !filtering;
    render_sort();
    render_pager(rows.length);
  };
  const restart = () => { page = 1; render(); };
  const clear = () => { Object.values(selects).forEach((el) => { el.value = ''; }); word_input.value = ''; restart(); word_input.focus(); };

  $('js-thead').innerHTML = COLUMNS.map((c) => `<th scope="col"${c.num ? ' class="is-num"' : ''}>${c.num ? c.label : `<button class="dm-sort" type="button" data-sort="${c.key}">${c.label}</button>`}</th>`).join('');
  $('js-sortbar').innerHTML = COLUMNS.filter((c) => !c.num).map((c) => `<button class="k-btn k-btn--ghost k-btn--sm" type="button" data-sort="${c.key}"></button>`).join('');
  [$('js-thead'), $('js-sortbar')].forEach((root) => root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sort]');
    if (!btn) return;
    const key = btn.dataset.sort;
    // 日時は新しい順から、ほかは小さい順から始め、もう一度押すと逆にする
    const first = key === 'at' ? 'descending' : 'ascending';
    const other = first === 'ascending' ? 'descending' : 'ascending';
    sort = { key, dir: sort.key === key && sort.dir === first ? other : first };
    restart();
  }));
  Object.values(selects).forEach((el) => el.addEventListener('change', restart));
  word_input.addEventListener('input', restart);
  word_input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); word_input.value = ''; restart(); } });
  $('js-clear').addEventListener('click', clear);
  $('js-empty-clear').addEventListener('click', clear);
  $('js-pager').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page-to]');
    if (!btn || btn.getAttribute('aria-disabled') === 'true') return;
    const step = btn.dataset.step;
    page = Number(btn.dataset.pageTo);
    render();
    // 描き直しても、押したボタンにフォーカスを残す
    $('js-pager').querySelector(step ? `[data-step="${step}"]` : '[aria-current="page"]').focus();
  });

  // ── 詳細 ──
  const dialog = bind_dialog($('js-detail'));
  const open_detail = (record, opener) => {
    const instrument = instrument_of(record.no);
    $('js-detail-title').textContent = record.text;
    $('js-detail-body').innerHTML = `<div class="dm-actions"><span class="k-tag" data-extra-color="${KINDS[record.kind]}">${record.kind}</span>${badge_html(record.status)}</div>
      <dl class="k-kv"><dt>No.</dt><dd class="k-num">${record.id}</dd><dt>Time</dt><dd class="k-num">${date_time(record.at)}</dd><dt>Instrument</dt><dd>${escape_html(instrument.name)}（${escape_html(instrument.place)}）</dd><dt>Value</dt><dd class="k-num">${escape_html(record.value)}</dd></dl>
      <p>${escape_html(record.detail)}</p>`;
    $('js-detail-link').href = `instruments.html?no=${record.no}`;
    dialog.open(opener, $('js-detail').querySelector('.k-btn--primary'));
  };
  $('js-rows').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open]');
    if (btn) open_detail(RECORDS.find((r) => r.id === Number(btn.dataset.open)), btn);
  });

  // ── CSV ──
  $('js-csv').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (btn.getAttribute('aria-busy') === 'true') return;
    btn.setAttribute('aria-busy', 'true');
    const count = matched().length;
    setTimeout(() => {
      btn.removeAttribute('aria-busy');
      show_toast('info', `${count} 件を書き出しました`, '見本なので、ファイルは作っていません。');
    }, 800);
  });

  render();
  // 概況の「最近の出来事」から来たときは、その記録を開く
  const linked = RECORDS.find((r) => r.id === Number(params.get('id')));
  if (linked) open_detail(linked, $('js-rows').querySelector(`[data-open="${linked.id}"]`));
})();
