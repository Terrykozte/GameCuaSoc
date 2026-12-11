import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function runGit(args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', args, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (err) {
    if (allowFail) return null;
    const msg = (err.stderr || err.stdout || err.message || '').toString().trim();
    throw new Error(`git ${args.join(' ')} thất bại:\n${msg}`);
  }
}

function parseArgs(argv) {
  const opts = { branch: null, dryRun: false, skipCheck: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--branch' && argv[i + 1]) {
      opts.branch = argv[++i];
    } else if (argv[i] === '--dry-run') {
      opts.dryRun = true;
    } else if (argv[i] === '--no-check') {
      opts.skipCheck = true;
    }
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  console.log('\n🔄 Game Của Sóc — Git Pull & Sync Check\n');

  // 1. Verify git repo & remote
  const currentBranch = runGit(['rev-parse', '--abbrev-ref', 'HEAD']);
  const targetBranch = opts.branch || currentBranch;
  const remoteUrl = runGit(['remote', 'get-url', 'origin'], { allowFail: true });
  if (!remoteUrl) {
    console.error('❌ Chưa cấu hình remote "origin". Hãy chạy: git remote add origin https://github.com/Terrykozte/GameCuaSoc.git');
    process.exit(1);
  }
  console.log(`• Nhánh hiện tại : ${currentBranch}`);
  console.log(`• Remote origin  : ${remoteUrl}`);

  // 2. Check working tree cleanliness
  const dirty = runGit(['status', '--porcelain']);
  if (dirty) {
    console.error('\n⚠️  Bạn đang có thay đổi chưa commit trong thư mục làm việc:');
    console.error(dirty);
    console.error('\nHãy commit hoặc `git stash` trước khi pull để tránh mất code hoặc xung đột.');
    process.exit(1);
  }

  // 3. Fetch origin
  console.log('\n1) Đang fetch dữ liệu mới nhất từ GitHub...');
  runGit(['fetch', 'origin', '--prune']);

  // 4. Compare local vs remote
  const remoteRef = `origin/${targetBranch}`;
  const hasRemoteBranch = runGit(['rev-parse', '--verify', remoteRef], { allowFail: true });
  if (!hasRemoteBranch) {
    console.log(`ℹ️  Nhánh ${remoteRef} chưa tồn tại trên GitHub. Không cần pull.`);
    process.exit(0);
  }

  const counts = runGit(['rev-list', '--left-right', '--count', `HEAD...${remoteRef}`]);
  const [ahead, behind] = counts.split(/\s+/).map(Number);
  console.log(`• Trạng thái so với ${remoteRef}: đi trước ${ahead} commit, chậm hơn ${behind} commit.`);

  if (behind === 0) {
    console.log('✅ Nhánh local đã mới nhất, không có commit mới cần kéo.');
  } else if (opts.dryRun) {
    const incoming = runGit(['log', '--oneline', `HEAD..${remoteRef}`]);
    console.log('\n[Dry-run] Các commit sắp được pull:');
    console.log(incoming);
    process.exit(0);
  } else {
    console.log(`\n2) Đang kéo code từ ${remoteRef} (--rebase)...`);
    runGit(['pull', '--rebase', 'origin', targetBranch]);
    console.log('✅ Đã đồng bộ code mới nhất thành công.');
  }

  // 5. Run project checks after sync
  if (!opts.skipCheck) {
    console.log('\n3) Đang chạy kiểm tra toàn bộ dự án sau khi pull...');
    execFileSync(process.execPath, [path.join(__dirname, 'check-all.mjs')], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
    });
  }

  console.log('\n🎉 Hoàn tất quy trình pull & verify!\n');
}

try {
  main();
} catch (err) {
  console.error(`\n❌ ${err.message}\n`);
  process.exit(1);
}
