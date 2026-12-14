# LaTeX-Style Black-and-White Academic PDF Typesetter Skill

An Agent Skill (compatible with Antigravity / Claude Code / Codex skill conventions) that converts Markdown study guides, exam cheat sheets, formula manuals, and bilingual notes into crisp, publication-grade **black-and-white LaTeX-style A4 PDFs**.

## Key Features

* **LaTeX Booktabs Aesthetic**: Pure black-and-white typography, Georgia + SimSun body font, bold sans-serif headings, and borderless vertical booktabs three-line tables.
* **Crisp KaTeX Math Rendering**: Inline math rendered with `\displaystyle` for readable fractions/integrals; display and inline formulas protected from mid-formula line breaks (`white-space: nowrap`).
* **Smart CJK + Math Line-Breaking Protection**:
  * Automatic `.nowrap-paren` binding keeps `（...）` and `(...)` together with their contents on a single line.
  * Automatic `.nowrap-pair` binding keeps step markers (`①`–`⑥`) and short Chinese labels (1–4 chars) glued to immediately following inline formulas.
  * Strict left alignment (`text-align: left`) eliminates ugly justified-text gaps in CJK + math prose.
* **Flexible Multi-Column Card Grids & Vector Figures**: Native `.grid-2`, `.grid-3`, `.card`, and `.fig-row` blocks for dense cheat sheets, bilingual glossaries, and embedded B&W SVG diagrams.
* **Automated DOM Geometry Audit**: Verifies `KaTeX errors: 0`, `bodyScrollWidth == 688px`, zero overflowing tables/cards, zero wrapped parentheses, and zero unparsed Markdown tokens before printing.
* **Lock-Safe `Vx.x` Versioning & Visual Verification**: Automatically increments `_V1.0.pdf` $\to$ `_V1.1.pdf` if the target PDF is locked open, and optionally exports page PNGs via PyMuPDF for visual inspection.

## Installation

### 1. Clone into your global skills directory

```bash
# Antigravity global skills directory
git clone https://github.com/cxze299/agent-skills.git
cp -r agent-skills/skills/latex-bw-pdf-typesetter ~/.gemini/config/skills/
```

Or drop it into a project's `.agents/skills/latex-bw-pdf-typesetter/`.

### 2. Install dependencies

```bash
cd latex-bw-pdf-typesetter
npm install
pip install playwright pymupdf
```

*(If Chrome or Edge is not installed locally, also run `playwright install chromium`.)*

## Quick Test

```bash
python scripts/render_pdf.py examples/sample_cheat_sheet.md examples/sample_cheat_sheet_V1.0.pdf \
  --title "Sample Academic Cheat Sheet" \
  --footer-left "LaTeX B&W PDF Typesetter" \
  --audit
```

## Directory Structure

```text
latex-bw-pdf-typesetter/
├── SKILL.md                      # Agent skill instructions & workflow
├── README.md                     # Repository documentation
├── package.json                  # Node.js deps (katex, marked)
├── scripts/
│   ├── md_to_latex_html.js       # Markdown + KaTeX -> LaTeX-style HTML compiler
│   └── render_pdf.py             # Headless Chromium PDF renderer + DOM auditor + PNG exporter
├── references/
│   └── layout-rules.md           # Typography rules, HTML card/SVG snippets, troubleshooting
└── examples/
    └── sample_cheat_sheet.md     # End-to-end working example
```
