// Makes ..\program\Deadlock Practice.exe. Close the app first.   node pack.mjs
import { packager } from '@electron/packager';
import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, root = path.dirname(here), fresh = path.join(root, 'program-new'), out = path.join(root, 'program');
fs.rmSync(fresh, { recursive: true, force: true });
const [made] = await packager({ dir: here, out: fresh, name: 'Deadlock Practice', platform: 'win32', arch: 'x64', icon: path.join(root, 'assets', 'practice.ico'), asar: false, prune: true, quiet: true,
  ignore: [/^\/node_modules/, /^\/pack\.mjs$/, /^\/package-lock\.json$/], win32metadata: { FileDescription: 'Deadlock Practice', ProductName: 'Deadlock Practice', CompanyName: 'Private' } });
for (const f of fs.readdirSync(path.join(made, 'locales'))) if (f !== 'en-US.pak') fs.rmSync(path.join(made, 'locales', f)); // 40 MB of other languages
fs.rmSync(out, { recursive: true, force: true }); fs.renameSync(made, out); fs.rmSync(fresh, { recursive: true, force: true });
console.log('ready:', path.join(out, 'Deadlock Practice.exe'));
