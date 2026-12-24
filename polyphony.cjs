const {compose,notation,keys,chordName,labeledVoices}=require('./music')
const {parseOnly}=require('./abcjs')
const assert=require('node:assert/strict')
const styles=['Baroque','Classical','Jazz','Modern','Anime','Romantic']
const close=(x,y)=>Math.abs(x-y)<1e-6
const {performanceBeat}=require('./music')
const opening=(style,seed=1,key='C')=>compose({style,key,level:7,seed,bars:8})
const bass=s=>s.events.filter(e=>e.hand&&e.beat<4)
const intervals=s=>bass(s).map(e=>e.degrees[0]-bass(s)[0].degrees[0])
assert.deepEqual(intervals(opening('Classical')).slice(0,4),[0,4,2,4])
assert.deepEqual(intervals(opening('Romantic')).slice(0,6),[0,4,7,9,7,4])
assert.deepEqual(bass(opening('Modern')).filter(e=>e.art==='!accent!').map(e=>e.beat),[0,1.5,3])
assert.deepEqual(intervals(opening('Anime')),[0,7,4,4,7,0])
for(const [key,names] of [['C',['F','G','Em','Am']],['Am',['F','G','Em','Am']]]){
  const chords=opening('Anime',3,key).chords
  assert.deepEqual([0,2,4,6].map(i=>chordName(key,chords[i])),names)
}
const jazz=opening('Jazz')
assert.deepEqual(jazz.chords.slice(0,4).map(c=>chordName('C',c)),['Cmaj7','Am7','Dm7','G7'])
assert.deepEqual(bass(jazz)[1].pitches.map(n=>n%12).sort((a,b)=>a-b),[4,11])
assert.match(jazz.voices[0][0],/Swing/)
assert(close(performanceBeat(.5,'Swing'),2/3))
for(let beat=0;beat<=32;beat+=.25){
  assert(close(performanceBeat(performanceBeat(beat,'Swing'),'Swing',true),beat))
  if(Number.isInteger(beat))assert.equal(performanceBeat(beat,'Swing'),beat)
}
for(const style of styles){
 let poly=0,count=0
 for(let level=1;level<=10;level++)for(const key in keys){
  const p={level,key,bars:[4,8,12,16,20][count%5],style,name:'Study',seed:++count}
  try{
   const s=compose(p)
   const tune=parseOnly(notation(p,labeledVoices(key,s),2,84))[0]
   assert.equal(tune.warnings,undefined)
   if(s.voices[2])poly++
   const unit=style==='Romantic'?6:4
   const labels=[]
   for(let v=0;v<s.voices.length;v++){
    const queue=s.events.filter(e=>(e.inner?2:e.hand)===v)
    let beat=0,bars=0
    for(const line of tune.lines){
     const staff=line.staff[v===1?1:0]
     const keyAcc=Object.fromEntries((staff.key.accidentals||[]).map(a=>[a.note.toUpperCase(),a.acc==='flat'?-1:1]))
     const state=new Map()
     for(const n of staff.voices[v===2?1:0]){
      if(n.el_type==='bar'){state.clear();assert(close(beat,4*++bars))}
      if(n.el_type!=='note')continue
      const len=n.duration*16/unit
      if(!n.rest){
       if(!v&&n.chord?.some(c=>!c.position||c.position==='default'))labels.push(Math.round(beat))
       const e=queue.shift()
       assert(close(e.beat,beat)&&close(e.len,len))
       assert.deepEqual(e.pitches,n.pitches.map(({pitch,accidental})=>{
        if(accidental)state.set(pitch,({dblsharp:2,sharp:1,natural:0,flat:-1,dblflat:-2})[accidental])
        const i=(pitch+35)%7
        return 60+Math.floor(pitch/7)*12+[0,2,4,5,7,9,11][i]+(state.get(pitch)??keyAcc['CDEFGAB'[i]]??0)
       }))
      }
      beat+=len
     }
    }
    assert.equal(queue.length,0)
    assert.equal(bars,p.bars)
   }
   const names=s.chords.map(c=>chordName(key,c))
   assert.deepEqual(labels,names.flatMap((name,i)=>i%2&&name===names[i-1]?[]:[2*i]))
   const active=[]
   for(const e of s.events){
    active[e.inner?2:e.hand]=e
    const playing=active.filter(a=>a.beat+a.len>e.beat+1e-6)
    const [r,l]=[0,1].map(h=>playing.filter(a=>a.hand===h).flatMap(a=>a.pitches))
    assert(Math.min(...r)>Math.max(...l),JSON.stringify(playing))
    for(const hand of [r,l])assert(Math.max(...hand)-Math.min(...hand)<=12)
    if(e.inner){
     const held=active[0]
     assert(held.held&&held.beat+held.len>=e.beat+e.len-1e-6)
     assert(Math.max(...e.pitches)<held.pitches[0])
     assert(e.expression<held.expression)
     assert.equal(held.gate,1)
    }
   }
   assert(s.events.every(e=>e.len>0&&e.pitches.every(Number.isFinite)))
   assert.equal(s.events.filter(e=>!e.hand).at(-1).pitches.at(-1)%12,s.events.filter(e=>e.hand&&e.beat===p.bars*4-4)[0].pitches[0]%12)
  }catch(error){console.log(p);throw error}
 }
 console.log(style,count,poly)
}


// Test the sounding notes, independent of how the patterns were selected.
for(const style of styles.filter(Boolean))for(const key in keys)for(let seed=0;seed<8;seed++){
 const piece={style,key,level:10,bars:4,seed}
 const events=compose(piece).events
 const right=events.filter(e=>!e.hand&&!e.inner)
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
console.log('1440 short level 10 exercises passed the four technique checks')

// The top F and G begin on beat three while the lower eighths continue.
const study=compose({style:'Classical',key:'F',level:6,bars:12,seed:120})
for(const [bar,pitch] of [[4,77],[5,79]]){
 const start=bar*4+2
 const melody=study.events.find(e=>e.held&&e.beat===start)
 assert.deepEqual(melody.pitches,[pitch])
 assert.equal(melody.len,2)
 const fill=study.events.filter(e=>e.inner&&e.beat>=start&&e.beat<start+2)
 assert.deepEqual(fill.map(e=>[e.beat-start,e.len]),[[.5,.5],[1,.5],[1.5,.5]])
 assert.match(study.voices[0][bar],bar===4?/f8\)* /:/g8\)* /)
}

for(const style of styles){
 for(const [seed,bars,form] of [[4,16,'Theme and variations'],[7,12,'ABA'],[5,20,'Rondo']]){
  const p={seed,bars,style,key:'Am',level:7}
  const s=compose(p)
  assert.equal(s.design.form,form)
  assert(s.design.excursions.length)
  assert.equal(s.chords.at(-1).root,5)
  assert(s.events.some(e=>e.answer))
  if(style==='Baroque'){
    assert(!s.events.some(e=>e.hairpinEnd||e.pedalUntil))
    assert(s.events.filter(e=>e.beat<(bars-1)*4&&!e.inner).every(e=>e.pitches.length===1))
    assert.match(s.voices[0][0],/!mf!/)
    assert.match(s.voices[0][2],/!p!/)
    assert.match(s.voices[0][4],/!mf!/)
  }else assert(s.events.some(e=>e.hairpinEnd))
  assert.deepEqual(compose(p).voices,s.voices)
 }
}
console.log('Sustained F/G, inner eighths, form, returns and dynamics passed')

// Compare the same keys, levels and seeds to the previous Anime generator.
const melodicStats=[15,16,17].map(()=>({intervals:0,steps:0,lowClusters:0,changes:0}))
for(const key in keys)for(let level=1;level<=10;level++)for(let seed=0;seed<3;seed++){
 for(const version of [15,16,17]){
  const settings={key,level,seed,style:'Anime',bars:8,version}
  const s=compose(settings)
  const stats=melodicStats[version-15]
  for(const [i,c] of s.chords.entries()){
   if(i&&c.symbol!==s.chords[i-1].symbol)stats.changes++
   if(version===17){
    assert.equal(c.offsets.length,3)
    if(i%2)assert.equal(c.symbol,s.chords[i-1].symbol)
   }
  }
  const melody=s.events.filter(e=>!e.hand&&!e.inner)
  const top=e=>e.pitches.at(-1)
  for(let i=1;i<melody.length;i++){
   const interval=Math.abs(top(melody[i])-top(melody[i-1]))
   stats.intervals++
   if(interval===1||interval===2)stats.steps++
  }
  for(const e of s.events)if(e.hand&&e.pitches[0]<45&&e.pitches[1]-e.pitches[0]<5)stats.lowClusters++
  if(version>=16){
   const bar=b=>melody.filter(e=>Math.floor(e.beat/4)===b).map(e=>[top(e),e.len])
   assert.deepEqual(bar(0),bar(4),JSON.stringify(settings))
   assert([1,-2].includes(top(melody.at(-1))-top(melody.at(-2))),JSON.stringify(settings))
  }
 }
}
const [prior,updated,simple]=melodicStats
for(const stats of [updated,simple]){
 assert(stats.steps/stats.intervals>prior.steps/prior.intervals)
 assert(stats.lowClusters<prior.lowClusters)
}
assert(simple.changes<updated.changes)
console.log('Anime chord changes over 900 exercises',updated.changes,'to',simple.changes)
console.log('900 Anime hook, cadence and accompaniment comparisons passed')
