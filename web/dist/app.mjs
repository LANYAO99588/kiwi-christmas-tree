import {createMotionRecognizer,loadLandmarker,snapshotHands,readRecording,MAX_RECORDING_MS,MAX_RECORDING_FRAMES} from './gestures.mjs';
import {createTreeCues} from './tree_cues.mjs';
import {createVideoRecorder} from './video_recording.mjs';
import {createSceneAudio} from './scene_audio.mjs';
import {currentLanguage,setupLanguage,setText,t} from './i18n.mjs';
import {drawGiftCard} from './gift_card.mjs';
const $=id=>document.getElementById(id);
setupLanguage($('language'));
const stage=$('stage'), sceneAudio=createSceneAudio($('sound'),setText);
const videoRecorder=createVideoRecorder(stage,sceneAudio.recordingAudio,{setText,t});
const art=$('art'), canvas=$('effects'), ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const random=()=>Math.random();
let push3D=null, wishTimer=0;
const effects={heart:-Infinity,wind:0,snow:.085};
const cues=createTreeCues();
let width=0,height=0;
const controls=[...document.querySelectorAll('[data-effect]')];
const labels={snap:'snapLit',stir:'stirLit',wave:'waveSnow',heart:'heartRise'};
const phaseText={
  'no-hand':'noHand',
  'snap-ready':'snapReady',
  'stir-ready':'stirReady',
  'wave-ready':'waveReady',
  'heart-ready':'heartReady',
  tracking:'tracking',
};
const fields={name:$('recipient'),wish:$('message')};
const url=new URL(location.href);
for(const [key,field] of Object.entries(fields))field.value=(url.searchParams.get(key)||'').slice(0,field.maxLength);

function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight;
  const scale=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  ctx.setTransform(scale,0,0,scale,0,0);
}
new ResizeObserver(resize).observe(canvas);resize();

function showWish(){
  const name=fields.name.value.trim(), wish=fields.wish.value.trim();
  setText($('wish-for'),name?'wishTo':'wishToYou',{name});
  setText($('wish-text'),wish?'wishCustom':'wishDefault',{wish});
  $('wish').hidden=false;
  clearTimeout(wishTimer);
  wishTimer=setTimeout(()=>$('wish').hidden=true,7000);
}
const fallbackSnow=[230,320,34].flatMap((count,layer)=>Array.from({length:count},(_,i)=>({
  x:random(),y:random(),layer,threshold:i/count,speed:(.045+.035*layer)*(.65+random()),
  phase:random()*7,size:[1.6,2.7,10][layer]*(.65+random()*.66),
})));
const fallbackLamps=Array.from({length:126},(_,i)=>{
  const y=.19+(i%21)*.030+random()*.019;
  return {x:.497+(random()-.5)*(.035+(y-.18)*.59),y,phase:random()*7};
});
let frameTime=performance.now(),drawnSnow=.085;
let fallbackHearts=[];
function draw(now){
  const dt=Math.min(.04,(now-frameTime)/1000);frameTime=now;
  ctx.clearRect(0,0,width,height);
  if(push3D)return;
  if(document.hidden){requestAnimationFrame(draw);return;}
  effects.snow+=(.085-effects.snow)*dt*.56;
  effects.wind*=Math.exp(-dt*.95);
  drawnSnow+=(effects.snow-drawnSnow)*dt*(effects.snow>drawnSnow?5:2.3);
  const {light:rise,ember,ribbon:drawnRibbon}=cues.read(now,reduced.matches);
  const pink=(now-effects.heart)/1000;
  {
    const front=.85-rise*.68;
    ctx.save();ctx.globalCompositeOperation='screen';
    if(rise>.02&&rise<.99&&!reduced.matches){
      const y=height*front,g=ctx.createRadialGradient(width*.50,y,0,width*.50,y,width*.31);
      g.addColorStop(0,`rgba(255,175,75,${.12*Math.sin(Math.PI*rise)})`);g.addColorStop(1,'transparent');
      ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
    }
    for(const [i,lamp] of fallbackLamps.entries()){
      const lit=Math.max(0,Math.min(1,(lamp.y-front)*26));
      const standby=(i%5<3?.55:.105)*ember;
      const intensity=standby+(1-standby)*lit;
      const x=lamp.x*width,y=lamp.y*height,twinkle=reduced.matches?.8:.76+.24*Math.sin(now*.0023+lamp.phase);
      ctx.shadowColor='#ffa443';ctx.shadowBlur=4+lit*9;
      ctx.fillStyle=`rgba(255,203,126,${intensity*twinkle*.91})`;
      ctx.beginPath();ctx.arc(x,y,1.4+twinkle,0,Math.PI*2);ctx.fill();
    }
    ctx.shadowBlur=0;
    const starY=height*.145,starX=width*.498,starR=width*.071;
    const star=ctx.createRadialGradient(starX,starY,0,starX,starY,starR);
    star.addColorStop(0,`rgba(255,212,146,${.20*ember+rise*.53})`);
    star.addColorStop(.34,`rgba(255,175,84,${.12*ember+rise*.25})`);
    star.addColorStop(1,'transparent');
    ctx.fillStyle=star;ctx.fillRect(starX-starR,starY-starR,starR*2,starR*2);
    ctx.restore();
  }
  if(drawnRibbon>0){
    ctx.lineWidth=Math.max(3,width*.012);ctx.lineCap='round';ctx.strokeStyle='rgba(255,192,94,.90)';
    ctx.shadowColor='#ffaf5a';ctx.shadowBlur=21;
    let active=false;ctx.beginPath();
    for(let j=0;j<=155*drawnRibbon;j++){
      const t=j/155, a=t*Math.PI*6+1.25;
      const x=width*(.498+Math.cos(a)*(.194-.168*t)), y=height*(.775-.565*t);
      if(Math.sin(a)>.05){if(!active)ctx.moveTo(x,y);else ctx.lineTo(x,y);active=true;}else active=false;
    }
    ctx.stroke();ctx.lineWidth=Math.max(1,width*.0035);ctx.strokeStyle='#fff0bf';ctx.shadowBlur=3;ctx.stroke();ctx.shadowBlur=0;
  }
  if(pink>=0&&pink<3.85){
    for(const heart of fallbackHearts){
      const age=pink-heart.delay;if(age<0||age>heart.life)continue;
      const t=reduced.matches?.78:age;
      const x=width*(.5+heart.x+heart.vx*t), y=height*(.83-heart.vy*t+.049*t*t);
      ctx.save();ctx.translate(x,y);ctx.rotate(heart.turn*t*.43);
      ctx.scale(heart.size,heart.size);
      ctx.fillStyle=heart.colour;ctx.globalAlpha=Math.min(1,age/.10)*Math.min(1,(heart.life-age)/.46);
      ctx.beginPath();ctx.moveTo(0,.52);
      ctx.bezierCurveTo(-.15,.39,-.58,.10,-.52,-.22);ctx.bezierCurveTo(-.48,-.57,-.15,-.57,0,-.30);
      ctx.bezierCurveTo(.15,-.57,.48,-.57,.52,-.22);ctx.bezierCurveTo(.58,.10,.15,.39,0,.52);ctx.fill();ctx.restore();
    }
  }
  if(!reduced.matches){
    for(const f of fallbackSnow){
      f.x+=dt*(effects.wind*(.041+f.layer*.065)+.025*Math.sin(now*.0008+f.phase));f.y+=dt*f.speed;
      if(f.y>1.04){f.y=-.03;f.x=random();}f.x=(f.x+1)%1;
      const density=drawnSnow<.17?drawnSnow*[.9,.65,.19][f.layer]:drawnSnow;
      const alpha=Math.max(0,Math.min(f.layer===2?.43:.75,(density-f.threshold)*3));
      if(alpha){
        const x=f.x*width,y=f.y*height,radius=f.size*(.72+drawnSnow*.57);
        const warm=f.layer===1&&Math.abs(f.x-.5)<.21&&f.y<.82;
        if(f.layer===2){
          const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
          glow.addColorStop(0,`rgba(215,230,255,${alpha})`);glow.addColorStop(1,'transparent');
          ctx.fillStyle=glow;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
        }else{
          ctx.fillStyle=warm?`rgba(255,230,182,${alpha})`:`rgba(218,232,255,${alpha})`;
          ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
        }
      }
    }
  }
  videoRecorder.capture(now);
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

function trigger(action){
  const event=typeof action==='string'?{kind:action}:action;
  const {kind,direction=1}=event;
  if(!labels[kind])return;
  const now=performance.now();
  let feedback=labels[kind],lightsOn=false;
  if(kind==='snap'){
    lightsOn=cues.toggle(now,reduced.matches)==='on';
    art.classList.toggle('ignited',lightsOn);
    controls.find(button=>button.dataset.effect==='snap')?.setAttribute('aria-pressed',String(lightsOn));
    if(!lightsOn)feedback='snapDark';
  }
  if(kind==='stir'&&!cues.stir(now))return;
  if(kind==='wave'){
    effects.snow=Math.min(.99,Math.max(.72,effects.snow)+.25);effects.wind=direction*1.48;
    for(const f of fallbackSnow){
      if(f.layer===0||f.threshold<drawnSnow)continue;
      f.x=direction>0?random()*.49:1-random()*.49;
      f.y=random()*.72;
    }
  }
  if(kind==='heart'){
    effects.heart=now;
    const colours=['#ffc4de','#ff91bb','#ffdfef','#ffa9a6','#ffd8b6'];
    fallbackHearts=Array.from({length:108},(_,i)=>({delay:random()*.49,life:1.5+random()*1.8,
      x:(random()-.5)*.22,vx:(random()-.5)*.33,vy:.24+random()*.30,
      turn:(random()-.5)*1.9,size:8+random()*20,colour:colours[i%colours.length]}));
    if(fields.name.value.trim()||fields.wish.value.trim())showWish();
  }
  push3D?.(event);
  sceneAudio.play(kind,{lightsOn,direction});
  controls.forEach(b=>b.classList.toggle('active',b.dataset.effect===kind));
  setText($('gesture-label'),feedback);
  setText($('scene-state'),feedback);
  clearTimeout(trigger.info);trigger.info=setTimeout(()=>setText($('scene-state')),1650);
}

for(const button of controls)button.addEventListener('click',()=>trigger(button.dataset.effect));
addEventListener('keydown',event=>{
  if($('gift-dialog').open||event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.target?.matches?.('input,textarea,select,[contenteditable]'))return;
  const kind={'1':'snap','2':'stir','3':'wave','4':'heart'}[event.key];
  if(kind){event.preventDefault();trigger(kind);}
});
const giftDialog=$('gift-dialog');
const giftBook=$('gift-book'), giftTurn=$('gift-turn'), giftInside=$('gift-inside');
const giftRecipient=$('gift-recipient'), giftMessage=$('gift-message');
const giftStatus=$('gift-status'), giftDownload=$('download-gift'), giftControls=$('gift-controls');
const giftCover=$('gift-cover');
const covers=[giftDialog.dataset.coverWreath,giftDialog.dataset.coverHolly];
const selectedCover=covers[Math.floor(Math.random()*covers.length)];
const fromGiftLink=url.searchParams.get('card')==='1'||Boolean(fields.name.value||fields.wish.value);
let giftTimer=0,giftPreview=false;

function fitGiftMessage(){
  const lineHeight=Number.parseFloat(getComputedStyle(giftMessage).lineHeight);
  giftMessage.classList.toggle('long-wish',giftMessage.scrollHeight>lineHeight*2+1);
}
new ResizeObserver(fitGiftMessage).observe(giftMessage);

function resetGift(){
  clearTimeout(giftTimer);
  giftBook.classList.remove('open');
  giftTurn.tabIndex=0;
  giftTurn.setAttribute('aria-expanded','false');
  giftInside.inert=true;
  giftInside.setAttribute('aria-hidden','true');
  giftControls.inert=true;
  giftControls.classList.remove('visible');
}

function showGiftCard(preview=false){
  resetGift();
  giftPreview=preview;
  giftDialog.style.setProperty('--gift-pages',`url("${giftDialog.dataset.desktopPaper}")`);
  giftDialog.style.setProperty('--gift-single',`url("${giftDialog.dataset.mobilePaper}")`);
  const name=fields.name.value.trim(), wish=fields.wish.value.trim();
  setText(giftRecipient,name?'wishTo':'wishToYou',{name});
  setText(giftMessage,wish?'wishCustom':'wishDefault',{wish});
  giftCover.src=selectedCover;
  giftStatus.hidden=true;
  giftDownload.hidden=!preview;
  if(!giftDialog.open)giftDialog.showModal();
  fitGiftMessage();
  giftTurn.focus();
}

$('preview-gift').addEventListener('click',()=>showGiftCard(true));
giftTurn.addEventListener('click',()=>{
  if(giftBook.classList.contains('open'))return;
  giftBook.classList.add('open');
  giftTurn.setAttribute('aria-expanded','true');
  giftTurn.tabIndex=-1;
  const duration=Number.parseInt(getComputedStyle(giftDialog).getPropertyValue('--gift-flip'),10);
  giftTimer=setTimeout(()=>{
    giftInside.inert=false;
    giftInside.setAttribute('aria-hidden','false');
    giftControls.inert=false;
    giftControls.classList.add('visible');
    giftRecipient.focus({preventScroll:true});
  },reduced.matches?0:duration);
});
giftDialog.addEventListener('close',()=>{
  resetGift();
  if(giftPreview)$('preview-gift').focus({preventScroll:true});
  else stage.focus();
});
giftDownload.addEventListener('click',async()=>{
  giftStatus.hidden=true;
  giftDownload.disabled=true;
  const finish=key=>{
    setText(giftStatus,key);
    giftStatus.hidden=false;
    giftDownload.disabled=false;
  };
  try{
    const paper=new Image();
    paper.src=giftDialog.dataset.mobilePaper;
    await paper.decode();
    const canvas=document.createElement('canvas');
    drawGiftCard(canvas,paper,{recipient:giftRecipient.textContent,wish:giftMessage.textContent});
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob){finish('giftDownloadFailed');return;}
    const href=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=href;
    link.download='Kiwi-Christmas-Card.png';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(href),1000);
    finish('giftDownloaded');
  }catch{finish('giftDownloadFailed');}
});

$('copy').addEventListener('click',async()=>{
  const link=new URL(location.href);link.search='';link.hash='';
  link.searchParams.set('card','1');
  link.searchParams.set('lang',currentLanguage());
  for(const [key,field] of Object.entries(fields))if(field.value.trim())link.searchParams.set(key,field.value.trim());
  const status=$('share-status');status.hidden=false;
  if(location.protocol==='file:'){setText(status,'localShare');return;}
  try{
    await navigator.clipboard.writeText(link.href);
    $('manual-link').hidden=true;
    setText(status,'linkCopied');
  }catch{
    const fallback=$('manual-link');fallback.hidden=false;fallback.value=link.href;fallback.focus();fallback.select();
    setText(status,'linkSelected');
  }
});
if(fromGiftLink){
  $('share').open=true;
  showGiftCard();
}

const video=$('video'), switcher=$('camera'), cameraStatus=$('camera-status'), debug=$('debug');
let landmarker, stream, cameraFrame=0, lastFrame=-1, lastTime=0, recognize=createMotionRecognizer();
const recordButton=$('record'), replayButton=$('replay'), exportButton=$('save-recording'), recordStatus=$('record-status');
let recordingStart=null, recording=[], replayFrame=0, replaying=false, cameraReady=false;

function showDiagnostic(count,events,phase,replay=false){
  setText(debug,'diagnosticLine',translate=>({
    prefix:replay?translate('replayPrefix'):'',
    count,
    hands:translate(count===1?'oneHand':'manyHands'),
    status:events.map(event=>translate(labels[event.kind])).join(translate('listSeparator'))||translate(phaseText[phase]),
  }));
}
function setRecordingControls(){
  recordButton.disabled=!cameraReady||replaying;
  setText(recordButton,recordingStart===null?'gestureStart':'gestureStop');
  replayButton.disabled=!recording.length||recordingStart!==null;
  setText(replayButton,replaying?'replayStop':'replayStart');
  exportButton.disabled=!recording.length||recordingStart!==null;
}
function finishRecording(){
  if(recordingStart===null)return;
  recordingStart=null;
  setText(recordStatus,recording.length?'gestureSaved':'gestureEmpty',{count:recording.length});
  setRecordingControls();
}
function capture(now,hands){
  if(recordingStart===null)return;
  const t=Math.max(0,Math.round(now-recordingStart));
  if(t>MAX_RECORDING_MS||recording.length>=MAX_RECORDING_FRAMES){finishRecording();return;}
  recording.push({t,hands:snapshotHands(hands)});
  setText(recordStatus,'gestureProgress',{seconds:(t/1000).toFixed(1)});
}
function stopReplay(){
  cancelAnimationFrame(replayFrame);replaying=false;setRecordingControls();
}
function startReplay(){
  if(!recording.length)return;
  cameraOff();
  setText(cameraStatus,'cameraReplay');
  let index=0;
  const gate=createMotionRecognizer(), started=performance.now();
  replaying=true;setRecordingControls();
  const step=now=>{
    if(!replaying)return;
    const elapsed=now-started;
    while(index<recording.length && recording[index].t<=elapsed){
      const {t,hands}=recording[index++],events=gate(hands,t);
      showDiagnostic(hands.length,events,gate.phase,true);
      events.forEach(trigger);
    }
    if(index<recording.length)replayFrame=requestAnimationFrame(step);
    else{stopReplay();setText(recordStatus,'replayFinished');}
  };
  setText(recordStatus,'replaying');
  replayFrame=requestAnimationFrame(step);
}
recordButton.addEventListener('click',()=>{
  if(recordingStart!==null){finishRecording();return;}
  if(!cameraReady)return;
  recording=[];recordingStart=performance.now();setRecordingControls();
  setText(recordStatus,'gestureRecording');
});
replayButton.addEventListener('click',()=>{
  if(replaying){stopReplay();setText(recordStatus,'replayStopped');}
  else startReplay();
});
exportButton.addEventListener('click',()=>{
  if(!recording.length||recordingStart!==null)return;
  const blob=new Blob([JSON.stringify({version:1,frames:recording})],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='christmas-gesture.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('load-recording').addEventListener('change',async event=>{
  const file=event.target.files[0];event.target.value='';if(!file)return;
  if(file.size>2_000_000){setText(recordStatus,'gestureTooLarge');return;}
  try{
    const frames=readRecording(await file.text());
    stopReplay();finishRecording();recording=frames;setRecordingControls();
    setText(recordStatus,'gestureImported',{count:frames.length});
  }catch{setText(recordStatus,'gestureInvalid');}
});
function cameraOff(){
  cancelAnimationFrame(cameraFrame);stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
  cameraReady=false;finishRecording();setRecordingControls();
  $('camera-feed').hidden=true;stage.classList.remove('camera-on');setText(switcher,'cameraOn');
  setText(debug,'cameraInactive');lastFrame=-1;lastTime=0;recognize=createMotionRecognizer();
}
function detect(now){
  if(!stream)return;
  if(video.readyState>=2 && video.currentTime!==lastFrame && now-lastTime>=22){
    lastTime=now;lastFrame=video.currentTime;
    try {
      const hands=landmarker.detectForVideo(video,now).landmarks||[];
      capture(now,hands);
      const events=recognize(hands,now);
      showDiagnostic(hands.length,events,recognize.phase);
      setText($('gesture-label'),hands.length?phaseText[recognize.phase]:'noHand');
      events.forEach(trigger);
    }catch{
      cameraOff();setText(cameraStatus,'cameraInterrupted');return;
    }
  }
  cameraFrame=requestAnimationFrame(detect);
}
switcher.addEventListener('click',async()=>{
  if(stream){cameraOff();setText(cameraStatus,'cameraClosed');return;}
  if(replaying){stopReplay();setText(recordStatus,'replayStopped');}
  if(!navigator.mediaDevices?.getUserMedia){setText(cameraStatus,'cameraNeedsSecure');return;}
  switcher.disabled=true;setText(switcher,'cameraStarting');
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}});
    video.srcObject=stream;await video.play();
    setText(cameraStatus,'cameraLoading');
    landmarker ||= await loadLandmarker();
    cameraReady=true;setRecordingControls();
    $('camera-feed').hidden=false;stage.classList.add('camera-on');
    setText(switcher,'cameraOff');setText(cameraStatus,'cameraGuide');
    cameraFrame=requestAnimationFrame(detect);
  }catch(error){
    cameraOff();setText(cameraStatus,error.name==='NotAllowedError'?'cameraDenied':'cameraFailed');
  }finally{switcher.disabled=false;}
});
addEventListener('pagehide',()=>{stopReplay();cameraOff();});

function markFallback(){
  const used3D=Boolean(push3D);
  push3D=null;art.classList.remove('live');
  setText($('render-mode'),'renderFallback');
  setText($('scene-state'),'sceneFallback');
  if(used3D)requestAnimationFrame(draw);
}
$('webgl').addEventListener('winter-render-failed',markFallback);
import('./scene.mjs').then(({buildScene})=>buildScene($('webgl'),cues,videoRecorder.capture)).then(effect=>{
  push3D=effect;art.classList.add('live');setText($('render-mode'),'renderLive');setText($('scene-state'));
}).catch(markFallback);
