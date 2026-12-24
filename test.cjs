const {compose:generate,notation,keys}=require('./music')
// Regression suite for the single-voice saved score format.
const compose=p=>generate({version:11,...p})
const assert=require('node:assert/strict')
const {parseOnly}=require('./abcjs')
const styles=[undefined,'Romantic','Classical','Jazz','Modern','Anime']
let count=0
for(const style of styles)for(const key in keys)for(let level=1;level<=10;level++){
 const p={style,key,level,bars:16,seed:++count,name:'Test'}
 const {voices,events}=compose(p)
 const tune=parseOnly(notation(p,voices,4,80))[0]
 assert.equal(tune.warnings,undefined,key)
 for(const hand of [0,1]){
  let beats=0,bar=0
  const queue=events.filter(e=>e.hand===hand)
  for(const line of tune.lines){
   const staff=line.staff[hand]
   const acc=Object.fromEntries((staff.key.accidentals||[]).map(a=>[a.note.toUpperCase(),a.acc==='flat'?-1:1]))
   const state=new Map()
   for(const note of staff.voices[0]){
    if(note.el_type==='bar'){state.clear();assert.equal(beats,4*++bar);continue}
    if(note.el_type!=='note')continue
    const event=queue.shift()
    assert.ok(Math.abs(event.beat-beats)<1e-7)
    assert.equal(event.len,note.duration*(style==='Romantic'?8/3:4))
    assert.deepEqual(event.pitches,note.pitches.map(({pitch,accidental})=>{
      const i=(pitch+21)%7
      if(accidental)state.set(pitch,({dblsharp:2,sharp:1,natural:0,flat:-1,dblflat:-2})[accidental])
      return 60+12*Math.floor(pitch/7)+[0,2,4,5,7,9,11][i]+(state.get(pitch)??acc["CDEFGAB"[i]]??0)
    }),JSON.stringify({p,note,event,hand,bar}))
    beats=Math.round((beats+event.len)*6*4)/24
   }
  }
  assert.equal(queue.length,0)
  assert.equal(bar,p.bars)
 }
}
console.log(count+' pieces passed')

for(const style of styles)for(const key in keys)for(let level=1;level<=10;level++)for(let seed=0;seed<12;seed++){
 const {events,chords}=compose({style,key,level,seed,bars:8})
 if(style){
  const melody=events.filter(e=>!e.hand)
  const final=melody.at(-1).pitches.at(-1)
  assert.equal(final%12,events.find(e=>e.hand&&e.beat===28).pitches[0]%12)
  if(style!=='Modern'){
   const resolution=final-melody.at(-2).pitches.at(-1)
   assert.ok([1,-2].includes(resolution),JSON.stringify({style,key,level,seed,resolution}))
  }
  if(style==='Anime'&&level>=4){
   const legacy=compose({style,key,level,seed,bars:8,version:9})
   const durations=b=>legacy.events.filter(e=>!e.hand).filter(e=>Math.floor(e.beat/4)===b).map(e=>e.len)
   assert.deepEqual(durations(0),durations(1))
   assert.deepEqual(legacy.chords.slice(0,4).map(c=>(c.root-legacy.chords.at(-1).root)%7),
     key.endsWith('m')?[5,6,4,0]:[3,4,2,5])
  }
 }
 const hands=[]
 for(const e of events){
  assert.ok(Math.max(...e.pitches)-Math.min(...e.pitches)<=12)
  hands[e.hand]=e.pitches
  if(e.hand===1||e.beat%2===0){
   const c=chords[Math.floor(e.beat/2)]
   const tonic=[0,2,4,5,7,9,11]['CDEFGAB'.indexOf(key[0])]+(key.includes('#')?1:key.includes('b')?-1:0)
   const scale=key.endsWith('m')?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]
   const expected=c.offsets.map(offset=>{
    const degree=c.root+offset
    return (12+tonic+scale[(degree-'CDEFGAB'.indexOf(key[0]))%7]+(c.changes[degree%7]||0))%12
   })
   for(const n of e.pitches)assert.ok(expected.includes(n%12),key+' '+level+' '+e.beat)
  }
 }
 for(let tick=0;tick<32*12;tick++){const t=tick/12
   for(const e of events)if(Math.abs(e.beat-t)<1e-7)hands[e.hand]=e.pitches
   assert.ok(Math.max(...hands[1])<Math.min(...hands[0]),JSON.stringify({style,key,level,seed,t,hands}))
 }
 if(level===10){
  assert.ok(events.filter(e=>e.len===(style==='Romantic'?1/6:.25)).length>=32)
  assert.ok(events.some(e=>e.hand===1&&e.pitches.length>1))
  if(style!=='Jazz')assert.ok(chords.some(c=>c.symbol==='iv'||c.symbol==='IV+'))
 }
}
console.log('21600 harmony, span and hand separation checks passed')





// Test the sounding notes, independent of how the patterns were selected.
for(const style of styles.filter(Boolean))for(const key in keys)for(let seed=0;seed<8;seed++){
 const piece={style,key,level:10,bars:4,seed}
 const {events}=compose(piece)
 const right=events.filter(e=>!e.hand)
 const left=events.filter(e=>e.hand)
 const top=e=>e.pitches.at(-1)
 const sync=e=>e.beat%1>0&&e.beat%1+e.len>1
 const leaps=hand=>hand.slice(1).some((e,i)=>Math.abs(top(e)-top(hand[i]))>=14)
 const groups=Array.from({length:6},(_,i)=>right.filter(e=>Math.floor(e.beat/2)===i))
 const runs=groups.map(g=>g.slice(0,8)).filter(g=>g.length===8&&g.every(e=>e.len===(style==='Romantic'?1/6:.25)&&e.pitches.length===1))
 const intervals=g=>g.slice(1).map((e,i)=>top(e)-top(g[i]))
 const label=JSON.stringify(piece)
 assert.ok(runs.some(g=>intervals(g).every(d=>Math.abs(d)<=2&&d*(top(g[7])-top(g[0]))>0)),label)
 assert.ok(runs.some(g=>Math.max(...g.map(top))-Math.min(...g.map(top))>=12&&
   new Set(g.map(e=>top(e)%12)).size>=3),label)
 assert.ok(leaps(right)&&leaps(left),label)
 assert.ok(right.some(sync)&&left.some(sync),label)
}
console.log('1200 short level 10 exercises passed the four technique checks')

const {freshExercise,musicIdentity}=require('./music')
for(const style of styles.filter(Boolean)){
 let average=0
 for(let level=1;level<=10;level++){
  const settings={key:'C',style,level,bars:4,version:6}
  let seed=0,total=0
  const recent=[]
  let current=compose({...settings,seed})
  recent.push(musicIdentity(current).full)
  const count=level===1?100:20
  for(let n=0;n<count;n++){
   const next=freshExercise(settings,current,recent,()=>++seed)
   assert.ok(!recent.includes(next.identity),style+' '+level+' repeated '+n)
   assert.notEqual(musicIdentity(current).melody,musicIdentity(next.score).melody)
   assert.deepEqual(next.score.voices,compose(next.piece).voices)
   current=next.score
   total+=current.events.reduce((s,e)=>s+e.pitches.length,0)
   recent.push(next.identity)
  }
  assert.ok(total/count>average,style+' '+level+' was not denser')
  average=total/count
 }
}
console.log('1400 repeat-generation, bookmark and progression checks passed')

const {labeledVoices,chordName}=require('./music')
for(const style of styles)for(const key in keys)for(let level=1;level<=10;level++){
 const p={style,key,level,bars:8,seed:122,name:'Chord check'}
 const s=compose(p)
 const voices=labeledVoices(key,s)
 assert.deepEqual(voices[0].map(bar=>bar.replace(/"[^"]+"/g,'')),s.voices[0])
 const tune=parseOnly(notation(p,voices,2,80))[0]
 assert.equal(tune.warnings,undefined)
 const positions=[]
 let beat=0
 for(const line of tune.lines)for(const note of line.staff[0].voices[0]){
  if(note.chord)positions.push(beat)
  if(note.el_type==='note')beat=Math.round((beat+note.duration*(style==='Romantic'?8/3:4))*24)/24
 }
 const names=s.chords.map(c=>chordName(key,c))
 assert.deepEqual(positions,names.flatMap((name,i)=>i%2===0||name!==names[i-1]?[i*2]:[]))
}
for(const [key,style,expected] of [
 ['Bb','Anime',['Ebmaj7','F','D7','Gm','Ebm','F7','Bb','Bb']],
 ['Am','Jazz',['Am','Fmaj7','B7','E7','Bm7b5','E7','Am','Am']]
]){
 const s=compose({key,style,bars:4,level:10,seed:51,version:9})
 assert.deepEqual(s.chords.map(c=>chordName(key,c)),expected)
}
console.log('Chord alignment and spelling passed')
const textures=new Set()
for(let seed=0;seed<60;seed++){
 const p={style:'Romantic',key:'Am',level:10,bars:8,seed,version:8}
 const s=compose(p)
 textures.add(s.texture)
 assert.ok(s.voices[0][0].startsWith('!'))
 assert.ok(s.events.every(e=>e.expression>0))
 assert.ok(s.events[0].expression>s.events[1].expression)
 assert.ok(s.events.find(e=>e.beat===8).expression>s.events[0].expression)
 assert.ok(!compose({...p,version:6}).texture)
 for(const c of s.chords)if(c.symbol==='vii°:')assert.equal(chordName(p.key,c),'G#dim7')
}
assert.equal(textures.size,3)
console.log('Romantic dynamics, textures and legacy generation passed')
for(const style of ['Romantic','Classical']){
 const kinds=new Set()
 for(let seed=0;seed<60;seed++){
  const p={key:'Eb',style,level:8,seed,bars:8,version:8}
  const s=compose(p)
  kinds.add(s.texture)
  const right=s.events.filter(e=>!e.hand)
  if(style==='Classical'){
   const bar=n=>right.filter(e=>Math.floor(e.beat/4)===n).map(e=>[e.pitches,e.len])
   assert.deepEqual(bar(0),bar(4))
   assert.equal(s.chords[7].symbol,'V')
   assert.equal(s.chords[15].symbol,'I')
   assert.ok(s.events.every(e=>e.gate<1))
  }else{
   assert.ok(s.events.every(e=>e.gate>1))
  }
 }
 assert.deepEqual([...kinds].sort(),style==='Classical'?['Allegro','Scherzando','Sonatina']:['Nocturne','Prelude','Étude'])
}
console.log('Period articulation and playback checks passed')


const vm=require('node:vm')
const html=require('node:fs').readFileSync('Prima.html','utf8')
const bundle=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
assert.equal(bundle.length,6)
new vm.Script(bundle.join('\n;\n'))
const defaults=vm.runInNewContext(bundle[4]+';primaDefaults',{})
assert(Object.hasOwn(keys,defaults.key),'Check the key in settings.js')
const currentStyles=[...styles.filter(Boolean),'Baroque']
assert(currentStyles.includes(defaults.style),'Check the style in settings.js')
assert(Number.isInteger(defaults.level)&&defaults.level>=1&&defaults.level<=10,'Check the level in settings.js')
assert([4,8,12,16,20,24,32,48,64].includes(defaults.bars),'Check the bar count in settings.js')
for(const bpm of [defaults.bpm,defaults.romanticBpm])
 assert(Number.isInteger(bpm)&&bpm>=30&&bpm<=240,'Check the tempo in settings.js')
const local=vm.runInNewContext(bundle[2]+';({freshExercise,compose})',{})
let current={events:[]},seed=0
const seen=[]
for(let i=0;i<50;i++){
 const r=local.freshExercise({style:'Romantic',key:'Eb',level:8,bars:8,version:9},current,seen,()=>++seed)
 assert.ok(!seen.includes(r.identity))
 seen.push(r.identity)
 current=r.score
 assert(current.events.every(e=>!e.ornament&&!e.sounds))
}
console.log('50 offline nocturnes passed')

for(const style of currentStyles)for(const version of style==='Baroque'?[18]:[8,9,10,11,12,13,14,15,16,17,18]){
 for(let level=1;level<=10;level++){
  const p={key:'Eb',style,level,version,seed:51,bars:8}
  const s=local.compose(p)
  assert(s.events.every(e=>!e.sounds&&!e.ornament&&!e.tieIn&&!e.tieOut))
  const tune=parseOnly(notation(p,labeledVoices(p.key,s),2,80))[0]
  assert.equal(tune.warnings,undefined)
  for(const line of tune.lines)for(const staff of line.staff)for(const voice of staff.voices){
   for(const n of voice){
    assert(!n.gracenotes&&!n.decoration?.some(d=>/turn|mordent|trill/.test(d)))
    for(const x of [n,...(n.pitches||[])])assert(!x.startSlur&&!x.endSlur&&!x.startTie&&!x.endTie)
   }
  }
 }
}
console.log('560 new and saved scores without ornaments, slurs or ties passed')
require('./polyphony.cjs')
