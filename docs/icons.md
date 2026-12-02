# 🔣 アイコン

アイコンは、**dot-lucide**（[Lucide](https://lucide.dev) のアイコンを 15 × 15 の点に変換したもの）の 1 種類だけを使う。keiso はこの点のアイコンと並べて見え方がそろうように作っている。**画面に絵文字は使わない。** 一覧は `tokens/icons.json`、見本は `samples/icons.html`、ライセンスは `docs/licenses.md`。

| 形 | 見本の指定 | 使いどころ |
|---|---|---|
| 線の形（既定） | `data-icon="dot:<名前>"` | すべての操作と印（ボタン・メニュー・入力欄の中・知らせの欄・状態の印・空の表示・ロゴ） |
| 内側も塗った形 | `data-icon="fill:<名前>"` | オンとオフを切り替える印のオンの側だけ（よく使う作業に置いた星・固定・通知のオン） |

- 名前は Lucide と同じ（`search`・`triangle-alert`）。Lucide の別名（`trash-2` など）のファイルは無いので、元の名前を使う
- `fill="currentColor"` で、色は親の文字の色を継ぐ。状態の印は親に `.k-role-*` を付けて役割の色にする
- アイコンは飾りとして `aria-hidden="true"` にする。アイコンだけのボタンには `aria-label` を付ける
- **中に印のある形（`circle-check`・`info` など）は塗らない**。塗ると内側の印が消える。オンとオフは、塗った形か反転で見せる

## 📏 大きさ

**一辺は 15 の倍数だけにする**（`.k-icon--15`・`--30`・`--45`・`--60`・`--90`）。15 の倍数なら 1 点が画面の画素（2 倍の画面では 2 × 2 の画素）にちょうど乗り、ぼやけたり欠けたりしない。CSS で 16px や 20px のような半端な大きさに上書きしない。

| 大きさ | 使いどころ |
|---|---|
| 15px（既定） | 文字に添える・ボタン・メニュー・タブ・ナビ・一覧の行・知らせの欄 |
| 30px | 大きく見せる印（状態の印を単独で置く・スピードダイヤル・録音のボタン・小さい空の表示） |
| 45px | 空の表示・ログインの箱の印・目次の印 |
| 60px・90px | ページの見出しの大きな印 |

- 点が点として見えるのは 30px 以上。15px では線のアイコンとして読める

## 🚦 状態の印

色に頼らず形でも分かるようにする。必ず名前（`SUCCESS` など）を添える。

| 状態 | アイコン | 形 |
|---|---|---|
| SUCCESS | `circle-check` | 円に ✓ |
| INFO | `info` | 円に i |
| WARNING | `triangle-alert` | 三角に ! |
| ALERT | `octagon-alert` | 八角形に ! |

## 🧩 作り

- 正本は `icons/dot/<名前>.svg`。dot-lucide の SVG を**中身を変えずに**写したもの（先頭に元のアイコンとライセンスのコメントが入っている）
- `tools/build.py` が、SVG の丸い点の位置を読み取って 15 × 15 の並びにし、次を作る（生成物なので手で直さない）
  - `tokens/icons.json`: アイコンごとの点の並び（1 行 15 ビット × 15 行の 16 進）とライセンス
  - `samples/assets/icons.js`: 見本で使う SVG。線の形（`dot`）と、線で囲まれた内側も灯した形（`fill`）
- 点は**四角**で描き、横に続く点は 1 本の四角にまとめる（`viewBox="0 0 15 15"`、`shape-rendering="crispEdges"`）。丸い点は小さく描くと画素に乗らず、ぼやけるため
- アプリで使うときも、`tokens/icons.json` の点の並びから同じ作りで描く。dot-lucide の SVG（丸い点、24 × 24 の枠）をそのまま 15 の倍数以外の大きさで置かない
- 点が 15 × 15 の格子に乗っていない SVG があると、`tools/build.py` は何も書かずに止まる

## ➕ 足す手順

1. Lucide のサイト（<https://lucide.dev/icons>）で名前を探す。別名ではなく元の名前を使う
2. dot-lucide の公開リポジトリ（GitHub の `PaperFace1000/dot-lucide`）の `icons/<名前>.svg` を、`icons/dot/<名前>.svg` として写す（中身は変えない）。写した版（コミット）を `THIRD_PARTY_LICENSES.md` の表に書く
3. dot-lucide の `LICENSE-lucide.txt` が `icons/dot/LICENSE-lucide.txt` と違っていたら、写し直して `THIRD_PARTY_LICENSES.md` も直す
4. `python3 tools/build.py` を実行し、`samples/icons.html` を 15px と 30px で見て崩れていないかを確かめる
5. dot-lucide で崩れているアイコン（dot-lucide の README の「分かっている崩れ」）は使わず、別の形を選ぶ
