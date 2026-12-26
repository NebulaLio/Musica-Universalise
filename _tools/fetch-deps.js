/* Downloads a minimal build toolchain (three + esbuild binary) into staging.
   Used because the machine has no global npm/pnpm and the sandbox blocks the
   profile pnpm store. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const threeDir = path.join(root, '3d-build', 'node_modules', 'three');
const toolsDir = path.join(root, '.tools');

async function get(url) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

function extract(tgz, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const tmp = path.join(toolsDir, 'pkg.tgz');
  fs.writeFileSync(tmp, tgz);
  // Windows bsdtar understands gzip tarballs.
  execFileSync('tar', ['-xzf', tmp, '-C', dest], { stdio: 'inherit' });
  fs.unlinkSync(tmp);
}

(async () => {
  fs.mkdirSync(toolsDir, { recursive: true });
  const pkg = JSON.parse(fs.readFileSync(path.join(root, '3d-build', 'package.json'), 'utf8'));
  const threeVersion = (pkg.dependencies.three || '^0.187.0').replace('^', '');

  if (!fs.existsSync(path.join(threeDir, 'build', 'three.module.js'))) {
    console.log('downloading three', threeVersion);
    const tgz = await get(`https://registry.npmjs.org/three/-/three-${threeVersion}.tgz`);
    extract(tgz, path.join(root, '3d-build', 'node_modules'));
    // npm tarballs extract under package/
    const pkgDir = path.join(root, '3d-build', 'node_modules', 'package');
    if (fs.existsSync(pkgDir)) fs.renameSync(pkgDir, threeDir);
  }
  console.log('three ok:', fs.existsSync(path.join(threeDir, 'build', 'three.module.js')));

  const esbuildExe = path.join(toolsDir, 'esbuild.exe');
  if (!fs.existsSync(esbuildExe)) {
    const meta = JSON.parse((await get('https://registry.npmjs.org/esbuild/latest')).toString());
    console.log('downloading esbuild', meta.version, '@esbuild/win32-x64');
    const tgz = await get(`https://registry.npmjs.org/@esbuild/win32-x64/-/win32-x64-${meta.version}.tgz`);
    extract(tgz, path.join(toolsDir, 'esb'));
    const found = path.join(toolsDir, 'esb', 'package', 'esbuild.exe');
    fs.copyFileSync(found, esbuildExe);
  }
  console.log('esbuild ok:', fs.existsSync(esbuildExe));
})().catch((error) => { console.error(error); process.exit(1); });
