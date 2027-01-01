"""Exercise the packaged Electron runtime in a temporary folder, without a game or network."""
from pathlib import Path
import os
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
runtime = Path(os.environ.get('PRACTICE_RUNTIME', root / 'program'))
source = root / 'app'

# Replace the screenshot handler in the test copy. No calls go to real game scripts.
probe = r"""
const check = require('node:assert/strict');
const report = path.join(root, 'result.txt');
const record = line => fs.appendFileSync(report, line + '\n');
const fail = error => { record(String(error.stack || error)); app.exit(1); };
process.on('uncaughtException', fail);
process.on('unhandledRejection', fail);
app.whenReady().then(() => {
  require('electron').session.fromPartition('persist:sites').webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*'] }, (_, reply) => reply({cancel: true}));
});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const evaluate = script => win.webContents.executeJavaScript(script);
async function until(condition) {
  for (let n = 0; n < 150; n++) {
    if (await condition()) return;
    await sleep(40);
  }
  throw new Error('Timed out waiting for ' + condition);
}
let draws = 0;
launcherHandle('drawn', () => inspectWindow().catch(fail));
async function inspectWindow() {
  if (arg('retry') && ++draws === 1) {
    record('retrying');
    check.equal(await evaluate("document.querySelector('#main button').textContent"), 'TRY AGAIN');
    fs.renameSync(path.join(root,'scripts','good.ps1'), path.join(root,'scripts','app-data.ps1'));
    await evaluate("document.querySelector('#main button').click()");
    return;
  }
  record('draw ms ' + Math.round(performance.now()));
  check.equal(await evaluate("document.querySelectorAll('.hero').length"), 44);
  if (!arg('retry')) { app.exit(0); return; }
  const warning = () => evaluate("document.querySelector('#dataWarning')?.innerText || ''");
  check.match(await warning(), /Offline test/);
  await evaluate("document.querySelector('#dataWarning button').click()");
  check.equal(await warning(), '');
  await evaluate("refresh()");
  check.match(await warning(), /Offline test/);
  await evaluate(`(async () => {
    const original = readData;
    try {
      readData = async () => ({error: 'Refresh failed'});
      await refresh();
      if (!$('dataWarning').innerText.includes('Refresh failed')) throw Error('Missing refresh error');
      readData = async () => ({...data, note: ''});
      await refresh();
    } finally { readData = original; }
  })()`);
  check.equal(await warning(), '');
  check.equal(await evaluate("document.querySelectorAll('.hero').length"), 44);
  record('startup and refresh warnings, dismissal and recovery passed');
  await evaluate("document.getElementById('go').click()");
  await until(() => evaluate("document.getElementById('busy').textContent.includes('stopped unexpectedly')"));
  await evaluate("document.querySelector('#busy button').click()");
  await evaluate("launch('invalid')");
  check.ok(await evaluate("document.getElementById('busy').textContent.includes('Could not start')"));
  await evaluate("document.querySelector('#busy button').click()");
  await evaluate("document.querySelector('#busy button').click()");
  fs.writeFileSync(path.join(root, 'scripts', 'start.ps1'), 'Start-Sleep -Seconds 15');
  check.equal(await evaluate("app.play('lane|Haze,Middle')"), true);
  await evaluate("launch('lane|Haze,Middle')");
  check.equal(await evaluate("document.querySelector('#busy button').textContent"), 'STOP');
  await evaluate("document.querySelector('#busy button').click()");
  await until(() => evaluate("document.getElementById('busy').hidden && !steps.length"));
  const loads = await evaluate(`(async () => {
    const original = ready;
    let calls = 0;
    ready = async () => { calls++; return null; };
    try {
      const buttons = [...document.querySelectorAll('.hero')];
      for (const button of buttons) { button.onpointerenter(); button.onpointerleave(); }
      await new Promise(resolve => setTimeout(resolve, 150));
      const crossing = calls;
      buttons.find(b => !b.classList.contains('on')).onpointerenter();
      await new Promise(resolve => setTimeout(resolve, 150));
      return [crossing, calls];
    } finally { ready = original; }
  })()`);
  check.deepEqual(loads, [0, 3]);
  record('duplicate launch, STOP and hero preview passed');
  const file = path.join(root, 'my-progress.csv');
  fs.mkdirSync(file);
  await evaluate("startQuiz(); quiz.right = 7; quiz.at = quiz.all.length; saveQuiz(quiz)");
  check.ok(await evaluate("document.getElementById('main').textContent.includes('RETRY SAVE')"));
  fs.rmdirSync(file);
  await evaluate("Promise.all([saveQuiz(quiz), saveQuiz(quiz)])");
  check.equal(await evaluate('quiz.status'), 'saved');
  check.match(fs.readFileSync(file, 'utf8'), /^[^\n]+,shop,70\.00,7 of 10 right\r\n$/);
  check.equal(await evaluate("app.shop(11, 10)"), 'invalid');
  record('failed score, single retry and score validation passed');
  const count = () => require('electron').webContents.getAllWebContents().length;
  const before = count();
  for (let i = 0; i < 10; ++i) {
    sites.open('site');
    sites.windows.site.close();
    await until(() => !sites.windows.site);
  }
  sites.open('site');
  await until(() => sites.windows.site.view.state === 'failed');
  const bar = sites.windows.site.bar.webContents;
  await until(() => !bar.isLoading());
  check.equal(await bar.executeJavaScript("app.play('lane|Haze,Middle').then(() => false, () => true)"), true);
  check.equal(job, null);
  sites.windows.site.close();
  await until(() => !sites.windows.site);
  await until(() => count() === before);
  record('retry, unexpected exit, invalid pick, window teardown and offline state passed');
  app.exit(0);
}
"""

with tempfile.TemporaryDirectory(prefix='practice-check-') as folder:
    lab = Path(folder)
    app = lab / 'program/resources/app'
    shutil.copytree(runtime, lab / 'program', ignore=shutil.ignore_patterns('resources'))
    app.mkdir(parents=True)
    for file in source.iterdir():
        if file.suffix in ('.js', '.css', '.html') or file.name == 'package.json':
            shutil.copy2(file, app)
    (lab / 'scripts').mkdir()
    (lab / 'assets').mkdir()
    for name in ('heroes.csv', 'shop.json', 'practice.ico'):
        shutil.copy2(root / 'assets' / name, lab / 'assets')
    for name in ('practices.ps1', 'progress.ps1', 'app-data.ps1'):
        shutil.copy2(root / 'scripts' / name, lab / 'scripts')
    (lab / 'scripts/start.ps1').write_text('exit 9')
    (lab / 'scripts/client.ps1').write_text('')
    (lab / 'scripts/common.ps1').write_text("function Find-Deadlock { throw 'Offline test' }")
    def run(code, retry=False):
        prefix = code.split("launcherHandle('drawn'", 1)[0]
        prefix = prefix.replace("app.getPath('temp')", "root")
        prefix = prefix.replace("if (test) return 'skipped';", "")
        (app / 'main.js').write_text(prefix + probe, encoding='utf8')
        result = lab / 'result.txt'
        result.write_text('')
        command = [lab / 'program/Deadlock Practice.exe', '--shot=test', '--view=lane']
        if retry:
            (lab / 'scripts/app-data.ps1').rename(lab / 'scripts/good.ps1')
            (lab / 'scripts/app-data.ps1').write_text('exit 1')
            command.append('--retry=yes')
        completed = subprocess.run(command, cwd=lab, timeout=40, creationflags=subprocess.CREATE_NO_WINDOW)
        text = result.read_text(encoding='utf8')
        print(completed.returncode, text.strip(), flush=True)
        assert completed.returncode == 0 and 'draw ms' in text
        if retry:
            assert 'offline state passed' in text
    current = (source / 'main.js').read_text(encoding='utf8')
    if os.environ.get('PRACTICE_COMPARE'):
        sequential = current.replace('initialData = readData();', '')
        assert current != sequential
        for i in range(3):
            for code in ([current, sequential] if i % 2 else [sequential, current]):
                print('overlap' if code == current else 'sequential', flush=True)
                run(code)
    run(current, retry=True)
