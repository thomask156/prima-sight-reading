function originalPiece({key,level,bars,seed}){
  function pick(a){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a[Math.floor(seed/4294967296*a.length)]}
  const tonic='CDEFGAB'.indexOf(key[0])
  const plan=pick([[0,3,0,4,5,3,4,0],[0,5,3,4,0,1,4,0],[0,4,5,2,3,0,4,0]])
  const voices=[[],[]],events=[],chords=[]
  let last=tonic
  for(let b=0;b<bars;b++){
    const end=b===bars-1,root=tonic+(end?0:b===bars-2?4:plan[b%8])
    const chord={root,offsets:[0,2,4],changes:{}}
    chords.push(chord,chord)
    const bass=level===10?mod(root+14,7)-14:level===7?mod(root+13,7)-13:mod(root+12,7)-12
    function measure(hand,rhythm,notes){
      let t=0,line=''
      rhythm.forEach((len,i)=>{
        const pitches=notes(i,t).map(n=>pitch(n,key))
        events.push({beat:b*4+t/4,len:len/4,pitches:pitches.map(p=>p.midi),hand})
        const name=pitches.map(p=>p.abc).join('')
        if(t%4===0)line+=' '
        line+=(pitches.length>1?'['+name+']':name)+(len===1?'':len)
        t+=len
      })
      voices[hand].push(line.trim()+(end?' |]':' |'))
    }
    const rhythms=[[8,8]]
    if(level>=2)rhythms.push([4,4,8],[8,4,4])
    if(level>=3)rhythms.push([4,4,4,4],[4,4,4,4])
    if(level>=4)rhythms.push([4,2,2,4,4],[2,2,4,2,2,4])
    if(level>=5)rhythms.push([6,2,4,4],[4,4,2,2,2,2])
    if(level>=7)rhythms.push([2,2,2,2,2,2,2,2],[2,4,2,6,2])
    if(level>=9)rhythms.push([1,1,1,1,4,2,2,4],[3,1,2,2,4,4])
    const rhythm=end?[16]:pick(rhythms.slice(-5))
    measure(0,rhythm,(i,t)=>{
      const range=Array.from({length:level<=2?5:level<6?9:13},(_,j)=>j+(level<=2?tonic:level===10||level===7?2:0))
      const near=range.filter(n=>Math.abs(n-last)<=Math.ceil(level/2)+1)
      const chord=near.filter(n=>[0,2,4].includes(mod(n-root,7)))
      const pool=t%8===0&&chord.length?chord:near
      const different=pool.filter(n=>n!==last)
      last=end?(tonic<2&&(level===7||level===10)?tonic+7:tonic):pick(different.length?different:pool)
      return level>=8&&t%8===0&&(end||pick([true,false]))?[last,last+2]:[last]
    })
    if(end||level<3)measure(1,[16],()=>[bass])
    else if(level<5)measure(1,[8,8],i=>[bass+i*4])
    else if(level<7)measure(1,[4,4,4,4],i=>level===5?[bass+[0,4,2,4][i]]:i%2?[bass+2,bass+4]:[bass])
    else{
      const pattern=level===7?[0,4,7,4]:level<10?[0,4,2,4,0,4,2,4]:[0,4,7,9,7,4,2,4]
      measure(1,pattern.map(()=>16/pattern.length),i=>[bass+pattern[i]])
    }
  }
  return {voices,chords,events:events.sort((a,b)=>a.beat-b.beat)}
}

