#!/usr/bin/env python3
"""
Empaquetador autocontenido para "Marco en el Parque" (sin dependencias externas).
Genera dist/marco-en-el-parque.html con HTML + CSS + JS + todos los SVG inline,
listo para abrir haciendo doble clic directamente en Chrome sin servidor local.

Uso: python3 build_singlefile.py   (o en Windows: py build_singlefile.py)
"""

import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent

JS_ORDER = [
    "js/config.js",
    "js/levels.js",
    "js/audio.js",
    "js/input.js",
    "js/entities.js",
    "js/renderer.js",
    "js/main.js",
]

IMPORT_RE = re.compile(
    r"^import\s+[\s\S]*?from\s+['\"][^'\"]+['\"];?\r?\n?",
    re.MULTILINE,
)
EXPORT_RE = re.compile(
    r"^export\s+(?=(?:const|let|var|function|class)\b)",
    re.MULTILINE,
)
CSS_LINK_RE = re.compile(
    r"<link\s+rel=[\"']stylesheet[\"']\s+href=[\"']\./css/styles\.css[\"']\s*/?>",
    re.IGNORECASE,
)
SCRIPT_TAG_RE = re.compile(
    r"<script\s+type=[\"']module[\"']\s+src=[\"']\./js/main\.js[\"']\s*></script>",
    re.IGNORECASE,
)


def load_svg_data_uris() -> dict[str, str]:
    sprites_dir = ROOT / "assets" / "sprites"
    mapping: dict[str, str] = {}
    for svg_path in sorted(sprites_dir.glob("*.svg")):
        svg_text = svg_path.read_text(encoding="utf-8").strip()
        b64 = base64.b64encode(svg_text.encode("utf-8")).decode("ascii")
        data_uri = f"data:image/svg+xml;base64,{b64}"
        mapping[f"./assets/sprites/{svg_path.name}"] = data_uri
        mapping[f"assets/sprites/{svg_path.name}"] = data_uri
    return mapping


def replace_sprite_paths(text: str, svg_map: dict[str, str]) -> str:
    out = text
    for rel_path, data_uri in svg_map.items():
        out = out.replace(rel_path, data_uri)
    return out


def strip_module_syntax(source: str) -> str:
    no_imports = IMPORT_RE.sub("", source)
    no_exports = EXPORT_RE.sub("", no_imports)
    return no_exports.strip()


def build_bundle_js(svg_map: dict[str, str]) -> str:
    parts = [
        "(() => {",
        "  'use strict';",
    ]
    for rel_file in JS_ORDER:
        raw = (ROOT / rel_file).read_text(encoding="utf-8")
        transformed = replace_sprite_paths(strip_module_syntax(raw), svg_map)
        parts.append(f"\n  /* === {rel_file} === */\n{transformed}\n")
    parts.append("})();")
    bundle = "\n".join(parts)
    return re.sub(r"</script>", r"<\/script>", bundle, flags=re.IGNORECASE)


def main() -> None:
    svg_map = load_svg_data_uris()
    html_raw = (ROOT / "index.html").read_text(encoding="utf-8")
    css_raw = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")
    css_raw = re.sub(r"</style>", r"<\/style>", css_raw, flags=re.IGNORECASE)
    js_bundle = build_bundle_js(svg_map)

    html = replace_sprite_paths(html_raw, svg_map)

    if not CSS_LINK_RE.search(html):
        raise RuntimeError("No se encontró el enlace a ./css/styles.css en index.html")
    html = CSS_LINK_RE.sub(lambda _: f"<style>\n{css_raw}\n  </style>", html, count=1)

    if not SCRIPT_TAG_RE.search(html):
        raise RuntimeError("No se encontró la carga de ./js/main.js en index.html")
    html = SCRIPT_TAG_RE.sub(lambda _: f"<script>\n{js_bundle}\n  </script>", html, count=1)

    dist_dir = ROOT / "dist"
    dist_dir.mkdir(parents=True, exist_ok=True)
    out_path = dist_dir / "marco-en-el-parque.html"
    out_path.write_text(html, encoding="utf-8")

    size_kb = out_path.stat().st_size / 1024
    sprite_count = len(svg_map) // 2
    print(f"Generado: dist/marco-en-el-parque.html ({size_kb:.1f} KB, {sprite_count} SVGs inline)")


if __name__ == "__main__":
    main()
