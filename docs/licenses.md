# ⚖️ フォント・アイコンのライセンス

keiso とアプリで使うフォント・アイコンは、どれも配布元のライセンスに従って使う。一覧と許諾文の控えは、リポジトリ直下の `THIRD_PARTY_LICENSES.md`。

> **ライセンスは配布元が変えることがある。最新の条件は、必ず配布元の公式のページで確かめること。**
> keiso の文書や `THIRD_PARTY_LICENSES.md` に書いた内容は、書いた時点の控え。食い違うときは公式のページが正。

## 📌 使っている素材

| 素材 | 用途 | ライセンス | 入手元 | 置き場所 |
|---|---|---|---|---|
| dot-lucide | アイコン | ISC（Feather 由来の分は MIT） | GitHub の `PaperFace1000/dot-lucide` | `icons/dot/` |
| Doto | ドットの数字 | SIL Open Font License 1.1 | GitHub の `google/fonts` の `ofl/doto` | `fonts/doto-latin.woff2` |
| DotGothic16 | 見出し（ドットの日本語） | SIL Open Font License 1.1 | npm の `@fontsource/dotgothic16`（5.3.1） | `fonts/dotgothic16/` |
| OS のゴシック体・等幅フォント | 本文・ラベル・コード | OS の使用許諾 | — | 配らない（名前で指すだけ） |

## 🔣 アイコン（Lucide を点に変換した dot-lucide）

- dot-lucide は、[Lucide](https://lucide.dev) のアイコンを 15 × 15 の点に変換したアイコン集。keiso はこの点のアイコンと並べて見え方がそろうように作っている
- **アイコンの形の著作権は、元の Lucide のアイコンの作者にある**（Lucide Icons and Contributors。Feather から引き継がれたアイコンは Cole Bemis）。点に変換したものも、四角い点に描き直したもの（`tokens/icons.json`・`samples/assets/icons.js`）も、元のアイコンのライセンスに従う
- ほとんどは ISC License（`Copyright (c) 2026 Lucide Icons and Contributors`）、Feather 由来の分は MIT License（`Copyright (c) 2013-present Cole Bemis`）。どれがどちらかは、各 SVG の先頭のコメントと `tokens/icons.json` の `license` にある
- どちらも、使う・変える・配る（商用も可）ことができる。**配るときは著作権表示と許諾文を添える**。全文は `icons/dot/LICENSE-lucide.txt`
- 適用されるのは **Lucide が公開している最新のライセンス**（<https://lucide.dev/license>）。Lucide が利用規約やガイドラインを定めていれば、それにも従う。keiso の写しや説明と食い違うときは、Lucide の公式の記載が正
- dot-lucide も keiso も、Lucide のプロジェクトとは関係がなく、Lucide が作成・公認したものではない。アプリの画面や説明で、Lucide の公式のものと受け取られる書き方をしない
- アプリでは、使ったアイコンについて `LICENSE-lucide.txt` を第三者のライセンスの一覧に入れる
- 取得は dot-lucide の公開リポジトリからだけ行う。足すときの手順は `docs/icons.md`。Lucide の版が上がって `LICENSE-lucide.txt` が変わったら、`icons/dot/LICENSE-lucide.txt` と `THIRD_PARTY_LICENSES.md` も直す

## 🖋️ Doto（OFL 1.1）

- 著作権表示: `Copyright 2024 The Doto Project Authors`（全文は `fonts/Doto-OFL.txt`）
- フォントのファイルを単体で販売しない（アプリに同梱して配るのはよい）
- 改変したフォント（文字を絞ったものも含む）も OFL のまま配る。`fonts/doto-latin.woff2` は文字を英数字と記号だけに絞った改変版
- 同梱するときは著作権表示と OFL の全文を添える（`fonts/Doto-OFL.txt` を一緒に置く）
- 作者の名前を許可なく宣伝に使わない
- 輪郭に変えたロゴの SVG や画像には、これらの義務はかからない

### Doto を更新する

1. GitHub の `google/fonts` の `ofl/doto/` から `Doto[ROND,wght].ttf` と `OFL.txt` を取得する
2. `gh api repos/google/fonts/contents/ofl/doto` で出る `sha` と、取得したファイルの `git hash-object` が一致することを確かめる
3. fonttools の `pyftsubset` で文字を絞り、woff2 にする（作業用の仮想環境で行い、リポジトリには入れない）

```sh
pyftsubset 'Doto[ROND,wght].ttf' \
  --unicodes='U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-201D,U+2022,U+2026,U+2190-2193,U+00D7,U+00B0' \
  --layout-features='*' --flavor=woff2 --output-file=doto-latin.woff2
```

4. `fonts/doto-latin.woff2` と `fonts/Doto-OFL.txt` を置き換え、`python3 tools/build.py` を実行する
5. `OFL.txt` が変わっていたら `THIRD_PARTY_LICENSES.md` も直す

## 🖋️ DotGothic16（OFL 1.1）

- 点で描く日本語のフォント。見出しに使う（`docs/typography.md`）
- 著作権表示: `Copyright 2020 The DotGothic16 Project Authors`（全文は `fonts/dotgothic16/OFL.txt`）
- 条件は Doto と同じ OFL 1.1（上の「Doto」の節）。単体で売らない、同梱するときは著作権表示と OFL の全文を添える、改変したものも OFL のまま配る
- `fonts/dotgothic16/` のファイルは、npm の `@fontsource/dotgothic16` に入っている woff2 を変えずに写したもの。文字の範囲ごとに分かれていて、画面に出た文字の分だけが読まれる
- 最新の条件は配布元で確かめる: 作者の公開ページ（GitHub の `fontworks-fonts/DotGothic16`）と、Google Fonts の `ofl/dotgothic16/OFL.txt`

### DotGothic16 を更新する

1. `npm pack @fontsource/dotgothic16@<版>` で取得し、`npm view @fontsource/dotgothic16@<版> dist.shasum` と、取得した `.tgz` の `shasum` が一致することを確かめる
2. `package/files/*.woff2` を `fonts/dotgothic16/` に写し、`package/LICENSE` を `fonts/dotgothic16/OFL.txt` に写す
3. `package/400.css` を、woff2 だけを読む形に直して `fonts/dotgothic16/dotgothic16.css` にする（`url(./files/…woff2)` を `url("…woff2")` にし、woff の指定を消す）
4. `python3 tools/build.py` を実行し、`THIRD_PARTY_LICENSES.md` の版と許諾文を直す

## 🖥️ OS のフォント

- OS に付属のフォント（ヒラギノ・游ゴシック・SF など）のファイルを、アプリやリポジトリに入れて配らない
- ロゴの画像を作るときに、OS のフォントを輪郭に変えて使わない（`docs/logo.md`）
