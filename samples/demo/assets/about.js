// この見本について: 今のテーマの色とアイコンの見本
(() => {
  const { $, icon } = window.mine_app;
  const { THEMES } = window.keiso_sample;
  const COLORS = [
    ['base', '画面の地'], ['surface', '欄の地'], ['sunken', '沈めた地'], ['border', '枠・区切り'], ['border-strong', '強い枠'], ['text', '本文・反転'],
    ['muted', '補足の文字'], ['accent', '差し色'], ['success', '正常'], ['info', 'お知らせ'], ['warning', '注意'], ['alert', '異常'],
  ];
  const ICONS = ['cloud', 'cpu', 'camera', 'battery-medium', 'wifi', 'sun', 'clipboard-list', 'calendar', 'settings', 'triangle-alert'];

  const render_colors = () => {
    const style = getComputedStyle(document.documentElement);
    const key = document.documentElement.dataset.theme;
    const theme = THEMES.find((t) => t.key === key);
    $('js-color-theme').textContent = theme ? `${theme.key} / ${theme.label}` : 'OS に合わせる';
    $('js-swatches').innerHTML = COLORS.map(([name, use]) => `<li><i style="background: var(--color-${name});"></i><span>${use}</span><code>${name}</code><span class="k-num">${style.getPropertyValue(`--color-${name}`).trim()}</span></li>`).join('');
  };
  document.addEventListener('keiso:theme', render_colors);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render_colors);
  render_colors();

  $('js-icons').innerHTML = [15, 30, 60].map((size) => `<div class="dm-icons__row"><span class="k-label">${size}px</span><div>${ICONS.map((name) => icon(name, size)).join('')}</div></div>`).join('');
})();
