const fs = require('fs/promises');
const path = require('path');
const { glob } = require('glob');

function bytes(n) {
  const units = ['B','KB','MB','GB'];
  let i = 0, v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function copyFileVerbose(src, dstDir) {
  const base = path.basename(src);
  const dst = path.join(dstDir, base);
  await fs.copyFile(src, dst);
  const st = await fs.stat(dst);
  console.log(`✔ Copied ${base} → ${path.relative(process.cwd(), dst)} (${bytes(st.size)})`);
}

async function copyUpdatesToPublic() {
  const ROOT = path.resolve(__dirname, '..');
  const DIST = path.join(ROOT, 'dist-electron');
  const OUT = path.join(ROOT, 'public', 'updates');

  console.log('— Copying update artifacts —');
  console.log(`DIST: ${DIST}`);
  console.log(`OUT : ${OUT}`);

  // Validate dist-electron exists
  try {
    const st = await fs.stat(DIST);
    if (!st.isDirectory()) throw new Error();
  } catch {
    throw new Error(`dist-electron not found. Make sure electron-builder finished. Expected at: ${DIST}`);
  }

  await ensureDir(OUT);

  // Find artifacts
  const [latestYml] = await glob('latest.yml', { cwd: DIST, absolute: true, nodir: true });
  const exes = await glob('Satnice-*-Setup.bin', { cwd: DIST, absolute: true, nodir: true });
  const blockmaps = await glob('*.blockmap', { cwd: DIST, absolute: true, nodir: true });

  const missing = [];
  if (!latestYml) missing.push('latest.yml');
  if (exes.length === 0) missing.push('Satnice-*-Setup.bin');
  if (blockmaps.length === 0) missing.push('*.blockmap');

  if (missing.length) {
    const details = await glob('**/*', { cwd: DIST });
    throw new Error(
      `Missing required artifacts: ${missing.join(', ')}\n` +
      `Contents of dist-electron (debug):\n  ${details.slice(0,200).join('\n  ')}`
    );
  }

  // Copy files
  await copyFileVerbose(latestYml, OUT);
  for (const f of exes) await copyFileVerbose(f, OUT);
  for (const f of blockmaps) await copyFileVerbose(f, OUT);

  console.log('— Done copying update artifacts —');
}

copyUpdatesToPublic().catch(err => {
  console.error('✖ copy-updates-to-public failed:\n', err?.stack || err?.message || err);
  process.exit(1);
});
