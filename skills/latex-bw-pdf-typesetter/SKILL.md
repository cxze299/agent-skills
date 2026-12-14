---
name: latex-bw-pdf-typesetter
description: >-
  Typeset Markdown study guides, exam cheat sheets, technical summaries, and bilingual
  notes into publication-grade black-and-white LaTeX-style A4 PDFs with KaTeX math,
  booktabs three-line tables, multi-column card grids, embedded B&W SVG diagrams,
  automated DOM geometry auditing, and PNG visual verification. Use when the user asks
  to generate, polish, re-typeset, or convert Markdown notes into a crisp printable
  LaTeX-style PDF, fix formula/parenthesis/table wrapping, or pack dense study content
  with 2-column/3-column layouts.
---

# LaTeX-Style Black-and-White Academic PDF Typesetter

Turn Markdown study notes, formula sheets, and bilingual reference manuals into crisp,
print-ready A4 black-and-white LaTeX-style PDFs (booktabs three-line tables, KaTeX
math, flexible 2/3-column card grids, and vector SVG diagrams) with zero layout
defects.

## Prerequisites

1. **Node.js** (`katex`, `marked`): run `npm install` once inside this skill directory.
2. **Python 3** with `playwright` (and optionally `pymupdf` for `--export-png` visual checks):
   ```bash
   pip install playwright pymupdf
   ```
   Playwright uses system Chrome/Edge if installed, or run `playwright install chromium`.

## Standard 4-Step Workflow

### Step 1: Author or Refine Markdown Following Hard Typography Rules
Before rendering, ensure the Markdown source obeys these non-negotiable rules (full details and snippets in [layout-rules.md](./references/layout-rules.md)):

* **Versioned naming (`Vx.x`)**: Name iterative revisions `<DocName>_V1.0.md` / `<DocName>_V1.0.pdf`, incrementing minor version (`V1.1`, `V1.2`, ...) instead of overwriting locked PDFs.
* **Single-line math & raw operators**: Keep inline `$...$` and display `$$...$$` formulas on one line. Inside math blocks, ALWAYS write raw `<`, `>`, `&` (never `&lt;`, `&gt;`, `&amp;`).
* **Keep parentheses & short labels glued**:
  * `scripts/md_to_latex_html.js` automatically wraps `（...）` and `(...)` in `.nowrap-paren` and binds short Chinese labels (1–4 chars) + step markers (`①`–`⑥`) to adjacent inline math (TeX length `<= 34`) via `.nowrap-pair`.
  * Avoid putting overly long sentences (> ~18–20 Chinese chars) inside parentheses in narrow table columns or `.card` blocks, or they will stretch column width. Convert long parentheticals to prose with `：` / `——` / `<br>`.
* **Strict left alignment**: Body text, tables, and cards are left-aligned (`text-align: left`) to prevent stretched CJK spacing before wrapped formulas. Wrap narrow Col-1 labels in `<span class="nowrap">...</span>`.
* **Flexible multi-column cards**: Use `<!--FIG_START--> ... <!--FIG_END-->` with `<div class="grid-2">` or `<div class="grid-3">` and `<div class="card">` to eliminate wasted whitespace. Remember:
  * Always leave a **blank line** before `---` following `</div>` (otherwise `marked` prints literal `---`).
  * Inside `<!--FIG_START-->` SVG blocks, escape `<`, `>`, `&` as `&lt;`, `&gt;`, `&amp;`, and do NOT put `$...$` inside `.fig-cap`.

### Step 2: Compile HTML, Run DOM Geometry Audit & Render PDF
Run the bundled one-shot pipeline [scripts/render_pdf.py](./scripts/render_pdf.py):

```bash
python scripts/render_pdf.py "<input.md>" "<output_V1.0.pdf>" \
  --title "Document Title" \
  --footer-left "Running Footer Left" \
  --audit \
  --export-png "<png_out_dir>"
```

The script automatically:
1. Compiles Markdown $\to$ self-contained HTML via [scripts/md_to_latex_html.js](./scripts/md_to_latex_html.js) and checks `KaTeX errors: 0`.
2. Loads the HTML in headless Chromium at exact A4 printable width (`688px`), waiting for `wait_until="load"` + `document.readyState === 'complete'` + `document.fonts.ready` + `450ms` settle (preventing local large-HTML truncation).
3. Audits DOM geometry and prints JSON metrics:
   * `katexErrors == 0`
   * `wideTables == []` (all tables `<= 692px`)
   * `wideCards == []` & `overflowCards == []`
   * `wrappedParens == []`
   * `literalStars == 0`, `literalDash == 0`, `textCheckAmp == 0`
   * `bodyScrollWidth == 688` (guarantees 100% crisp scale without silent print shrink-to-fit!)
4. Prints A4 PDF with running footer & page numbers (auto-incrementing `_Vx.x.pdf` if the target file is locked by a viewer).
5. Exports page PNGs if `--export-png` is passed.

### Step 3: Visually Verify Rendered Pages
Inspect the exported PNGs of all newly added or modified pages using image reading tools. Look specifically for:
* Orphaned section headings at the bottom of a page (fix with `<div style="page-break-before: always;"></div>`).
* Lone punctuation or closing brackets (`】`, `。`) wrapping onto a new line (fix with `<span class="nowrap">...</span>` or tightening phrasing by 1–2 chars).
* Unparsed Markdown `**` or literal `---` next to HTML blocks.
* Mid-word breaks in narrow table Column 1 labels (fix with `<span class="nowrap">` + explicit `<br>`).

### Step 4: Fix & Re-Verify
If the DOM audit reports any non-zero issue or visual inspection catches any defect, fix the Markdown source and re-run Step 2 until `bodyScrollWidth == 688`, all audit counters are `0`, and visual inspection passes cleanly.

## Reference Files
* [references/layout-rules.md](./references/layout-rules.md) — Detailed CSS classes, HTML snippets for `.grid-2`/`.grid-3`/`.fig-row`, SVG rules, and troubleshooting.
* [examples/sample_cheat_sheet.md](./examples/sample_cheat_sheet.md) — Working reference example demonstrating all layout primitives.
