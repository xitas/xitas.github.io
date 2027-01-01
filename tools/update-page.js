'use strict';

// Writes what assets/js/tools.js says into index.html, 404.html, sitemap.xml and the README,
// between the marks that are there for it. Nothing else in the pages changes, and
// the pages are complete as they are in the repository.
// Usage: npm run page
const fs = require('node:fs');
const path = require('node:path');
const { DEMOS, escape } = require('./demos.js');

const ROOT = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8').replaceAll('\r\n', '\n');

function load() {
  const source = ['tools.js', 'search.js'].map((name) => read(`assets/js/${name}`)).join('\n');
  return new Function(`${source}\nreturn { Tools, Search };`)();
}

const EXAMPLE = 'make a photo smaller'; // The first one in command.js.
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
const attribute = (text) => escape(text).replaceAll('"', '&quot;');

const icon = ({ grid, shapes }) =>
  `<svg class="tool-icon" viewBox="0 0 ${grid} ${grid}" aria-hidden="true" focusable="false"><rect class="tile" width="${grid}" height="${grid}" rx="${grid / 4}"/>${shapes}</svg>`;

function card(tool) {
  const demo = DEMOS[tool.id];
  const lit = (i) => (demo?.lit ? `<span class="lit" data-on="${demo.lit[i].join(' ')}" aria-hidden="true">${escape(tool.links[i].text)}</span>` : '');
  const links = tool.links.map(({ text, at }, i) => `<a class="chip" href="${attribute(tool.address + at)}">${escape(text)}${lit(i)}</a>`);
  return `<article class="card${tool.card ? ` ${tool.card}` : ''}"${demo ? ` data-step="${demo.still}" data-hold="${demo.hold.join(' ')}"` : ''}>
<div class="demo" aria-hidden="true">${demo ? demo.html() : `<div class="middle">${icon(tool.icon)}</div>`}</div>
<div class="foot">${icon(tool.icon)}<div class="about"><h3><a class="go" href="${attribute(tool.address)}">${escape(tool.name)}</a></h3><p>${escape(tool.line)}</p></div><span class="arrow" aria-hidden="true">→</span></div>${links.length ? `\n<div class="chips">${links.join('')}</div>` : ''}
</article>`;
}

function build() {
  const { Tools, Search } = load();
  const count = NUMBERS[Tools.list.length] ?? String(Tools.list.length);
  const sections = Tools.categories.map((category, i) => {
    const tools = Tools.inCategory(category);
    return `<section aria-labelledby="category-${i}">
<h2 id="category-${i}">${escape(category)} <span class="count">${tools.length}</span></h2>
<div class="grid">
${tools.map(card).join('\n')}
</div>
</section>`;
  });
  const results = Search.find(EXAMPLE).slice(0, 4).map(({ text, label, address }, i) => `<a class="result${i ? '' : ' first'}" href="${attribute(address)}"><span>${escape(text)}</span><span class="result-tool">${escape(label)}</span></a>`);
  const fill = (html) => html.replace(/(<!-- (\w+) -->)[^]*?(<!-- \/\2 -->)/g, (_, start, name, end) => start + parts[name] + end);
  const list = Tools.categories.map((category) => `| **${category}** | ${Tools.inCategory(category).map(({ name, id }) => `[${name}](https://github.com/xitas/${id})`).join(', ')} |`);
  const parts = { count, example: EXAMPLE, tools: `\n${sections.join('\n')}\n`, results: `\n${results.join('\n')}\n`, list: `\n\n| | |\n| --- | --- |\n${list.join('\n')}\n\n` };
  const addresses = [Tools.HOME, ...Tools.list.map((tool) => tool.address)];
  return {
    'index.html': fill(read('index.html')),
    '404.html': fill(read('404.html')),
    'README.md': fill(read('README.md')),
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${addresses.map((address) => `  <url><loc>${address}</loc></url>`).join('\n')}
</urlset>
`,
  };
}

module.exports = { build, EXAMPLE };

if (require.main === module) {
  for (const [name, content] of Object.entries(build())) {
    fs.writeFileSync(path.join(ROOT, name), content);
    console.log(name);
  }
}
