# Layout & Typography Rules Reference

## 1. KaTeX & HTML Escaping Rules
* **Inside `$...$` or `$$...$$`**: ALWAYS write raw `<`, `>`, `&` (e.g., `|z| < 1`, `\begin{bmatrix} a & b \end{bmatrix}`). Never write `&lt;`, `&gt;`, `&amp;` inside math — KaTeX will fail or print literal `amp;`.
* **Inside `<!--FIG_START--> ... <!--FIG_END-->` SVG blocks**:
  * ALWAYS escape `<`, `>`, `&` as `&lt;`, `&gt;`, `&amp;` inside `<text>` elements.
  * NEVER write `$...$` inside `.fig-cap` (blocks wrapped in `<!--FIG_START-->` bypass KaTeX rendering). Use plain Unicode symbols (`ω`, `γ`, `ζ`, `σ`, `≤`, `→`) in SVG text and captions.
* **Bold adjacent to inline math**: Avoid writing `**$x$ text**` directly after CJK characters without spacing if `marked` fails to close the emphasis; prefer phrasing like `**变量 $x$ 说明**` and verify `literalStars == 0` in the DOM audit.

## 2. Parenthesis, Label & Table Wrapping Rules
* **Automatic `.nowrap-paren`**: `scripts/md_to_latex_html.js` wraps every `（...）` and non-tag `(...)` outside `<pre>` and `<!--FIG_START-->` in `<span class="nowrap-paren">` (`white-space: nowrap`).
  * Keep parentheticals in tables and cards concise (`<= 16–18` CJK chars). If a parenthetical is longer, convert it to prose with `：` / `——` / `<br>` so it never widens a table past `688px`.
* **Automatic `.nowrap-pair`**: Automatically binds `①`–`⑥` + inline math and 1–4 char Chinese labels + short inline math (TeX length `<= 34`). For longer `label + formula` pairs, put a clean `<br>` right before the label or give it its own bullet line.
* **Column 1 table headers & labels**: Wrap short Column-1 keywords in `<span class="nowrap">...</span>` and break multi-line Column-1 labels manually with `<br>` on word boundaries so Chinese terms never split mid-word.
* **Left alignment everywhere**: `body`, `th`, `td`, and `.card` all enforce `text-align: left; text-justify: auto;` so CJK characters never stretch apart when an unbreakable inline formula wraps to the next line.

## 3. Multi-Column Cards & Vector Figure Snippets

### 2-Column or 3-Column Cards (`.grid-2` / `.grid-3`)
Wrap card grids in `<!--FIG_START--> ... <!--FIG_END-->` (if no `$...$` math is inside) OR omit `<!--FIG_START-->` if you want KaTeX inline math `$...$` rendered inside `.card` (note: inside raw HTML `<div>`, use `<b>...</b>` instead of `**...**`).

```html
<!--FIG_START-->
<div class="grid-2">
  <div class="card">
    <div class="card-hd">Card Title Left</div>
    <ul class="card-list">
      <li><strong>[A1]</strong> <code>English phrase</code> —— 中文释义</li>
    </ul>
  </div>
  <div class="card">
    <div class="card-hd">Card Title Right</div>
    <div class="card-tpl">Exact pre-wrapped template text...</div>
  </div>
</div>
<!--FIG_END-->
```

> **CRITICAL**: Always leave a **blank line** between a closing `</div>` (or `<!--FIG_END-->`) and a following Markdown horizontal rule `---`. Without a blank line, `marked` treats `---` as literal text!

### Side-by-Side Black-and-White SVG Figures (`.fig-row`)
```html
<!--FIG_START-->
<div class="fig-row">
  <div class="fig-card">
    <svg viewBox="0 0 320 205" xmlns="http://www.w3.org/2000/svg">
      <!-- Pure black (#000), gray (#666/#888), and white (#fff) strokes/fills -->
    </svg>
    <div class="fig-cap">图 1.1　矢量图标题</div>
  </div>
  <div class="fig-card">
    <svg viewBox="0 0 320 205" xmlns="http://www.w3.org/2000/svg">
    </svg>
    <div class="fig-cap">图 1.2　矢量图标题</div>
  </div>
</div>
<!--FIG_END-->
```

### Explicit Page Break (Prevent Orphan Headings)
Insert right before an `###` heading that would otherwise sit alone at the bottom of a page:
```html
<div style="page-break-before: always;"></div>
```

## 4. DOM Audit Thresholds (A4 `688px` Printable Width)
| Metric | Target | Meaning if Non-Zero |
| :--- | :--- | :--- |
| `katexErrors` | `0` | Invalid TeX syntax or escaped `&lt;`/`&amp;` inside math |
| `bodyScrollWidth` | `<= 688` | Content exceeds printable width; Chrome will silently shrink-to-fit the whole PDF! |
| `wideTables` | `[]` | A table cell has an overly wide `.nowrap-paren` or unbreakable formula |
| `overflowCards` | `[]` | A `.card` inside `.grid-2`/`.grid-3` has overflowing content |
| `wrappedParens` | `[]` | A `.nowrap-paren` span broke across lines |
| `literalStars` | `0` | Unparsed Markdown `**` left in output |
| `literalDash` | `0` | Missing blank line before `---` after an HTML block |
| `textCheckAmp` | `0` | Literal `amp;` leaked into rendered text |
