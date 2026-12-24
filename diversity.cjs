const {compose,freshExercise,musicalShape}=require('./music')
const assert=require('node:assert/strict')
const keys=['C','D','E','F','G','A','B']
for(const style of ['Romantic','Baroque','Classical','Modern','Anime','Jazz']){
 for(let level=1;level<=10;level++){
  let score={events:[]},history=[],seed=0
  const sets=Array.from({length:4},()=>new Set())
  for(let i=0;i<(level===8?100:12);i++){
   const params={version:18,key:keys[i%7],style,bars:level===8?8:4,level}
   const next=freshExercise(params,score,history,()=>++seed)
   assert.ok(next,JSON.stringify(params))
   const shape=musicalShape(next.score)
   shape.forEach((v,j)=>{
    assert.notEqual(v,musicalShape(score)[j])
    sets[j].add(v)
   })
   sets[3].add(shape[0].slice(0,5))
   score=next.score
   history.push(next.identity)
  }
  if(level===8){
   console.log(style,sets.map(s=>s.size),seed)
   assert.deepEqual(sets.slice(0,3).map(s=>s.size),[100,100,100])
   assert.ok(sets[3].size>=40)
  }
 }
}
