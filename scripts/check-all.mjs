import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const errors = [];
const warnings = [];
let passedChecks = 0;

function pass(label) {
  passedChecks++;
  console.log(`  ✅ ${label}`);
}

function fail(label) {
  errors.push(label);
  console.error(`  ❌ ${label}`);
}

function warn(label) {
  warnings.push(label);
  console.warn(`  ⚠️  ${label}`);
}

function walkFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, acc);
    } else {
      acc.push(full);
    }
  }
  return acc;
}

function rel(filePath) {
  return path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');
}

console.log('\n🔍 Game Của Sóc — Kiểm tra toàn bộ dự án (Static & Syntax Check)\n');

// 1. Required files & production structure
console.log('1) Cấu trúc dự án & file bắt buộc');
const requiredFiles = [
  'package.json',
  'vercel.json',
  '.gitignore',
  'README.md',
  'public/index.html',
  'public/404.html',
  'public/favicon.svg',
  'public/og-image.svg',
  'public/manifest.webmanifest',
  'public/robots.txt',
  'public/sitemap.xml',
  'public/privacy/index.html',
  'public/terms/index.html',
  'public/masoi/index.html',
  'public/dem-dau-to/index.html',
  'public/kich-ban-sat/index.html',
  'public/kich-ban-sat/style.css',
  'public/kich-ban-sat/config.js',
  'public/kich-ban-sat/config.example.js',
  'public/kich-ban-sat/app.js',
  'public/kich-ban-sat/scripts.enc.json',
];

let missingCount = 0;
for (const file of requiredFiles) {
  const full = path.join(ROOT_DIR, file);
  if (!fs.existsSync(full)) {
    fail(`Thiếu file bắt buộc: ${file}`);
    missingCount++;
  }
}
if (missingCount === 0) {
  pass(`Đủ toàn bộ ${requiredFiles.length} file cốt lõi của dự án`);
}

if (fs.existsSync(path.join(ROOT_DIR, 'game-hub-netlify'))) {
  fail('Vẫn còn thư mục cũ game-hub-netlify/ — cần xóa hoặc chuyển hết sang public/');
} else {
  pass('Không còn thư mục cũ game-hub-netlify/');
}

// 2. JSON & Config Validation
console.log('\n2) Kiểm tra định dạng JSON & cấu hình Vercel');
const jsonFiles = [
  'package.json',
  'vercel.json',
  'public/manifest.webmanifest',
  'public/kich-ban-sat/scripts.enc.json',
];

let vercelCfg = null;
for (const jf of jsonFiles) {
  const full = path.join(ROOT_DIR, jf);
  if (!fs.existsSync(full)) continue;
  try {
    const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
    if (jf === 'vercel.json') vercelCfg = parsed;
    pass(`JSON hợp lệ: ${jf}`);
  } catch (e) {
    fail(`JSON bị lỗi cú pháp (${jf}): ${e.message}`);
  }
}

if (vercelCfg) {
  if (vercelCfg.outputDirectory === 'public') {
    pass('vercel.json cấu hình outputDirectory = "public"');
  } else {
    fail(`vercel.json outputDirectory phải là "public" (hiện tại: ${vercelCfg.outputDirectory})`);
  }
  if (vercelCfg.trailingSlash === true) {
    pass('vercel.json bật trailingSlash = true (an toàn cho asset tương đối & link QR)');
  } else {
    fail('vercel.json cần trailingSlash = true để tránh lỗi 404 asset của Kịch Bản Sát');
  }
}

// 3. HTML, SEO, PWA & Internal Link Checks
console.log('\n3) Kiểm tra HTML, SEO meta, và toàn bộ liên kết nội bộ');
const publicFiles = walkFiles(PUBLIC_DIR);
const htmlFiles = publicFiles.filter((f) => f.endsWith('.html'));

for (const hf of htmlFiles) {
  const r = rel(hf);
  const content = fs.readFileSync(hf, 'utf8');

  if (!/^<!doctype html>/i.test(content.trimStart())) {
    fail(`${r}: thiếu khai báo <!DOCTYPE html>`);
  }
  if (!/<meta\s+charset=["']?utf-8["']?/i.test(content)) {
    fail(`${r}: thiếu <meta charset="UTF-8">`);
  }
  if (!/<meta\s+name=["']viewport["']/i.test(content)) {
    fail(`${r}: thiếu <meta name="viewport">`);
  }
  if (!/<title>[^<]+<\/title>/i.test(content)) {
    fail(`${r}: thiếu thẻ <title>`);
  }
  if (!/<meta\s+name=["']description["'][^>]+content=["'][^"']{10,}["']/i.test(content)) {
    fail(`${r}: thiếu <meta name="description"> chuẩn SEO`);
  }
  if (!/<link\s+rel=["']icon["']/i.test(content)) {
    fail(`${r}: thiếu thẻ <link rel="icon">`);
  }

  // Strip <script> and <style> blocks before scanning HTML attributes
  const stripped = content
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

  const attrRe = /\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let m;
  let brokenInFile = 0;
  while ((m = attrRe.exec(stripped)) !== null) {
    const raw = (m[1] ?? m[2] ?? '').trim();
    if (
      !raw ||
      raw.startsWith('#') ||
      raw.startsWith('http://') ||
      raw.startsWith('https://') ||
      raw.startsWith('mailto:') ||
      raw.startsWith('tel:') ||
      raw.startsWith('data:') ||
      raw.startsWith('javascript:')
    ) {
      continue;
    }

    const cleanRef = raw.split('#')[0].split('?')[0];
    if (!cleanRef) continue;

    const target = cleanRef.startsWith('/')
      ? path.join(PUBLIC_DIR, cleanRef.slice(1))
      : path.resolve(path.dirname(hf), cleanRef);

    let exists = false;
    if (fs.existsSync(target)) {
      const st = fs.statSync(target);
      exists = st.isFile() || (st.isDirectory() && fs.existsSync(path.join(target, 'index.html')));
    }

    if (!exists) {
      fail(`${r}: liên kết nội bộ bị hỏng -> "${raw}"`);
      brokenInFile++;
    }
  }

  if (brokenInFile === 0) {
    pass(`${r}: chuẩn HTML/SEO & 0 liên kết nội bộ lỗi`);
  }
}

// 4. JavaScript Syntax Check (inline <script> + standalone .js)
console.log('\n4) Kiểm tra cú pháp JavaScript (inline & file rời)');
const jsFiles = publicFiles.filter((f) => f.endsWith('.js'));
for (const jf of jsFiles) {
  const r = rel(jf);
  try {
    const code = fs.readFileSync(jf, 'utf8');
    new vm.Script(code, { filename: r });
    pass(`JS hợp lệ: ${r}`);
  } catch (e) {
    fail(`Lỗi cú pháp JS tại ${r}: ${e.message}`);
  }
}

for (const hf of htmlFiles) {
  const r = rel(hf);
  const content = fs.readFileSync(hf, 'utf8');
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let idx = 0;
  let m;
  let scriptErr = 0;
  while ((m = scriptRe.exec(content)) !== null) {
    const attrs = m[1] || '';
    const body = m[2] || '';
    if (/\bsrc\s*=/.test(attrs) || !body.trim()) continue;
    idx++;
    try {
      new vm.Script(body, { filename: `${r}#script-${idx}` });
    } catch (e) {
      fail(`Lỗi cú pháp inline JS (${r}#script-${idx}): ${e.message}`);
      scriptErr++;
    }
  }
  if (idx > 0 && scriptErr === 0) {
    pass(`${r}: ${idx} khối inline <script> hợp lệ`);
  }
}

// 5. CSS Basic Brace-Balance Sanity Check
console.log('\n5) Kiểm tra cấu trúc CSS');
const cssFiles = publicFiles.filter((f) => f.endsWith('.css'));
for (const cf of cssFiles) {
  const r = rel(cf);
  const css = fs.readFileSync(cf, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const open = (css.match(/\{/g) || []).length;
  const close = (css.match(/\}/g) || []).length;
  if (open !== close) {
    fail(`${r}: ngoặc nhọn CSS không cân bằng ({=${open}, }=${close})`);
  } else {
    pass(`CSS hợp lệ: ${r} (${open} rules)`);
  }
}

// 6. Hygiene & Security Check
console.log('\n6) Kiểm tra bảo mật & dọn rác cấu hình cũ');
const forbiddenSecrets = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /ghp_[A-Za-z0-9]{36}/,
  /vercel_[A-Za-z0-9_-]{20,}/,
];

let secretHits = 0;
for (const f of publicFiles) {
  if (f.endsWith('.json') && f.endsWith('scripts.enc.json')) continue;
  const txt = fs.readFileSync(f, 'utf8');
  for (const re of forbiddenSecrets) {
    if (re.test(txt)) {
      fail(`Phát hiện chuỗi nhạy cảm tiềm ẩn trong ${rel(f)}`);
      secretHits++;
    }
  }
}
if (secretHits === 0) {
  pass('Không phát hiện private key hoặc token nhạy cảm trong public/');
}

const masoiHtml = fs.readFileSync(path.join(PUBLIC_DIR, 'masoi/index.html'), 'utf8');
if (/netlify/i.test(masoiHtml)) {
  fail('public/masoi/index.html vẫn còn chuỗi nhắc tới Netlify');
} else {
  pass('Đã sạch các chuỗi tham chiếu Netlify cũ trong Ma Sói');
}

const configJs = fs.readFileSync(path.join(PUBLIC_DIR, 'kich-ban-sat/config.js'), 'utf8');
if (configJs.includes('kich-ban-sat-default-rtdb')) {
  warn('public/kich-ban-sat/config.js đang dùng chung Firebase DB gốc (bình thường để chạy ngay; xem README để tách DB riêng khi kinh doanh)');
}

// Summary
console.log('\n==================================================');
console.log(`Kết quả Static Check: ${passedChecks} đạt · ${warnings.length} cảnh báo · ${errors.length} lỗi`);
console.log('==================================================\n');

if (errors.length > 0) {
  process.exit(1);
}
