import { createStaticServer } from './dev-server.mjs';

const ROUTES_OK = [
  { path: '/', contentType: 'text/html', mustContain: 'Game Của Sóc' },
  { path: '/masoi/', contentType: 'text/html', mustContain: 'Ma Sói' },
  { path: '/kich-ban-sat/', contentType: 'text/html', mustContain: 'Kịch Bản Sát' },
  { path: '/kich-ban-sat/style.css', contentType: 'text/css', mustContain: '.hub-bar' },
  { path: '/kich-ban-sat/config.js', contentType: 'application/javascript', mustContain: 'FIREBASE_CONFIG' },
  { path: '/kich-ban-sat/app.js', contentType: 'application/javascript', mustContain: 'FIREBASE' },
  { path: '/kich-ban-sat/scripts.enc.json', contentType: 'application/json', mustContain: '{' },
  { path: '/dem-dau-to/', contentType: 'text/html', mustContain: 'Đêm Đấu Tố' },
  { path: '/privacy/', contentType: 'text/html', mustContain: 'Chính sách quyền riêng tư' },
  { path: '/terms/', contentType: 'text/html', mustContain: 'Điều khoản sử dụng' },
  { path: '/favicon.svg', contentType: 'image/svg+xml', mustContain: '<svg' },
  { path: '/og-image.svg', contentType: 'image/svg+xml', mustContain: '<svg' },
  { path: '/manifest.webmanifest', contentType: 'application/manifest+json', mustContain: 'Game Của Sóc' },
  { path: '/robots.txt', contentType: 'text/plain', mustContain: 'Sitemap:' },
  { path: '/sitemap.xml', contentType: 'application/xml', mustContain: '<urlset' },
];

const REDIRECTS = [
  { from: '/masoi', to: '/masoi/' },
  { from: '/kich-ban-sat', to: '/kich-ban-sat/' },
  { from: '/dem-dau-to', to: '/dem-dau-to/' },
  { from: '/privacy', to: '/privacy/' },
  { from: '/terms', to: '/terms/' },
];

async function run() {
  console.log('\n🌐 Game Của Sóc — HTTP Smoke Test (End-to-End Route Check)\n');
  const server = createStaticServer({ silent: true });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  let passed = 0;
  let failed = 0;

  try {
    for (const route of ROUTES_OK) {
      const res = await fetch(`${baseUrl}${route.path}`, { redirect: 'manual' });
      const ct = res.headers.get('content-type') || '';
      const xcto = res.headers.get('x-content-type-options');
      const body = await res.text();

      const ok =
        res.status === 200 &&
        ct.includes(route.contentType) &&
        xcto === 'nosniff' &&
        body.includes(route.mustContain);

      if (ok) {
        passed++;
        console.log(`  ✅ 200 ${route.path}`);
      } else {
        failed++;
        console.error(`  ❌ FAIL ${route.path} (status=${res.status}, ct=${ct}, xcto=${xcto})`);
      }
    }

    for (const r of REDIRECTS) {
      const res = await fetch(`${baseUrl}${r.from}`, { redirect: 'manual' });
      const loc = res.headers.get('location');
      if ((res.status === 301 || res.status === 308) && loc === r.to) {
        passed++;
        console.log(`  ✅ ${res.status} ${r.from} -> ${loc}`);
      } else {
        failed++;
        console.error(`  ❌ FAIL redirect ${r.from} (status=${res.status}, location=${loc})`);
      }
    }

    // 404 check
    const res404 = await fetch(`${baseUrl}/khong-ton-tai-123/`, { redirect: 'manual' });
    const body404 = await res404.text();
    if (res404.status === 404 && body404.includes('Lạc khỏi hiện trường')) {
      passed++;
      console.log('  ✅ 404 custom error page hoạt động đúng');
    } else {
      failed++;
      console.error(`  ❌ FAIL custom 404 page (status=${res404.status})`);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('\n==================================================');
  console.log(`Kết quả HTTP Smoke Test: ${passed} đạt · ${failed} lỗi`);
  console.log('==================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('❌ Lỗi khi chạy HTTP smoke test:', err);
  process.exit(1);
});
