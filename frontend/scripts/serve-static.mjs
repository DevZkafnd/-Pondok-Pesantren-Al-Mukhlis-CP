import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const adjacentDist = path.join(scriptDirectory, 'dist');
const root = existsSync(adjacentDist) ? adjacentDist : path.resolve(scriptDirectory, '..', 'dist');
const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.woff2', 'font/woff2'],
]);

function isWithinRoot(filePath) {
  return filePath === root || filePath.startsWith(`${root}${path.sep}`);
}

async function findFile(pathname) {
  const decodedPath = decodeURIComponent(pathname);
  const requestedPath = path.resolve(root, `.${decodedPath}`);
  if (!isWithinRoot(requestedPath)) return null;

  const candidates = [
    requestedPath,
    path.join(requestedPath, 'index.html'),
    `${requestedPath}.html`,
  ];
  for (const candidate of candidates) {
    try {
      const details = await stat(candidate);
      if (details.isFile()) return candidate;
      if (details.isDirectory()) {
        const indexPath = path.join(candidate, 'index.html');
        if ((await stat(indexPath)).isFile()) return indexPath;
      }
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    }
  }
  return null;
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let pathname;
  try {
    pathname = new URL(request.url, 'http://localhost').pathname;
  } catch {
    response.writeHead(400).end();
    return;
  }

  try {
    const filePath = await findFile(pathname);
    const fallbackPath = filePath || path.join(root, '404.html');
    const details = await stat(fallbackPath);
    response.writeHead(filePath ? 200 : 404, {
      'Cache-Control': pathname.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Length': details.size,
      'Content-Type': contentTypes.get(path.extname(fallbackPath).toLowerCase()) || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    createReadStream(fallbackPath).pipe(response);
  } catch (error) {
    console.error(`[static] ${pathname} gagal disajikan: ${error instanceof Error ? error.message : String(error)}`);
    if (!response.headersSent) response.writeHead(500).end('Internal Server Error');
  }
});

server.listen(Number(process.env.PORT || 4321), process.env.HOST || '0.0.0.0');
