// 設定: テーマのカード（すぐ効く）・スイッチ（すぐ保存）・スライダー（離したら保存）・フォーム（保存のボタンで保存）
(() => {
  const { $, pick_theme, show_toast } = window.mine_app;
  const { THEMES, apply_theme, store } = window.keiso_sample;
  const { STATION, LIMITS, NOW } = window.mine_data;
  const KEY = 'keiso.demo.settings';
  const DEFAULTS = { mail_alert: true, mail_warning: false, quiet_night: true, battery: LIMITS.battery, wind: LIMITS.wind, name: STATION.name, mail: STATION.email, report: 'week' };
  const UNITS = { battery: '%', wind: ' m/s' };

  // 保存した値は書き換えられていることもあるので、型が合うものだけを使う（範囲は入力欄の min / max が収める）
  const read_saved = () => {
    try {
      const saved = JSON.parse(store.get(KEY)) || {};
      return Object.fromEntries(Object.entries(DEFAULTS).map(([key, value]) => [key, typeof saved[key] === typeof value ? saved[key] : value]));
    } catch { return { ...DEFAULTS }; }
  };
  let values = read_saved();
  const save_values = (changes) => { values = { ...values, ...changes }; return store.set(KEY, JSON.stringify(values)); };

  // ── テーマ ──
  $('js-themes').innerHTML = THEMES.map((t) => `<button class="dm-theme" type="button" data-theme-key="${t.key}"><span class="dm-theme__view" data-theme="${t.key}" aria-hidden="true"><b>観測所</b><span class="dm-theme__dots"><i style="background: var(--color-text);"></i><i style="background: var(--color-accent);"></i><i style="background: var(--color-success);"></i><i style="background: var(--color-warning);"></i><i style="background: var(--color-alert);"></i></span></span><span class="dm-theme__name"><span>${t.label}</span><span class="k-label">${t.key}</span></span></button>`).join('');
  document.querySelectorAll('button[data-theme-key]').forEach((btn) => btn.addEventListener('click', () => pick_theme(btn.dataset.themeKey)));
  // 今のテーマのカードに、選んでいる印を付ける
  apply_theme(document.documentElement.dataset.theme || null);

  // ── スイッチとスライダー ──
  const say_saved = (ok) => { $('js-saved').textContent = ok ? '保存しました。' : 'このブラウザには保存できません。画面を移ると元に戻ります。'; };
  const show_switch = (input) => { input.parentElement.querySelector('.k-switch__state').textContent = input.checked ? 'ON' : 'OFF'; };
  const show_slider = (input) => {
    const text = `${input.value}${UNITS[input.dataset.slider]}`;
    input.style.setProperty('--k-fill', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
    input.setAttribute('aria-valuetext', text);
    $(`${input.id}-value`).textContent = text;
  };
  const switches = [...document.querySelectorAll('[data-switch]')];
  const sliders = [...document.querySelectorAll('[data-slider]')];
  switches.forEach((input) => input.addEventListener('change', () => {
    show_switch(input);
    if (!save_values({ [input.dataset.switch]: input.checked })) show_toast('warning', '設定を保存できませんでした', 'このブラウザが保存を許していません。画面を移ると元に戻ります。');
  }));
  sliders.forEach((input) => {
    input.addEventListener('input', () => show_slider(input));
    input.addEventListener('change', () => say_saved(save_values({ [input.dataset.slider]: Number(input.value) })));
  });

  // ── フォーム ──
  const name = $('js-name');
  const mail = $('js-mail');
  const report = $('js-report');
  const show_error = (input, bad) => { input.setAttribute('aria-invalid', String(bad)); $(`${input.id}-error`).hidden = !bad; };
  const show_values = () => {
    switches.forEach((input) => { input.checked = values[input.dataset.switch]; show_switch(input); });
    sliders.forEach((input) => { input.value = values[input.dataset.slider]; show_slider(input); });
    name.value = values.name;
    mail.value = values.mail;
    report.value = values.report;
    if (report.selectedIndex < 0) report.value = DEFAULTS.report;
    [name, mail].forEach((input) => show_error(input, false));
  };
  $('js-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const save = $('js-save');
    if (save.getAttribute('aria-busy') === 'true') return;
    const bad_name = name.value.trim() === '';
    const bad_mail = mail.value.trim() === '' || !mail.checkValidity();
    show_error(name, bad_name);
    show_error(mail, bad_mail);
    if (bad_name || bad_mail) { (bad_name ? name : mail).focus(); return; }
    save.setAttribute('aria-busy', 'true');
    const changes = { name: name.value.trim(), mail: mail.value.trim(), report: report.value };
    setTimeout(() => {
      save.removeAttribute('aria-busy');
      if (save_values(changes)) show_toast('success', '設定を保存しました', `${NOW.replace('T', ' ')} に保存しました。`);
      else show_toast('warning', '設定を保存できませんでした', 'このブラウザが保存を許していません。');
    }, 800);
  });
  $('js-reset').addEventListener('click', () => {
    save_values(DEFAULTS);
    show_values();
    $('js-saved').textContent = '保存しました。';
    show_toast('info', '最初の値に戻しました', 'テーマはそのままです。');
  });
  show_values();
})();
