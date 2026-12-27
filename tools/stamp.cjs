// Run before every push: node tools/stamp.cjs
// Puts one version number on the page's own files, so a browser never mixes a new page with old saved scripts or styles.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..');
const js = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js')).sort().map((f) => 'js/' + f);
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/(\.(?:js|css|webp))\?v=\w+/g, '$1');
const text = Object.fromEntries(['index.html', 'css/style.css', ...js].map((f) => [f, read(f)]));
const hash = crypto.createHash('sha256'); for (const f in text) hash.update(text[f]); hash.update(fs.readFileSync(path.join(root, 'assets/prem.webp')));
const v = '?v=' + hash.digest('hex').slice(0, 8);
text['index.html'] = text['index.html'].replace(/((?:src|href)="(?:css\/style\.css|js\/main\.js|assets\/prem\.webp))"/g, `$1${v}"`);
for (const f of js) text[f] = text[f].replace(/((?:from |import\()'\.\/[\w-]+\.js)'/g, `$1${v}'`);
for (const f in text) fs.writeFileSync(path.join(root, f), text[f]);
console.log(v);
