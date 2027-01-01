'use strict';

// On the page for wrong addresses: names the tool that the address resembles.
const NotFound = (() => {
  const found = Search.suggest(window.location.pathname);
  if (found) {
    const link = document.createElement('a');
    link.href = found.address;
    link.textContent = found.text === found.tool.name ? found.text : found.label;
    document.getElementById('suggestion').replaceChildren('Did you mean ', link, '?');
  }
  return { found };
})();
