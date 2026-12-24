const keys = {}
for(const [type,names] of Object.entries({
  major:'Cb Gb Db Ab Eb Bb F C G D A E B F# C#',
  minor:'Ab Eb Bb F C G D A E B F# C# G# D# A#'
})) names.split(' ').forEach((name,i)=>{
  keys[name+(type==='minor'?'m':'')]={label:name.replace('#','♯').replace('b','♭')+' '+type,fifths:i-7}
})
const mod=(n,d)=>(n%d+d)%d
function pitch(degree,key){
  const letter='CDEFGAB'[mod(degree,7)],oct=Math.floor(degree/7)
  const f=keys[key].fifths
  const change=(f>0?'FCGDAEB':'BEADGCF').slice(0,Math.abs(f)).includes(letter)?Math.sign(f):0
  return {abc:oct>0?letter.toLowerCase()+"'".repeat(oct-1):letter+','.repeat(-oct),
    midi:60+oct*12+[0,2,4,5,7,9,11][mod(degree,7)]+change}
}
// Each phrase has eight half-bar slots. A colon indicates a seventh chord.
// The altered dominants resolve to the chord immediately after them.
function progression(level,minor,final,pick){
  if(level<=3){
    const middle=level===1?pick(['IV','vi']):pick(['IV','ii','IV'])
    const third=final?'V':pick(['IV','ii'])
    const last=final?'I':'V'
    return ['I','I',middle,middle,third,third,last,last]
  }
  if(level<=6){
    const start=pick(['I','vi','IV'])
    return ['I','I',start,level>=5?'IV':start,level>=6?'ii':'V',level>=5?'V:':'V',final?'I':'vi',final?'I':'vi']
  }
  if(level===7)return ['I','vi:','IV','ii:','ii:','V:',final?'I':'vi',final?'I':'vi']
  const borrowed=minor?'IV+':'iv'
  const opening=level===8?['I','vi:','IV','ii:']:pick([
    ['I','V/IV','IV',borrowed],
    ['I','vi:','IV',borrowed],
    ['I','V/IV','IV','ii:']
  ])
  if(level===10){
    opening[3]=borrowed
    if(!final&&pick([true,false]))return ['I','V/IV','IV','ii:','V/V','V:','vi','V:']
  }
  return [...opening,'V/V','V:',final?'I':'vi',final?'I':'V:']
}
function harmony(symbol,tonic,minor){
  const root=tonic+({'I':0,'I+2':0,'ii':1,'iii':2,'IV':3,'V':4,'v':4,'vi':5,'VII':6,'vii°':6,'iv':3,'IV+':3,'V/IV':0,'V/V':1,'V/vi':2})[symbol.replace(':','')]
  const offsets=symbol==='I+2'?[0,1,2,4]:symbol.includes(':')||symbol.includes('/')?[0,2,4,6]:[0,2,4]
  const changes={}
  const alter=(step,delta)=>changes[mod(tonic+step,7)]=delta
  if(symbol==='vii°:')alter(minor?6:5,minor?1:-1)
  if(minor&&(symbol==='V'||symbol==='V:'))alter(6,1)
  if(symbol==='V/vi')alter(4,1)
  if(symbol==='V/V'){alter(3,1);if(minor)alter(5,1)}
  if(symbol==='V/IV')alter(minor?2:6,minor?1:-1)
  if(symbol==='iv'||symbol==='IV+')alter(5,minor?1:-1)
  return {root,offsets,changes,symbol,has:n=>offsets.includes(mod(n-root,7))}
}
// Durations are in sixteenths. Keep subdivisions beamed by quarter note.
const treblePatterns=[
 null,[[8]],[[4,4],[8]],[[4,4]],[[4,2,2],[2,2,4],[4,4]],
 [[6,2],[4,2,2],[2,2,2,2]],[[6,2],[2,4,2],[2,2,2,2]],
 [[2,2,2,2],[2,4,2],[3,1,4]],[[3,1,2,2],[2,2,2,2],[2,4,2]],
 [[1,1,1,1,2,2],[3,1,2,1,1],[2,4,2],[2,2,1,1,1,1]],
 [[1,1,1,1,1,1,1,1],[2,1,1,1,1,2],[1,1,1,1,3,1],[1,2,1,2,1,1]]
]
function stylePhrase(style,level,minor,final,pick){
  if(!style)return progression(level,minor,final,pick)
  const borrowed=minor?'IV+':'iv'
  const finish=final?['I','I']:['V','V']
  if(style==='Anime'){
    // IV–V–iii–vi in major, or the same sequence in the relative major
    // of a minor key. Accelerate the harmony only after the first levels.
    const hook=minor?['vi','VII',level>=8?'V:':'v','I']:
      [level>=7?'IV:':'IV','V',level>=8?'V/vi':level>=6?'iii:':'iii','vi']
    if(level<=3){
      const roots=final?['vi','IV','V','I']:hook
      return roots.flatMap(chord=>[chord,chord])
    }
    const answer=final?[level>=9?borrowed:'ii',level>=5?'V:':'V','I','I']:
      pick([['IV','V','I','I'],['ii','V','I','I']])
    return [...hook,...answer]
  }
  if(level<=3){
    const roots={
      Classical:['I','IV',final?'V':'ii',finish[0]],
      Romantic:['I','vi',final?'V':'IV',finish[0]],
      Jazz:['I','ii','V:','I'],
      Modern:['vi','IV','V','I']
    }
    return roots[style].flatMap(chord=>[chord,chord])
  }
  const rich=level>=7,chromatic=level>=8
  const dominant=level>=5?'V:':'V'
  if(style==='Jazz'){
    const tonic=minor?'I':'I:'
    const turnaround=final?[tonic,tonic]:['ii:','V:']
    return [tonic,'vi:',chromatic?'V/V':'ii:','V:','ii:','V:',...turnaround]
  }
  if(style==='Modern'){
    const color=rich?'I+2':'I'
    return [color,'V','vi','vi','IV',chromatic?borrowed:'IV',color,color]
  }
  if(style==='Romantic'){
    return ['I',rich?'vi:':'vi','IV',chromatic?borrowed:'IV',
      chromatic?'V/V':rich?'ii:':'ii',dominant,...(final?finish:['vi','vi'])]
  }
  if(level===10)return ['I','V/IV','IV',borrowed,'V/V','V:',...finish]
  return ['I','I',pick(['IV','vi']),level>=9?'V/IV':'IV',
    level>=9?'IV':rich?'ii:':'ii',dominant,...finish]
}

// Pick a rhythmic gesture for each half-bar. Modern repeats an ostinato,
// while the other styles vary the gesture across the phrase.
function melodyRhythm(style,level,half,pick){
  if(!style||level===1)return pick(treblePatterns[level])
  if(style==='Anime'){
    if(level<=3)return half?[8]:[4,4]
    if(level<=5)return half?[2,2,4]:pick([[4,2,2],[2,4,2]])
    if(level<=7)return half?pick([[6,2],[2,2,4]]):[2,4,2]
    if(level<=9)return pick([[2,1,1,2,2],[2,4,2],[3,1,2,2]])
    return pick([[1,1,2,1,2,1],[2,1,1,1,1,1,1],[1,1,1,1,3,1]])
  }
  if(level<=3){
    if(style==='Romantic')return half?[4,4]:[8]
    if(style==='Jazz')return half?[8]:[4,4]
    if(style==='Modern')return [4,4]
    return pick(treblePatterns[level])
  }
  if(level===10){
    if(style==='Jazz')return pick([[1,2,1,1,2,1],[2,1,1,1,2,1],[1,1,1,1,2,1,1]])
    if(style==='Modern')return half?[1,1,2,1,1,2]:[1,2,1,2,1,1]
    if(style==='Romantic')return pick([[3,1,1,1,1,1],[1,1,1,1,2,1,1]])
    return pick([[1,1,1,1,1,1,1,1],[1,1,1,1,3,1],[2,1,1,1,1,2]])
  }
  if(style==='Jazz')return level>=8?pick([[1,2,1,2,2],[2,4,2],[3,1,2,2]]):pick([[2,4,2],[2,2,4]])
  if(style==='Romantic')return level>=8?pick([[3,1,2,2],[2,2,1,1,1,1]]):pick([[6,2],[4,2,2]])
  if(style==='Modern')return level>=7?[3,3,2]:half?[2,2,4]:[4,2,2]
  return pick(treblePatterns[level])
}

// Pairs of duration and chord-relative scale steps. A row with multiple
// steps is a simultaneous voicing. Higher levels add independent attacks.
function accompaniment(style,level,half,upper,pick){
  if(!style||level<3)return null
  if(style==='Anime'){
    if(level<=4)return half?[[4,0],[4,4]]:[[8,0]]
    if(level<=6)return half?[[2,0],[2,4],[4,2]]:[[4,0],[2,2],[2,4]]
    if(level<=9)return half?[[2,0],[2,4],[2,7],[2,upper]]:[[2,0],[4,2,upper],[2,4]]
    return half?[[1,0],[1,4],[1,7],[1,9],[2,2,upper],[2,4,7]]:
      [[2,0,7],[1,4],[1,7],[3,2,upper],[1,4]]
  }
  if(level<=4){
    if(style==='Jazz')return [[4,0],[4,half?upper:2]]
    if(style==='Modern')return [[4,0],[4,4]]
    if(style==='Romantic')return half?[[4,2],[4,4]]:[[8,0]]
    return null
  }
  if(style==='Romantic'){
    if(level===10)return pick([
      [[1,0,7],[1,4],[1,7],[1,9],[1,7],[1,4],[2,2,upper]],
      [[2,0],[1,4],[1,7],[1,9],[1,7],[2,4,9]]
    ])
    if(level>=8)return half?[[2,0],[2,4],[2,7],[2,9]]:[[2,0],[2,4],[2,7],[2,4]]
    return level===7?[[4,0],[2,4],[2,7]]:[[4,0],[2,2],[2,4]]
  }
  if(style==='Jazz'){
    if(level===10)return pick([
      [[2,0,7],[3,2,upper],[1,4],[2,2,upper]],
      [[1,0],[1,4],[2,2,upper],[1,7],[1,4],[2,2,upper]]
    ])
    if(level>=8)return pick([[[2,0],[4,2,upper],[2,4]],[[3,0],[1,4],[4,2,upper]]])
    return level>=6?[[4,0],[4,2,upper]]:[[4,0],[4,2]]
  }
  if(style==='Modern'){
    if(level===10)return half?[[1,0],[2,4,7],[1,0],[2,4,7],[2,0,7]]:[[3,0,7],[3,4,7],[2,0,7]]
    if(level>=7)return [[3,0],[3,4],[2,7]]
    return [[2,0],[2,4],[4,0]]
  }
  if(level===10)return pick([
    [[1,0],[1,4],[1,2],[1,4],[2,0,7],[2,2,upper]],
    [[2,0,7],[1,4],[1,2],[1,0],[1,4],[1,2],[1,4]]
  ])
  if(level>=7)return [[2,0],[2,4],[2,2],[2,upper]]
  return null
}

// Vary the approach to the cadence without changing the key or the style's hook.
function varyHarmony(phrase,style,level,final,pick){
  if(level<=3){
    const opening={
      Classical:[['I','IV'],['I','ii'],['I','vi']],
      Romantic:[['I','vi'],['vi','IV'],['I','IV']],
      Modern:[['vi','IV'],['IV','I'],['I','IV']],
      Jazz:[['I','ii'],['vi','ii'],['IV','ii']],
      Anime:[['vi','IV'],['IV','vi'],['I','IV']]
    }
    if(style!=='Anime'||final){
      const [a,b]=pick(opening[style])
      phrase.splice(0,4,a,a,b,b)
    }
  }else if(style==='Romantic'||style==='Jazz'){
    phrase[1]=pick([phrase[1],phrase[1],style==='Jazz'?'IV:':'I'])
  }else if(style==='Modern'){
    phrase[1]=pick(['V','IV','I'])
  }else if(style==='Classical'&&level<9){
    phrase[1]=pick(['I','vi','V'])
  }
  return phrase
}

// Each slot is two beats. Increase subdivision and independence separately
// so the player encounters each new figure before combining them at speed.
function gradedFigures(style,level,chords,pick){
  const figures=[]
  for(let base=0;base<chords.length;base+=8){
    const split=pick([0,1,2,3])
    const sync=style==='Modern'?[3,3,2]:[2,4,2]
    for(let i=0;i<8;i++){
      const half=i%2,accent=i%2===split%2
      let lengths
      switch(level){
        case 1: lengths=i===split||i===4&&pick([true,false])?[4,4]:[8];break
        case 2: lengths=accent?[4,4]:pick([[8],[4,4]]);break
        case 3: lengths=accent?pick([[2,2,4],[4,2,2]]):[4,4];break
        case 4: lengths=accent&&style==='Jazz'?[2,4,2]:
          accent&&style==='Romantic'?[4,2,2]:pick([[4,2,2],[2,2,4],[2,2,2,2]]);break
        case 5: lengths=accent?(style==='Jazz'||style==='Anime'?[2,4,2]:[6,2]):[2,2,2,2];break
        case 6: lengths=accent?sync:[2,2,2,2];break
        case 7: lengths=accent?sync:pick([[1,1,2,2,2],[2,2,1,1,2]]);break
        case 8: lengths=accent?sync:pick([[1,1,1,1,2,2],[2,2,1,1,1,1]]);break
        case 9: lengths=half?pick([[1,1,2,1,1,2],[2,1,1,1,1,2]]):[1,1,1,1,2,2];break
      }
      figures[base+i]={kind:'free',lengths}
    }
    if(level>=7){
      const positions=[0,1,2,3]
      // Keep the scale diatonic and match Anime's two-bar rhythmic echo.
      const runAt=pick(positions.filter(i=>(style!=='Anime'||i%2===0)&&
        !Object.keys(chords[base+i].changes).length))
      const arpAt=style==='Anime'?2-runAt:pick(positions.filter(i=>i!==runAt))
      const jumpAt=pick(positions.filter(i=>i!==runAt&&i!==arpAt))
      const c=chords[base+runAt]
      const ascending=pick([true,false])
      const root=5+mod(c.root-5,7)
      // One beat of scalar motion first, then the full octave at level 9.
      const seq=level===9?[0,1,2,3,4,5,6,7]:[0,1,2,3,4,pick([0,2])]
      figures[base+runAt]={kind:'run',lengths:level===9?Array(8).fill(1):[1,1,1,1,2,2],
        notes:seq.map(n=>root+(ascending?n:4-n))}
      if(level>=8){
        const arp=level===8?pick([[0,2,4,7,4,2],[0,4,7,4,2,4]]):
          pick([[0,2,4,7,9,7,4,2],[0,4,7,9,7,4,2,0],[2,4,7,9,7,4,2,4]])
        if(pick([true,false]))arp.reverse()
        figures[base+arpAt]={kind:'arp',lengths:figures[base+runAt].lengths,
          notes:arp.map(n=>4+mod(chords[base+arpAt].root-4,7)+n)}
      }
      if(level===9){
        const anchor=5+mod(chords[base+jumpAt].root-5,7)
        figures[base+jumpAt]={kind:'jump',lengths:pick([[2,4,1,1],[1,4,1,2],[2,3,1,2]]),
          notes:pick([[0,7,4,2],[7,0,2,4]]).map(n=>anchor+n)}
        if(style==='Anime')figures[base+4-jumpAt].lengths=figures[base+jumpAt].lengths
      }
    }
    if(style==='Anime'){
      if(level===7&&figures[base+2].kind==='run')figures[base].lengths=figures[base+2].lengths
      for(let i=2;i<4;i++)figures[base+i].lengths=figures[base+i-2].lengths
    }
  }
  return figures
}

function gradedBass(style,level,slot,upper,pick){
  const half=slot%2
  const middle=style==='Romantic'?4:2
  if(level===1)return half?[]:[[16,slot%8===2?pick([0,0,2]):0]]
  if(level===2)return [[8,half?pick([0,2,4]):0]]
  if(level===3)return [[8,half?(style==='Modern'?4:pick([2,4])):0]]
  if(level===4)return half?[[4,0],[4,middle]]:[[8,0]]
  if(level===5)return style==='Romantic'?[[4,0],[2,2],[2,4]]:[[4,0],[4,half?2:4]]
  if(level===6)return half?[[4,0],[4,2,upper]]:[[4,0],[2,middle],[2,middle===4?2:4]]
  if(level===7){
    if(style==='Romantic')return [[2,0],[2,4],[2,7],[2,4]]
    if(style==='Jazz')return [[2,0],[4,2,upper],[2,4]]
    return half?[[4,0],[2,2,upper],[2,4]]:[[2,0],[2,4],[2,2],[2,upper]]
  }
  if(level===8)return half?[[2,0],[2,4],[2,7],[2,2,upper]]:
    style==='Jazz'?[[2,0],[4,2,upper],[2,4]]:[[2,0],[2,4],[2,2],[2,upper]]
  if(half)return pick([[[2,0],[3,2,upper],[1,4],[2,7]],[[2,0],[2,7],[2,2,upper],[2,4]]])
  return style==='Modern'?[[3,0,7],[1,4],[2,2],[2,4,7]]:
    [[2,0],[1,4],[1,7],[2,2,upper],[2,4]]
}

// Each four-bar phrase has one scale, a broken chord and displaced accents.
// Keep the closing bars free for the style's cadence and voice leading.
function advancedFigures(style,chords,pick){
  const figures=[]
  for(let base=0;base<chords.length;base+=8){
    const sync=pick([[2,4,1,1],[1,1,4,2],[2,1,3,1,1]])
    const order=style==='Anime'?['run','jump','arp','jump']:
      pick([['run','jump','arp','jump'],['run','arp','jump','free'],
            ['run','jump','free','arp']])
    // Move the scale within the phrase only onto another diatonic chord.
    // Keep Anime's two-bar rhythmic echo intact.
    const candidates=order.flatMap((kind,i)=>
      kind!=='free'&&(style!=='Anime'||i%2===0)&&
      !Object.keys(chords[base+i].changes).length?[i]:[])
    const runSlot=pick(candidates)
    order[0]=order[runSlot]
    order[runSlot]='run'
    const up=pick([true,false])
    for(const [i,kind] of order.entries()){
      if(kind==='free')continue
      const slot=base+i,c=chords[slot]
      let offsets,lengths
      if(kind==='run'){
        // The chosen chord is diatonic in every style. Place the root
        // and fifth on beats one and two, with passing tones between.
        offsets=up?[0,1,2,3,4,5,6,7]:[4,3,2,1,0,-1,-2,-3]
      }else if(kind==='arp'){
        offsets=c.offsets.includes(6)?
          pick([[0,2,4,6,7,9,11,9],[2,4,6,7,9,7,6,4]]):
          pick([[0,2,4,7,9,11,9,7],[0,4,7,9,11,9,7,4]])
        if(pick([true,false]))offsets.reverse()
      }else{
        // Arrive on a chord on the weak subdivision and hold it through
        // the following beat. The leap is sequential, never a hand stretch.
        lengths=style==='Anime'?sync:pick([sync,[2,4,1,1],[1,1,4,2]])
        const leap=pick([9,11])
        const target=leap===9?7:9
        offsets=lengths.length===5?[4,0,leap,target,4]:
          lengths[0]===1?[4,0,leap,target]:[0,leap,target,4]
        if(i===3)offsets=offsets.map(n=>n===0?leap:n===leap?0:n===4?7:2)
      }
      // Transpose the entire figure by octaves, retaining its contour.
      const bottom=Math.min(...offsets)
      const anchor=3+mod(c.root+bottom-3,7)-bottom
      figures[slot]={kind,lengths:lengths||Array(8).fill(1),notes:offsets.map(n=>anchor+n)}
    }
  }
  return figures
}

// Romantic-period piano miniatures. A recurring idea returns over a
// different harmony, with a half cadence before the final authentic cadence.
function romanticPhrase(level,minor,final,pick){
  const dominant=level>=5?'V:':'V'
  const finish=final?['I','I']:['V','V']
  if(level<=3){
    const [a,b]=pick([['I','vi'],['vi','IV'],['I','IV'],['I','ii']])
    return [a,a,b,b,final?'V':'ii',final?'V':'ii',...finish]
  }
  const color=minor?'IV+':'iv'
  const opening=level<6?pick([['I','I','vi','vi'],['I','vi','IV','IV']]):
    level<8?pick([['I','V/IV','IV','IV'],['I','vi','IV','ii']]):
    pick([['I','vii°:','I','IV'],['I','V/IV','IV','IV'],
      minor?['I','VII:','iii','IV']:['I','V/vi','vi','IV']])
  const approach=level>=9?color:level>=7?pick(['ii:','V/V']):'ii'
  return [...opening,approach,dominant,...finish]
}

function romanticBass(texture,level,slot,upper,original){
  if(level<4)return original
  const half=slot%2
  if(texture==='Nocturne'){
    if(level===4)return half?[[4,2],[4,4]]:[[8,0]]
    if(level<=6)return [[4,0],[2,2],[2,upper]]
    if(level===7)return [[2,0],[2,4],[2,7],[2,upper]]
    if(level===8)return [[2,0],[2,4],[2,7],[2,9]]
    if(level===9)return [[2,0],[1,4],[1,7],[2,9],[2,upper]]
    return original
  }
  if(texture==='Character piece'){
    if(level===4)return half?[[4,0],[4,2]]:[[8,0]]
    if(level===5)return [[4,0],[4,2,4]]
    if(level===6)return [[2,0],[4,2,upper],[2,4]]
    if(level===7)return [[2,0],[3,2,upper],[1,4],[2,7]]
    if(level===8)return [[2,0],[3,2,upper],[1,4],[2,4,7]]
    if(level===9)return [[1,0],[1,4],[3,2,upper],[1,7],[2,4,7]]
    return [[1,0],[1,4],[3,2,upper],[1,7],[1,4,7],[1,2]]
  }
  if(level<7)return original
  if(level===7)return [[4,0],[2,4],[2,7]]
  if(level===8)return [[2,0,7],[2,4],[2,7],[2,4]]
  if(level===9)return [[2,0,7],[1,4],[1,7],[2,9],[2,4,7]]
  return [[1,0,7],[1,4],[1,7],[1,9],[2,4,7],[1,4],[1,0]]
}

function phraseDynamics(texture,bar){
  if(texture==='Sonatina')return ['mp','p','mf','mp'][bar%4]
  if(texture==='Scherzando')return ['p','p','f','p'][bar%4]
  if(texture==='Allegro')return ['mf','p','f','mf'][bar%4]
  if(texture==='Prelude')return ['mp','mp','mf','p'][bar%4]
  if(texture==='Étude')return ['mp','mf','f','mp'][bar%4]
  if(texture==='Concert étude')return ['mf','mf','f','mp'][bar%4]
  if(texture==='Character piece')return ['mp','mf','f','p'][bar%4]
  return ['p','mp','mf','p'][bar%4]
}

function classicalPhrase(level,minor,final,pick){
  const finish=final?['I','I']:['V','V']
  if(level<=3){
    const first=pick(['I','I','vi']),second=pick(['IV','ii','I'])
    return [first,first,second,second,final?'V':'ii',final?'V':'ii',...finish]
  }
  const opening=pick([['I','V','I','vi'],['I','I','vi','IV'],['I','V','I','IV']])
  if(level>=8&&pick([true,false]))opening.splice(1,2,'V/IV','IV')
  if(level===10)opening[3]=minor?'IV+':'iv'
  const preparation=!final?'I':level>=7?pick(['ii:','V/V']):'ii'
  // The first four bars end on the dominant. The answer closes V–I.
  return [...opening,preparation,final?(level>=5?'V:':'V'):'IV',...finish]
}

function classicalBass(texture,level,slot,upper,original){
  if(level<4)return original
  const half=slot%2
  if(level===4)return half?[[4,0],[4,4]]:[[8,0]]
  if(level===5)return [[4,0],[4,half?2:4]]
  if(texture==='Scherzando'&&level<9){
    return half?[[4,0],[4,2,upper]]:[[2,0],[2,4],[2,2],[2,4]]
  }
  if(texture==='Allegro'&&level>=7&&half){
    return level>=9?[[2,0,7],[1,4],[1,2],[2,0,7],[2,2,upper]]:
      [[2,0],[2,4],[2,0],[2,2,upper]]
  }
  // Alberti bass, low–high–middle–high, with a seventh at cadences.
  if(level===6&&half)return [[4,0],[4,2,upper]]
  if(level===10)return [[1,0],[1,4],[1,2],[1,4],[1,0],[1,upper],[1,2],[1,upper]]
  if(level===9&&half)return [[1,0],[1,4],[1,2],[1,4],[2,0],[2,2,upper]]
  return [[2,0],[2,upper],[2,2],[2,upper]]
}

function chopinBass(texture,level,slot,upper,original){
  if(level<5)return romanticBass('Nocturne',level,slot,upper,original)
  const half=slot%2
  if(texture==='Prelude'&&half){
    if(level<=6)return [[4,0],[4,2,4]]
    if(level<=8)return [[2,0],[2,4],[4,2,upper]]
    return [[2,0],[1,4],[1,7],[2,2,upper],[2,4,7]]
  }
  if(level<=6)return level===5?[[4,0],[2,4],[2,2]]:[[2,0],[2,4],[2,2],[2,upper]]
  if(level===7)return [[2,0],[2,4],[2,7],[2,upper]]
  if(level===8)return [[2,0],[2,4],[2,7],[2,9]]
  if(level===9)return [[2,0],[1,4],[1,7],[2,9],[2,4,upper===6?6:7]]
  return texture==='Étude'?[[1,0],[1,4],[1,7],[1,9],[1,7],[1,4],[2,2,upper]]:
    [[2,0],[1,4],[1,7],[2,9],[1,7],[1,4]]
}

// A written-out turn around a chord tone. Keep it outside the required
// scale and leap figures and leave the last dominant free to resolve.
// Plan the soprano as a single line. Keep the best route to each possible
// pitch, then trace back from the tonic so the cadence shapes the approach.
function planMelody({key,level,bars,style,texture,evolving,lyrical},range,tonic,chords,pick,figures,fresh){
  const anime=style==='Anime'
  const contour=lyrical?animeContour(range,tonic,pick):null
  const hook=lyrical?[]:evolving?Array.from({length:pick([4,5,6,7])},()=>pick([0,1,2,3,4])):
    pick([[0,2,1,3],[1,0,3,2],[0,1,3,1],[2,0,1,3]])
  const rhythm=[]
  const steps=[]
  for(let slot=0;slot<bars*2-2;slot++){
    const phrase=slot%8
    const echo=anime&&phrase>=2&&phrase<4
    const figure=figures[slot]
    const reprise=texture&&level>=3&&phrase===2&&figure?.kind==='free'&&figures[slot-2]?.kind==='free'
    const lengths=reprise?rhythm[slot-2]:figure?figure.lengths:echo?rhythm[slot-2]:melodyRhythm(style,level,slot%2,pick)
    rhythm.push(lengths)
    let t=0
    for(const [index,len] of lengths.entries()){
      let target
      if(lyrical)target=contour(slot,t)
      else{
        const motif=evolving?hook[(Math.floor(t/2)+phrase*2)%hook.length]:hook[(Math.floor(t/2)+slot%2*2)%4]
        const lift=texture?[0,1,2,1,3,1,0,-1][phrase]:anime&&phrase>=2&&phrase<4?2:0
        target=range[0]+(range.length-1)*(.2+.15*motif)+lift
      }
      steps.push({slot,t,len,target,fixed:figure?.notes?.[index]})
      t+=len
    }
  }
  steps.push({slot:bars*2-2,t:0,len:16,target:tonic})
  rhythm.push([16])
  const refrain=new Map()
  let paths=[]
  for(const [i,step] of steps.entries()){
    const {slot,t,len,target}=step,c=chords[slot]
    const final=i===steps.length-1
    // Commit the opening once, then plan *into* every return. Overwriting
    // the melody afterwards can strand a passing note or force a big leap.
    if(lyrical&&slot===2&&!t&&bars>4){
      let best=paths.reduce((a,b)=>a.cost<b.cost?a:b)
      paths=[best]
      for(let j=i-1;j>=0;j--){
        refrain.set(steps[j].slot*8+steps[j].t,best.n)
        best=best.parent
      }
    }
    const reprise=lyrical&&slot>=8&&slot%8<2&&lyrical.sections[Math.floor(slot/8)]==='A'
    const weak=(level>=4&&t%4!==0&&len<=2&&(t+len<8||lyrical&&slot%8!==1))||
      (level>=2&&level<=3&&t===4&&chords[slot+1].symbol===c.symbol)
    const next=[]
    // Allow a whole run to move by an octave to meet the surrounding
    // melody. All notes of that figure must use the same displacement.
    const choices=step.fixed===undefined?range:lyrical?
      [step.fixed-7,step.fixed,step.fixed+7].filter(n=>n>=2&&n<=20):[step.fixed]
    for(const n of choices){
      if(reprise&&n!==refrain.get(slot%8*8+t))continue
      const passing=step.fixed===undefined&&!c.has(n)
      if(passing&&!weak)continue
      if(final&&mod(n-tonic,7)!==0)continue
      const midi=pitch(n,key).midi+(c.changes[mod(n,7)]||0)
      const variation=final?0:lyrical?pick([0,.35,.7,1.2,1.7]):fresh?pick([0,.6,1.2,2.4,3.6,5]):pick([0,.25,.5,.75,1])
      const local=final?0:Math.abs(n-target)*(lyrical ? .91 : texture ? .58 : anime ? .66 : .32)+variation
      let best=Infinity,parent
      for(const prev of paths){
        if(lyrical&&step.fixed!==undefined&&t&&n-step.fixed!==prev.n-steps[i-1].fixed)continue
        const delta=n-prev.n,span=Math.abs(delta),interval=Math.abs(midi-prev.midi)
        // Unaccented dissonances enter and leave by step.
        if((prev.passing||passing)&&(span!==1||interval>2))continue
        if(prev.passing&&passing)continue
        let cost=prev.cost+Math.max(0,span-2)*.8
        if(lyrical&&(!t||step.fixed===undefined)){
          // Reward vocal steps, discourage register changes and oscillation.
          if(span===1)cost-=.85
          if(interval>4)cost+=(interval-4)*1.4
          if(prev.parent?.n===n&&prev.n!==n)cost+=1.25
          if(!span&&prev.parent?.n===n)cost+=4
          if(t===0&&prev.c!==c&&prev.c.offsets.includes(6)&&mod(prev.n-prev.c.root,7)===6&&delta!==-1)cost+=2
          if(final&&![1,-2].includes(midi-prev.midi))cost+=30
        }
        if(texture==='Nocturne'&&span===1)cost-=.85
        if(texture&&t===0&&prev.c.symbol==='vii°:'&&mod(prev.n-prev.c.root,7)===0&&delta!==1)cost+=9
        if(!span)cost+=prev.c.symbol===c.symbol?2.8:1.1
        if(span===1&&interval===3)cost+=4
        if(span>(level<=3?3:5))cost+=5
        if(prev.parent&&Math.abs(prev.n-prev.parent.n)>=4&&
          (span>2||delta*(prev.n-prev.parent.n)>0))cost+=3
        if(t===0){
          const from=prev.c
          const dominant=['V','V:','V/vi','V/V','V/IV'].includes(from.symbol)
          if(dominant&&mod(c.root-from.root,7)===3){
            const degree=mod(prev.n-from.root,7)
            if(degree===2&&delta!==1)cost+=9
            if(degree===6&&delta!==-1)cost+=7
            if(final&&span!==1)cost+=14
          }
          // Prefer contrary or oblique motion over parallel perfect intervals.
          if(from.root!==c.root&&delta&&mod(prev.n-from.root,7)===mod(n-c.root,7)
            &&[0,4].includes(mod(n-c.root,7)))cost+=2
        }
        if(cost<best){best=cost;parent=prev}
      }
      if(!i||parent)next.push({n,midi,c,passing,parent,cost:local+(i?best:0)})
    }
    paths=next
  }
  let cursor=paths.reduce((a,b)=>a.cost<b.cost?a:b)
  for(let i=steps.length-1;i>=0;i--){
    steps[i].note=cursor.n
    cursor=cursor.parent
  }
  return {rhythm,steps}
}

// Version 10. Choose harmonic functions one at a time, reserving space
// for a cadence. Repeated entries weight the vocabulary for each style.
function harmonicPath(style,level,minor,final,pick){
  const jazz=style==='Jazz',modern=style==='Modern',anime=style==='Anime'
  const dominant=level>=5||jazz&&level>=3?'V:':'V'
  const color=minor?'IV+':'iv'
  const start=pick(jazz?['I','ii','IV','vi','I']:anime?['IV','IV','vi','I','ii']:
    modern?['vi','IV','I','ii','I']:['I','I','I','vi','IV'])
  const follow={
    I:['vi','IV','ii','V','I'],vi:['ii','IV','I','IV'],IV:['ii','V','I','V'],
    ii:['V','V','V','IV'],V:['I','vi','I'],iii:['vi','IV'],VII:['iii','I'],v:['I','vi']
  }
  if(jazz){follow.I=['vi','ii','vi','IV'];follow.vi=['ii','ii','IV'];follow.ii=['V']}
  if(anime){follow.IV=['V','V','I'];follow.V=minor?['I','vi','I']:['iii','iii','I','vi']}
  if(modern){follow.vi=['IV','I','IV','vi'];follow.IV=['I','vi','V'];follow.I=['V','IV','vi','I']}
  if(level<=3){
    const middle=pick(['I','vi','IV','ii'].filter(x=>x!==start))
    const end=final?['V','I']:style==='Romantic'?['V','vi']:pick([['IV','V'],['V','vi'],['V','I']])
    return [start,middle,...end].flatMap(x=>[x,x])
  }
  const path=[start]
  while(path.length<4){
    const previous=path.at(-1)
    if(level>=7&&path.length<=(level===10&&!jazz?1:2)&&['I','vi','IV'].includes(previous)&&pick([true,false,false])){
      path.push(...pick([['V/IV','IV'],['V/V','V'],minor?['VII:','iii']:['V/vi','vi']]))
    }else path.push(pick(follow[previous]))
  }
  if(anime&&level<10&&pick([true,false])){
    const i=pick([0,1])
    path.splice(i,3,...(minor?['vi','VII','v']:['IV','V','iii']))
    if(i===0)path[3]=minor?'I':'vi'
  }
  const prep=pick(jazz?['ii','ii','ii','IV']:modern?['IV','vi','ii']:['ii','IV','ii','I'])
  if(level===10&&!jazz)path[3]=color
  else if(level>=8&&!jazz&&path[2]==='IV'&&pick([true,false]))path[3]=color
  const halfClose=!final&&style==='Classical'
  path.push(prep,halfClose?'IV':modern&&pick([true,false])?'IV':dominant)
  const landing=halfClose?'V':final?'I':pick(['I','I','vi'])
  path.push(landing,landing)
  return path.map((s,i)=>{
    if(s==='V'&&i<6&&level>=5&&(!minor||i>0))return dominant
    if(jazz&&level>=4&&['ii','vi','IV'].includes(s))return s+':'
    if(jazz&&s==='I'&&!minor&&level>=5)return 'I:'
    if(modern&&level>=7&&s==='I')return 'I+2'
    if(level>=7&&i===4&&s==='ii')return 'ii:'
    return s
  })
}

// Subdivide beats within a density budget. Anticipate a beat by moving
// its onset, preserving total duration and the next harmonic boundary.
function newRhythm(level,style,pick){
  const split=(a,i)=>a.splice(i,1,a[i]/2,a[i]/2)
  const a=[4,4]
  if(level<=2)return pick(level===1?[true,true,true,false]:[true,false,false])?[8]:a
  const count=pick(level===3?[2,3]:level===4?[3,3,4]:level<7?[3,4,4]:level===7?[4,5]:level===8?[5,6]:[5,6,7])
  while(a.length<count){
    const longest=Math.max(...a)
    split(a,pick(a.flatMap((v,i)=>v===longest?[i]:[])))
  }
  const swing=style==='Anime'||style==='Jazz'||style==='Modern'
  if(level>=5&&pick(swing?[true,true,false]:[true,false])){
    if(level<7)return pick([[2,4,2],[6,2],[2,4,2]])
    const i=pick(a.flatMap((n,i)=>n===2&&a[i+1]===2?[i]:[]))
    if(i!==undefined)a.splice(i,2,...pick([[3,1],[1,3]]))
  }
  return a
}

function developFigures(figures,chords,style,level,pick){
  for(let base=0;base<chords.length;base+=8){
    // Move technical studies away from the opening, even in Anime.
    // Re-anchor each to a chord tone and never run through altered scales.
    const block=Array.from({length:4},(_,i)=>figures[base+i]||{kind:'free'})
    const order=[0,1,2,3]
    for(let i=3;i>0;i--){
      const j=pick(order.slice(0,i+1))
      const at=order.indexOf(j)
      ;[order[i],order[at]]=[order[at],order[i]]
    }
    const run=order.findIndex(i=>block[i].kind==='run')
    if(run>=0&&Object.keys(chords[base+run].changes).length){
      ;[order[0],order[run]]=[order[run],order[0]]
    }
    for(let i=0;i<8;i++){
      const slot=base+i,source=base+order[i]
      const f=i<4?block[order[i]]:figures[slot]
      if(!f||f.kind==='free'){
        figures[slot]={kind:'free',lengths:newRhythm(level,style,pick)}
        continue
      }
      const root=chords[slot].root
      const bottom=Math.min(...f.notes)
      const shift=3+mod(bottom+root-chords[source].root-3,7)-bottom
      const notes=f.notes.map(n=>n+shift)
      if(f.kind==='arp'){
        // Use the new harmony's third or fifth when a seventh disappears.
        for(let k=0;k<notes.length;k++)if(!chords[slot].has(notes[k]))notes[k]++
      }
      figures[slot]={...f,notes}
    }
    if(level>=6&&level<=8){
      const slot=base+pick([4,5])
      figures[slot].lengths=level===6?[2,4,2]:pick([[1,1,4,2],[2,4,1,1],[2,1,3,2]])
    }
    if(level<=2){
      figures[base+pick([0,1,2,3])].lengths=level===1?[4,4]:[8]
    }
  }
}

// Four dotted-quarter pulses per bar.
function nocturne({key,level,bars,version},pick,design){
  const evolving=version>=10
  const minor=key.endsWith('m'),tonic='CDEFGAB'.indexOf(key[0])
  const home=tonic+(tonic<3?7:0)
  const voices=[[],[]],midpoints=[],events=[],chords=[]
  // Generate a cantabile motif from chord tones and a stepwise approach.
  const first=pick([0,2,4,7]),turning=pick([2,4,7].filter(n=>n!==first))
  const direction=turning>=4?-1:pick([-1,1])
  const theme=[first,turning,turning+direction,turning+2*direction]
  const arch=pick([true,false])
  const bassLow=n=>mod(n+14,7)-14
  let previousTop=0
  for(let b=0;b<bars;b++){
    const bar=b%4,ending=b===bars-1,returning=b>=4
    if(!bar){
      const color=minor?'IV+':'iv'
      const opening=level<6?['I','I','IV','vi']:
        pick([['I','V/IV','IV',color],['I','I','IV',color],
          minor?['I','VII:','iii','IV']:['I','V/vi','vi','IV']])
      // A mediant excursion alternates with a plagal inflection.
      if(level===10&&!opening.includes(color))opening[3]=color
      const cadence=level>=9?'ii:':level>=7?pick(['ii:','V/V']):'ii'
      const finish=b+4===bars?['I','I']:pick([['I','I'],['vi','vi']])
      const progression=evolving?harmonicPath('Romantic',level,minor,b+4===bars,pick):
        [...opening,cadence,level>=4?'V:':'V',...finish]
      if(design)shapeHarmony(progression,design,b)
      for(const name of progression)
        chords.push(harmony(name,tonic,minor))
    }
    const state=[new Map(),new Map()],line=['',''],time=[0,0]
    const dynamic=['p','mp','mf','p'][bar]
    function write(hand,len,degrees,c){
      const t=time[hand]
      const midi=n=>pitch(n,key).midi+(c.changes[mod(n,7)]||0)
      function spell(n){
        const p=pitch(n,key),natural=pitch(n,'C').midi
        const alt=midi(n)-natural,before=state[hand].get(n)??(p.midi-natural)
        state[hand].set(n,alt)
        return (alt===before?'':['__','_','=','^','^^'][alt+2])+p.abc
      }
      const pitches=degrees.map(midi)
      const notes=degrees.map(spell).join('')
      const group=degrees.length===1?notes:'['+notes+']'
      if(t&&t%6===0)line[hand]+=' '
      if(!hand&&!t)line[hand]+='!'+dynamic+'!'
      line[hand]+=group+(len===1?'':len)
      const x=bar+t/24
      const shape=.77+.29*Math.sin(Math.PI*x/3.65)
      const expression=shape*(hand?(t%6===0 ? .69 : .48):1.06)
      const e={degrees,hand,beat:b*4+t/6,len:len/6,pitches,expression,gate:hand?(t%6===0?2.5:1.1):1.035}
      events.push(e)
      time[hand]+=len
    }
    for(let half=0;half<2;half++){
      const slot=bar*2+half,c=chords[b*2+half]
      if(half)midpoints[b]=line[0].length
      // A sustained cantabile line returns with new embellishments.
      const anchor=(offset)=>{
        const target=home+offset
        const options=Array.from({length:16},(_,i)=>i+3).filter(c.has)
        return options.reduce((a,n)=>Math.abs(n-target)<Math.abs(a-target)?n:a)
      }
      const contour=arch?[theme[0],theme[3],5,4,3,1,0,0]:[theme[0],theme[3],7,5,3,1,0,0]
      if(evolving&&slot>=2&&slot<=4)contour[slot]+=pick([-2,-1,0,1,2])
      const n=anchor(contour[slot]),next=anchor(contour[slot]+pick([-2,2]))
      const pending=[]
      const play=(len,d,accent=false)=>pending.push([len,d,accent])
      const figure=pattern=>pattern.forEach(([len,d,accent])=>play(len,d,accent))
      if(ending){
        if(!half)play(24,home)
      }else if(level<=2){
        const first=anchor(pick([0,2,4]))
        if(slot===5)play(12,evolving?anchor(1):home+1)
        else if(level===2||pick([false,false,true]))figure([[6,first],[6,anchor(pick([0,2,4]))]])
        else play(12,first)
      }else if(level===10&&slot===3){
        const r=4+mod(c.root-4,7)
        ;[0,2,4,7,9,7,4,2].forEach(d=>play(1,r+d))
        play(4,r+4)
      }else if(level>=9&&slot===4){
        const r=4+mod(c.root-4,7)
        // Diatonic octave sweep, descending into the dominant.
        for(let k=7;k>=0;k--)play(1,r+k)
        play(4,r+2)
      }else if(slot===5){
        const lead=home-1
        if(level>=7)figure([[6,home+1,returning],[2,home+3],[2,home+1],[2,lead]])
        else figure([[6,home+1],[6,lead]])
      }else if(!slot){
        const hold=level>=5?pick([6,8]):6
        play(hold,n,level>=4)
        if(level>=5){play(10-hold,home+theme[1]);play(2,home+theme[2])}
        else play(6,anchor(theme[1]))
      }else if(slot===1){
        play(6,n,level>=6)
        if(level>=7){const step=pick([-1,1]);figure([[2,n-step],[2,n],[2,n+step]])}
        else play(6,next)
      }else if(slot===2&&level===10){
        const r=4+mod(c.root-4,7)
        figure([[4,r,true],[6,r+9],[2,r+7]])
      }else if(slot===2){
        play(6,n,level>=5)
        if(level>=8)figure([[2,n+1],[1,n],[1,n-1],[2,n]])
        else play(6,next)
      }else if(slot===6)play(12,n,level>=6)
      else if(level>=7)figure([[4,n],[2,n+1],[1,n+2],[1,n+1],[2,n],[2,n-1]])
      else if(level>=4)figure([[6,n],[2,n-1],[4,next]])
      else figure([[6,n],[6,next]])

      if(evolving&&pending.length>=2&&pending.length<=6&&!(level===10&&slot===2)){
        // Let a phrase breathe or connect two stable notes with a passing
        // tone. Keep the cadence and level-specific leaps intact.
        if(level>=3&&slot<5&&!(level===10&&slot===3)){
          const choice=pick(['hold','connect','connect','unchanged'])
          if(choice==='hold'&&pending.length>=3){
            const tail=pending.slice(-2)
            const length=tail[0][0]+tail[1][0]
            if(!tail[1][2]&&[2,3,4,6,8].includes(length))pending.splice(-2,2,[length,tail[0][1],tail[0][2]])
          }
          if(choice==='connect'){
            const spots=pending.flatMap(([len,d],i)=>i+1<pending.length&&
              [4,6,8].includes(len)&&Math.abs(d-pending[i+1][1])===2?[i]:[])
            if(spots.length){
              const i=pick(spots),a=pending[i],b=pending[i+1]
              a[0]-=2
              pending.splice(i+1,0,[2,(a[1]+b[1])/2])
            }else if(pending[0][0]===6&&level>=5){
              const d=pending[0][1]
              pending[0][0]=4
              pending.splice(1,0,[2,d+Math.sign(pending[1][1]-d||1)])
            }
          }
        }
        const a=pending[0],z=pending[1]
        const allowed=level<3?[6]:level<7?[2,4,6,8]:[1,2,3,4,6,8]
        const total=a[0]+z[0]
        const options=allowed.filter(d=>d>=(a[2]?4:2)&&allowed.includes(total-d))
        if(options.length){a[0]=pick(options);z[0]=total-a[0]}
        if(level===2&&pick([false,false,true])){a[0]=12;pending.pop()}
      }
      for(const [len,d] of pending)write(0,len,[d],c)
      // A low bass followed by two soft, closely voiced chords per pulse.
      // Keep common tones in the same register between harmonies.
      const bass=bassLow(c.root)
      const pool=Array.from({length:10},(_,i)=>i-7).filter(c.has)
      const voicings=[]
      for(let i=0;i+1<pool.length;i++)for(let j=i+1;j<pool.length;j++){
        const pair=[pool[i],pool[j]]
        if(pair[1]>1||pair[0]<-6||pair[1]-pair[0]<2||pair[1]-pair[0]>5)continue
        const steps=pair.map(d=>mod(d-c.root,7))
        const cost=Math.abs(pair[1]-previousTop)+(!steps.includes(2)?6:0)+
          (c.offsets.includes(6)&&!steps.includes(6)?6:0)+
          (!c.offsets.includes(6)&&!steps.includes(4)?2:0)
        voicings.push({pair,cost})
      }
      const pair=voicings.sort((a,b)=>a.cost-b.cost)[0].pair
      previousTop=pair[1]
      const lh=(len,...ds)=>write(1,len,ds,c)
      if(ending){
        if(!half){lh(6,bass);lh(6,...pair);lh(12,...pair)}
      }else if(level===1)lh(12,bass)
      else if(level===2){lh(6,bass);lh(6,bass+4)}
      else for(let beat=0;beat<2;beat++){
        const low=beat&&level>=5?bass+4:bass
        if(level===3){lh(2,low);lh(4,pair[0])}
        else if(level===10&&slot===4&&!beat){
          lh(2,bass);lh(6,bass+7,bass+9);lh(2,...pair);lh(2,...pair);break
        }else{
          if(evolving&&level===10&&!beat)lh(2,low,low+7)
          else lh(2,low)
          if(level>=9&&beat){lh(1,pair[0]);lh(1,pair[1])}
          else if(level>=6||level===5&&beat)lh(2,...pair)
          else lh(2,pair[0])
          if(level>=8&&beat){
            const fill=pool.find(d=>d>pair[0]&&d<pair[1]&&d-pair[0]>=2&&pair[1]-d>=2)
            lh(2,...(fill===undefined?pair:[pair[0],fill,pair[1]]))
          }
          else if(level>=5)lh(2,...pair)
          else lh(2,pair[1])
        }
      }
    }
    line.forEach((v,h)=>voices[h].push(v+(ending?' |]':' |')))
  }
  return {texture:'Nocturne',voices,events:events.sort((a,b)=>a.beat-b.beat),chords,midpoints}
}

function compose(settings){
  const {style,version=18}=settings
  if(!style||version<12)return draft(settings)
  const design=planForm(settings)
  design.voiceLeading=version>=15
  design.anime=version>=16&&style==='Anime'
  design.wholeBarHarmony=design.anime&&version>=17
  // Baroque studies use the shared drills without the other styles' opening figures.
  design.idioms=version>=18&&style!=='Baroque'
  design.swing=design.idioms&&style==='Jazz'&&settings.level>=3
  return arrange(draft(settings,design),design)
}
function draft({key,level,bars,seed,style,version=12},design){
  const evolving=version>=10&&!!style
  if(evolving)for(const letter of key)seed=Math.imul(seed^letter.charCodeAt(0),16777619)
  // Mix nearby seeds before drawing the first phrase.
  function pick(a){
    seed=(seed+0x6D2B79F5)|0
    let t=Math.imul(seed^(seed>>>15),1|seed)
    t^=t+Math.imul(t^(t>>>7),61|t)
    return a[((t^(t>>>14))>>>0)%a.length]
  }
  const tonic='CDEFGAB'.indexOf(key[0]),minor=key.endsWith('m')
  const voices=[[],[]],events=[],chords=[],midpoints=[]
  if(version>=9&&style==='Romantic')return nocturne({key,level,bars,version},pick,design)
  const fresh=version>=6&&style
  const graded=fresh&&level<10
  const classical=version>=8&&style==='Classical'
  const chopin=version>=8&&style==='Romantic'
  const texture=classical?pick(['Sonatina','Scherzando','Allegro']):
    chopin?pick(level>=7?['Nocturne','Nocturne','Prelude','Étude']:['Nocturne','Nocturne','Prelude']):
    version>=7&&style==='Romantic'?pick(level>=7?
    ['Nocturne','Character piece','Concert étude']:['Nocturne','Character piece']):null
  for(let b=0;b<bars;b+=4){
    const phrase=design?.anime?animeHarmony(design,b,pick):evolving?harmonicPath(style,level,minor,b+4===bars,pick):classical?classicalPhrase(level,minor,b+4===bars,pick):
      texture?romanticPhrase(level,minor,b+4===bars,pick):stylePhrase(style,level,minor,b+4===bars,pick)
    if(design&&!design.anime)shapeHarmony(phrase,design,b)
    else if(classical&&b%8===4)for(let j=0;j<2;j++)phrase[j]=chords[(b-4)*2+j].symbol
    if(!evolving&&graded&&!texture)varyHarmony(phrase,style,level,b+4===bars,pick)
    for(const symbol of phrase)chords.push(harmony(symbol,tonic,minor))
  }
  const low=level<=2?tonic:level>=8?5:0
  const high=level<=2?tonic+4:level>=8?16:level>=6?12:9
  const range=Array.from({length:high-low+1},(_,i)=>low+i)
  // Older bookmarks use their original random sequence and melody rules.
  const advanced=version>=5&&level===10&&style
  const figures=design?.anime?animeFigures(design,chords,pick):advanced?advancedFigures(style,chords,pick):graded?gradedFigures(style,level,chords,pick):[]
  if(evolving&&!design?.anime)developFigures(figures,chords,style,level,pick)
  if(classical&&!design){
    for(let slot=8;slot<chords.length;slot+=16){
      for(let j=0;j<2;j++)figures[slot+j]=figures[slot-8+j]
    }
  }
  const plan=version>=4&&style?planMelody({key,level,bars,style,texture,evolving,lyrical:design?.anime?design:null},range,tonic,chords,pick,figures,fresh):null
  if(classical&&!design){
    // Reprise the first bar literally at the start of the answering phrase.
    const motif=[]
    for(const step of plan.steps){
      if(step.slot%16<2)motif[step.slot*8+step.t]=step.note
      if([8,9].includes(step.slot%16))step.note=motif[(step.slot-8)*8+step.t]
    }
  }
  let stepIndex=0
  const nearest=(pool,target)=>pool.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a)
  let last=nearest(range.filter(n=>mod(n-tonic,7)===0),low+3)
  if(style&&level<=2)last=pick([tonic,tonic+2,tonic+4])
  let direction=1
  for(let b=0;b<bars;b++){
    const end=b===bars-1
    const accidental=[new Map(),new Map()]
    const lines=['','']
    function add(hand,t,len,notes,chord){
      const pitches=notes.map(n=>{
        const p=pitch(n,key),natural=pitch(n,'C').midi
        const change=p.midi+(chord.changes[mod(n,7)]||0)-natural
        // Restore the key signature explicitly after a chromatic note in this bar.
        const before=accidental[hand].get(n)??(p.midi-natural)
        accidental[hand].set(n,change)
        const sign=change===before?'':['__','_','=','^','^^'][change+2]
        return {abc:sign+p.abc,midi:natural+change}
      })
      const name=pitches.map(p=>p.abc).join('')
      const detached=classical&&!end&&len>=2&&
        (texture==='Scherzando'?t%4===0:!hand&&t+len===8&&b%2===1)
      lines[hand]+=(t%4===0?' ':'')+(detached?'.':'')+(notes.length>1?'['+name+']':name)+(len===1?'':len)
      const event={degrees:notes,detached,beat:b*4+t/4,len:len/4,pitches:pitches.map(p=>p.midi),hand}
      if(texture){
        const volume=bar=>({p:.63,mp:.79,mf:.96,f:1.12})[phraseDynamics(texture,bar)]
        event.expression=(volume(b)+(volume(b+1)-volume(b))*t/16)*(hand ? .76 : 1)
        if(classical){
          event.expression=volume(b)*(hand ? .8 : 1)
          event.gate=detached ? .48 : hand ? .81 : .93
        }
        if(chopin){
          event.gate=hand ? 1.14 : 1.05
          if(hand)event.expression*=.87
        }
      }
      events.push(event)
    }
    for(let half=0;half<(end?1:2);half++){
      const slot=b*2+half,c=chords[slot],start=half*8
      if(half)midpoints[b]=lines[0].trim().length
      const tones=range.filter(c.has)
      let t=start
      const rhythm=plan?plan.rhythm[slot]:end?[16]:melodyRhythm(style,level,half,pick)
      for(const len of rhythm){
        const strong=t%4===0
        let melody
        if(plan)melody=plan.steps[stepIndex++].note
        else if(end)melody=nearest(tones.filter(n=>mod(n-tonic,7)===0),last)
        else if(level<=3&&b===bars-2&&t+len===16)melody=tonic+1
        else if(level===2&&t%8===4&&c.has(last)){
          melody=pick(range.filter(n=>Math.abs(n-last)===1))
        }
        else if(!strong&&len<=2&&t+len<start+8&&c.has(last+direction*2)&&range.includes(last+direction*2)){
          // Step through the gap between two chord tones.
          melody=last+direction
        }else{
          const close=tones.filter(n=>Math.abs(n-last)<=3)
          const choices=level<=4&&close.length?close:tones
          const moving=choices.filter(n=>n!==last)
          const pool=moving.length?moving:choices
          if(!c.has(last)&&t!==start)melody=nearest(pool,last+direction)
          else{
            if(last>=high-1)direction=-1
            else if(last<=low+1)direction=1
            else if(strong)direction=pick([1,-1])
            const distance=style==='Romantic'&&!strong?1:level<5?2:level===10&&strong?pick([2,4,5]):pick([1,2,3])
            melody=nearest(pool,last+direction*distance)
          }
        }
        last=melody
        const notes=[melody]
        const figure=figures[slot]
        const accent=end||((!figure||figure.kind==='free')?t===start||level===10&&strong:figure.kind==='jump'&&len>=3)
        if(design?.anime&&end&&c.symbol==='I+2'){
          notes.unshift(melody-6,melody-5)
        }else if(level>=8&&accent&&(!design?.anime||end||len>=3)){
          const under=Array.from({length:7},(_,i)=>melody-i-1).filter(n=>n>=3&&c.has(n))
          const size=end||level===10&&(t===start||figure)?3:2
          for(const n of under){
            if(notes.length>=size)break
            if(notes[0]-n>=2&&pitch(melody,key).midi-pitch(n,key).midi<=12)notes.unshift(n)
          }
        }
        add(0,t,len,notes,c)
        t+=len
      }
      // Each accompaniment pattern spans half a bar, except sustained bass notes.
      const bass=design?.anime&&level>=5?mod(c.root+13,7)-13:
        level>=7||style==='Jazz'||graded&&level===6?mod(c.root+14,7)-14:mod(c.root+12,7)-12
      const upper=c.offsets.includes(6)?6:4
      let pattern=end?null:design?.anime?animeBass(level,slot,c,figures[slot],design.wholeBarHarmony):graded?gradedBass(style,level,slot,upper,pick):accompaniment(style,level,half,upper,pick)
      if(classical&&!end)pattern=classicalBass(texture,level,slot,upper,pattern)
      else if(chopin&&!end)pattern=chopinBass(texture,level,slot,upper,pattern)
      else if(texture&&!end)pattern=romanticBass(texture,level,slot,upper,pattern)
      if(advanced&&slot%8===4){
        // A stride leap from the low root to an upper voicing, then a
        // descending broken chord. The other hand keeps its own rhythm.
        pattern=[[2,0],[3,7,9],[1,7],[1,4],[1,2]]
      }
      if(end)pattern=[[16,...(design?.anime&&level>=5?[0,4]:level>=7?[0,7]:plan&&level>=5?[0,2,4]:[0])]]
      if(!pattern){
        if(level<3){if(half)continue;pattern=[[16,0]]}
        else if(level<5)pattern=[[8,half&&chords[slot-1].symbol===c.symbol?4:0]]
        else if(level===5)pattern=[[4,0],[4,half?2:4]]
        else if(level===6)pattern=[[4,0],[4,2,upper]]
        else if(level===7)pattern=[[4,0],[2,2],[2,upper]]
        else if(level===8)pattern=pick([[[2,0],[2,4],[2,2],[2,upper]],[[2,0],[4,2,upper],[2,4]]])
        else if(level===9)pattern=pick([[[2,0],[2,4],[2,7],[2,2,upper]],[[3,0],[1,4],[2,2,upper],[2,7]]])
        else pattern=pick([
          [[2,0,7],[1,4],[1,7],[2,2,upper],[2,4,9]],
          [[1,0],[1,4],[1,7],[1,9],[3,2,upper],[1,4]],
          [[2,0,7],[3,2,upper],[1,4],[2,7,9]],
          [[3,0],[1,4],[1,7],[1,9],[2,2,upper]]
        ])
      }
      t=start
      for(const [len,...offsets] of pattern){
        add(1,t,len,offsets.map(n=>bass+n),c)
        t+=len
      }
    }
    if(texture){
      const mark=phraseDynamics(texture,b)
      if(!b||phraseDynamics(texture,b-1)!==mark){
        const prefix='!'+mark+'!'
        lines[0]=prefix+lines[0].trim()
        if(midpoints[b])midpoints[b]+=prefix.length
      }
    }
    lines.forEach((line,h)=>voices[h].push(line.trim()+(end?' |]':' |')))
  }
  return {voices,events:events.sort((a,b)=>a.beat-b.beat),chords,midpoints,texture}
}
// Spell the root from the key signature and derive quality from the actual
// intervals, including borrowed chords and raised leading tones in minor.
function chordName(key,{root,offsets,changes}){
  const note=n=>pitch(n,key).midi+(changes[mod(n,7)]||0)
  const base=note(root)
  const accidental=base-pitch(root,'C').midi
  const name='CDEFGAB'[mod(root,7)]+['bb','b','','#','##'][accidental+2]
  const minor=note(root+2)-base===3
  const diminished=note(root+4)-base===6
  const seventh=offsets.includes(6)
  if(diminished)return name+(seventh?(note(root+6)-base===9?'dim7':'m7b5'):'dim')
  const suffix=seventh?(note(root+6)-base===11?'maj7':'7'):offsets.includes(1)?'add9':''
  return name+(minor?'m':'')+suffix
}

function labeledVoices(key,{voices,chords,midpoints}){
  const treble=voices[0].map((bar,i)=>{
    const first=chordName(key,chords[2*i])
    const second=chordName(key,chords[2*i+1])
    if(first!==second&&midpoints?.[i]){
      const at=midpoints[i]+1
      bar=bar.slice(0,at)+'"'+second+'"'+bar.slice(at)
    }
    return '"'+first+'"'+bar
  })
  return [treble,...voices.slice(1)]
}
function notation(piece,voices,count,bpm){
  const compound=piece.style==='Romantic'&&(piece.version??9)>=9
  let abc='X:1\nT:'+piece.name+(piece.style?' ('+piece.style+')':'')+'\nM:'+(compound?'12/8':'4/4')+'\nL:1/16\nQ:'+(compound?'3/8':'1/4')+'='+bpm+'\n%%score { RH | LH }\nV:RH clef=treble\nV:LH clef=bass\nK:'+piece.key+'\n'
  const ids=['RH','LH','Inner']
  if(voices[2]){
    abc=abc.replace('{ RH | LH }','{ ( RH Inner ) | LH }')
      .replace('V:LH clef','V:Inner clef=treble\nV:LH clef')
  }
  for(let i=0;i<piece.bars;i+=count) (voices[2]?[0,2,1]:[0,1]).forEach(h=>abc+='[V:'+ids[h]+'] '+voices[h].slice(i,i+count).join(' ')+'\n')
  return abc
}
// Compare the music itself, ignoring titles, tempo, enharmonic spelling and
// seeds. Both hands are continuous, so the ordered durations imply onsets.
function musicIdentity(score){
  const voices=['','']
  const opening=[]
  for(const e of score.events){
    voices[e.hand]+=String.fromCharCode(32+Math.round((score.texture==='Nocturne'?6:4)*e.len),...e.pitches.map(n=>n+64))
    if(!e.hand&&!e.inner&&e.beat<8){
      for(let i=0;i<e.len*4;i++)opening.push(e.pitches.at(-1))
    }
  }
  return {full:voices.join(':'),melody:voices[0],opening}
}

// Keep independent transposition-invariant signatures. Timing is omitted
// from melody so changing durations cannot disguise a repeated tune.
function musicalShape(score){
  const line=score.events.filter(e=>!e.hand&&!e.inner)
  const first=line[0]?.pitches.at(-1)
  const melody=line.map(e=>String.fromCharCode(100+e.pitches.at(-1)-first)).join('')
  const rhythm=line.map(e=>String.fromCharCode(64+Math.round(e.len*12))).join('')
  const roots=(score.chords||[]).map(c=>c.root)
  const harmony=roots.map(r=>mod(r-roots[0],7)).join('')
  return [melody,rhythm,harmony]
}

function freshExercise(settings,current,recent,randomSeed){
  if(settings.version>=10){
    const prior=musicalShape(current)
    const history=recent.slice(-256).map(s=>s.split('\x1f')).filter(a=>a.length===4)
    const last=history.at(-1)
    const seen=new Set(recent)
    const tunes=new Set(history.map(a=>a[1]))
    const beats=new Set(history.map(a=>a[2]))
    const paths=new Set(history.map(a=>a[3]))
    let best,quality=-Infinity
    for(let attempt=0;attempt<48;attempt++){
      const piece={...settings,seed:randomSeed()}
      const score=compose(piece)
      const [melody,rhythm,harmony]=musicalShape(score)
      if(melody===prior[0]||rhythm===prior[1]||harmony===prior[2])continue
      const identity=[musicIdentity(score).full,melody,rhythm,harmony].join('\x1f')
      const opening=melody.slice(0,5)
      const newStart=opening!==prior[0].slice(0,5)&&!history.slice(-4).some(a=>a[1].slice(0,5)===opening)
      const rank=Number(!seen.has(identity))*64+Number(!tunes.has(melody))*32+
        Number(newStart)*16+Number(!beats.has(rhythm))*8+Number(!paths.has(harmony))*4+
        Number(!last||last[2]!==rhythm&&last[3]!==harmony)
      if(rank>quality){best={piece,score,identity};quality=rank}
      if(rank===125||attempt>=7&&rank>=112&&(settings.bars===4||settings.level<=3))break
    }
    return best
  }
  const previous=musicIdentity(current)
  const seen=new Set(recent)
  const melodies=new Set(recent.slice(-64).map(s=>s.split(':')[0]))
  let best,quality=-Infinity
  // The shortest beginner exercises have a finite pool. Prefer new music,
  // then the least recently heard piece if the sampled pool is exhausted.
  for(let attempt=0;attempt<48;attempt++){
    const piece={...settings,seed:randomSeed()}
    const score=compose(piece)
    const id=musicIdentity(score)
    if(id.full===previous.full)continue
    const distance=id.opening.filter((n,i)=>n!==previous.opening[i]).length
    const newStart=id.opening.slice(0,16).some((n,i)=>n!==previous.opening[i])
    const newMelody=id.melody!==previous.melody&&!melodies.has(id.melody)
    const novel=!seen.has(id.full)
    const rank=novel?10000+(newMelody?100:0)+(newStart?50:0)+distance:
      -recent.lastIndexOf(id.full)+distance/40
    if(rank>quality){
      best={piece,score,identity:id.full}
      quality=rank
    }
    if(novel&&newMelody&&newStart&&distance>=12)break
  }
  return best
}
if(typeof module!=='undefined')module.exports={compose,notation,keys,musicIdentity,freshExercise,chordName,labeledVoices,musicalShape,performanceBeat}

// A section spans four bars. Plan the returns and the harmonic high point
// before choosing either hand's figures. Older saved seeds bypass this pass.
function planForm({style,key,bars,level,seed}){
  const size=bars/4,minor=key.endsWith('m')
  const variations=size>1&&(seed>>>0)%4===0
  const rondo=!variations&&size>=5&&(style==='Classical'||(seed&1))
  const form=size===1?'Period':variations?'Theme and variations':
    size===2?'Period with answer':rondo?'Rondo':size===3?'ABA':'Expanded ternary'
  const sections=Array.from({length:size},(_,i)=>{
    if(!i||i===size-1||variations||rondo&&i%2===0)return 'A'
    return rondo&&i%4===3?'C':'B'
  })
  const peak=Math.min(bars-2,Math.floor(bars*.72))
  return {style,key,bars,level,minor,form,sections,peak,variations,seed,paths:[],excursions:[]}
}

function shapeHarmony(path,d,bar){
  const i=bar/4,section=d.sections[i],prior=d.sections.indexOf(section)
  // Mix idiomatic openings with the free paths before developing reprises.
  if(d.idioms&&i===prior&&(d.seed>>>i)%3!==0){
    const {level,minor,style}=d
    const tonic=minor?'I':'I:'
    const openings={
      Classical:['I','V','I','IV'],
      Romantic:minor?['I','VII','vi','V']:['I','V/vi','vi','IV'],
      Jazz:[tonic,'vi:','ii:','V:'],
      Modern:['I+2','I+2','vi','vi']
    }
    if(level<=3){
      const pairs={Classical:['I','IV'],Romantic:['vi','IV'],Jazz:['I','ii'],Modern:['vi','I']}
      path.splice(0,4,...pairs[style].flatMap(x=>[x,x]))
    }else if(level<6&&style==='Classical'){
      path.splice(0,4,...openings.Classical)
    }else if(level<6&&style==='Jazz'){
      path.splice(0,4,'I','vi','ii:','V:')
    }else if(level>=6&&level<10){
      path.splice(0,4,...openings[style])
    }
  }
  if(i!==prior){
    // Keep the theme recognizable, but leave the cadence free to change.
    const length=d.variations?4:2
    path.splice(0,length,...d.paths[prior].slice(0,length))
    if(path[length-1].includes('/'))path[length]=d.paths[prior][length]
  }
  if(i&&d.level>=6&&(section!=='A'||d.sections.length===2||d.variations&&i%2)){
    // ii–V–I and a second cadence in the dominant (relative major in
    // minor). Return via a shared chord and the home dominant.
    const pivot=(d.seed>>>3)%3
    const away=d.minor?[['IV','vi','I'][pivot],'VII:','iii','vi','IV','VII:','iii','iii']:
      [['vi','I','iii'][pivot],'V/V','V','iii','vi','V/V','V','V']
    const last=bar+4===d.bars
    if(last||d.variations){
      path.splice(2,6,...away.slice(0,3),'V:',...path.slice(6))
    }else{
      path.splice(0,8,...away)
      if(d.style==='Jazz')path[0]+=':'
    }
    d.excursions.push({bar:bar+1,target:d.minor?'relative major':'dominant'})
  }
  // An unresolved dominant prepares the final return.
  if(i===d.sections.length-2&&d.level>=4&&d.style!=='Jazz'&&!d.excursions.some(e=>e.bar===bar+1))
    path.splice(5,3,'IV','V','V')
  d.paths.push(path.slice())
}

const sounding=(n,c,key)=>pitch(n,key).midi+(c.changes[mod(n,7)]||0)
const nearestDegree=(pool,target)=>pool.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a)
function repitch(e,degrees,c,key){
  e.degrees=degrees
  e.pitches=degrees.map(n=>sounding(n,c,key))
}

function developTheme(groups,d,chords){
  // Echo the opening in an answering register. In the middle sections,
  // reflect its intervals about the local chord tone. Never copy a cadence.
  const theme=groups[0].map(e=>({...e}))
  const origin=theme[0].degrees.at(-1)
  for(let s=2;s<groups.length-2;s+=2){
    const section=Math.floor(s/8),local=s%8,c=chords[s]
    const returning=d.sections[section]==='A'
    const exact=!local&&returning&&(!d.variations||section===d.sections.length-1)
    if(!exact&&(local>2||d.level>=9&&groups[s].length>=4||
        d.style==='Romantic'&&d.level===10&&local===2))continue
    if(!exact&&theme.length>5)continue
    if(!exact&&local===2&&d.style!=='Anime'&&d.style!=='Classical'&&section)continue
    if(exact){
      groups[s]=theme.map(e=>({...e,beat:e.beat+2*s}))
      continue
    }
    // Preserve existing rhythms during development.
    const pool=Array.from({length:d.level<=5?10:17},(_,i)=>i).filter(c.has)
    const start=nearestDegree(pool,origin+(returning?2:-2))
    if(d.level<3)continue
    groups[s].forEach((e,i)=>{
      const interval=theme[i%theme.length].degrees.at(-1)-origin
      const target=start+(returning?interval:-interval)
      const n=nearestDegree(pool,target)
      if(e.degrees.length===1&&Math.abs(n-e.degrees[0])<=4)repitch(e,[n],c,d.key)
    })
  }
}

// Score chord inversions by independent voice motion. Keep the bass
// foundation and characteristic stride leaps, and reserve room for the RH.
function leadBass(bass,top,c,d,previous){
  const limit=Math.min(...top.flatMap(e=>e.pitches))
  const midi=n=>sounding(n,c,d.key)
  const tones=Array.from({length:19},(_,i)=>i-16).filter(n=>c.has(n)&&midi(n)<limit)
  for(const e of bass){
    let notes=e.degrees.slice()
    const stride=d.level===10&&Math.floor(e.beat/2)%8===4
    if(!stride&&notes.length>1&&previous&&notes.at(-1)-notes[0]<7&&e.beat%2!==0){
      const candidates=[notes]
      for(let k=-1;k<=1;k+=2){
        const shift=notes.slice()
        if(k>0)shift.push(shift.shift()+7)
        else shift.unshift(shift.pop()-7)
        if(shift.every(n=>tones.includes(n))&&shift.at(-1)-shift[0]<=6)candidates.push(shift)
      }
      const cost=ns=>{
        const motion=ns.reduce((sum,n,i)=>sum+Math.abs(midi(n)-previous[Math.min(i,previous.length-1)])+
          .55*Math.abs(n-notes[i]),0)
        if(!d.voiceLeading)return motion
        const low=midi(ns[0]),high=midi(ns.at(-1))
        // Close intervals are muddy low on the piano. Prefer common
        // tones in the middle register and leave space for the melody.
        return motion+Math.max(0,48-low)*1.8+Math.max(0,4-(limit-high))*3-
          ns.filter(n=>previous.includes(midi(n))).length*2
      }
      notes=candidates.sort((a,b)=>cost(a)-cost(b))[0]
    }
    while(midi(notes.at(-1))>=limit)notes=notes.map(n=>n-7)
    if(d.anime&&notes.length===2&&midi(notes[0])<45&&midi(notes[1])-midi(notes[0])<5){
      // Open a low third into a sixth when the right hand leaves room.
      // Otherwise keep the upper tone over the already sounding root.
      notes=midi(notes[0]+7)<limit?[notes[1],notes[0]+7]:[notes[1]]
    }
    repitch(e,notes,c,d.key)
    // Compare chord to chord, not to the intervening bass root.
    if(!d.voiceLeading||!previous||notes.length>1&&notes.at(-1)-notes[0]<7)previous=e.pitches
  }
  return previous
}

// A delayed bass answer to the upper voice, moving in contrary motion.
// The outer notes are chord tones. Between them is a diatonic passing note.
function answer(bass,subject,c,d,beat){
  const motion=subject.at(-1).degrees.at(-1)-subject[0].degrees.at(-1)
  const direction=motion>0?-1:1
  const root=bass[0].degrees[0]
  const first=direction>0?root:root+4
  const lengths=d.style==='Romantic'?[1,2/3,1/3]:d.style==='Jazz'?[.5,1,.5]:[1,.5,.5]
  let t=beat
  return lengths.map((len,i)=>{
    const e={hand:1,beat:t,len,answer:true}
    // A pedaled answer must not accumulate low adjacent seconds. Use a
    // broken dominant that leaves the lead free to resolve by step.
    const degree=d.anime?root+[0,4,c.offsets.includes(6)?6:2][i]:first+i*direction
    repitch(e,[degree],c,d.key)
    t+=len
    return e
  })
}

// Keep finger 5 on the melody. Try all ordered assignments of the four
// remaining fingers, rejecting stretches and rapid changes of position.
function playableUnder(high,inner){
  const maxSpan=[0,5,7,9,12]
  let paths=[[]]
  for(const e of inner){
    let shapes=[[]]
    for(const pitch of e.pitches){
      const next=[]
      for(const shape of shapes)for(let finger=(shape.at(-1)?.finger||0)+1;finger<=4;finger++){
        if(high-pitch>maxSpan[5-finger])continue
        if(shape.some(n=>pitch-n.pitch>maxSpan[finger-n.finger]))continue
        next.push([...shape,{finger,pitch}])
      }
      shapes=next
    }
    paths=shapes.filter(shape=>paths.some(prev=>shape.every(n=>prev.every(p=>
      n.pitch===p.pitch||((n.pitch-p.pitch)*(n.finger-p.finger)>0&&
        Math.abs(n.pitch-p.pitch)<=maxSpan[Math.abs(n.finger-p.finger)])))))
    if(!paths.length)return false
  }
  return true
}

// Find a playable line under a stationary fifth finger. Keep written
// subdivisions when there is already a moving figure, and score the
// whole line so the nearest first note doesn't force a jump later.
function innerLine(line,bass,pool,c,d,previous){
  const first=line[0],high=first.pitches.at(-1)
  const step=d.style==='Romantic'?1/3:.5
  const tail=line.slice(1)
  const rhythm=tail.length>=2?tail:Array.from({length:Math.round(2/step)-1},(_,i)=>({
    beat:first.beat+(i+1)*step,len:step
  }))
  const start=[]
  if(first.degrees.length>1){
    const chord={hand:0,inner:true,beat:first.beat,len:rhythm[0].beat-first.beat}
    repitch(chord,first.degrees.slice(0,-1),c,d.key)
    if(!playableUnder(high,[chord]))return
    start.push(chord)
  }
  let paths=[{notes:start,cost:0}]
  for(const target of rhythm){
    const low=bass.findLast(e=>e.beat<=target.beat+1e-6)
    const next=[]
    for(const degree of pool){
      const note={hand:0,inner:true,beat:target.beat,len:target.len}
      repitch(note,[degree],c,d.key)
      const pitch=note.pitches[0]
      for(const path of paths){
        const last=path.notes.at(-1)?.pitches.at(-1)??previous
        const motion=last===undefined?0:Math.abs(pitch-last)
        const doubling=low.pitches.some(p=>mod(pitch-p,12)===0)
        const original=target.pitches?.at(-1)
        const cost=path.cost+motion*.65+(motion===0&&path.notes.length?6:0)+
          (doubling?2:0)+Math.abs(high-pitch-5)*.3+
          (original===undefined?0:Math.min(8,Math.abs(pitch-original))*.55)
        const notes=[...path.notes,note]
        if(playableUnder(high,notes))next.push({notes,cost})
      }
    }
    paths=next.sort((a,b)=>a.cost-b.cost).slice(0,6)
    if(!paths.length)return
  }
  return paths.find(p=>new Set(p.notes.flatMap(e=>e.pitches)).size>=2)?.notes
}

// Separate the singing note from the figuration underneath. If the
// existing tail fits under the held finger, retain its pitches and timing.
function divideTreble(line,bass,c,d,beat,previous,allowFill){
  const first=line[0],n=first.degrees.at(-1),high=first.pitches.at(-1)
  const floor=Math.max(...bass.flatMap(e=>e.pitches))
  const width=d.level>=8?12:d.level>=6?9:7
  const fits=m=>m>floor&&high-m>=3&&high-m<=width
  if(!c.has(n))return
  const tail=line.slice(1)
  const natural=tail.length>=2&&tail.every(e=>e.pitches.every(fits))&&playableUnder(high,tail)
  const pool=Array.from({length:7},(_,i)=>n-i-1).filter(k=>c.has(k)&&fits(sounding(k,c,d.key)))
  const inner=[]
  if(natural){
    if(d.voiceLeading&&first.degrees.length>1){
      const chord={hand:0,inner:true,beat,len:first.len}
      repitch(chord,first.degrees.slice(0,-1),c,d.key)
      inner.push(chord)
    }
    for(const e of tail)inner.push({...e,inner:true})
  }else if(d.voiceLeading){
    if(!allowFill||pool.length<2||line.length>5)return
    const moving=innerLine(line,bass,pool,c,d,previous)
    if(!moving)return
    inner.push(...moving)
  }else{
    if(!allowFill||pool.length<2||line.length>5&&beat%16<8)return
    const compound=d.style==='Romantic'
    const step=compound?1/3:.5
    const pattern=compound?(pool.length>=3?[0,1,2,1,0]:[0,1,0,1,0]):
      d.style==='Modern'?[1,0,1]:[0,1,0]
    const start=nearestDegree(pool,previous??first.degrees[0])
    if(start===pool.at(-1))pool.reverse()
    for(const [i,index] of pattern.entries()){
      const e={hand:0,inner:true,beat:beat+(i+1)*step,len:step}
      const degree=pool[Math.min(index,pool.length-1)]
      repitch(e,[degree],c,d.key)
      inner.push(e)
    }
  }
  if(!playableUnder(high,inner))return
  const held={...first,len:2,detached:false,held:true}
  repitch(held,[n],c,d.key)
  return {held,inner}
}

// State a short accompaniment figure at the start of a phrase. Leave
// the answering voices, wide leaps and final cadence to the existing plan.
function idiomaticBass(d,s,c,line,bass){
  const {level,style,key}=d
  if(level<4||s%8>1||!bass.length)return bass
  const second=s%2
  const variant=(d.seed+Math.floor(s/8))&1
  let pattern
  if(style==='Classical'){
    // Alberti, alternating with a murmuring repeated upper dyad.
    if(level<5)return bass
    if(level===5)pattern=second?[[2],[4]]:[[0],[4]]
    else{
      pattern=second&&variant?[[0],[2,4],[0],[2,4]]:[[0],[4],[2],[4]]
      if(level===10)pattern=pattern.concat(pattern)
    }
  }else if(style==='Romantic'){
    // A single sweeping broken chord across two dotted-quarter pulses.
    pattern=level<6?[[0],[4],[7],[4],[2],[4]]:
      variant?[[0],[4],[7],[9],[7],[4]]:[[0],[4],[7],[9],[11],[9]]
  }else if(style==='Modern'){
    // Carry the 3+3+2 accent cycle across the change on beat three.
    if(level<5)return bass
    pattern=second?[[4],[0],[7],[4]]:[[0],[4],[7],[0]]
  }else if(style==='Jazz'){
    if(level<6||!c.offsets.includes(6))return bass
    // Root followed by offbeat third/seventh comping.
    pattern=variant!==second?[[0],[2,6],[4]]:[[0],[4],[2,6]]
  }else{
    if(level<5)return bass
    // J-pop octave bass pulse under the returning vocal line.
    pattern=second?[[4],[7],[0]]:[[0],[7],[4]]
  }
  const limit=Math.min(...line.flatMap(e=>e.pitches))
  const floor=style==='Classical'||style==='Jazz'?10:14
  let root=mod(c.root+floor,7)-floor
  const high=Math.max(...pattern.flat())
  while(sounding(root+high,c,key)>=limit)root-=7
  if(sounding(root,c,key)<28)return bass
  const lengths=pattern.length===3?
    (style==='Jazz'&&variant!==second?[.5,1,.5]:[1,.5,.5]):pattern.map(()=>2/pattern.length)
  let beat=2*s
  return pattern.map((offsets,i)=>{
    const e={hand:1,beat,len:lengths[i]}
    if(style==='Modern'){
      e.pulse=[0,3,6].includes(second*4+i)
      e.detached=true
    }
    repitch(e,offsets.map(n=>root+n),c,key)
    beat+=e.len
    return e
  })
}

// Reduce block chords to the existing outer voices. Keep written-out
// inner lines independent and preserve the full closing sonority.
function baroqueStudy(right,left,{bars,level}){
  for(const [hand,groups] of [right,left].entries()){
    for(const group of groups.slice(0,2*(bars-1))){
      for(const e of group){
        // Keep the top of the level 10 stride figure to retain the leap.
        const stride=level===10&&Math.floor(e.beat/2)%8===4
        const index=hand&&!stride?0:-1
        e.degrees=[e.degrees.at(index)]
        e.pitches=[e.pitches.at(index)]
      }
    }
  }
}

function arrange(score,d){
  const {chords}=score
  const groups=()=>chords.map(()=>[])
  const right=groups(),left=groups(),inner=groups()
  for(const e of score.events)(e.hand?left:right)[Math.floor(e.beat/2+1e-7)].push(e)
  if(!d.anime)developTheme(right,d,chords)
  if(d.style==='Baroque')baroqueStudy(right,left,d)
  let previous,innerEnd
  for(let s=0;s<chords.length;s++){
    const c=chords[s],line=right[s]
    if(!line.length)continue
    for(const e of line){
      const notes=e.degrees.slice()
      while(sounding(notes.at(-1),c,d.key)-sounding(notes[0],c,d.key)>12)notes.shift()
      repitch(e,notes,c,d.key)
    }
    if(d.idioms)left[s]=idiomaticBass(d,s,c,line,left[s])
    if(d.level>=5&&s%8===(d.anime?5:3)&&s<chords.length-2)
      left[s]=answer(left[s],right[s-1],c,d,2*s)
    previous=leadBass(left[s],line,c,d,previous)
    if(d.level<4||s>=chords.length-3||!left[s].length)continue
    if(d.anime&&(s%8<4||s%8===5||line.length>=4))continue
    const allowFill=s%8===1||d.level>=6&&[3,4,5].includes(s%8)
    // Leave virtuoso gestures and offbeat leaps intact.
    if((s%8<4||d.style==='Romantic')&&(line.length>=6||line.some((e,i)=>i&&Math.abs(e.pitches.at(-1)-line[i-1].pitches.at(-1))>=12)))continue
    const split=divideTreble(line,left[s],c,d,s*2,innerEnd,allowFill)
    if(split){
      right[s]=[split.held]
      inner[s]=split.inner
      innerEnd=d.voiceLeading?split.inner.at(-1).pitches.at(-1):split.inner.at(-1).degrees[0]
    }
  }
  const parts=[right,left]
  if(inner.some(g=>g.length))parts.push(inner)
  score.design=d
  express(parts,d)
  score.events=parts.flat(2).sort((a,b)=>a.beat-b.beat)
  engrave(score,parts,d)
  return score
}

function baroqueExpression(parts,d){
  // Contrast the statement and its quieter echo in two-bar terraces.
  // Release short notes cleanly without clipping a sustained upper voice.
  for(const [v,groups] of parts.entries()){
    let lastMark
    for(const [s,group] of groups.entries()){
      if(!group.length)continue
      const closing=s>=2*(d.bars-1)
      const echo=!closing&&s%8>=4
      const mark=echo?'!p!':'!mf!'
      for(const e of group){
        const sustain=e.held||closing
        const light=!sustain&&e.len<=.5&&e.beat%1!==0
        e.prefix=''
        e.art=e.held?'!tenuto!':light?'.':''
        e.gate=sustain ? 1 : light ? .58 : .82
        e.expression=(echo ? .67 : 1)*(v===2 ? .62 : v===1&&!e.answer ? .9 : 1)
      }
      if(!v&&lastMark!==mark)group[0].prefix=mark
      lastMark=mark
    }
  }
}

function express(parts,d){
  if(d.style==='Baroque')return baroqueExpression(parts,d)
  const lyrical=['Romantic','Anime','Modern'].includes(d.style)
  const compound=d.style==='Romantic'
  const dynamics=['p','mp','mf','f']
  const start=lyrical?0:1
  const contour=b=>b<=d.peak?start+(3-start)*b/d.peak:3-(3-start)*(b-d.peak)/(d.bars-1-d.peak)
  const volume=b=>.64+.16*contour(Math.min(d.bars-1,b))
  for(let s=0;s<parts[0].length;s++){
    const bar=Math.floor(s/2),end=bar===d.bars-1
    for(const [v,groups] of parts.entries()){
      const group=groups[s]
      if(!group.length)continue
      const first=group[0],last=group.at(-1)
      for(const e of group){
        const accent=e.pulse||d.style==='Jazz'&&!v&&e.beat%1===.5&&e.len>=1
        const detached=!e.held&&(e.detached||
          d.style==='Modern'&&v===1&&e.len<=.5&&s%2===0)
        e.expression=volume(e.beat/4)*(v===2 ? .52 : v===1 ? (e.answer ? .81 : .67) : 1)*(accent?1.13:1)
        if(d.anime){
          if(v===1)e.expression*=e===first ? .94 : .79
          if(!v)e.expression*=e.len<.5 ? .82 : e.len>=1?1.08:.97
        }
        e.art=e.pulse?'!accent!':detached?'.':accent?'!accent!':e.held?'!tenuto!':''
        e.gate=detached ? .48 : e.held?1:e.answer ? .97 : v===1 ? .82 : lyrical?1:.94
        e.prefix=''
      }
      if(!v){
        if(!(s%2)){
          const mark=Math.round(contour(bar))
          if(!bar||mark!==Math.round(contour(bar-1)))first.prefix+='!'+dynamics[mark]+'!'
          if((compound||d.style==='Anime')&&!bar&&d.level>=4)first.prefix+='"^rubato"'
          if(d.swing&&!bar)first.prefix+='"^Swing"'
        }
      }
      if(v===1&&lyrical&&d.level>=4&&group.length>1&&!group.some(e=>e.art==='.')){
        // Sustain the bass foundation. Repeated keys damp the old sample
        // before its next attack, even when the other notes still ring.
        const release=end?4*d.bars:2*s+2
        first.prefix+='"_Ped."'
        last.prefix+='"_*"'
        for(const [i,e] of group.entries()){
          const repeat=group.slice(i+1).find(next=>next.pitches.some(p=>e.pitches.includes(p)))
          e.pedalUntil=repeat?.beat??release
        }
      }
    }
    if(s%2===0&&d.level>=3&&!end){
      const barNotes=parts[0][s].concat(parts[0][s+1])
      const hairpin=bar===d.peak-1?'crescendo':bar===d.peak?'diminuendo':null
      if(hairpin&&barNotes.length>1){
        barNotes[0].prefix='!'+hairpin+'(!'+barNotes[0].prefix
        barNotes.at(-1).hairpinEnd='!'+hairpin+')!'
      }
    }
  }
}

// Store a monotone mapping between score beats and performance beats.
// Each bar still takes exactly four pulses, including after tempo changes.
function performanceBeat(beat,style,inverse=false){
  if(style==='Swing'){
    const whole=Math.floor(beat),fraction=beat-whole
    const from=inverse ? 2/3 : .5,to=inverse ? .5 : 2/3
    return whole+(fraction<from?fraction*to/from:to+(fraction-from)*(1-to)/(1-from))
  }
  const amount=style==='Romantic' ? .13 : style==='Anime' ? .06 : 0
  if(!amount)return beat
  const warp=x=>x+amount*Math.sin(Math.PI*x/2)
  if(!inverse)return warp(beat)
  let x=beat
  for(let i=0;i<8;i++)x+=beat-warp(x)
  return x
}

function engrave(score,parts,d){
  const unit=d.style==='Romantic'?6:4
  const duration=t=>t===1?'':String(t)
  const signs=['__','_','=','^','^^']
  score.midpoints=[]
  score.voices=parts.map((groups,v)=>Array.from({length:d.bars},(_,bar)=>{
    const state=new Map()
    let text='',cursor=0
    function spell(n,midi){
      const base=pitch(n,'C'),normal=pitch(n,d.key).midi
      const before=state.get(n)??normal
      const explicit=midi!==before
      state.set(n,midi)
      return (explicit?signs[midi-base.midi+2]:'')+base.abc
    }
    function gap(to){
      while(to>cursor){
        const len=[24,16,12,8,6,4,3,2,1].find(x=>x<=to-cursor)
        text+=' x'+duration(len)
        cursor+=len
      }
      cursor=to
    }
    for(const e of groups[2*bar].concat(groups[2*bar+1])){
      const tick=Math.round((e.beat-bar*4)*unit)
      if(v===2&&tick>cursor){
        gap(tick-tick%(unit*2))
        if(tick>cursor)text+=' z'+duration(tick-cursor)+' '
        cursor=tick
      }
      gap(tick)
      if(!v&&tick===unit*2)score.midpoints[bar]=text.length
      if(tick%unit===0&&text)text+=' '
      text+=(e.hairpinEnd||'')+e.prefix+e.art
      const notes=e.degrees.map((n,i)=>spell(n,e.pitches[i])).join('')
      const len=Math.round(unit*e.len)
      text+=(e.degrees.length>1?'['+notes+']':notes)+duration(len)
      cursor+=len
    }
    gap(4*unit)
    return text.trim()+(bar===d.bars-1?' |]':' |')
  }))
}
// Keep the harmonic pulse at one triad per bar. The two slots still
// exist for independent rhythms in each hand. Reuse the opening chord
// under the returning hook and vary how the next line answers it.
function animeTriads(d,bar,pick){
  const {level,minor,bars,sections,paths}=d
  const index=bar/4,last=bar+4===bars
  const returning=index>0&&sections[index]==='A'
  const previous=paths.at(-1)?.at(-1)
  const choose=(options,avoid)=>pick(options.filter(c=>c!==avoid))
  const start=returning?paths[0][0]:choose(['I','IV','vi','I','IV'],previous)
  const bridge=!last&&level>=6&&(sections[index]!=='A'||d.variations&&index%2)
  let progression
  if(last){
    // A clear predominant and dominant give the melody room to settle.
    const second=choose(minor?['IV','vi','VII','IV','iii']:['IV','ii','vi','IV','iii'],start)
    progression=[start,second,'V','I']
  }else if(d.idioms&&!index&&d.seed%3===0){
    // Royal Road in major or its relative-minor equivalent.
    progression=minor?['vi','VII','v','I']:['IV','V','iii','vi']
  }else if(bridge){
    // Visit the relative key using only chords shared with the home key.
    progression=minor?[start,choose(['IV','vi'],start),'VII','iii']:
      [start,choose(['IV','ii'],start),'V','vi']
    d.excursions.push({bar:bar+1,target:minor?'relative major':'relative minor'})
  }else{
    const second=choose(minor?['VII','IV','vi','VII','iii']:['V','V','iii','vi','IV'],start)
    const answers=minor?
      [['iii','I'],['vi','VII'],['IV','VII'],['I','vi'],['iii','vi'],['IV','V']]:
      [['iii','vi'],['iii','vi'],['vi','IV'],['IV','V'],['ii','V'],['I','IV'],['vi','V']]
    const next=sections[index+1]==='A'?paths[0]?.[0]??start:null
    const pair=pick(answers.filter(([a,b])=>a!==second&&b!==next&&!(a===start&&b===second)))
    progression=[start,second,...pair]
  }
  const path=progression.flatMap(symbol=>[symbol,symbol])
  paths.push(path)
  return path
}

// Version 16 bookmarks retain their original harmonic rhythm.
// Anime: build a four-bar verse from short harmonic motions. The two
// panels of the opening can connect in several ways. Reserve the last
// bar for a landing, or a lift into the next section.
function animeHarmony(d,bar,pick){
  if(d.wholeBarHarmony)return animeTriads(d,bar,pick)
  const {level,minor,bars,sections,paths}=d
  const index=bar/4,section=sections[index],last=bar+4===bars
  const returning=index>0&&section==='A'
  const dominant=level>=5?'V:':'V'
  let path
  if(level<=3){
    const first=pick(['I','IV','vi','I'])
    const second=pick((minor?['VII','vi','IV','iii']:['iii','IV','vi','ii']).filter(n=>n!==first))
    path=[first,second,last?'V':minor?'VII':'V',last?'I':pick(['I','vi'])].flatMap(n=>[n,n])
  }else{
    const opening=pick(minor?
      [['vi','VII'],['vi','VII'],['I','VII'],['IV','VII'],['I','vi'],['iii','VII']]:
      [['IV','V'],['IV','V'],['I','V'],['vi','iii'],['vi','IV'],['ii','V'],['I','iii']])
    const response=pick(minor?
      [['iii','I'],['v','I'],['iii','vi'],['I','IV'],['vi','VII']]:
      [['iii','vi'],['iii','vi'],['I','vi'],['IV','V'],['vi','iii'],['I','iii']])
    if(level>=7&&!minor&&response[1]==='vi'&&pick([true,false]))response[0]='V/vi'
    const approach=pick(minor?['IV','vi','IV','ii']:['ii','IV','IV','vi'])
    const landing=last?'I':pick(minor?['vi','I','iii']:['vi','I','V'])
    path=[...opening,...response,approach,dominant,landing,landing]
    if(landing==='iii')path[5]='VII:'
    if(landing==='V')path[5]=level>=7?'V/V':'IV'
    if(!last&&level>=6&&(section!=='A'||d.variations&&index%2)){
      // Pivot into the relative major or the dominant, then answer in A.
      path.splice(4,4,...(minor?['IV','VII:','iii','iii']:['vi','V/V','V','V']))
      d.excursions.push({bar:bar+1,target:minor?'relative major':'dominant'})
    }
    if(level>=5)path=path.map((s,i)=>{
      if(i===4&&s==='ii')return 'ii:'
      if(['vi','IV','iii'].includes(s)&&i<5&&pick([true,false]))return s+':'
      return s
    })
    if(level>=8&&!minor&&last&&pick([true,false]))path[6]=path[7]='I+2'
  }
  if(returning)path.splice(0,2,...paths[0].slice(0,2))
  paths.push(path)
  return path
}

// Start with a singable rhythmic cell. Answer it in bar two, then
// stretch the last syllable before the cadence. Higher levels trade
// the response for a scale and a broken chord, never the opening hook.
function animeFigures(d,chords,pick){
  const {level}=d,figures=[]
  const cell=()=>{
    if(level===1)return pick([[8],[8],[4,4]])
    if(level===2)return pick([[8],[4,4],[4,4]])
    if(level<=4)return pick([[4,2,2],[2,2,4],[4,4],[2,2,2,2]])
    if(level<=6)return pick([[2,4,2],[4,2,2],[2,2,4],[6,2],[2,2,2,2]])
    return pick([[2,4,2],[3,1,2,2],[2,1,1,4],[2,2,3,1],[1,1,2,2,2],[2,2,4]])
  }
  const free=lengths=>({kind:'free',lengths})
  for(let base=0;base<chords.length;base+=8){
    const reprise=base>0&&d.sections[base/8]==='A'
    const a=reprise?figures[0].lengths:cell()
    const b=reprise?figures[1].lengths:cell()
    const cadence=level<3?cell():pick([[4,4],[2,2,4],[4,2,2],[6,2]])
    figures.push(...[a,b,a,cell(),cell(),cadence,cell(),cell()].map(free))
    if(level<7)continue
    const scaleSlot=base+(Object.keys(chords[base+2].changes).length?3:2)
    const arpSlot=base+(scaleSlot===base+2?3:2)
    const anchor=s=>5+mod(chords[s].root-5,7)
    const up=pick([true,false])
    const lengths=level>=9?Array(8).fill(1):[1,1,1,1,2,2]
    const scale=level>=9?[0,1,2,3,4,5,6,7]:[0,1,2,3,4,2]
    figures[scaleSlot]={kind:'run',lengths,notes:scale.map(n=>anchor(scaleSlot)+(up?n:4-n))}
    if(level>=8){
      const arp=level>=9?[0,2,4,7,9,7,4,2]:[0,2,4,7,4,2]
      const notes=arp.map(n=>anchor(arpSlot)+n)
      if(up&&scaleSlot<arpSlot)notes.reverse()
      figures[arpSlot]={kind:'arp',lengths,notes}
    }
    if(level>=9){
      const root=anchor(base+4)
      const jump=level===10?9:7
      figures[base+4]={kind:'jump',lengths:[2,4,1,1],notes:[root,root+jump,root+7,root+4]}
    }
  }
  return figures
}

// A contour is relative to the register, not a stored melody. Keep its
// rhythm and shape for the response, then pull toward the home note.
function animeContour(range,tonic,pick){
  const center=range[Math.floor(range.length/2)]
  const home=nearestDegree(range.filter(n=>mod(n-tonic,7)===0),center)
  const direction=pick([1,1,-1])
  const start=center+pick([-2,-1,0,1,2])
  const shape=[0]
  for(let i=1;i<8;i++){
    const step=pick([1,1,2,-1,-2,0])
    shape.push(Math.max(-3,Math.min(4,shape[i-1]+direction*step)))
  }
  const lift=pick([1,2,-1])
  return (slot,t)=>{
    const local=slot%8
    const index=(local%2)*4+Math.floor(t/2)
    if(local<4)return start+shape[index]+(local>=2?lift:0)
    if(local===4)return center+2+shape[index]/2
    if(local===5)return home+(1-t/8)*2
    return center+shape[index]/2
  }
}

// Let the bass play roots and fifths low, saving thirds and sevenths
// for the top of the pattern. A longer melody gets a busier response.
function animeBass(level,slot,c,figure,wholeBar){
  const color=c.offsets.includes(6)?6:9
  const busy=figure.kind==='run'||figure.kind==='arp'
  if(level===1)return slot%2?[]:[[16,0]]
  if(level<=3)return [[8,slot%2?(level===2?4:2):0]]
  // Continue the arpeggio on beat three instead of striking another
  // bass root. Keep the left hand quiet beneath rapid melodic figures.
  if(wholeBar&&slot%2){
    if(level===4)return [[4,2],[4,4]]
    if(level===5)return [[4,4],[2,2],[2,4]]
    if(level===6||busy)return [[4,4,7],[4,2]]
    if(level>=9)return [[2,9],[1,7],[1,4],[2,2],[2,4,7]]
    return [[2,9],[2,7],[2,4],[2,2]]
  }
  if(level===4)return slot%2?[[4,0],[4,2]]:[[4,0],[4,4]]
  if(level===5)return [[4,0],[2,4],[2,color===6?6:2]]
  if(level===6)return slot%2?[[4,0],[4,4,color]]:[[4,0],[2,4],[2,color===6?6:7]]
  if(busy)return [[4,0],[2,4],[2,4,color]]
  if(level>=9&&slot%2)return [[2,0],[1,4],[1,7],[2,color],[2,7,9]]
  return slot%2?[[2,0],[2,4],[2,7],[2,color]]:[[2,0],[2,4],[2,color],[2,7]]
}
