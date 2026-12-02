import console from 'node:console';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const host = '127.0.0.1';
const port = Number(process.env.FITNESSCONNECT_PORT ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('FITNESSCONNECT_PORT must be an integer from 1 to 65535.');
}
const home = `http://${host}:${port}/login`;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

await stat(resolve(root, 'index.html'));

const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const pathname = decodeURIComponent(new URL(request.url ?? '/', home).pathname);
    const target = resolve(root, '.' + pathname);
    const fromRoot = relative(root, target);
    if (fromRoot === '..' || fromRoot.startsWith('..' + sep) || isAbsolute(fromRoot)) {
      response.writeHead(404).end();
      return;
    }
    const extension = extname(target);
    const file = extension ? target : resolve(root, 'index.html');
    if (
      pathname === '/api' ||
      pathname.startsWith('/api/') ||
      (!extension && !request.headers.accept?.includes('text/html'))
    ) {
      response.writeHead(404).end();
      return;
    }
    const content = await readFile(file);
    response
      .writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      })
      .end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    const status =
      error instanceof URIError
        ? 400
        : error.code === 'ENOENT' || error.code === 'EISDIR'
          ? 404
          : 500;
    response.writeHead(status).end();
  }
});

server.on('error', (error) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Close the previous FitnessConnect window and try again.`
      : error.message,
  );
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`FitnessConnect: ${home}`);
  if (process.argv.includes('--open') && process.platform === 'win32') {
    const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', home], {
      stdio: 'ignore',
      windowsHide: true,
    });
    browser.on('error', () => console.log(`Open this address in your browser: ${home}`));
    browser.unref();
  }
});
