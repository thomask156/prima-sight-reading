const {compose}=require('./music')
for(const style of ['Classical','Jazz','Romantic','Modern','Anime']){
 let stats=[]
 for(let level=1;level<=10;level++){
  let seen=new Set(),notes=0
  for(let seed=0;seed<100;seed++){
   const s=compose({style,key:'C',bars:4,level,seed,version:+process.argv[2]||6})
   seen.add(s.voices.join('|'))
   notes+=s.events.reduce((sum,e)=>sum+e.pitches.length,0)
  }
  stats.push((notes/100).toFixed(1)+'/'+seen.size)
 }
 console.log(style,stats.join(' '))
}
