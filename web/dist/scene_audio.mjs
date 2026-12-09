const BEAT=.55;
const C=[48,[55,60,64]];
const F=[41,[53,57,60]];
const G7=[43,[53,59,62]];
const C_OVER_G=[43,[55,60,64]];

// Silent Night arranged as a light celesta waltz.
const SCORE=[
  [C,[[0,67,1.5],[1.5,69,.5],[2,67,1]]],
  [C,[[0,64,3]]],
  [C,[[0,67,1.5],[1.5,69,.5],[2,67,1]]],
  [C,[[0,64,3]]],
  [G7,[[0,74,2],[2,74,1]]],
  [G7,[[0,71,3]]],
  [C,[[0,72,2],[2,72,1]]],
  [C,[[0,67,3]]],
  [F,[[0,69,2],[2,69,1]]],
  [F,[[0,72,1.5],[1.5,71,.5],[2,69,1]]],
  [C,[[0,67,1.5],[1.5,69,.5],[2,67,1]]],
  [C,[[0,64,3]]],
  [F,[[0,69,2],[2,69,1]]],
  [F,[[0,72,1.5],[1.5,71,.5],[2,69,1]]],
  [C,[[0,67,1.5],[1.5,69,.5],[2,67,1]]],
  [C,[[0,64,3]]],
  [G7,[[0,74,2],[2,74,1]]],
  [G7,[[0,77,1.5],[1.5,74,.5],[2,71,1]]],
  [C,[[0,72,3]]],
  [C,[[0,76,3]]],
  [C,[[0,72,1],[1,67,1],[2,64,1]]],
  [C_OVER_G,[[0,67,1.5],[1.5,65,.5],[2,62,1]]],
  [C,[[0,60,3]]],
  [C,[]],
];

const frequency=note=>440*2**((note-69)/12);

export function createSceneAudio(button,setText){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
  let context,master,wind,room,scoreBus,enabled=false,timer=0,bar=0,nextBar=0;

  function init(){
    context=new Context();
    master=context.createGain();
    master.gain.value=0;
    master.connect(context.destination);
    wind=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
    const data=wind.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    room=context.createConvolver();
    const impulse=context.createBuffer(2,Math.round(context.sampleRate*1.19),context.sampleRate);
    for(let channel=0;channel<2;channel++){
      const decay=impulse.getChannelData(channel);
      const delay=Math.round(context.sampleRate*(.024+channel*.009));
      for(let i=delay;i<decay.length;i++){
        const age=(i-delay)/(decay.length-delay);
        decay[i]=(Math.random()*2-1)*(1-age)**3.6*Math.min(1,age*36);
      }
    }
    room.buffer=impulse;
    const wet=context.createGain();
    wet.gain.value=.14;
    room.connect(wet).connect(master);
  }

  function voice(note,time,volume,hold,attack=.018,partial=2,destination=master){
    const envelope=context.createGain();
    envelope.connect(destination);
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(volume,time+attack);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+hold);
    const fundamental=context.createOscillator();
    fundamental.frequency.value=frequency(note);
    fundamental.connect(envelope);
    const shimmer=context.createOscillator();
    shimmer.frequency.value=frequency(note)*partial;
    const overtone=context.createGain();
    overtone.gain.value=.19;
    shimmer.connect(overtone).connect(envelope);
    for(const oscillator of [fundamental,shimmer]){
      oscillator.start(time);
      oscillator.stop(time+hold+.012);
    }
    shimmer.addEventListener('ended',()=>{
      fundamental.disconnect();shimmer.disconnect();overtone.disconnect();envelope.disconnect();
    },{once:true});
  }

  function celesta(note,time,duration,level=.181){
    const envelope=context.createGain();
    const decay=Math.min(.72,.23+duration*.49);
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(level,time+.013);
    envelope.gain.exponentialRampToValueAtTime(level*.53,time+.089);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+decay);
    envelope.connect(scoreBus);

    const chime=context.createOscillator();
    chime.frequency.value=frequency(note);
    chime.connect(envelope);
    const tine=context.createOscillator();
    tine.frequency.value=frequency(note)*2.015;
    const glint=context.createGain();
    glint.gain.setValueAtTime(.25,time);
    glint.gain.exponentialRampToValueAtTime(.015,time+.19);
    tine.connect(glint).connect(envelope);
    for(const oscillator of [chime,tine]){
      oscillator.start(time);
      oscillator.stop(time+decay+.015);
    }
    chime.addEventListener('ended',()=>{
      chime.disconnect();tine.disconnect();glint.disconnect();envelope.disconnect();
    },{once:true});
  }

  function schedule(){
    const now=context.currentTime;
    if(nextBar<now-.25)nextBar=now+.08;
    while(nextBar<now+.55){
      const [[bass,chord],melody]=SCORE[bar];
      if(melody.length){
        voice(bass,nextBar,.073,.52,.029,2,scoreBus);
        voice(chord[0],nextBar+.085,.034,.42,.019,2.01,scoreBus);
        voice(chord[1],nextBar+BEAT,.048,.40,.021,2.10,scoreBus);
        voice(chord[2],nextBar+2*BEAT,.040,.42,.021,2.10,scoreBus);
        melody.forEach(([offset,note,length])=>{
          celesta(note,nextBar+offset*BEAT,length*BEAT,offset===0 ? .184 : .154);
        });
        if(bar%4===3&&bar<20){
          celesta(chord[2]+12,nextBar+2.48*BEAT,.19,.034);
        }
      }
      bar=(bar+1)%SCORE.length;
      nextBar+=3*BEAT;
    }
  }

  function sync(){
    if(!context||!master)return;
    clearInterval(timer);
    timer=0;
    const now=context.currentTime;
    const playing=enabled&&!document.hidden;
    if(scoreBus){
      const previous=scoreBus;
      previous.gain.setTargetAtTime(0,now,.025);
      setTimeout(()=>previous.disconnect(),150);
      scoreBus=null;
    }
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(playing ? .64 : 0,now,.030);
    if(playing){
      scoreBus=context.createGain();
      scoreBus.connect(master);
      scoreBus.connect(room);
      bar=0;
      nextBar=now+.10;
      schedule();
      timer=setInterval(schedule,125);
    }
  }

  function gust(time,direction){
    const source=context.createBufferSource();
    source.buffer=wind;
    const filter=context.createBiquadFilter();
    filter.type='bandpass';
    filter.Q.value=.62;
    filter.frequency.setValueAtTime(480,time);
    filter.frequency.exponentialRampToValueAtTime(1260,time+.27);
    filter.frequency.exponentialRampToValueAtTime(340,time+1.20);
    const gain=context.createGain();
    gain.gain.setValueAtTime(.0001,time);
    gain.gain.exponentialRampToValueAtTime(.19,time+.29);
    gain.gain.exponentialRampToValueAtTime(.0001,time+1.31);
    const pan=context.createStereoPanner?.();
    if(pan){
      pan.pan.setValueAtTime(-.66*direction,time);
      pan.pan.linearRampToValueAtTime(.66*direction,time+1.05);
      gain.connect(pan).connect(master);
    }else gain.connect(master);
    source.connect(filter).connect(gain);
    source.start(time);
    source.stop(time+1.32);
    source.addEventListener('ended',()=>{
      source.disconnect();filter.disconnect();gain.disconnect();pan?.disconnect();
    },{once:true});
  }

  button.disabled=!Context;
  button.addEventListener('click',async()=>{
    if(enabled)enabled=false;
    else{
      button.disabled=true;
      try{
        if(!context)init();
        await context.resume();
        enabled=context.state==='running';
      }catch{
        enabled=false;
      }finally{
        button.disabled=false;
      }
    }
    button.setAttribute('aria-pressed',String(enabled));
    setText(button,enabled?'soundOff':'soundOn');
    sync();
  });
  document.addEventListener('visibilitychange',sync);

  return {
    play(kind,{lightsOn=false,direction=1}={}){
      if(!enabled||document.hidden||context.state!=='running')return;
      const now=context.currentTime+.018;
      if(kind==='snap'){
        const notes=lightsOn ? [62,69,74,78] : [74,69,62];
        notes.forEach((note,i)=>voice(note,now+i*.090,.123,.78,.013,2.76));
      }
      if(kind==='stir'){
        [62,66,69,71,74,78,81].forEach((note,i)=>voice(note,now+i*.096,.074,.67,.014,2.34));
      }
      if(kind==='wave'){
        gust(now,direction);
        [81,78,76].forEach((note,i)=>voice(note,now+.14+i*.19,.028,.74,.035,3));
      }
      if(kind==='heart'){
        [66,69,74,78,81].forEach((note,i)=>voice(note,now+i*.073,.090,.96,.027,2.76));
      }
    },
    recordingAudio(){
      if(!enabled||context.state!=='running'||!context.createMediaStreamDestination)return null;
      const destination=context.createMediaStreamDestination();
      const track=destination.stream.getAudioTracks()[0];
      if(!track)return null;
      master.connect(destination);
      return {track,release(){
        master.disconnect(destination);
        track.stop();
      }};
    },
  };
}
