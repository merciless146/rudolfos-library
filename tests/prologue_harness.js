/* What the prologue's browser test runs on: a desk page that keeps saves as the Rudolf OS desktop does, with Rifthelm in its frame. */
const {chromium} = require('playwright');
const {notice} = require('./notices.js');
const {spawn} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const TOP = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
async function desk(port) {
	const W = fs.mkdtempSync(path.join(os.tmpdir(), 'epro-'));
	fs.cpSync(path.join(TOP, 'apps/rudolf-rifthelm/www'), path.join(W, 'www'), {recursive: true});
	fs.copyFileSync(path.join(TOP, 'lib/gamekit/gamekit.js'), path.join(W, 'www/gamekit.js'));
	fs.writeFileSync(path.join(W, 'desk.html'), `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><body style="margin:0;overflow:hidden"><iframe name=A id=A sandbox="allow-scripts allow-forms allow-modals allow-downloads" allow="gamepad" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.WROTE=[];
addEventListener('message',e=>{const f=document.getElementById('A');if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;
 const reply=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1,op:'reply',id:m.id,ok:true},o),'*'),k=m.game;
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576});else if(m.op=='load')reply({data:SAVES[k]===undefined?null:JSON.parse(JSON.stringify(SAVES[k]))});
 else if(m.op=='save'){WROTE.push(k);if(m.data===null)delete SAVES[k];else SAVES[k]=JSON.parse(JSON.stringify(m.data));reply({})}else reply({})});
</script>`);
	const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {cwd: W, stdio: 'ignore'}); await sleep(900);
	const br = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errs = [];
	const page = async o => {
		o = o || {}; const ctx = await br.newContext({viewport: o.view || {width: 1280, height: 720}, hasTouch: !!o.touch, isMobile: !!o.touch}), pg = await ctx.newPage();
		pg.on('console', m => { if (m.type() == 'error' && !notice(m.text()) && !/focus-without-user-activation|pointer ?lock/i.test(m.text())) errs.push(m.text()) }); pg.on('pageerror', e => errs.push(String(e.stack || e)));
		await pg.goto(`http://127.0.0.1:${port}/desk.html`);
		const x = {pg, fr: () => pg.frames().find(f => f.name() == 'A'), saves: () => pg.evaluate(() => JSON.parse(JSON.stringify(SAVES))), ev: (f, a) => x.fr().evaluate(f, a)};
		x.until = async (test, arg, tries) => { for (let i = 0; i < (tries || 600); i++) { const f = x.fr(); if (f && await f.evaluate(test, arg).catch(() => false)) return f; await sleep(100) } throw new Error('never: ' + test) };
		x.open = async q => { await pg.evaluate(u => { document.getElementById('A').src = u }, 'www/index.html?' + q + (q ? '&' : '') + 'n=' + Math.random()); await sleep(300) };
		x.shot = async (dir, n) => { if (dir) { fs.mkdirSync(dir, {recursive: true}); await pg.screenshot({path: path.join(dir, n + '.png')}) } };
		return x;
	};
	return {page, errs, close: async () => { await br.close(); srv.kill(); fs.rmSync(W, {recursive: true, force: true}) }};
}
module.exports = {desk, sleep, TOP};
