#!/usr/bin/env python3
"""Render Markdown -> LaTeX-style B&W HTML -> A4 PDF with DOM audit & PNG export."""

import argparse
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

SKILL_DIR = Path(__file__).resolve().parent.parent
NODE_SCRIPT = SKILL_DIR / "scripts" / "md_to_latex_html.js"


def find_browser_executable(explicit_path: str | None = None) -> str | None:
    """Locate local Chrome/Edge executable to avoid downloading Playwright Chromium."""
    if explicit_path and os.path.exists(explicit_path):
        return explicit_path

    env_path = os.environ.get("CHROME_PATH")
    if env_path and os.path.exists(env_path):
        return env_path

    system = platform.system()
    candidates: list[str] = []
    if system == "Windows":
        candidates = [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        ]
    elif system == "Darwin":
        candidates = [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ]
    else:
        for name in ("google-chrome", "chromium", "chromium-browser", "microsoft-edge"):
            found = shutil.which(name)
            if found:
                candidates.append(found)

    for c in candidates:
        if os.path.exists(c):
            return c
    return None


def next_version_path(pdf_path: str) -> str:
    """Increment _Vx.x suffix when target PDF is locked, or append _V1.0."""
    m = re.search(r"_V(\d+)\.(\d+)\.pdf$", pdf_path)
    if m:
        major, minor = int(m.group(1)), int(m.group(2))
        return re.sub(r"_V\d+\.\d+\.pdf$", f"_V{major}.{minor + 1}.pdf", pdf_path)
    return re.sub(r"\.pdf$", "_V1.0.pdf", pdf_path)


def parse_page_list(spec: str | None, total_pages: int) -> list[int]:
    if not spec:
        return list(range(1, total_pages + 1))
    pages: set[int] = set()
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            a, b = part.split("-", 1)
            for n in range(int(a), int(b) + 1):
                if 1 <= n <= total_pages:
                    pages.add(n)
        else:
            n = int(part)
            if 1 <= n <= total_pages:
                pages.add(n)
    return sorted(pages)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Compile Markdown into a black-and-white LaTeX-style A4 PDF."
    )
    parser.add_argument("input_md", help="Path to source Markdown file")
    parser.add_argument("output_pdf", nargs="?", help="Path to output PDF (defaults to <input>.pdf)")
    parser.add_argument("--title", default="Academic Notes", help="HTML document title")
    parser.add_argument("--footer-left", default="", help="Left running footer text")
    parser.add_argument("--html-out", default=None, help="Optional path to keep intermediate HTML")
    parser.add_argument("--chrome", default=None, help="Optional path to Chrome/Chromium executable")
    parser.add_argument("--audit", action="store_true", help="Run A4 688px DOM geometry audit")
    parser.add_argument("--export-png", default=None, help="Directory to export page PNGs via PyMuPDF")
    parser.add_argument("--pages", default=None, help="Page subset for PNG export, e.g. '1,3-5'")
    parser.add_argument("--dpi", type=int, default=150, help="DPI for exported PNGs (default: 150)")
    args = parser.parse_args()

    input_md = os.path.abspath(args.input_md)
    if not os.path.exists(input_md):
        print(f"ERROR: input file not found: {input_md}", file=sys.stderr)
        return 1

    output_pdf = os.path.abspath(
        args.output_pdf or re.sub(r"\.md$", ".pdf", input_md, flags=re.IGNORECASE)
    )
    os.makedirs(os.path.dirname(output_pdf) or ".", exist_ok=True)

    tmp_dir = None
    if args.html_out:
        html_path = os.path.abspath(args.html_out)
        os.makedirs(os.path.dirname(html_path) or ".", exist_ok=True)
    else:
        tmp_dir = tempfile.mkdtemp(prefix="latex_bw_pdf_")
        html_path = os.path.join(tmp_dir, "document.html")

    # Step 1: Markdown -> HTML via Node + KaTeX
    node_res = subprocess.run(
        ["node", str(NODE_SCRIPT), input_md, html_path, args.title],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if node_res.stdout.strip():
        print(node_res.stdout.strip())
    if node_res.stderr.strip():
        print(node_res.stderr.strip(), file=sys.stderr)
    if node_res.returncode != 0:
        print("ERROR: HTML/KaTeX compilation failed.", file=sys.stderr)
        return node_res.returncode

    # Step 2: Playwright Chromium audit + PDF print
    chrome_path = find_browser_executable(args.chrome)
    launch_kwargs: dict = {"args": ["--no-sandbox", "--disable-gpu"]}
    if chrome_path:
        launch_kwargs["executable_path"] = chrome_path

    audit_data = None
    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)
        page = browser.new_page(viewport={"width": 688, "height": 1000})
        html_uri = Path(html_path).as_uri()
        page.goto(html_uri, wait_until="load")
        page.wait_for_function("() => document.readyState === 'complete'")
        page.evaluate("() => document.fonts.ready")
        page.wait_for_timeout(450)

        if args.audit:
            audit_data = page.evaluate(
                """() => {
                const res = {
                    katexErrors: document.querySelectorAll('.katex-error').length,
                    wideTables: [],
                    wideCards: [],
                    overflowCards: [],
                    wrappedParens: [],
                    literalStars: (document.body.innerText.match(/\\*\\*/g) || []).length,
                    literalDash: (document.body.innerText.match(/^---$/gm) || []).length,
                    textCheckAmp: (document.body.innerText.match(/amp;/g) || []).length,
                    bodyScrollWidth: document.documentElement.scrollWidth
                };
                document.querySelectorAll('table').forEach((t, idx) => {
                    const w = t.getBoundingClientRect().width;
                    if (w > 692) res.wideTables.push({idx, w: Math.round(w), txt: t.innerText.slice(0, 40)});
                });
                document.querySelectorAll('.grid-2, .grid-3').forEach((g, idx) => {
                    const w = g.getBoundingClientRect().width;
                    if (w > 692) res.wideCards.push({idx, w: Math.round(w)});
                });
                document.querySelectorAll('.card').forEach((c, idx) => {
                    if (c.scrollWidth > c.clientWidth + 2) {
                        res.overflowCards.push({idx, sw: c.scrollWidth, cw: c.clientWidth});
                    }
                });
                document.querySelectorAll('.nowrap-paren').forEach((sp) => {
                    const rects = sp.getClientRects();
                    if (rects.length > 1) {
                        const ys = new Set(Array.from(rects).map(r => Math.round(r.top / 4)));
                        if (ys.size > 1) res.wrappedParens.push(sp.innerText.slice(0, 40));
                    }
                });
                return res;
            }"""
            )
            print("AUDIT:", json.dumps(audit_data, ensure_ascii=False))

        footer_left = args.footer_left or args.title
        footer_tpl = f"""
        <div style="width:100%; padding:0 16mm; display:flex; justify-content:space-between; align-items:center; font-size:8.5pt; color:#333333; font-family:SimSun,'Songti SC',serif;">
          <span>{footer_left}</span>
          <span style="font-family:Georgia,serif; font-size:9pt; color:#000000;"><span class="pageNumber"></span></span>
        </div>
        """

        pdf_opts = {
            "format": "A4",
            "print_background": True,
            "prefer_css_page_size": True,
            "display_header_footer": True,
            "header_template": "<span></span>",
            "footer_template": footer_tpl,
            "margin": {"top": "16mm", "bottom": "16mm", "left": "14mm", "right": "14mm"},
        }

        final_pdf = output_pdf
        for _ in range(10):
            try:
                page.pdf(path=final_pdf, **pdf_opts)
                break
            except PermissionError:
                next_pdf = next_version_path(final_pdf)
                print(f"WARN: {final_pdf} is locked; saving as {next_pdf}")
                final_pdf = next_pdf
        browser.close()

    print(f"PDF: {final_pdf}")

    # Step 3: Optional PyMuPDF page count & PNG export
    try:
        import pymupdf

        doc = pymupdf.open(final_pdf)
        total = len(doc)
        print(f"PAGES: {total}")
        if args.export_png:
            out_dir = os.path.abspath(args.export_png)
            os.makedirs(out_dir, exist_ok=True)
            targets = parse_page_list(args.pages, total)
            for pno in targets:
                out_png = os.path.join(out_dir, f"p{pno:02d}.png")
                doc[pno - 1].get_pixmap(dpi=args.dpi).save(out_png)
            print(f"EXPORTED_PNGS: {len(targets)} pages -> {out_dir}")
        doc.close()
    except ImportError:
        if args.export_png:
            print("WARN: pymupdf not installed; skipping PNG export. Run `pip install pymupdf`.")

    if tmp_dir:
        shutil.rmtree(tmp_dir, ignore_errors=True)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
