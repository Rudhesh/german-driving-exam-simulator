import { createServer } from 'node:http';
import { readdirSync, createReadStream } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const root = fileURLToPath(new URL('.', import.meta.url));
const assets = new Map();
function add(folder, prefix) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const name = prefix + '/' + entry.name,
      file = join(folder, entry.name);
    if (entry.isDirectory()) add(file, name);
    else if (entry.isFile()) assets.set(name, file);
  }
}
add(join(root, 'play-build'), '');
add(join(root, 'public'), '');
assets.set('/', assets.get('/index.html'));
const mime = {
  '.mp3': 'audio/mpeg',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  const file = assets.get(req.url.split('?')[0]);
  if (!file || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, {
    'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') res.end();
  else
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res);
});
server.listen(0, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  console.log('Fahrstadt  ' + url + '   (Ctrl+C to stop)');
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    spawn('explorer.exe', [url], { stdio: 'ignore' }).on('error', () =>
      console.log('Open the address above in your browser.'),
    );
  }
});
