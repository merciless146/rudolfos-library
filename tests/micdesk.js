/* For voice's browser tests: a stand-in for Rudolf OS's desktop that hands a game the microphone (RudolfOS desktop/gamemic165.js; the game kit's
   RG.mic): a tone in place of speech, and what a page's voice plays, measured. Not a test itself.
   In the desk page: MIC.answer ('ok', or why not), MIC.hz, MIC.amp (or a function of the seconds talked), MIC.asks, MIC.talks (what the game said),
   MIC.end(why), MIC.shut(why) (closed, as after a minute without a word). In the game's page: HEAR() -> {hz, db} of what voice plays. */
const DESK = `window.MIC={answer:'ok',hz:440,amp:.4,asks:[],talks:[],port:null,shutNow:false,t0:0,n:0,ph:0,on:false};
MIC.end=w=>{MIC.port.postMessage({end:w});MIC.port.close();MIC.port=null;MIC.on=false};MIC.shut=w=>{MIC.on=false;MIC.shutNow=true;MIC.port.postMessage({open:false,why:w})};
MIC.op=(m,reply)=>{MIC.asks.push(m.on);if(!m.on){MIC.on=false;MIC.port=null;return reply({})}if(MIC.answer!='ok')return reply({ok:false,error:MIC.answer});const c=new MessageChannel();MIC.port=c.port1;MIC.shutNow=false;
 c.port1.onmessage=e=>{MIC.talks.push(e.data.talk);MIC.on=e.data.talk;MIC.t0=performance.now();MIC.n=0;if(MIC.on&&MIC.shutNow){MIC.shutNow=false;c.port1.postMessage({open:true})}};reply({rate:48000},[c.port2])};
setInterval(()=>{if(!MIC.on||!MIC.port)return;const want=Math.floor((performance.now()-MIC.t0)/20);while(MIC.n<want){const s=MIC.n*.02,a=typeof MIC.amp=='function'?MIC.amp(s):MIC.amp,f=new Float32Array(960);for(let i=0;i<960;i++)f[i]=a*Math.sin(MIC.ph+=2*Math.PI*MIC.hz/48000);MIC.port.postMessage(f,[f.buffer]);MIC.n++}},10);`;
/* voice's own context is the one asked for at 48,000 Hz (the games' sounds take the computer's rate) */
const TAP = () => {
	const AC = window.AudioContext, con = AudioNode.prototype.connect; if (!AC) return; const V = [];
	window.AudioContext = class extends AC { constructor(o) { super(o); if (o && o.sampleRate == 48000) { const a = this.createAnalyser(); a.fftSize = 8192; a.smoothingTimeConstant = 0; this.tap = a; V.push(this) } } };
	AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination && this.context.tap && this !== this.context.tap) con.call(this, this.context.tap); return con.call(this, d, ...r) };
	window.HEAR = () => { const c = V[V.length - 1]; if (!c || c.state != 'running') return {hz: 0, db: -999}; const a = new Float32Array(c.tap.frequencyBinCount); c.tap.getFloatFrequencyData(a); let b = 0; a.forEach((x, i) => { if (x > a[b]) b = i }); return {hz: Math.round(b * 48000 / 8192), db: Math.max(-999, Math.round(a[b]))} };
};
module.exports = {DESK, TAP};
