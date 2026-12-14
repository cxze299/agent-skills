const fs = require('fs');
const path = require('path');
const katex = require('katex');
const { marked } = require('marked');

const inputMd = process.argv[2];
const outputHtml = process.argv[3];
const docTitle = process.argv[4] || '冲刺手册';

if (!inputMd || !outputHtml) {
  console.error('Usage: node md_to_latex_html.js <input.md> <output.html> [title]');
  process.exit(1);
}

const rawMd = fs.readFileSync(inputMd, 'utf8');

// 1. Protect code blocks and SVG figure blocks so $ or HTML inside won't be mangled
const codeBlocks = [];
let text = rawMd.replace(/```[\s\S]*?```/g, (match) => {
  const token = `@@CODE_BLOCK_${codeBlocks.length}@@`;
  codeBlocks.push(match);
  return token;
});

const figBlocks = [];
text = text.replace(/<!--FIG_START-->([\s\S]*?)<!--FIG_END-->/g, (match, inner) => {
  const token = `@@FIG_BLOCK_${figBlocks.length}@@`;
  figBlocks.push(inner.trim());
  return `\n\n${token}\n\n`;
});

// 2. Render display math $$...$$
let katexErrors = 0;
const displayMath = [];
text = text.replace(/\$\$([\s\S]*?)\$\$/g, (match, tex) => {
  const token = `@@DISPLAY_MATH_${displayMath.length}@@`;
  try {
    const html = katex.renderToString(tex.trim(), {
      displayMode: true,
      throwOnError: false,
      strict: false
    });
    if (html.includes('katex-error')) katexErrors++;
    displayMath.push(`<div class="math-display">${html}</div>`);
  } catch (e) {
    katexErrors++;
    displayMath.push(`<div class="math-display"><span class="katex-error">${tex}</span></div>`);
  }
  return `\n\n${token}\n\n`;
});

// 3. Render inline math $...$ with \displaystyle so fractions, integrals, sums are large and readable
const inlineMath = [];
const inlineMathLen = [];
text = text.replace(/\$([^\$\n]+?)\$/g, (match, tex) => {
  const token = `@@INLINE_MATH_${inlineMath.length}@@`;
  const trimmed = tex.trim();
  inlineMathLen.push(trimmed.length);
  const renderedTex = trimmed.startsWith('\\displaystyle') ? trimmed : `\\displaystyle ${trimmed}`;
  try {
    const html = katex.renderToString(renderedTex, {
      displayMode: false,
      throwOnError: false,
      strict: false
    });
    if (html.includes('katex-error')) katexErrors++;
    inlineMath.push(`<span class="math-inline">${html}</span>`);
  } catch (e) {
    katexErrors++;
    inlineMath.push(`<span class="math-inline"><span class="katex-error">${tex}</span></span>`);
  }
  return token;
});

// 4. Restore code blocks before marked parses Markdown
text = text.replace(/@@CODE_BLOCK_(\d+)@@/g, (m, i) => codeBlocks[parseInt(i, 10)]);

marked.setOptions({
  gfm: true,
  breaks: false
});

let bodyHtml = marked.parse(text);

// 4.5 Wrap parentheticals (... / （...）) so brackets and their contents stay on one line
const preBlocks = [];
bodyHtml = bodyHtml.replace(/<pre>[\s\S]*?<\/pre>/g, (m) => {
  const token = `@@PRE_BLOCK_${preBlocks.length}@@`;
  preBlocks.push(m);
  return token;
});

bodyHtml = bodyHtml.replace(/（[^（）\n]*?）/g, (m) => {
  if (/<br\s*\/?>/i.test(m)) return m;
  return `<span class="nowrap-paren">${m}</span>`;
});

bodyHtml = bodyHtml.replace(/(<[^>]+>)|(\([^()\n<>]*?\))/g, (m, tag, paren) => {
  if (tag) return tag;
  return `<span class="nowrap-paren">${paren}</span>`;
});

bodyHtml = bodyHtml.replace(/@@PRE_BLOCK_(\d+)@@/g, (m, i) => preBlocks[parseInt(i, 10)]);

// 4.6 Keep short Chinese labels / step markers on the same line as immediately following inline math
bodyHtml = bodyHtml.replace(/(<[^>]+>)|([①②③④⑤⑥]\s*@@INLINE_MATH_(\d+)@@)/g, (m, tag, pair) => {
  if (tag) return tag;
  return `<span class="nowrap-pair">${pair}</span>`;
});

bodyHtml = bodyHtml.replace(/(<[^>]+>)|([尾首升]\s*@@INLINE_MATH_(\d+)@@\s*[型级])/g, (m, tag, pair) => {
  if (tag) return tag;
  return `<span class="nowrap-pair">${pair}</span>`;
});

bodyHtml = bodyHtml.replace(/(<[^>]+>)|((?:[\u4e00-\u9fff]{1,4}[：:]?\s*)(@@INLINE_MATH_(\d+)@@))/g, (m, tag, full, tok, idx) => {
  if (tag) return tag;
  const len = inlineMathLen[parseInt(idx, 10)] || 999;
  if (len <= 34) {
    return `<span class="nowrap-pair">${full}</span>`;
  }
  return full;
});

// 5. Restore math and figure placeholders
bodyHtml = bodyHtml.replace(/@@DISPLAY_MATH_(\d+)@@/g, (m, i) => displayMath[parseInt(i, 10)]);
bodyHtml = bodyHtml.replace(/@@INLINE_MATH_(\d+)@@/g, (m, i) => inlineMath[parseInt(i, 10)]);
bodyHtml = bodyHtml.replace(/(?:<p>\s*)?@@FIG_BLOCK_(\d+)@@(?:\s*<\/p>)?/g, (m, i) => figBlocks[parseInt(i, 10)]);

// Read local KaTeX CSS and rewrite relative font URLs to absolute file:/// URLs
const katexCssPath = require.resolve('katex/dist/katex.min.css');
const katexDistDir = path.dirname(katexCssPath);
let katexCss = fs.readFileSync(katexCssPath, 'utf8');
const fontsBaseUri = 'file:///' + path.join(katexDistDir, 'fonts').replace(/\\/g, '/') + '/';
katexCss = katexCss.replace(/url\(fonts\//g, `url(${fontsBaseUri}`);

const fullHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>${docTitle}</title>
<style>
${katexCss}

* {
  box-sizing: border-box;
}

@page {
  size: A4 portrait;
  margin: 16mm 14mm 16mm 14mm;
}

body {
  font-family: Georgia, "Times New Roman", SimSun, "Songti SC", serif;
  font-size: 10pt;
  line-height: 1.72;
  color: #000000;
  background: #ffffff;
  margin: 0;
  padding: 0;
  text-align: left;
  text-justify: auto;
}

h1 {
  font-family: "Microsoft YaHei", SimHei, "Heiti SC", sans-serif;
  font-weight: bold;
  font-size: 20.5pt;
  line-height: 1.3;
  color: #000000;
  margin: 0 0 12pt 0;
  padding-bottom: 6pt;
  border-bottom: 1.8pt solid #000000;
  text-align: left;
  break-after: avoid;
}

h2 {
  font-family: "Microsoft YaHei", SimHei, "Heiti SC", sans-serif;
  font-weight: bold;
  font-size: 11.6pt;
  line-height: 1.35;
  color: #000000;
  margin: 14pt 0 6pt 0;
  padding-bottom: 2.5pt;
  border-bottom: 0.8pt solid #000000;
  text-align: left;
  break-after: avoid;
}

h3 {
  font-family: "Microsoft YaHei", SimHei, "Heiti SC", sans-serif;
  font-weight: bold;
  font-size: 10pt;
  line-height: 1.35;
  color: #000000;
  margin: 10pt 0 4pt 0;
  text-align: left;
  break-after: avoid;
}

h4 {
  font-family: "Microsoft YaHei", SimHei, "Heiti SC", sans-serif;
  font-weight: bold;
  font-size: 9.45pt;
  color: #000000;
  margin: 7pt 0 3pt 0;
  text-align: left;
  break-after: avoid;
}

p {
  margin: 0 0 5pt 0;
}

ul, ol {
  margin: 3pt 0 6pt 0;
  padding-left: 16pt;
}

li {
  margin-bottom: 2.5pt;
}

strong, b {
  font-weight: bold;
  color: #000000;
}

blockquote {
  margin: 5pt 0 7pt 0;
  padding: 4pt 8pt;
  border-left: 1.8pt solid #000000;
  background: #ffffff;
  color: #000000;
  font-size: 9pt;
}

blockquote p:last-child {
  margin-bottom: 0;
}

hr {
  border: none;
  border-top: 0.5pt solid #888888;
  margin: 8pt 0;
}

/* LaTeX booktabs 三线表样式（纯黑白无竖线） */
table {
  width: 100%;
  border-collapse: collapse;
  margin: 8pt 0 12pt 0;
  border-top: 1.5pt solid #000000;
  border-bottom: 1.5pt solid #000000;
  font-size: 9.5pt;
  line-height: 1.70;
  text-align: left;
}

thead {
  display: table-header-group;
}

thead tr {
  border-bottom: 1pt solid #000000;
}

th {
  font-family: "Microsoft YaHei", SimHei, sans-serif;
  font-weight: bold;
  font-size: 9.4pt;
  color: #000000;
  background: #ffffff;
  padding: 6.5pt 7.5pt;
  vertical-align: top;
  text-align: left;
  text-justify: auto;
  border: none;
}

td {
  padding: 6.5pt 7.5pt;
  vertical-align: top;
  text-align: left;
  text-justify: auto;
  color: #000000;
  border: none;
}

tbody tr {
  border-bottom: 0.4pt solid #cccccc;
  break-inside: avoid;
}

tbody tr:last-child {
  border-bottom: none;
}

/* 行内英文/代码标识与英语模板框 */
code {
  font-family: Georgia, "Times New Roman", SimSun, serif;
  font-size: 9.1pt;
  background: transparent;
  color: #000000;
  padding: 0;
}

pre {
  font-family: Georgia, "Times New Roman", SimSun, serif;
  font-size: 9.1pt;
  line-height: 1.52;
  background: #ffffff;
  color: #000000;
  border: 0.6pt solid #222222;
  padding: 7pt 9pt;
  margin: 4pt 0 8pt 0;
  white-space: pre-wrap;
  word-wrap: break-word;
  text-align: left;
  break-inside: avoid;
}

pre code {
  font-family: inherit;
  font-size: inherit;
  padding: 0;
}

.math-inline {
  display: inline-block;
  vertical-align: middle;
  margin: 2pt 1.5pt;
  white-space: nowrap;
}

.math-inline .katex {
  font-size: 1.06em;
}

.math-display {
  margin: 9pt 0;
  padding: 3pt 0;
  text-align: center;
  break-inside: avoid;
  white-space: nowrap;
}

.nowrap-paren,
.nowrap-pair {
  white-space: nowrap;
}

.math-display .katex {
  font-size: 1.10em;
}

.katex-error {
  color: #cc0000 !important;
  font-weight: bold;
}

/* 黑白学术双栏矢量图块样式 */
.fig-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10pt;
  margin: 8pt 0 12pt 0;
  break-inside: avoid;
}

.fig-card {
  border: 0.6pt solid #000000;
  padding: 6pt 6pt 5pt 6pt;
  background: #ffffff;
  text-align: center;
}

.fig-card svg {
  width: 100%;
  height: auto;
  display: block;
  margin: 0 auto;
}

.fig-cap {
  font-family: SimSun, "Songti SC", serif;
  font-size: 8.8pt;
  font-weight: bold;
  color: #000000;
  margin-top: 4pt;
  text-align: center;
  line-height: 1.35;
}

/* 多栏学术黑白卡片网格样式（双栏 / 三栏） */
.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7pt;
  margin: 5pt 0 9pt 0;
}

.grid-3 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 6.5pt;
  margin: 5pt 0 9pt 0;
}

.card {
  border: 0.6pt solid #222222;
  padding: 5pt 6.5pt;
  background: #ffffff;
  text-align: left;
  text-justify: auto;
  font-size: 8.6pt;
  line-height: 1.50;
  break-inside: avoid;
}

.card-hd {
  font-family: "Microsoft YaHei", SimHei, sans-serif;
  font-weight: bold;
  font-size: 9pt;
  color: #000000;
  border-bottom: 0.6pt solid #000000;
  padding-bottom: 2pt;
  margin-bottom: 4pt;
  text-align: left;
}

.card-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.card-list li {
  margin-bottom: 1.8pt;
  text-align: left;
}

.card-tpl {
  font-family: Georgia, "Times New Roman", SimSun, serif;
  font-size: 8.3pt;
  line-height: 1.45;
  white-space: pre-wrap;
  word-wrap: break-word;
  text-align: left;
  margin: 0;
}

.nowrap {
  white-space: nowrap;
}
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`;

fs.writeFileSync(outputHtml, fullHtml, 'utf8');
console.log(`Generated ${outputHtml} (KaTeX errors: ${katexErrors})`);
if (katexErrors > 0) {
  process.exitCode = 2;
}
