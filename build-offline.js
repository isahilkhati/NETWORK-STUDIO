// Bundle local resources without a server or a dependency install.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const data = (file, type) => {
  const bytes = fs.readFileSync(path.join(__dirname, file));
  return `data:${type};base64,${bytes.toString('base64')}`;
};

const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => {
    const css = read(file)
      .replace('../assets/flame-arrow.svg', () => data('assets/flame-arrow.svg', 'image/svg+xml'))
      .replace('../assets/flame-hand.svg', () => data('assets/flame-hand.svg', 'image/svg+xml'))
      .replace('../assets/fonts/InterVariable.woff2', () => data('assets/fonts/InterVariable.woff2', 'font/woff2'))
      .replace('../assets/earth.svg', () => data('assets/earth.svg', 'image/svg+xml'));
    return `<style>\n${css}\n</style>`;
  })
  .replaceAll('assets/mark.svg', () => data('assets/mark.svg', 'image/svg+xml'))
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) =>
    `<script>\n${read(file).replace(/<\/script/gi, '<\\/script')}\n</script>`)
  .replaceAll('href="assets/Networking_for_Hackers_Ethical_Rizzu-v3.pdf"', 'href="https://network-studio.vercel.app/assets/Networking_for_Hackers_Ethical_Rizzu-v3.pdf"')
  .replaceAll('assets/sahil-jangra.png', () => data('assets/sahil-jangra.png', 'image/png'))
  .replace('</head>', () => `<!--\n${read('assets/fonts/LICENSE.txt')}\n${read('assets/WORLD-MAP-LICENSE.txt')}\n-->\n</head>`);

const output = process.argv[2] || path.join(__dirname, 'Networking-Studio.html');
fs.writeFileSync(output, html);
console.log(`Built ${output}`);
