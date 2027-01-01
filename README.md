<p align="center"><img src="assets/icons/icon-192.png" width="96" height="96" alt=""></p>

<h1 align="center">xitas.github.io</h1>

<p align="center">The home page of small browser tools for images, text, code and everyday tasks. Say what you want to do, and it finds the tool.</p>

<p align="center">
  <a href="https://xitas.github.io/"><strong>Open it</strong></a>
</p>

<p align="center">
  <a href="https://github.com/xitas/xitas.github.io/actions/workflows/test.yml"><img src="https://github.com/xitas/xitas.github.io/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-555555" alt="License: PolyForm Noncommercial 1.0.0"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/home-dark.png">
  <img src="media/home-light.png" alt="The home page: the headline “Developer tools that stay in your browser”, a command line with four results, and below it the cards of PixelStudio, SVGStudio and Favicon Maker, each with a small demo.">
</picture>

## See it in action

<p align="center"><img src="media/demo.gif" width="960" alt="The command line types two examples by itself while the demo of PixelStudio moves. Then someone types “gps” and “strong pasword”, goes through the results with the arrow keys, and scrolls down past the demos of the other tools."></p>

## The tools

<!-- list -->

| | |
| --- | --- |
| **Images** | [PixelStudio](https://github.com/xitas/pixelstudio), [SVGStudio](https://github.com/xitas/svgstudio), [Favicon Maker](https://github.com/xitas/favicon-maker) |
| **Text and code** | [httpcodes](https://github.com/xitas/httpcodes), [Text Diff](https://github.com/xitas/text-diff), [RegexLab](https://github.com/xitas/regexlab), [JSON Prettify](https://github.com/xitas/json-prettify), [JWT Decoder](https://github.com/xitas/jwt-decode) |
| **Everyday** | [Unit Converter](https://github.com/xitas/unit-converter), [Password Generator](https://github.com/xitas/password-generator), [Quick QR](https://github.com/xitas/quick-qr) |

<!-- /list -->

## Features

**A command line.** Type a task, a name or a word such as "gps" or "webp", also with small typing errors. If nothing fits, it says so and shows all tools. Until you use it, it types examples by itself.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/search-dark.png">
  <img src="media/search-light.png" alt="The command line with “gps” typed: two results, Remove the location from a photo and See what a photo reveals, both in the Inspect part of PixelStudio.">
</picture>

**Demos that are true.** Each card shows what its tool does: real matches, real conversions, a real token with a valid signature, and a QR code that opens Quick QR. A unit test works all of it out again.

**Calm.** One change every few seconds, never two at the same moment, and none outside the screen or in a hidden tab. **Pause motion** stops everything and is remembered. With reduced motion set on the device, everything stands still from the start.

**Works without JavaScript.** Every tool is a plain link in the page.

**Wrong addresses.** Any address that doesn't exist on xitas.github.io gets a page with the command line, and with a suggestion if it resembles a tool.

**Themes and accessibility.** System, Light and Dark, with WCAG AA contrast, keyboard use, screen reader labels and a compact list on phones.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="media/phone-dark.png">
    <img src="media/phone-light.png" width="300" alt="The page on a phone: the headline, the command line with four results, and the beginning of the images with the demo of PixelStudio.">
  </picture>
</p>

## Adding a tool

1. Add an entry to `entries` in [`assets/js/tools.js`](assets/js/tools.js). It has the folder on xitas.github.io (`id`), the name, one line that its README agrees with, the category, the icon, and the tasks with the words that people may search by. The comment at the top of the file explains every field.
2. Run `npm run page`. It writes the card into `index.html`, the address into `sitemap.xml`, and the tool into the list above.
3. Run `npm test`, and `npm run media`, as the social preview shows all tools. Once the tool is online, `npm run check-links` tells whether its address works.

The card shows the icon until the tool has a demo. To add one, describe its states in [`tools/demos.js`](tools/demos.js), check what it shows in `tests/unit/demos.test.js`, and run `npm run page` again.

## Privacy

- The page's Content-Security-Policy forbids every network connection from scripts (`connect-src 'none'`) and any outside script, style, image or frame; it can only load its own files. A browser test records every request.
- What you type is never sent or saved. The theme and **Pause motion** are kept only in your browser (keys starting `home.`).
- All tools on xitas.github.io share one storage. This page never reads, changes or clears what belongs to another one.
- There is no service worker and no web app manifest here, on purpose: from this address, a service worker could control all the tools below it. A unit test forbids both.

## Limitations

- This page itself needs a network. The tools work offline after the first visit to each.
- The command line knows the tasks in `tools.js`, in English. It does not search inside the tools.
- Addresses below a tool that exists, such as `/httpcodes/nowhere`, belong to that tool's own site. What GitHub Pages shows there was not checked.
- Not tried on real devices or with real screen readers. Automatic tests cover the engines of Chrome, Firefox and Safari with phone-sized screens, and the names and roles that screen readers use.

## Keyboard shortcuts

| Key | What it does |
| --- | --- |
| `/` | Goes to the command line |
| `↓` `↑` | Move through the results |
| `Enter` | Opens the chosen result |
| `Ctrl` + `Enter`, `⌘` + `Enter` | Opens it in a new tab |
| `Escape` | Clears the command line, or closes the menu |

## Browser support

Current versions of Chrome, Edge, Firefox and Safari, on computers and phones. The page needs CSS `:has()` and container units: Chrome and Edge 110+, Firefox 121+, Safari 16.4+. Every change is tested in Chromium and Firefox, and the main paths in WebKit, Safari's engine.

## Performance

Measured in Chromium with `npm run perf`, except the time over HTTP/2, which needs a server with a certificate:

| What | Result |
| --- | --- |
| First load, compressed | 26 KB, 12 files |
| Usable on "Slow 4G" with a 4 times slower processor | about 1.9 s from the local server, and about the same over HTTP/2, as on GitHub Pages |
| Jumping while loading (layout shift) | 0 |
| Processor while paused | 0% |
| Processor with motion | 3 to 4% of one core at the top of the page, under 1% further down |

## Development

No build step: open `index.html`, or serve the folder with `npm run serve` (http://127.0.0.1:8719/). The dev dependencies are for tests and pictures only: Playwright and axe-core. The tools need Node.js 22 or later.

```bash
npm ci
npx playwright install chromium firefox webkit
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests in Node: the tools and the pages made from them, the search, what every demo shows, the clock, the settings, the themes and their contrast, the policy, the icons, the local server, the CI workflow and this README |
| `npm run test:slow` | The real server, with every file of the repository |
| `npm run test:browser` | Page tests in Chromium and Firefox: the command line, pausing and reduced motion, demos outside the screen, phones at 390 and 320 px, without JavaScript, the page for wrong addresses, and every request |
| `npm run test:browser:chromium` | The page tests in Chromium only |
| `npm run test:browser:firefox` | The page tests in Firefox only |
| `npm run test:browser:webkit` | The main paths in WebKit, Safari's engine |
| `npm run test:a11y` | Accessibility rules with axe in both themes, on a computer and a phone, in every state of the demos; the keyboard and 200% zoom |
| `npm run page` | Writes the tools from `tools.js` into the pages and the sitemap |
| `npm run check-links` | Opens the address of every tool once, on the real site. By hand only, never in CI |
| `npm run serve` | The local server, with `404.html` for wrong addresses like GitHub Pages |
| `npm run perf` | Measures the first load, the time until the page is usable, jumping, and the processor time |
| `npm run screenshots` | Screenshots in both themes, into `screenshots/` (not committed) |
| `npm run media` | Makes the pictures of this README, the demo and the social preview, in `media/` |
| `npm run icons` | Draws every icon from `assets/icons/icon.svg` |

**Time limits.** `npm test` stays under 15 seconds, each browser's suite on Windows under 2 minutes, and each CI job under 5 minutes. To run suites side by side, give each its own port in the environment variable `PORT`.

Changes are listed in [CHANGELOG.md](CHANGELOG.md).

### Docker (Linux browsers)

CI runs the browser tests in the official Playwright image. To run them the same way locally, use the image tag that matches the installed `@playwright/test` version. The second `-v` keeps the container's `node_modules` separate from yours.

```bash
docker run --rm --ipc=host -v "$PWD:/work" -v /work/node_modules -w /work \
  mcr.microsoft.com/playwright:v1.66.1-noble \
  bash -c "npm ci && npx playwright test"
```

### Continuous integration

[`.github/workflows/test.yml`](.github/workflows/test.yml) runs on every pull request and on master: the unit and slow tests in one job, and the browser tests in one job each for Chromium, Firefox and WebKit. The Chromium job runs the accessibility tests too. No job downloads a browser or opens the real site.

## Project structure

```
.
├── index.html               # The page. The tools in it come from tools.js
├── 404.html                 # For every wrong address on xitas.github.io
├── robots.txt, sitemap.xml  # For search engines
├── playwright.config.js     # The browser test projects
├── CHANGELOG.md
├── assets/
│   ├── css/tokens.css       # Every color, light and dark (shared with the other tools)
│   ├── css/style.css        # Styles, with the states of the demos
│   ├── icons/               # Icons, made by tools/make-icons.js
│   └── js/
│       ├── tools.js         # Everything about the tools (global: Tools)
│       ├── search.js        # Finds tasks, and the tool for a wrong address (global: Search)
│       ├── settings.js      # Saving and loading settings (global: Settings)
│       ├── theme.js         # The System, Light and Dark choice (global: Theme)
│       ├── motion.js        # Whether things move (global: Motion)
│       ├── clock.js         # The one clock for everything that moves (global: Clock)
│       ├── command.js       # Page UI: the command line and its examples (global: Command)
│       ├── demos.js         # Page UI: the steps of the demos (global: Demos)
│       ├── not-found.js     # Page UI: the suggestion for a wrong address (global: NotFound)
│       └── app.js           # Page UI: connects everything (global: App)
├── media/                   # README pictures and the social preview
├── tests/
│   ├── unit/                # Node tests (npm test)
│   ├── slow/                # The real server (npm run test:slow)
│   └── browser/             # Playwright tests (npm run test:browser, test:browser:webkit, test:a11y)
├── tools/
│   ├── update-page.js       # Writes the tools into the pages and the sitemap
│   ├── demos.js             # The demos: what they show, and their markup
│   ├── check-links.js       # Opens every tool once, on the real site
│   ├── serve.js             # Local server that behaves like GitHub Pages
│   ├── make-icons.js        # Makes the icons from assets/icons/icon.svg
│   ├── make-readme-media.js # Makes everything in media/ (with png.js and gif.js)
│   ├── png.js               # Reads screenshots
│   ├── gif.js               # Writes the demo
│   ├── perf.js              # Measures loading and the processor time
│   └── screenshots.js       # Screenshots of the main screens, for checking changes
├── .github/workflows/
│   └── test.yml             # CI
├── LICENSE
└── README.md
```

The scripts are plain (not modules) and load in order, so the page also works when opened from a file. Each defines a single global.

## Credits

This is other people's work, under its own license. It is used in the tests and for the pictures only and never reaches the page.

| What | Used for | License |
| --- | --- | --- |
| [Playwright](https://github.com/microsoft/playwright) 1.66.1, by Microsoft | The browser tests and the pictures | Apache-2.0 |
| [axe-core](https://github.com/dequelabs/axe-core) 4.14.1, by Deque | The accessibility tests | MPL-2.0 |

The wand in the icon of Favicon Maker is from [Lucide](https://lucide.dev) (ISC).

## Contributing

Bug reports and ideas are welcome as issues. Pull requests aren't accepted at the moment.

## License

Free for personal and other non-commercial use. Commercial use needs permission: open a GitHub issue to ask. The full terms are in [LICENSE](LICENSE) (PolyForm Noncommercial License 1.0.0).
