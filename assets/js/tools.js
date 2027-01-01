'use strict';

// Everything this page knows about the tools. To add one, add an entry here and
// run "npm run page", which writes the links into the pages and the sitemap.
//
//   id        the folder on xitas.github.io
//   name      as the tool calls itself
//   line      what it does, in one line. Its README must agree
//   category  one of `categories`
//   icon      its own icon: the size of its grid, and the shapes on the tile
//   tasks     what people want to do: { text, words } with words to search by.
//             `part` and `at` are for a task in one part of the tool
//   links     optional buttons on the card: { text, at }
//   card      optional: 'tall' or 'wide' for more room
const Tools = (() => {
  const HOME = 'https://xitas.github.io/';
  const categories = ['Images', 'Text and code', 'Everyday'];

  const entries = [
    {
      id: 'pixelstudio',
      name: 'PixelStudio',
      line: 'Four image tools in one.',
      category: 'Images',
      card: 'tall',
      icon: { grid: 32, shapes: '<path class="line" stroke-width="2.6" d="M5 7h22v18H5zM5 24l8-9 10 10M21 13h.1"/>' },
      // Without an address of its own, each would open the tool used last.
      links: [
        { text: 'Convert', at: '#convert' },
        { text: 'Compress', at: '#compress' },
        { text: 'Resize & Crop', at: '#resize' },
        { text: 'Inspect', at: '#inspect' },
      ],
      tasks: [
        { text: 'Make a photo smaller', part: 'Compress', at: '#compress', words: 'compress reduce shrink size mb kb image images picture pictures jpeg jpg optimize' },
        { text: 'Change the format of an image', part: 'Convert', at: '#convert', words: 'convert webp png jpeg jpg avif heic tiff bmp ico gif photo picture pictures images' },
        { text: 'Cut or resize a picture', part: 'Resize & Crop', at: '#resize', words: 'crop trim rotate turn flip straighten square pixels scale image images photo photos' },
        { text: 'Remove the location from a photo', part: 'Inspect', at: '#inspect', words: 'gps exif metadata pixelpeek privacy delete strip clean image picture' },
        { text: 'See what a photo reveals', part: 'Inspect', at: '#inspect', words: 'gps exif metadata pixelpeek privacy camera date xmp iptc location image picture inspect' },
      ],
    },
    {
      id: 'svgstudio',
      name: 'SVGStudio',
      line: 'Draw shapes, and edit SVG files.',
      category: 'Images',
      icon: { grid: 32, shapes: '<path class="line" stroke-width="2.6" d="M10 19C10 11.5 22 20.5 22 13M7 19h6v6H7zM19 7h6v6h-6z"/>' },
      tasks: [
        { text: 'Draw or edit an SVG', words: 'vector shapes path paths bezier curve drawing illustrator inkscape figma editor logo star polygon' },
        { text: 'Turn an SVG into a PNG', words: 'export convert vector image' },
      ],
    },
    {
      id: 'favicon-maker',
      name: 'Favicon Maker',
      line: 'Every icon a website needs.',
      category: 'Images',
      icon: {
        grid: 32,
        shapes: '<path class="line" stroke-width="2.25" transform="translate(5.44 5.44) scale(.88)" d="M21.64 3.64l-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72M14 7l3 3M5 6v4M19 14v4M10 2v2M7 8H3M21 16h-4M11 3H9"/>',
      },
      tasks: [{ text: 'Make icons for a website', words: 'favicon favicons icon ico logo emoji apple touch android manifest tab site' }],
    },
    {
      id: 'httpcodes',
      name: 'httpcodes',
      line: 'What each status code means, and which one to return.',
      category: 'Text and code',
      card: 'wide',
      icon: { grid: 32, shapes: '<path class="line" stroke-width="3" d="M7 11h18M21 7l4 4-4 4M25 21H7M11 17l-4 4 4 4"/>' },
      links: [
        { text: 'Which code should I return?', at: '#choose' },
        { text: '401 or 403?', at: '#compare/401-403' },
      ],
      tasks: [
        { text: 'Find out what an HTTP code means', words: 'status error response 200 301 302 400 401 403 404 409 418 422 429 500 502 503 504 meaning rest api' },
        { text: 'Choose the right HTTP code', part: 'Questions', at: '#choose', words: 'status return which rest api response' },
        { text: 'Compare two HTTP codes', part: 'Compare', at: '#compare', words: 'status 401 403 difference' },
      ],
    },
    {
      id: 'text-diff',
      name: 'Text Diff',
      line: 'See what changed between two texts or documents.',
      category: 'Text and code',
      icon: { grid: 32, shapes: '<path class="line" stroke-width="3" d="M8 10h9M8 16h16M8 22h6M21 10h3M18 22h6"/>' },
      tasks: [
        { text: 'Compare two texts or documents', words: 'diff difference differences changes changed file files code' },
        { text: 'Compare two Word or PDF files', words: 'diff difference differences changes docx odt document contract redline' },
      ],
    },
    {
      id: 'regexlab',
      name: 'RegexLab',
      line: 'Write and test regular expressions.',
      category: 'Text and code',
      icon: { grid: 32, shapes: '<path class="line" stroke-width="2.6" d="M9 23V9h5.5a4 4 0 0 1 0 8H9M14.5 17l4.5 6M24.5 22.5v.01"/>' },
      tasks: [{ text: 'Test a regular expression', words: 'regex regexp pattern match matches replace split explain javascript python' }],
    },
    {
      id: 'json-prettify',
      name: 'JSON Prettify',
      line: 'Format, check and compare JSON.',
      category: 'Text and code',
      icon: {
        grid: 32,
        shapes: '<path class="line" stroke-width="3" d="M13 9h-.5A2.5 2.5 0 0 0 10 11.5v2A2.5 2.5 0 0 1 7.5 16 2.5 2.5 0 0 1 10 18.5v2a2.5 2.5 0 0 0 2.5 2.5h.5M19 9h.5a2.5 2.5 0 0 1 2.5 2.5v2a2.5 2.5 0 0 0 2.5 2.5 2.5 2.5 0 0 0-2.5 2.5v2a2.5 2.5 0 0 1-2.5 2.5H19"/><circle cx="16" cy="16" r="2.1"/>',
      },
      tasks: [
        { text: 'Format or check JSON', words: 'pretty print beautify beautifier minify validate validator lint schema tree indent fix repair broken' },
        { text: 'Compare two JSON files', words: 'diff difference patch' },
        { text: 'Turn JSON into YAML, CSV or TypeScript', words: 'convert export types excel' },
      ],
    },
    {
      id: 'jwt-decode',
      name: 'JWT Decoder',
      line: 'Read what is in a token, and check its signature.',
      category: 'Text and code',
      icon: { grid: 16, shapes: '<path transform="translate(1 3)" d="M0 0h2v10h-2z M3 8h2v2h-2z M6 0h2v10h-2z M9 8h2v2h-2z M12 0h2v10h-2z"/>' },
      tasks: [
        { text: 'Read a login token (JWT)', words: 'decode verify signature claims bearer oauth openid expired jws' },
        { text: 'Make a test token (JWT)', words: 'encode sign create generate secret' },
      ],
    },
    {
      id: 'unit-converter',
      name: 'Unit Converter',
      line: 'Exact conversions, from length to fuel.',
      category: 'Everyday',
      icon: { grid: 16, shapes: '<path transform="translate(2 2)" d="M0 1h1v10h-1z M11 1h1v10h-1z M5 5h2v2h-2z M2 6l3-3v6z M10 6l-3-3v6z"/>' },
      tasks: [
        {
          text: 'Convert units',
          words: 'unit km miles mile meters metres feet foot inch inches cm kg pounds lbs ounces celsius fahrenheit temperature length weight mass volume gallons liters litres cups speed mph kmh pressure psi bar energy kwh fuel mpg area acres measure',
        },
      ],
    },
    {
      id: 'password-generator',
      name: 'Password Generator',
      line: 'Strong passwords, passphrases and PINs.',
      category: 'Everyday',
      icon: { grid: 16, shapes: '<circle class="ring" cx="5" cy="8" r="2" stroke-width="2"/><path d="M7 7h7v2h-7zM12 9h2v2h-2zM9 9h2v1h-2z"/>' },
      tasks: [
        { text: 'Make a strong password', words: 'generate random secure passwords create new' },
        { text: 'Make a passphrase or a PIN', words: 'generate random words password number code' },
        { text: 'Check how strong a password is', words: 'strength test crack secure safe' },
      ],
    },
    {
      id: 'quick-qr',
      name: 'Quick QR',
      line: 'QR codes for links, Wi-Fi and contacts.',
      category: 'Everyday',
      icon: {
        grid: 16,
        shapes: '<path fill-rule="evenodd" transform="translate(2 2)" d="M0 0h5v5h-5z M1 1v3h3v-3z M2 2h1v1h-1z M7 0h5v5h-5z M8 1v3h3v-3z M9 2h1v1h-1z M0 7h5v5h-5z M1 8v3h3v-3z M2 9h1v1h-1z M7 7h2v2h-2z M10 7h2v1h-2z M7 10h1v2h-1z M10 10h2v2h-2z"/>',
      },
      tasks: [
        { text: 'Make a QR code', words: 'qrcode generate create link url contact vcard barcode print' },
        { text: 'Share Wi-Fi with a QR code', words: 'qrcode wifi wlan network guest password' },
        { text: 'Read a QR code', words: 'qrcode scan scanner camera decode' },
      ],
    },
  ];

  const list = entries.map((tool) => ({ links: [], card: '', ...tool, address: `${HOME}${tool.id}/` }));
  const inCategory = (category) => list.filter((tool) => tool.category === category);

  // Every task of every tool, as the command line shows it.
  const tasks = list.flatMap((tool) =>
    tool.tasks.map(({ text, words, part, at = '' }) => ({ text, words, label: part ? `${tool.name} · ${part}` : tool.name, address: tool.address + at, tool })),
  );

  // One row for each tool, for when nothing was found.
  const all = list.map((tool) => ({ text: tool.name, label: tool.category, address: tool.address, tool }));

  return { HOME, categories, list, inCategory, tasks, all };
})();
