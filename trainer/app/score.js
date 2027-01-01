'use strict';
const fs = require('node:fs/promises');

// Only retry before writing. Once a write begins, a second append could duplicate a round.
async function saveScore(file, right, of, open = fs.open) {
  const d = new Date(), two = n => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
  const row = `${stamp},shop,${(100 * right / of).toFixed(2)},${right} of ${of} right\r\n`;
  let lock, handle, writing = false;
  try {
    // The plugin takes this same file with FileShare.None during a read-modify-write.
    lock = await open(file + '.lock', 'a');
    handle = await open(file, 'a+');
    const info = await handle.stat();
    if (!info.isFile()) return 'failed';
    let prefix = '';
    if (info.size) {
      const last = Buffer.alloc(1);
      if ((await handle.read(last, 0, 1, info.size - 1)).bytesRead !== 1) return 'failed';
      if (last[0] !== 10) prefix = last[0] === 13 ? '\n' : '\r\n';
    }
    writing = true;
    await handle.writeFile(prefix + row);
    await handle.sync();
    return 'saved';
  } catch { return writing ? 'uncertain' : 'failed'; }
  finally {
    await handle?.close().catch(() => {});
    await lock?.close().catch(() => {});
  }
}
module.exports = { saveScore };
