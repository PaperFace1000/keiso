// 見本の画面に共通の処理: 上の帯・ヘッダー・サイドバー・テーマの切り替え・トースト・ダイアログ・タブ。
// 部品の動き（ポップオーバー・メニュー・アイコン）は ../../assets/sample.js のものを使う
(() => {
  const { THEMES, apply_theme, popover, menu, icon_svg, escape_html, pad2, store, fill_icons } = window.keiso_sample;
  const data = window.mine_data;
  const THEME_KEY = 'keiso.theme';
  const DAY_NAMES = ['日', '月', '火', '水', '木', '金', '土'];

  const $ = (id) => document.getElementById(id);
  const icon = (name, size = 15) => `<span class="k-icon k-icon--${size}" aria-hidden="true">${icon_svg(`dot:${name}`)}</span>`;
  const status_html = (key) => {
    const s = data.STATUS[key];
    return `<span class="k-status ${s.role || 'k-status--none'}">${s.name}</span>`;
  };
  const badge_html = (key) => {
    const s = data.STATUS[key];
    return `<span class="k-badge ${s.role || 'k-badge--none'}">${s.name}</span>`;
  };
  const minus = (text) => String(text).replace('-', '−');
  // ドットの数字のフォントは「−」の字形を持たないので、幅の近い「–」で描き、読み上げには正しい記号を渡す
  const dot_number = (value, digits) => {
    const text = value.toFixed(digits);
    return value < 0 ? `<span aria-hidden="true">${text.replace('-', '–')}</span><span class="k-visually-hidden">${minus(text)}</span>` : text;
  };
  const value_text = (item) => (item.value === null ? '—' : `${minus(item.value.toFixed(item.digits))} ${item.unit}`);
  const date_time = (at) => at.replace('T', ' ');
  const hm = (min) => `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`;
  const day_name = (date) => DAY_NAMES[new Date(`${date}T00:00`).getDay()];
  const instrument_of = (no) => data.INSTRUMENTS.find((i) => i.no === no);

  // ── テーマ ──
  const current_theme = () => document.documentElement.dataset.theme || 'auto';
  const pick_theme = (key) => {
    store.set(THEME_KEY, key === 'auto' ? '' : key);
    // URL の ?theme= が残っていると、読み込み直したときに選んだテーマより優先されるので外す
    const url = new URL(location.href);
    if (url.searchParams.has('theme')) {
      url.searchParams.delete('theme');
      try { history.replaceState(null, '', url); } catch { /* 書き換えられない環境でも切り替えは効く */ }
    }
    apply_theme(key === 'auto' ? null : key);
  };
  // ?theme= で開いたテーマも、画面を移ったあとに残す
  const url_theme = new URLSearchParams(location.search).get('theme');
  if (THEMES.some((t) => t.key === url_theme)) store.set(THEME_KEY, url_theme);

  // URL の値を書き換える（読み込み直しても同じ所を開くため）
  const set_query = (name, value) => {
    const url = new URL(location.href);
    if (value) url.searchParams.set(name, value); else url.searchParams.delete(name);
    try { history.replaceState(null, '', url); } catch { /* 書き換えられない環境でも画面は動く */ }
  };

  // ── 骨組み ──
  const PAGES = [
    { key: 'index', href: 'index.html', label: '概況', en: 'Overview', icon: 'house' },
    { key: 'instruments', href: 'instruments.html', label: '機器', en: 'Instruments', icon: 'cpu' },
    { key: 'records', href: 'records.html', label: '記録', en: 'Records', icon: 'clipboard-list' },
    { key: 'schedule', href: 'schedule.html', label: '予定', en: 'Schedule', icon: 'calendar' },
    { key: 'settings', href: 'settings.html', label: '設定', en: 'Settings', icon: 'settings' },
    { key: 'about', href: 'about.html', label: 'この見本について', en: 'About', icon: 'info' },
  ];
  const page_key = document.body.dataset.page;
  const theme_chip = (key) => `<span class="dm-chip"${key === 'auto' ? '' : ` data-theme="${key}"`} aria-hidden="true"><i></i><i></i><i></i></span>`;
  const theme_items = [{ key: 'auto', label: 'OS に合わせる' }, ...THEMES]
    .map((t) => `<button class="k-option" type="button" role="menuitemradio" tabindex="-1" data-pick-theme="${t.key}">${theme_chip(t.key)}<span class="k-option__main">${t.label}</span></button>`).join('');

  const build_top = () => {
    const root = $('js-app-top');
    root.innerHTML = `
      <a class="dm-skip k-btn" href="#js-main">本文へ移る</a>
      <div class="dm-strip"><span class="k-label k-bracket">Demo</span><span class="dm-strip__text">架空のシステムの見本です。データはすべて作りものです。</span><a class="dm-strip__link" href="../index.html">${icon('arrow-left')}keiso の見本の目次へ</a></div>`;
    const header = document.createElement('header');
    header.className = 'k-header';
    header.id = 'js-app-header';
    header.innerHTML = `
      <div class="k-header__inner dm-header">
        <button class="k-btn k-btn--ghost k-btn--icon k-drawer-toggle" type="button" id="js-drawer-btn" aria-expanded="false" aria-controls="js-app-side" aria-label="メニューを開く">${icon('menu')}</button>
        <a class="k-logo dm-logo" href="index.html" aria-label="${data.STATION.name}（${data.STATION.name_en}）の概況へ">${icon('cloud')}${data.STATION.name_en}</a>
        <span class="dm-header__name">${data.STATION.name}</span>
        <div class="k-header__actions">
          <span class="k-pop"><button class="k-statusbtn k-role-success" type="button" id="js-link-btn" aria-label="通信の状態（最後の受信 ${data.LAST_RECEIVED.slice(11)}）"><span class="k-statusbtn__text">Link ${data.LAST_RECEIVED.slice(11)}</span></button>
            <div class="k-popover k-popover--end k-statuspop" id="js-link-pop" role="dialog" aria-label="通信の状態" hidden>
              <span class="k-label">Link</span>
              <div class="k-statuspop__item"><strong>観測所との通信</strong><span class="k-statuspop__ok">${date_time(data.LAST_RECEIVED)} に受信</span><button class="k-btn k-btn--sm" type="button" id="js-link-now">今すぐ更新</button></div>
              <span class="k-muted" id="js-link-result" role="status">次の受信は 09:50 の予定です。</span>
            </div></span>
          <span class="k-pop"><button class="k-btn k-btn--ghost k-btn--icon dm-theme-btn" type="button" id="js-theme-btn">${icon('contrast')}<span class="dm-theme-btn__text" id="js-theme-name"></span></button>
            <div class="k-popover k-popover--end k-menu dm-theme-menu" id="js-theme-menu" role="menu" aria-label="テーマ" hidden>${theme_items}</div></span>
          <span class="k-pop"><button class="k-btn k-btn--ghost k-btn--icon" type="button" id="js-user-btn" aria-label="${data.STATION.user}のメニュー">${icon('circle-user')}</button>
            <div class="k-popover k-popover--end k-menu" id="js-user-menu" role="menu" aria-label="利用者" hidden>
              <div class="k-menu__group" role="presentation"><strong>${data.STATION.user}</strong><br><span class="k-muted k-num">${data.STATION.email}</span></div><div class="k-menu__sep" role="separator"></div>
              <button class="k-option" type="button" role="menuitem" tabindex="-1" data-href="settings.html">${icon('settings')}<span class="k-option__main">設定</span></button>
              <button class="k-option" type="button" role="menuitem" tabindex="-1" data-href="about.html">${icon('info')}<span class="k-option__main">この見本について</span></button>
            </div></span>
        </div>
      </div>`;
    root.after(header);
  };

  const build_side = () => {
    const side = $('js-app-side');
    side.className = 'k-sidebar dm-side';
    side.setAttribute('aria-label', '主なページ');
    const abnormal = data.INSTRUMENTS.filter((i) => i.status === 'alert' || i.status === 'warning').length;
    side.innerHTML = `
      <div class="k-sidebar__head"><span class="k-label">Menu</span></div>
      <ul class="k-tree">${PAGES.map((p) => `<li class="k-tree__item"><a class="k-tree__row dm-side__row" href="${p.href}"${p.key === page_key ? ' aria-current="page"' : ''}>${icon(p.icon)}<span class="k-tree__names"><span class="k-tree__file" aria-hidden="true">${p.en}</span><span class="k-tree__title">${p.label}</span></span>${p.key === 'instruments' ? `<span class="k-count dm-side__count" title="注意と異常の機器の数"><span class="k-visually-hidden">注意と異常 </span>${abnormal}</span>` : ''}</a></li>`).join('')}</ul>
      <dl class="k-kv dm-side__foot"><dt>Now</dt><dd class="k-num">${date_time(data.NOW)}</dd><dt>Site</dt><dd>無人・遠隔</dd></dl>`;
  };

  // 引き出し（899px 以下）: 開いたら今のページの行へ、閉じたら開け閉めのボタンへフォーカスを移す
  const bind_drawer = () => {
    const side = $('js-app-side');
    const btn = $('js-drawer-btn');
    const scrim = $('js-scrim');
    const main = $('js-main');
    const narrow = matchMedia('(max-width: 899px)');
    const set_open = (open, return_focus = true) => {
      if (open) document.documentElement.style.setProperty('--dm-top', `${Math.round($('js-app-header').getBoundingClientRect().bottom)}px`);
      side.classList.toggle('is-open', open);
      scrim.hidden = !open;
      main.inert = open;
      document.body.classList.toggle('is-drawer-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
      btn.innerHTML = icon(open ? 'x' : 'menu');
      if (open) (side.querySelector('[aria-current="page"]') || side.querySelector('a')).focus();
      else if (return_focus) btn.focus();
    };
    const is_open = () => side.classList.contains('is-open');
    btn.addEventListener('click', () => set_open(!is_open()));
    scrim.addEventListener('click', () => set_open(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && is_open()) set_open(false); });
    narrow.addEventListener('change', () => { if (!narrow.matches && is_open()) set_open(false, false); });
  };

  const bind_header = () => {
    menu($('js-theme-btn'), $('js-theme-menu'), (item) => pick_theme(item.dataset.pickTheme));
    menu($('js-user-btn'), $('js-user-menu'), (item) => { location.href = item.dataset.href; });
    popover($('js-link-btn'), $('js-link-pop'));
    $('js-link-now').addEventListener('click', (e) => {
      const btn = e.currentTarget;
      if (btn.getAttribute('aria-busy') === 'true') return;
      btn.setAttribute('aria-busy', 'true');
      setTimeout(() => {
        btn.removeAttribute('aria-busy');
        $('js-link-result').textContent = '更新しました。09:40 より新しい記録はありません。';
      }, 1200);
    });
    const show_theme = () => {
      const key = current_theme();
      const label = key === 'auto' ? 'OS' : THEMES.find((t) => t.key === key).label;
      $('js-theme-name').textContent = label;
      $('js-theme-btn').setAttribute('aria-label', `テーマを選ぶ（今は ${label}）`);
      document.querySelectorAll('[data-pick-theme]').forEach((el) => el.setAttribute('aria-checked', String(el.dataset.pickTheme === key)));
    };
    document.addEventListener('keiso:theme', show_theme);
    show_theme();
  };

  // ── トースト: 右下に積み、4 秒で消す。なぞっている間と、中にフォーカスがある間は消さない ──
  const TOAST_KINDS = { success: ['circle-check', '成功'], info: ['info', 'お知らせ'], warning: ['triangle-alert', '注意'] };
  const toasts = document.createElement('div');
  toasts.className = 'k-toasts';
  toasts.setAttribute('aria-live', 'polite');
  const show_toast = (kind, title, detail = '') => {
    const [name, word] = TOAST_KINDS[kind];
    const toast = document.createElement('div');
    toast.className = 'k-toast k-toast--card is-in';
    toast.innerHTML = `${icon(name)}<span class="k-toast__title"><span class="k-visually-hidden">${word}: </span>${escape_html(title)}</span>${detail ? `<span class="k-toast__detail">${escape_html(detail)}</span>` : ''}<span class="k-toast__tail"><button class="k-btn k-btn--ghost k-btn--icon k-btn--sm k-toast__close" type="button" aria-label="このトーストを閉じる">${icon('x')}</button></span>`;
    let timer = 0;
    let left = 4000;
    let started = 0;
    const remove = () => { clearTimeout(timer); toast.classList.add('is-out'); setTimeout(() => toast.remove(), 160); };
    const run = () => { started = Date.now(); timer = setTimeout(remove, left); };
    const pause = () => { if (timer) { clearTimeout(timer); timer = 0; left -= Date.now() - started; } };
    const resume = () => { if (!timer && !toast.matches(':hover') && !toast.contains(document.activeElement)) run(); };
    toast.addEventListener('pointerenter', pause);
    toast.addEventListener('pointerleave', resume);
    toast.addEventListener('focusin', pause);
    toast.addEventListener('focusout', (e) => { if (!toast.contains(e.relatedTarget)) resume(); });
    toast.querySelector('.k-toast__close').addEventListener('click', remove);
    while (toasts.children.length >= 3) toasts.firstElementChild.remove();
    toasts.append(toast);
    run();
  };

  // ── ダイアログ: 閉じたら開いたボタンへフォーカスを戻す。can_close が false を返す間は閉じない ──
  const bind_dialog = (dialog, { can_close = () => true } = {}) => {
    let opener = null;
    dialog.addEventListener('click', (e) => { if (e.target.closest('[data-close]') && can_close()) dialog.close(); });
    dialog.addEventListener('cancel', (e) => { if (!can_close()) e.preventDefault(); });
    // cancel は続けて押されると止められないブラウザがあるので、Esc キーの段階でも止める
    dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !can_close()) e.preventDefault(); });
    dialog.addEventListener('close', () => { if (opener && opener.isConnected) opener.focus(); });
    return {
      open: (from, focus_el = null) => { opener = from; dialog.showModal(); if (focus_el) focus_el.focus(); },
      close: () => dialog.close(),
      set_opener: (el) => { opener = el; },
    };
  };

  // ── タブ: ←→・Home・End で移る。選んだタブだけ Tab キーで入れる ──
  const bind_tabs = (tablist, on_change) => {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const select = (tab, focus = true) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      on_change(tab.dataset.tab);
    };
    tablist.addEventListener('click', (e) => { const tab = e.target.closest('[role="tab"]'); if (tab) select(tab); });
    tablist.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement);
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (i < 0 || to === undefined) return;
      e.preventDefault();
      select(tabs[(to + tabs.length) % tabs.length]);
    });
    return { select: (key, focus) => select(tabs.find((t) => t.dataset.tab === key) || tabs[0], focus) };
  };

  build_top();
  build_side();
  bind_header();
  bind_drawer();
  document.body.append(toasts);
  fill_icons(document);

  window.mine_app = { $, icon, status_html, badge_html, minus, dot_number, value_text, date_time, hm, day_name, instrument_of, pick_theme, theme_chip, set_query, show_toast, bind_dialog, bind_tabs };
})();
