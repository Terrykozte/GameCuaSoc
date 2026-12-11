import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
};

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function safeResolve(urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }
  const normalized = path.posix.normalize(decoded);
  if (normalized.includes('..')) return null;
  const fullPath = path.join(PUBLIC_DIR, normalized);
  const rel = path.relative(PUBLIC_DIR, fullPath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return fullPath;
}

export function createStaticServer({ silent = false } = {}) {
  return http.createServer((req, res) => {
    const start = Date.now();
    const method = req.method || 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;
    const resolved = safeResolve(pathname);

    if (!resolved) {
      res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    let targetFile = resolved;
    let stat = null;
    try {
      stat = fs.statSync(targetFile);
    } catch {
      stat = null;
    }

    // Emulate Vercel trailingSlash: true for directories
    if (stat && stat.isDirectory()) {
      if (!pathname.endsWith('/')) {
        const location = `${pathname}/${reqUrl.search}`;
        res.writeHead(308, { ...SECURITY_HEADERS, Location: location });
        res.end();
        if (!silent) console.log(`  308 ${pathname} -> ${location}`);
        return;
      }
      targetFile = path.join(targetFile, 'index.html');
      try {
        stat = fs.statSync(targetFile);
      } catch {
        stat = null;
      }
    }

    if (!stat || !stat.isFile()) {
      const notFoundPath = path.join(PUBLIC_DIR, '404.html');
      const hasCustom404 = fs.existsSync(notFoundPath);
      res.writeHead(404, {
        ...SECURITY_HEADERS,
        'Content-Type': hasCustom404 ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      if (method === 'HEAD') {
        res.end();
      } else if (hasCustom404) {
        fs.createReadStream(notFoundPath).pipe(res);
      } else {
        res.end('404 Not Found');
      }
      if (!silent) console.log(`  404 ${pathname} (${Date.now() - start}ms)`);
      return;
    }

    const ext = path.extname(targetFile).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const cacheControl =
      ext === '.html' || targetFile.endsWith('config.js')
        ? 'no-cache'
        : 'public, max-age=3600';

    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': cacheControl,
    });

    if (method === 'HEAD') {
      res.end();
    } else {
      fs.createReadStream(targetFile).pipe(res);
    }

    if (!silent) {
      console.log(`  200 ${pathname} (${Date.now() - start}ms)`);
    }
  });
}

// Direct CLI invocation
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const startPort = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const server = createStaticServer();

  let currentPort = startPort;
  const maxAttempts = 20;

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE' && currentPort - startPort < maxAttempts) {
      const busy = currentPort;
      currentPort += 1;
      console.log(`⚠️  Cổng ${busy} đang được sử dụng, tự động thử cổng ${currentPort}...`);
      server.listen(currentPort, host);
      return;
    }
    console.error('❌ Không thể khởi động dev server:', err.message);
    process.exit(1);
  });

  server.on('listening', () => {
    const ips = getLanIps();
    console.log('\n🚀 Game Của Sóc — Dev Server đang chạy (mô phỏng chuẩn Vercel)');
    console.log(`   ➜  Local:   http://localhost:${currentPort}/`);
    for (const ip of ips) {
      console.log(`   ➜  Network: http://${ip}:${currentPort}/  (dùng link này để quét QR trên điện thoại cùng Wi-Fi)`);
    }
    console.log('   ➜  Nhấn Ctrl+C để dừng server.\n');
  });

  server.listen(currentPort, host);

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
