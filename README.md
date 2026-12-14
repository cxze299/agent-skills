# Cxze Agent Skills

A curated collection of reusable Agent Skills (compatible with Antigravity, Claude Code, Codex, and standard `skills/<name>/SKILL.md` loaders).

## Available Skills

| Skill | Description | Path |
| :--- | :--- | :--- |
| **latex-bw-pdf-typesetter** | Typeset Markdown notes, formula sheets, and bilingual guides into publication-grade black-and-white LaTeX-style A4 PDFs (KaTeX math, booktabs tables, 2/3-column card grids, B&W SVG figures, automated DOM geometry audit & PNG verification). | [`skills/latex-bw-pdf-typesetter`](./skills/latex-bw-pdf-typesetter/SKILL.md) |

## Quick Install

Clone this repository and copy any skill folder into your global skills directory (e.g. `~/.gemini/config/skills/` or a project's `.agents/skills/`):

```bash
git clone https://github.com/cxze299/agent-skills.git
cp -r agent-skills/skills/latex-bw-pdf-typesetter ~/.gemini/config/skills/
cd ~/.gemini/config/skills/latex-bw-pdf-typesetter
npm install
pip install playwright pymupdf
```
