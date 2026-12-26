/* Rifthelm's mouse flight on Rudolf OS's Chromium desktop when the keyboard is not on the game's frame (the owner, 2026-12-23:
   "Rifthelm on Chromium is now not capturing the mouse when mouse flight is toggled on"). There the desktop holds the mouse for
   the game (the kit's stand-in, hello lock: true) and relays its keys. Before Rifthelm 0.9.102 and kit 1.8.1 the keyboard leaving
   the frame paused the game, whose Paused dialog let go of the mouse, and no key could reach it. A stand-in desktop, the real
   game and kit; real clicks and keys.
     node tests/rifthelm_deskfocus_browser_t.js [PORT] */
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const TOP=path.join(__dirname,'..'),PORT=+(process.argv[2]||8788),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let P=0,F=0;const ok=(n,c,d)=>{if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n+(d!==undefined?' - '+JSON.stringify(d).slice(0,700):''))}};
(async()=>{const W=fs.mkdtempSync(path.join(os.tmpdir(),'rdf-'));fs.cpSync(path.join(TOP,'apps/rudolf-rifthelm/www'),path.join(W,'www'),{recursive:true});fs.copyFileSync(path.join(TOP,'lib/gamekit/gamekit.js'),path.join(W,'www/gamekit.js'));
 fs.writeFileSync(path.join(W,'desk.html'),`<!doctype html><body style="margin:0;overflow:hidden"><iframe id=f sandbox="allow-scripts allow-forms allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe><script>
window.SAVES={};window.D={held:false,ops:[],act:[],grants:0,refused:[]};const f=document.getElementById('f'),post=o=>f.contentWindow.postMessage(Object.assign({rudolfGame:1},o),'*');
window.away=()=>{f.blur();document.body.tabIndex=-1;document.body.focus()};window.key=(code,down)=>post({op:'key',code,key:'',down});window.esc=()=>{D.held=false;post({op:'lockchange',locked:false})};
addEventListener('message',e=>{if(e.source!==f.contentWindow)return;const m=e.data;if(!m||m.rudolfGame!==1)return;const reply=o=>post(Object.assign({op:'reply',id:m.id,ok:true},o));
 if(m.op=='hello')reply({dark:true,reduceFlash:false,maxSave:6*1048576,lock:true});else if(m.op=='load')reply({data:SAVES[m.game]===undefined?null:SAVES[m.game]});
 else if(m.op=='save'){SAVES[m.game]=m.data;reply({})}
 else if(m.op=='lock'){D.ops.push('lock');const a=navigator.userActivation.isActive;D.act.push(a);if(!a){D.refused.push('no click');return reply({ok:false,error:'no click'})}D.held=true;D.grants++;reply({ok:true})}
 else if(m.op=='unlock'){D.ops.push('unlock');D.held=false;reply({ok:true})}else reply({})});
document.getElementById('f').src='www/index.html?'+location.hash.slice(1);</script>`);
 const srv=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1'],{cwd:W,stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),pg=await (await br.newContext({viewport:{width:1280,height:720}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
 await pg.goto('http://127.0.0.1:'+PORT+'/desk.html#debug');
 const frame=async test=>{for(let i=0;i<400;i++){const f=pg.frames().find(x=>x.url().includes('/www/index.html'));if(f&&await f.evaluate(test).catch(()=>false))return f;await sleep(100)}throw new Error('never')};
 let f=await frame(()=>!!document.querySelector('#ovBody button[data-i]'));await pg.mouse.click(10,10);
 /* everything by real clicks and keys from here (no evaluate in the frame, which would count as a gesture) */
 const box=async sel=>{const h=await f.$(sel);const b=await h.boundingBox();return [b.x+b.width/2,b.y+b.height/2]};
 let p=await box('#ovBody button[data-i="0"]');await pg.mouse.click(...p);f=await frame(()=>!!document.getElementById('crStart'));p=await box('#crStart');await pg.mouse.click(...p);
 f=await frame(()=>window.RiftDebug&&RiftDebug.game.docked&&!!document.querySelector('#port [data-screen="launch"]'));p=await box('#port [data-screen="launch"]');await pg.mouse.click(...p);await sleep(300);p=await box('#port [data-act="launch"]');await pg.mouse.click(...p);
 f=await frame(()=>window.RiftDebug&&!RiftDebug.game.docked);await sleep(6000);
 const fr=()=>pg.frames().find(x=>x.url().includes('/www/index.html')),D=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(D)));
 try{
 const L=await fr().evaluate(()=>RiftDebug.radialItems().map(x=>typeof x=='string'?x:(x.id||x[0])));
 const st=()=>fr().evaluate(()=>({fly:!!RiftDebug.game.mouseFly,locked:!!document.pointerLockElement,ov:!document.getElementById('ov').hidden,paused:!!RG.paused,focus:document.hasFocus(),v:RG.version}));
 const n=L.length,i=L.indexOf('mouse'),ang=i/n*2*Math.PI,px=640+Math.sin(ang)*200,py=360-Math.cos(ang)*200;
 await sleep(5500);   /* (the launch's click is old: the key alone must do) */
 await pg.mouse.move(640,360);await pg.keyboard.down('Backquote');await sleep(300);await pg.mouse.move(px,py,{steps:5});await sleep(400);await pg.keyboard.up('Backquote');await sleep(1500);
 const A=await st(),dA=await D();
 ok('1. mouse flight chosen in the radial menu: the desktop is asked and holds the mouse for the game',A.fly&&A.locked&&dA.held&&dA.grants==1,{A,dA});
 await fr().evaluate(()=>{window.KD=[];addEventListener('keydown',e=>KD.push([e.code,!!e.relayed]))});
 await pg.evaluate(()=>away());await sleep(600);
 const B=await st(),dB=await D();
 ok('2. the keyboard leaves the game\'s frame: the mouse is still held, the game is not paused and shows no dialog (kit 1.8.1)',+B.v.split('.')[1]>=9&&!B.focus&&B.fly&&B.locked&&!B.ov&&!B.paused&&dB.held&&!dB.ops.includes('unlock'),{B,dB});
 await pg.evaluate(()=>{key('KeyW',true)});await sleep(200);await pg.evaluate(()=>{key('KeyW',false)});await sleep(200);
 const C=await fr().evaluate(()=>KD.slice()),C2=await st();
 ok('3. ...and a key the desktop relays reaches the game, the mouse held as before',JSON.stringify(C)=='[["KeyW",true]]'&&C2.locked&&!C2.ov,{C,C2});
 await pg.evaluate(()=>esc());await sleep(600);
 const E=await st();
 ok('4. the desktop lets go with the keyboard still away (its window no longer the active one): the game pauses then',!E.locked&&E.ov&&E.paused&&E.fly,E);
 const b=await (await fr().$('#ovBtns button.primary')).boundingBox();await pg.mouse.click(b.x+b.width/2,b.y+b.height/2);await sleep(1200);
 const G=await st(),dG=await D();
 ok('5. Resume, by a click: the mouse is held again',G.locked&&!G.ov&&!G.paused&&dG.held&&dG.grants==2,{G,dG});
 const bad=errs.filter(e=>!/focus-without-user-activation/.test(e));
 ok('6. no errors',!bad.length,bad);
 }catch(e){F++;console.log('FAIL (error) '+(e.stack||e))}
 await br.close();srv.kill();fs.rmSync(W,{recursive:true,force:true});console.log(P+'/'+(P+F)+' passed');process.exit(F?1:0)})();
