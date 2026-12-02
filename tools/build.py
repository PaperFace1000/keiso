"""keiso の生成物を作り直し、色の決まりを確かめる。標準ライブラリだけで動く。

使い方: python3 tools/build.py

  tokens/palette.json      → tokens/themes.css（正本は palette.json。CSS は手で直さない）
  tokens/extra-colors.json → tokens/extra-colors.css
  icons/dot/*.svg          → tokens/icons.json（ドットのアイコンの点の並びとライセンスの一覧）
  icons/dot/*.svg          → samples/assets/icons.js（見本で使う四角い点の SVG。線の形と、内側を塗った形）
  fonts/                   → samples/assets/fonts.css（Doto は埋め込み、DotGothic16 は fonts/dotgothic16/ を読む）

文字として使う色の組み合わせが、どれか 1 つでもコントラスト比 4.5 未満なら、何も書かずに exit 1 で止まる。
ドットのアイコンが 15 × 15 の格子に乗っていないときも、何も書かずに止まる。
"""
from __future__ import annotations

import base64
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

# ドットのアイコン（dot-lucide の書き出し）の形。24 × 24 の枠に、1.5 間隔で 15 × 15 の丸い点が並ぶ
DOT_GRID = 15
DOT_PITCH = 1.5
DOT_RADIUS = 0.63
DOT_PATTERN = re.compile(r"^M([\d.]+) ([\d.]+)a0\.63 0\.63 0 1 0 1\.26 0a0\.63 0\.63 0 1 0 -1\.26 0$")
DOT_LICENSE = re.compile(r"^<!-- .*?\. (ISC|MIT) License, (Copyright .*?)\. See LICENSE-lucide\.txt\. -->")
# 一辺は 15 の倍数だけにする（1 点が画面の画素にちょうど乗り、ぼやけない）
DOT_SIZES = [15, 30, 45, 60, 90]

DEFAULT_LIGHT = "shiro"
DEFAULT_DARK = "kuro"
MIN_RATIO = 4.5

# 文字として重ねる組み合わせ（文字の色, 背景の色）
TEXT_PAIRS = [("text", "base"), ("text", "surface"), ("text", "sunken"), ("muted", "base"), ("muted", "surface"),
              ("accent-strong", "base"), ("accent-strong", "surface"), ("on-accent-strong", "accent-strong"),
              ("on-alert", "alert"), ("selection-text", "selection-bg")]
for _role in ("success", "info", "warning", "alert"):
    TEXT_PAIRS += [(_role, "base"), (_role, "surface"), (_role, f"{_role}-bg")]


def luminance(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    def channel(v: float) -> float:
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (channel(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a: str, b: str) -> float:
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def check(palette: list[dict], extra: list[dict]) -> list[str]:
    errors = []
    for theme in palette:
        c = theme["colors"]
        for fg, bg in TEXT_PAIRS:
            r = contrast(c[fg], c[bg])
            if r < MIN_RATIO:
                errors.append(f"{theme['key']}: {fg} / {bg} = {r:.2f}")
        code = theme["code"]
        for k, v in code.items():
            if k.startswith("token-") and contrast(v, code["background"]) < MIN_RATIO:
                errors.append(f"{theme['key']}: code.{k} / background = {contrast(v, code['background']):.2f}")
    bases = {t["key"]: t["colors"] for t in palette}
    for group in extra:
        c = bases[group["theme"]]
        for item in group["colors"]:
            for bg_name, bg in (("surface", c["surface"]), ("bg", item["bg"])):
                r = contrast(item["text"], bg)
                if r < MIN_RATIO:
                    errors.append(f"{group['theme']}: extra.{item['key']} / {bg_name} = {r:.2f}")
    return errors


def theme_block(theme: dict) -> str:
    lines = [f"  color-scheme: {theme['colorScheme']};"]
    lines += [f"  --color-{k}: {v};" for k, v in theme["colors"].items()]
    lines.append("  /* コードの色分け（Shiki の CSS 変数テーマ）。文字の色はすべて背景の上で 4.5 以上 */")
    lines += [f"  --shiki-{k}: {v};" for k, v in theme["code"].items()]
    return "\n".join(lines)


def themes_css(palette: list[dict]) -> str:
    by_key = {t["key"]: t for t in palette}
    out = ["/* keiso のテーマ。tools/build.py が tokens/palette.json から作る。手で直さず palette.json を直して作り直すこと。",
           "   画面では必ずこの変数を使い、色を直接書かないこと。data-theme は <html> にも、見本のカードのような要素にも付けられる */", ""]
    out += [f"/* {by_key[DEFAULT_LIGHT]['label']}（既定）。data-theme が無ければ OS のライト・ダークに従う */",
            f':root,\n[data-theme="{DEFAULT_LIGHT}"] {{\n{theme_block(by_key[DEFAULT_LIGHT])}\n}}', ""]
    out += [f"/* data-theme が無く、OS がダークなら{by_key[DEFAULT_DARK]['label']} */",
            f"@media (prefers-color-scheme: dark) {{\n  :root:not([data-theme]) {{\n"
            + "\n".join("  " + line for line in theme_block(by_key[DEFAULT_DARK]).splitlines()) + "\n  }\n}", ""]
    for t in palette:
        if t["key"] == DEFAULT_LIGHT:
            continue
        out += [f"/* {t['label']}: {t['note']} */", f'[data-theme="{t["key"]}"] {{\n{theme_block(t)}\n}}', ""]
    return "\n".join(out)


def extra_css(extra: list[dict]) -> str:
    """テーマの要素に色ごとの値（--extra-<色>-text など）を置き、data-extra-color の要素がそれを読む。
    値は継承で一番近いテーマの要素から来るので、data-theme を入れ子にしても内側のテーマの色になる"""
    out = ["/* 分類やタグを見分ける色。tools/build.py が tokens/extra-colors.json から作る。",
           '   要素に data-extra-color="blue" を付け、var(--extra-text) / var(--extra-bg) / var(--extra-border) で塗る。',
           "   値はテーマの要素に色ごとに置いてあり、一番近い data-theme の値になる（テーマを入れ子にしてもよい） */", ""]
    for group in extra:
        theme = group["theme"]
        scopes = [f'[data-theme="{theme}"]']
        if theme == DEFAULT_LIGHT:
            scopes = [":root:not([data-theme])", *scopes]
        body = "\n".join(f"  --extra-{item['key']}-{part}: {item[part]};" for item in group["colors"] for part in ("text", "bg", "border"))
        out.append(f"{', '.join(scopes)} {{\n{body}\n}}")
        if theme == DEFAULT_DARK:
            out.append("@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n"
                       + "\n".join("  " + line for line in body.splitlines()) + "\n  }\n}")
        out.append("")
    keys = [item["key"] for item in extra[0]["colors"]]
    for key in keys:
        out.append(f'[data-extra-color="{key}"] {{ --extra-text: var(--extra-{key}-text); --extra-bg: var(--extra-{key}-bg); --extra-border: var(--extra-{key}-border); }}')
    out.append("")
    return "\n".join(out)


def read_dot_icon(path: pathlib.Path) -> tuple[list[list[bool]], str, str]:
    """dot-lucide の SVG から、15 × 15 の点の並びと、元のアイコンのライセンスを読む。形が違えば ValueError"""
    text = path.read_text(encoding="utf-8")
    license_match = DOT_LICENSE.match(text)
    if license_match is None:
        raise ValueError(f"{path.name}: 先頭にライセンスのコメントが無い（dot-lucide の SVG をそのまま写すこと）")
    d = re.search(r' d="([^"]+)"', text)
    if d is None:
        raise ValueError(f"{path.name}: path が無い")
    lit = [[False] * DOT_GRID for _ in range(DOT_GRID)]
    for part in filter(None, d.group(1).split("z")):
        dot = DOT_PATTERN.match(part)
        if dot is None:
            raise ValueError(f"{path.name}: 点ではない図形がある（dot-lucide の書き出しの形が変わった）")
        col = (float(dot.group(1)) + DOT_RADIUS - DOT_PITCH) / DOT_PITCH
        row = (float(dot.group(2)) - DOT_PITCH) / DOT_PITCH
        c, r = round(col), round(row)
        if abs(col - c) > 0.01 or abs(row - r) > 0.01 or not (0 <= c < DOT_GRID and 0 <= r < DOT_GRID):
            raise ValueError(f"{path.name}: 点が 15 × 15 の格子に乗っていない")
        lit[r][c] = True
    return lit, license_match.group(1), license_match.group(2)


def fill_inside(lit: list[list[bool]]) -> list[list[bool]]:
    """外側からたどれない消えた点（線で囲まれた内側）も灯した並びを返す。オンの状態を示す形に使う"""
    outside = [[False] * DOT_GRID for _ in range(DOT_GRID)]
    stack = [(r, c) for i in range(DOT_GRID) for r, c in ((0, i), (DOT_GRID - 1, i), (i, 0), (i, DOT_GRID - 1))]
    while stack:
        r, c = stack.pop()
        if not (0 <= r < DOT_GRID and 0 <= c < DOT_GRID) or lit[r][c] or outside[r][c]:
            continue
        outside[r][c] = True
        stack += [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)]
    return [[lit[r][c] or not outside[r][c] for c in range(DOT_GRID)] for r in range(DOT_GRID)]


def bitmap_of(lit: list[list[bool]]) -> str:
    """1 行 15 ビット × 15 行を 16 進 4 桁ずつ並べた文字列（60 文字）にする"""
    return "".join(f"{sum(1 << (DOT_GRID - 1 - c) for c, on in enumerate(row) if on):04x}" for row in lit)


def dot_svg(lit: list[list[bool]]) -> str:
    """灯す点を、1 マス 1 × 1 の四角を並べた SVG にする（横に続く点は 1 本の四角にまとめる）。
    丸い点は 15px 前後で画素の格子に乗らずにぼやけるので、四角にして crispEdges で描く"""
    d = ""
    for r, row in enumerate(lit):
        c = 0
        while c < DOT_GRID:
            if not row[c]:
                c += 1
                continue
            start = c
            while c < DOT_GRID and row[c]:
                c += 1
            d += f"M{start} {r}h{c - start}v1h-{c - start}z"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{DOT_GRID}" height="{DOT_GRID}" '
            f'viewBox="0 0 {DOT_GRID} {DOT_GRID}" fill="currentColor" shape-rendering="crispEdges" '
            f'aria-hidden="true"><path d="{d}"/></svg>')


def read_dot_icons() -> dict[str, tuple[list[list[bool]], str, str]]:
    return {p.stem: read_dot_icon(p) for p in sorted((ROOT / "icons" / "dot").glob("*.svg"))}


def build_icons(icons: dict[str, tuple[list[list[bool]], str, str]]) -> dict:
    licenses: dict[str, dict] = {}
    for _, key, copyright_text in icons.values():
        entry = licenses.setdefault(key, {"name": f"{key} License", "copyright": copyright_text, "icons": 0})
        entry["icons"] += 1
    return {
        "dot": {
            "source": "dot-lucide（Lucide のアイコンを 15 × 15 の点に変換したもの）",
            "grid": DOT_GRID,
            "sizes": DOT_SIZES,
            "bitmap": "1 行 15 ビット × 15 行を、上の行から 16 進 4 桁ずつ並べたもの。左の列が上位のビット",
            "licenses": licenses,
            "icons": {name: {"bitmap": bitmap_of(lit), "license": key} for name, (lit, key, _) in icons.items()},
        },
    }


def build_sample_assets(icons: dict[str, tuple[list[list[bool]], str, str]]) -> None:
    """見本はファイルを直接開いても動くよう、Doto とアイコンを CSS / JS に埋め込んで置く。
    DotGothic16 は大きいので埋め込まず、fonts/dotgothic16/ の文字の範囲ごとのファイルを読む"""
    assets = ROOT / "samples" / "assets"
    assets.mkdir(parents=True, exist_ok=True)
    font = base64.b64encode((ROOT / "fonts" / "doto-latin.woff2").read_bytes()).decode()
    gothic = (ROOT / "fonts" / "dotgothic16" / "dotgothic16.css").read_text(encoding="utf-8")
    gothic = re.sub(r'url\("(dotgothic16-[\w-]+\.woff2)"\)', r'url("../../fonts/dotgothic16/\1")', gothic)
    (assets / "fonts.css").write_text(
        "/* tools/build.py が fonts/ から作る。手で直さないこと。\n"
        "   Doto（数字）: fonts/doto-latin.woff2 を埋め込む。SIL Open Font License 1.1（fonts/Doto-OFL.txt）\n"
        "   DotGothic16（見出し）: fonts/dotgothic16/ を読む。SIL Open Font License 1.1（fonts/dotgothic16/OFL.txt） */\n"
        "@font-face {\n  font-family: \"Doto\";\n  font-style: normal;\n  font-weight: 100 900;\n  font-display: swap;\n"
        f"  src: url(data:font/woff2;base64,{font}) format(\"woff2\");\n}}\n\n{gothic}", encoding="utf-8")
    data = {"dot": {n: dot_svg(lit) for n, (lit, _, _) in icons.items()},
            "fill": {n: dot_svg(fill_inside(lit)) for n, (lit, _, _) in icons.items()}}
    (assets / "icons.js").write_text(
        "// tools/build.py が icons/dot/ から作る。手で直さないこと。\n"
        "// アイコンは Lucide（https://lucide.dev）を点に変換した dot-lucide のもの。ライセンスは icons/dot/LICENSE-lucide.txt\n"
        f"window.KEISO_ICONS = {json.dumps(data, ensure_ascii=False)};\n", encoding="utf-8")


def main() -> int:
    tokens = ROOT / "tokens"
    palette = json.loads((tokens / "palette.json").read_text(encoding="utf-8"))
    extra = json.loads((tokens / "extra-colors.json").read_text(encoding="utf-8"))
    errors = check(palette, extra)
    try:
        icons = read_dot_icons()
    except ValueError as error:
        errors.append(str(error))
        icons = {}
    if errors:
        sys.stderr.write("決まりに合わないものがあるため、何も書かずに止めた:\n  " + "\n  ".join(errors) + "\n")
        return 1
    (tokens / "themes.css").write_text(themes_css(palette), encoding="utf-8")
    (tokens / "extra-colors.css").write_text(extra_css(extra), encoding="utf-8")
    (tokens / "icons.json").write_text(json.dumps(build_icons(icons), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    build_sample_assets(icons)
    print(f"ok: テーマ {len(palette)}、分類の色 {len(extra[0]['colors'])}、ドットのアイコン {len(icons)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
