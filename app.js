const $=id=>document.getElementById(id)
const icons={
 music:'M9 17V5l12-2v12M9 9l12-2M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
 bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01',
 spark:'M10 4c1 7 2 8 9 9-7 1-8 2-9 9-1-7-2-8-9-9 7-1 8-2 9-9ZM19 1v6m-3-3h6',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM17 10.5h1',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 back:'M5 5v14M19 5 8 12l11 7Z',play:'M6 4v16l13-8Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 loop:'M17 2l4 4-4 4m4-4H7a4 4 0 0 0-4 4m4 12-4-4 4-4m-4 4h14a4 4 0 0 0 4-4',
 metro:'M9 3h5l5 18H3ZM11 16l9-13M6 16h11'
}
function icon(name){return '<svg viewBox="0 0 24 24" fill="'+(['play','pause','back'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>'}
document.querySelectorAll('i').forEach(el=>el.innerHTML=icon(el.dataset.icon))
let saved=[]
try{saved=JSON.parse(localStorage.prima||'[]')}catch{}
let piece,score,level=4,bpm=80,pos=0,playing=false,loop=false,ctx,origin,timer,index,bus,run=0
const buffers={}
for(const type of ['major','minor']){
 const group=document.createElement('optgroup')
 group.label=type==='major'?'Major':'Minor'
 Object.keys(keys).filter(k=>keys[k].label.endsWith(type)).sort((a,b)=>mod('CDEFGAB'.indexOf(a[0]),7)-mod('CDEFGAB'.indexOf(b[0]),7)||a.length-b.length).forEach(k=>group.append(new Option(keys[k].label,k)))
 $('key').append(group)
}
for(const n of [4,8,12,16,20,24,32,48,64])$('length').add(new Option(n+' bars',n))
function choose(n){
 level=n
 Array.from($('levels').children).forEach((el,i)=>el.setAttribute('aria-pressed',i+1===n))
}
const levelGuide=[
 'Five-note melodies over held bass notes',
 'Quarter notes with two bass notes per bar',
 'Eighth-note pairs and a wider melody',
 'More eighth notes and moving bass lines',
 'Dotted or offbeat rhythms over broken chords',
 'Syncopation and left-hand dyads',
 'Short sixteenth-note runs and independent bass patterns',
 'Arpeggios and right-hand chords',
 'Full octave runs, octave jumps and quicker bass movement',
 'Wide leaps, extended arpeggios and syncopation in both hands'
]
for(let n=1;n<=10;n++){
 const el=document.createElement('button')
 el.title=levelGuide[n-1]
 el.type='button';el.textContent=n;el.onclick=()=>choose(n);$('levels').append(el)
}
const compound=p=>p.version>=9&&p.style==='Romantic'
let userTempo=false
const describe=p=>[p.texture||p.style,p.form,keys[p.key].label,'Level '+p.level,p.bars+' bars',compound(p)?'12/8 · dotted-quarter beat':''].filter(Boolean).join('  ·  ')
function loadPiece(p,prepared){
 stop();piece=p;score=prepared||(p.version?compose(p):originalPiece(p));pos=0
 if(!userTempo){bpm=compound(p)?primaDefaults.romanticBpm:primaDefaults.bpm;$('bpm').value=bpm}
 $('key').value=p.key;$('style').value=p.style||'Classical';$('length').value=p.bars;choose(p.level)
 $('title').textContent=p.name;$('info').textContent=describe(p)
 $('seek').max=p.bars*4
 updateSave();render();display()
}
let width,showChords=false
try{showChords=localStorage.primaChords==='true'}catch{}
$('chordToggle').setAttribute('aria-checked',showChords)
$('chordToggle').onclick=()=>{
 showChords=!showChords
 $('chordToggle').setAttribute('aria-checked',showChords)
 try{localStorage.primaChords=String(showChords)}catch{}
 render()
}
function scoreNotation(count){
 return notation(piece,showChords?labeledVoices(piece.key,score):score.voices,count,bpm)
}
function render(printing=false){
 width=$('score').clientWidth
 const dense=!!score.voices[2]||piece.level>=8||compound(piece)
 const count=printing?(dense?2:4):width<500?(dense?1:2):width<800||dense?2:4
 const abc=scoreNotation(count).replace(/^[TQ]:.*\n/gm,'')
 ABCJS.renderAbc('score',abc,{responsive:'resize',staffwidth:Math.max(count*180,printing?950:width-60),add_classes:true,oneSvgPerLine:true,stretchlast:true,paddingtop:12,paddingbottom:12})
 const order=score.voices[2]?[0,2,1]:[0,1]
 for(let h=0;h<order.length;h++){
   const nodes=$('score').querySelectorAll('.abcjs-note.abcjs-v'+h)
   score.events.filter(e=>(e.inner?2:e.hand)===order[h]).forEach((e,i)=>e.node=nodes[i])
 }
 highlight()
}
new ResizeObserver(()=>{if(width!==$('score').clientWidth)render()}).observe($('score'))
window.onbeforeprint=()=>render(true)
window.onafterprint=()=>render()
const names=['Amber Sky','Quiet Water','First Snow','Daybreak','Willow','Sea Glass','Evening Air','Wildflower','Blue Hour','Horizon','April Rain','Moonrise']
let recent=[]
function readHistory(){
 try{
  const stored=JSON.parse(localStorage.primaHistory||'[]')
  if(Array.isArray(stored)&&stored.every(x=>typeof x==='string'))recent=stored
 }catch{}
}
readHistory()
window.addEventListener('storage',e=>{if(e.key==='primaHistory')readHistory()})
function remember(identity){
 recent=recent.filter(s=>s!==identity).slice(-1023)
 recent.push(identity)
 // Bound storage for long scores, leaving room for bookmarks.
 let size=0
 for(let i=recent.length-1;i>=0;i--){
  size+=recent[i].length
  if(size>800000){recent=recent.slice(i+1);break}
 }
 try{localStorage.primaHistory=JSON.stringify(recent)}catch{}
}
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 document.activeElement.blur()
 generatePractice()
}
function generatePractice(){
 const options=names.filter(n=>n!==piece?.name)
 const settings={version:18,style:$('style').value,key:$('key').value,bars:+$('length').value,level,name:options[Math.floor(Math.random()*options.length)]}
 const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
 let next
 do{next=freshExercise(settings,score||{events:[]},recent,randomSeed)}while(!next||saved.some(p=>p.seed===next.piece.seed))
 if(next.score.texture)next.piece.texture=next.score.texture
 next.piece.form=next.score.design.form
 remember(next.identity)
 loadPiece(next.piece,next.score)
}
// Manual navigation wins until the player explicitly starts playback again.
// Tempo changes, seeking and automatic repeats must not re-enable following.
let following=true,lastScrollY=window.scrollY
function releaseScroll(){
 if(!playing||!following)return
 following=false
 // Interrupt any smooth scroll already in flight.
 window.scrollTo({top:window.scrollY,behavior:'instant'})
}
window.addEventListener('wheel',e=>{if(e.deltaY&&!e.ctrlKey)releaseScroll()},{passive:true})
window.addEventListener('touchmove',releaseScroll,{passive:true})
window.addEventListener('keydown',e=>{
 if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key)&&
   !['INPUT','SELECT'].includes(e.target.tagName))releaseScroll()
})
window.addEventListener('scroll',()=>{
 if(window.scrollY<lastScrollY-1)releaseScroll()
 lastScrollY=window.scrollY
},{passive:true})
function highlight(){
 for(const e of score.events){
  const on=playing&&e.beat<=pos&&pos<e.beat+e.len
  if(following&&on&&e.node&&!e.node.classList.contains('lit')&&!e.hand&&!e.inner){
    const box=e.node.getBoundingClientRect()
    if(box.bottom>innerHeight-100||box.top<70)e.node.scrollIntoView({block:'center',behavior:'smooth'})
  }
  e.node?.classList.toggle('lit',on)
 }
}
function display(){
 const time=b=>{const s=Math.floor(b*60/bpm);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
 $('elapsed').textContent=time(pos);$('duration').textContent=time(piece.bars*4)
 $('seek').value=pos;$('seek').style.setProperty('--p',pos/(4*piece.bars)*100+'%')
 highlight()
}
function stop(){
 run++;clearInterval(timer)
 if(bus){bus.gain.setTargetAtTime(0,ctx.currentTime,.008);bus=null}
 playing=false;$('play').innerHTML=icon('play');$('play').title='Play'
 if(piece)highlight()
}
function sample(n){return Math.max(33,Math.min(90,Math.round(n/3)*3))}
async function start(){
 if(pos>=piece.bars*4)pos=0
 const token=++run
 playing=true;$('play').innerHTML=icon('pause');$('play').title='Pause'
 ctx??=new AudioContext()
 await ctx.resume()
 const performance=score.events
 const needed=new Set(performance.flatMap(e=>e.pitches.map(sample)))
 await Promise.all([...needed].map(n=>buffers[n]??=ctx.decodeAudioData(Uint8Array.from(atob(samples[n]),c=>c.charCodeAt(0)).buffer).then(b=>buffers[n]=b)))
 if(token!==run)return
 bus=ctx.createGain();bus.connect(ctx.destination)
 const rubato=score.design?.swing?'Swing':score.design&&piece.level>=4?piece.style:null
 const seconds=beat=>performanceBeat(beat,rubato)*60/bpm
 origin=ctx.currentTime+.04-seconds(pos);index=0
 while(index<performance.length&&performance[index].beat+performance[index].len<=pos)index++
 function tick(){
   pos=Math.max(0,performanceBeat((ctx.currentTime-origin)*bpm/60,rubato,true))
   if(pos>=piece.bars*4){
     pos=piece.bars*4;stop();display();if(loop)start();return
   }
   while(index<performance.length&&performance[index].beat<=pos+.18*bpm/60){
     const e=performance[index++],end=origin+seconds(e.pedalUntil??(e.beat+e.len*(e.gate??1)))
     if(end<=ctx.currentTime)continue
     for(const n of e.pitches){
       const src=ctx.createBufferSource(),gain=ctx.createGain(),s=sample(n)
       src.buffer=buffers[s];src.playbackRate.value=2**((n-s)/12)
       const melody=!e.hand&&!e.inner&&score.design?.voiceLeading
       const balance=melody?(n===e.pitches.at(-1)?1:.38):1/Math.sqrt(e.pitches.length)
       gain.gain.value=(e.hand ? (piece.style==='Baroque' ? .59 : .42) : .68)*(e.expression??1)*balance
       gain.gain.setTargetAtTime(0,end,e.gate<.6 ? .018 : .06)
       src.connect(gain).connect(bus);src.start(Math.max(ctx.currentTime,origin+seconds(e.beat)));src.stop(end+.35)
     }
   }
   display()
 }
 timer=setInterval(tick,25);tick()
}
$('play').onclick=()=>{
 if(playing)return stop()
 following=true
 lastScrollY=window.scrollY
 start()
}
function change(beat,tempo=bpm){
 if(arguments.length>1)userTempo=true
 const resume=playing;stop();pos=beat;bpm=Math.max(30,Math.min(240,Math.round(tempo)));$('bpm').value=bpm;display()
 if(resume&&pos<piece.bars*4)start()
}
$('back').onclick=()=>change(0)
$('seek').oninput=e=>change(+e.target.value)
$('minus').onclick=()=>change(pos,bpm-5)
$('plus').onclick=()=>change(pos,bpm+5)
$('bpm').onchange=e=>change(pos,+e.target.value||bpm)
$('loop').onclick=()=>$('loop').setAttribute('aria-pressed',loop=!loop)
$('expand').onclick=()=>{const focus=document.body.classList.toggle('focus');$('expand').title=focus?'Exit focus mode':'Focus mode';scrollTo(0,0)}
$('print').onclick=()=>{stop();window.print()}
$('download').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([scoreNotation(4)],{type:'text/plain'}));a.download=piece.name+'.abc';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const dialog=document.querySelector('dialog')
function updateSave(){
 const active=saved.some(p=>p.seed===piece.seed)
 $('save').setAttribute('aria-pressed',active);$('save').title=active?'Remove from saved':'Save piece'
}
$('save').onclick=()=>{
 saved=saved.some(p=>p.seed===piece.seed)?saved.filter(p=>p.seed!==piece.seed):[piece,...saved]
 try{localStorage.prima=JSON.stringify(saved)}catch{alert('Storage blocked. Saved pieces will only be available in this tab.')}
 updateSave()
}
$('library').onclick=()=>{
 $('content').innerHTML='<h2>Saved pieces</h2>'+(saved.length?'':'<p>Use the bookmark on a piece to save it in this browser.</p>')
 for(const p of saved){
   const row=document.createElement('div'),open=document.createElement('button'),meta=document.createElement('small')
   row.className='row';open.textContent=p.name;meta.textContent=describe(p);open.append(meta)
   open.onclick=()=>{loadPiece(p);dialog.close()};row.append(open);$('content').append(row)
 }
 dialog.showModal()
}
$('help').onclick=()=>{
 $('content').innerHTML='<h2>Practicing with Prima</h2><p>Choose a key, style, level and length. Generate creates a two-hand piece. Romantic uses 12/8 and the other styles use 4/4.</p><p><b>Baroque</b> Keep a steady pulse without pedal. Listen for the bass answering the upper voice and play the echo more quietly.<br><b>Romantic</b> Flowing arpeggios and Chopin-inspired nocturnes with a dotted-quarter pulse.<br><b>Classical</b> Classical-period piano writing inspired by Mozart, Haydn and Beethoven. Listen for matching opening phrases, Alberti bass and contrasts in touch and dynamics.<br><b>Jazz</b> Swing from level 3, ii–V–I progressions and offbeat chords.<br><b>Modern</b> Repeating patterns, 3+3+2 accents and layered voices.<br><b>Anime</b> A J-pop-inspired melody returns over rolling bass and octave pulses. Listen for the answering phrase and the lift into the final chorus.</p><p>When stems point in opposite directions, hold the upper melody for its full value while playing the lower moving notes with the same hand. Ped. indicates sustain pedal and * indicates release. Rubato gently varies timing within the bar.</p><details><summary>Difficulty levels</summary><ol>'+levelGuide.map(t=>'<li>'+t+'</li>').join('')+'</ol></details><p>Scroll manually to stop automatic following. Pause and play again to resume following. Type a tempo from 30 to 240 BPM. Use repeat to play along or expand to hide the settings. Esc leaves focus mode.</p><p>Download the ABC notation or print to save a PDF.</p><small>Engraved with abcjs. Salamander Grand Piano by Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>, MP3 samples via Tone.js.</small>'
 dialog.showModal()
}
$('close').onclick=()=>dialog.close()
$('practice').onclick=()=>scrollTo({top:0,behavior:'smooth'})
document.onkeydown=e=>{
 if(dialog.open)return
 if(e.key==='Escape'&&document.body.classList.contains('focus'))$('expand').click()
 if(e.code==='Space'&&!e.repeat&&!['INPUT','SELECT','BUTTON'].includes(e.target.tagName)){e.preventDefault();$('play').click()}
}
$('key').value=primaDefaults.key
$('style').value=primaDefaults.style
$('length').value=primaDefaults.bars
choose(primaDefaults.level)
generatePractice()
