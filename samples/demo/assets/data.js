// 見本のデータ。すべて作りもの。画面どうしで数字と機器の名前が食い違わないよう、値はこのファイルにだけ置くこと。
// 日時は固定の「今」（NOW）を基準にする。乱数と今日の日付は使わない。
(() => {
  const NOW = '2026-11-26T09:41';
  const TODAY = NOW.slice(0, 10);
  const LAST_RECEIVED = '2026-11-26T09:40';

  const STATION = { name: '峰の観測所', name_en: 'MINE STATION', user: 'テスト太郎', email: 'taro@example.com' };

  // 状態の一覧（状態 → 色合い → 名前）はここだけで決める
  const STATUS = {
    ok: { role: 'k-role-success', name: 'OK', label: '正常' },
    info: { role: 'k-role-info', name: 'Info', label: 'お知らせ' },
    warning: { role: 'k-role-warning', name: 'Warning', label: '注意' },
    alert: { role: 'k-role-alert', name: 'Alert', label: '異常' },
    idle: { role: '', name: 'Idle', label: '停止中' },
  };

  // 記録の種類と分類の色
  const KINDS = {
    観測: 'blue', 機器: 'ochre', 通信: 'violet', 操作: 'teal', 点検: 'olive',
  };

  // ── 気温（℃） ──
  // 11-25 09:40 から 11-26 09:40 まで 1 時間ごと
  const TEMP_HOURLY = [-1.8, -1.1, -0.4, 0.3, 0.6, 0.4, -0.2, -1.0, -1.9, -2.6, -3.1, -3.6, -4.0, -4.4, -4.9, -5.3, -5.6, -5.9, -6.2, -6.4, -6.3, -6.0, -5.2, -4.2, -3.2];
  // その前の 24 時間（最後の値は上の最初の値と同じ時刻）
  const TEMP_HOURLY_PREV = [-0.6, 0.2, 1.0, 1.7, 2.1, 1.9, 1.2, 0.3, -0.5, -1.1, -1.6, -2.0, -2.3, -2.7, -3.0, -3.3, -3.6, -3.9, -4.1, -4.2, -4.0, -3.7, -3.1, -2.5, -1.8];
  // 日ごとの平均。09-28 から 11-26 までの 60 日（最後の日は 09:40 までの平均）
  const TEMP_DAILY = [
    11.2, 10.8, 10.1, 9.6, 10.4, 9.9, 9.2, 8.8, 9.4, 8.9, 8.1, 7.6, 8.3, 7.9, 7.0, 6.4, 7.1, 6.8, 6.2, 5.5, 6.0, 5.7, 5.1, 4.4, 4.9, 4.6, 4.0, 3.4, 3.8, 3.3,
    3.1, 2.6, 1.9, 2.4, 3.0, 2.8, 1.7, 0.9, 1.4, 2.2, 1.8, 0.6, -0.3, 0.2, 1.1, 0.8, -0.4, -1.2, -0.7, 0.3, -0.2, -1.0, -1.9, -1.4, -0.6, -0.9, -1.8, -1.0, -2.5, -5.4,
  ];

  // ── ほかの観測（11-25 09:40 から 3 時間ごと） ──
  const WIND = [5.2, 6.1, 5.8, 6.6, 7.0, 7.9, 8.8, 9.1, 8.4];
  const HUMIDITY = [64, 60, 62, 66, 68, 70, 73, 74, 71];
  const BATTERY = [74, 86, 93, 90, 88, 85, 82, 79, 78];
  const last = (list) => list[list.length - 1];

  // ── 稼働率: 10 分ごとの観測のうち、記録が残った割合 ──
  const UPTIME = { planned: 3659, received: 3608, percent: 98.6, prev_percent: 97.9, from: '2026-11-01', to: '2026-11-26' };

  // ── 昨日使った電力量（Wh） ──
  const POWER = [
    { name: '観測の機器', color: 'blue', wh: 420 },
    { name: '通信', color: 'violet', wh: 310 },
    { name: '凍結を防ぐヒーター', color: 'ochre', wh: 260 },
    { name: 'カメラ', color: 'teal', wh: 180 },
    { name: '記録の装置', color: 'olive', wh: 90 },
  ];

  const temp_now = last(TEMP_HOURLY);
  // battery_limit などのしきい値は、設定の画面の初期値と同じ値を使う
  const LIMITS = { battery: 30, wind: 20 };

  const INSTRUMENTS = [
    { no: '01', name: '温度計 1 番', icon: 'signal', group: '気象', place: '観測塔 中段', status: 'ok', value: temp_now, unit: '℃', digits: 1, power: '0.4 W', since: '2022-06-18', series: 'temp' },
    { no: '02', name: '温度計 2 番', icon: 'signal', group: '気象', place: '露場', status: 'ok', value: -2.9, unit: '℃', digits: 1, power: '0.4 W', since: '2022-06-18' },
    { no: '03', name: '風速計', icon: 'signal', group: '気象', place: '観測塔 上段', status: 'ok', value: last(WIND), unit: 'm/s', digits: 1, power: '3.2 W', since: '2023-08-05', series: 'wind' },
    { no: '04', name: '湿度計', icon: 'signal', group: '気象', place: '観測塔 中段', status: 'ok', value: last(HUMIDITY), unit: '%', digits: 0, power: '0.4 W', since: '2022-06-18', series: 'humidity' },
    { no: '05', name: '気圧計', icon: 'signal', group: '気象', place: '小屋', status: 'ok', value: 872.4, unit: 'hPa', digits: 1, power: '0.3 W', since: '2022-06-18' },
    { no: '06', name: '雨量計', icon: 'signal', group: '気象', place: '露場', status: 'warning', value: 0, unit: 'mm', digits: 1, power: '6.8 W', since: '2024-10-02',
      notice: '受け口のヒーターの温度が 2.1 ℃まで下がっています。5 ℃を下回ると、雪が解けずに雨量を測れません。ヒーターの設定を確かめてください。' },
    { no: '07', name: '積雪計', icon: 'signal', group: '気象', place: '露場', status: 'ok', value: 12, unit: 'cm', digits: 0, power: '1.1 W', since: '2024-10-02' },
    { no: '08', name: 'カメラ 北', icon: 'camera', group: '映像', place: '観測塔 上段', status: 'alert', value: null, unit: '', digits: 0, power: '—', since: '2023-08-05', seen: '2026-11-26T08:50',
      notice: '08:52 から応答がありません。自動で 3 回つなぎ直しましたが、つながりませんでした。再起動しても戻らないときは、11-28 の現地の点検で配線を確かめてください。' },
    { no: '09', name: 'カメラ 南', icon: 'camera', group: '映像', place: '小屋の屋根', status: 'ok', value: null, unit: '', digits: 0, power: '4.5 W', since: '2023-08-05' },
    { no: '10', name: '蓄電池', icon: 'battery-medium', group: '電源', place: '小屋', status: 'ok', value: last(BATTERY), unit: '%', digits: 0, power: '—', since: '2025-07-12', series: 'battery' },
    { no: '11', name: '太陽光パネル', icon: 'sun', group: '電源', place: '小屋の屋根', status: 'ok', value: 142, unit: 'W', digits: 0, power: '—', since: '2025-07-12' },
    { no: '12', name: '無線の親機', icon: 'wifi', group: '通信', place: '小屋', status: 'ok', value: -71, unit: 'dBm', digits: 0, power: '7.6 W', since: '2022-06-18' },
    { no: '13', name: '記録の装置', icon: 'database', group: '通信', place: '小屋', status: 'ok', value: 41, unit: '% 使用', digits: 0, power: '3.8 W', since: '2022-06-18' },
    { no: '14', name: '小屋の暖房', icon: 'power', group: '電源', place: '小屋', status: 'idle', value: null, unit: '', digits: 0, power: '0 W', since: '2025-07-12', seen: '2026-11-26T01:20',
      notice: '人がいないので 01:20 に止めました。現地の点検の日に自動で入ります。' },
  ].map((item) => ({ seen: LAST_RECEIVED, ...item }));

  // ── 記録 ──
  const EVENTS = [
    ['2026-11-26T09:12', '06', '機器', '受け口のヒーターの温度が低い', '2.1 ℃', 'warning', '5 ℃を下回ってから 10 分たったので、注意として記録しました。'],
    ['2026-11-26T08:55', '08', '操作', '自動で 3 回つなぎ直した', 'つながらず', 'warning', '1 分おきに 3 回つなぎ直しましたが、どれも返事がありませんでした。'],
    ['2026-11-26T08:52', '08', '通信', '応答が無くなった', '—', 'alert', '最後の映像は 08:50 です。ほかの機器の通信は続いているので、カメラか配線の故障が考えられます。'],
    ['2026-11-26T07:00', '12', '通信', '夜の記録をまとめて受信した', '欠けなし', 'ok', '前日の 19:00 から今朝の 07:00 までの記録を受信しました。'],
    ['2026-11-26T05:10', '03', '機器', '今日の最大瞬間風速を記録した', '14.1 m/s', 'info', '注意のしきい値 20 m/s は超えていません。'],
    ['2026-11-26T01:20', '14', '操作', '小屋の暖房を止めた', '—', 'info', '小屋に人がいないので、予定どおり自動で止めました。'],
    ['2026-11-25T16:40', '10', '機器', '放電に切り替わった', '92 %', 'info', '日が沈んだので、蓄電池からの給電に切り替わりました。'],
    ['2026-11-25T14:05', '12', '点検', '遠隔の点検を終えた', '異常なし', 'ok', '電波の強さと、記録の抜けを確かめました。'],
    ['2026-11-25T11:30', '07', '操作', '積雪計の基準の高さを直した', '+1 cm', 'ok', '点検の写真と 1 cm ずれていたので、基準の高さを直しました。'],
    ['2026-11-24T22:40', '12', '通信', '電波が弱く、受信が 6 分遅れた', '−88 dBm', 'warning', '22:46 に元の強さへ戻りました。記録の欠けはありません。'],
    ['2026-11-24T13:20', '09', '点検', 'レンズの曇りを確かめた', '曇りなし', 'ok', '映像で確かめました。'],
    ['2026-11-23T09:00', '11', '機器', '雪が積もり、発電が少ない', '38 W', 'warning', '昼に雪が落ち、12:30 に 151 W まで戻りました。'],
    ['2026-11-22T10:15', '13', '点検', '記録の装置の空きを確かめた', '41 % 使用', 'ok', '今の使い方なら、あと 14 か月ぶんの空きがあります。'],
    ['2026-11-21T03:48', '02', '通信', '値がまた届くようになった', '18 分', 'ok', '03:30 から止まっていた値が、自動の再起動のあとに届き始めました。'],
    ['2026-11-21T03:30', '02', '通信', '値が届かない', '—', 'alert', '露場の温度計 2 番だけが止まりました。1 番の値で補っています。'],
    ['2026-11-20T10:00', '05', '点検', '気圧計のずれを確かめた', '+0.1 hPa', 'ok', '決めた範囲（±0.3 hPa）に収まっています。'],
  ];
  const pad2 = (n) => String(n).padStart(2, '0');
  const observed_at = (i) => {
    const hour = 9 + i * 3;
    return `${hour < 24 ? '2026-11-25' : '2026-11-26'}T${pad2(hour % 24)}:40`;
  };
  const minus = (text) => String(text).replace('-', '−');
  const observe = (no, text, values, unit, digits) => values.map((v, i) => [observed_at(i), no, '観測', text, `${minus(v.toFixed(digits))} ${unit}`, 'ok', '10 分ごとの観測のうち、3 時間おきの値を表に出しています。']);
  const RECORDS = [
    ...EVENTS,
    ...observe('01', '気温を記録した', TEMP_HOURLY.filter((_, i) => i % 3 === 0), '℃', 1),
    ...observe('03', '平均の風速を記録した', WIND, 'm/s', 1),
    ...observe('04', '湿度を記録した', HUMIDITY, '%', 0),
    ...observe('10', '電池の残量を記録した', BATTERY, '%', 0),
  ].map(([at, no, kind, text, value, status, detail]) => ({ at, no, kind, text, value, status, detail }))
    .sort((a, b) => (a.at === b.at ? a.no.localeCompare(b.no) : b.at.localeCompare(a.at)))
    .map((r, i, all) => ({ ...r, id: all.length - i }));

  // ── 予定（時刻は 0 時からの分） ──
  const PLAN_KINDS = { 点検: 'olive', 操作: 'teal', 報告: 'violet' };
  const at = (h, m = 0) => h * 60 + m;
  const PLANS = [
    ['2026-11-04', at(10), at(11), '太陽光パネルの発電の確認', '点検', '先月の発電量と比べる。'],
    ['2026-11-10', at(10), at(10, 30), '記録の抜けの確認', '点検', '10 月の分をまとめて見る。'],
    ['2026-11-13', at(14), at(15), '凍結を防ぐヒーターを入れる', '操作', '雨量計と風速計のヒーターを冬の設定にする。'],
    ['2026-11-20', at(10), at(10, 30), '気圧計のずれの確認', '点検', '決めた範囲は ±0.3 hPa。'],
    ['2026-11-22', at(10), at(10, 30), '記録の装置の空きの確認', '点検', ''],
    ['2026-11-26', at(10), at(10, 40), 'カメラ 北の再起動と確認', '操作', '08:52 から応答が無い。再起動しても戻らなければ、28 日の現地の点検で見る。'],
    ['2026-11-26', at(10, 20), at(11), '雨量計のヒーターの設定', '操作', '受け口の温度が 5 ℃を超えるまで見る。'],
    ['2026-11-26', at(15), at(15, 30), '週の報告を送る', '報告', '稼働率と、今週の異常 2 件を書く。'],
    ['2026-11-28', at(9), at(12), '現地の点検', '点検', 'カメラ 北の配線・雨量計の受け口・小屋の鍵。'],
    ['2026-11-28', at(13), at(14), '点検の写真の整理', '報告', ''],
    ['2026-11-30', at(16), at(17), '月の報告を送る', '報告', '11 月の稼働率と電力。'],
    ['2026-12-03', at(10), at(10, 30), '記録の抜けの確認', '点検', '11 月の分をまとめて見る。'],
    ['2026-12-10', at(14), at(15), '蓄電池の点検', '点検', '遠隔で充電と放電の量を比べる。'],
  ].map(([date, start, end, title, kind, note], i) => ({ id: i + 1, date, start, end, title, kind, note }));
  const HOLIDAYS = {
    '2026-10-12': 'スポーツの日', '2026-11-03': '文化の日', '2026-11-23': '勤労感謝の日', '2027-01-01': '元日', '2027-01-11': '成人の日',
  };

  window.mine_data = {
    NOW, TODAY, LAST_RECEIVED, STATION, STATUS, KINDS, LIMITS, UPTIME, POWER, INSTRUMENTS, RECORDS, PLAN_KINDS, PLANS, HOLIDAYS,
    SERIES: { temp: TEMP_HOURLY, temp_prev: TEMP_HOURLY_PREV, temp_daily: TEMP_DAILY, wind: WIND, humidity: HUMIDITY, battery: BATTERY },
  };
})();
