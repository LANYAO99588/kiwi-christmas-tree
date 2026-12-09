const SDK = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const angle = (a,b,c) => {
  const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y];
  return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/Math.max(.00001,Math.hypot(...u)*Math.hypot(...v)))));
};
const palmScale = h => Math.max(.01,dist(h[0],h[9]),dist(h[5],h[17]));

function createLatch({hold=230, release=140, cooldown=530}={}) {
  let candidate=null,since=0,latched=null,last=-Infinity;
  return (gesture,now) => {
    if(gesture!==candidate){candidate=gesture;since=now;}
    if(!gesture){if(now-since>=release)latched=null;return null;}
    if(gesture===latched || now-since<hold || now-last<cooldown)return null;
    latched=gesture; last=now;return gesture;
  };
}

export const MAX_RECORDING_MS = 30_000;
export const MAX_RECORDING_FRAMES = 640;

export function snapshotHands(hands) {
  return hands.slice(0,2).filter(hand => hand?.length===21 &&
    hand.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))
    .map(hand=>hand.map(({x,y})=>({x:Math.round(x*10000)/10000,y:Math.round(y*10000)/10000})));
}

export function readRecording(raw) {
  const {version,frames} = JSON.parse(raw);
  if(version!==1 || !Array.isArray(frames) || !frames.length || frames.length>MAX_RECORDING_FRAMES) {
    throw new Error('Unsupported recording');
  }
  let previous=-1;
  for(const frame of frames) {
    if(!Number.isFinite(frame?.t)||frame.t<0||frame.t<previous||frame.t>MAX_RECORDING_MS||
       !Array.isArray(frame.hands)||frame.hands.length>2||frame.hands.some(hand=>!Array.isArray(hand)||hand.length!==21||
         hand.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||Math.abs(p.x)>4||Math.abs(p.y)>4))) {
      throw new Error('Invalid recording frame');
    }
    previous=frame.t;
  }
  return frames;
}

export async function loadLandmarker() {
  const {FilesetResolver, HandLandmarker} = await import(`${SDK}/vision_bundle.mjs`);
  const files=await FilesetResolver.forVisionTasks(`${SDK}/wasm`);
  const options=delegate=>({baseOptions:{modelAssetPath:MODEL,delegate},runningMode:'VIDEO',numHands:2,
    minHandDetectionConfidence:.58,minHandPresenceConfidence:.54,minTrackingConfidence:.53});
  try {return await HandLandmarker.createFromOptions(files,options('GPU'));}
  catch {return HandLandmarker.createFromOptions(files,options('CPU'));}
}

const extension=(h,j,s)=>angle(h[j],h[j+1],h[j+3])>2.45 && dist(h[j+3],h[0])-dist(h[j+1],h[0])>s*.16;
const center=h=>({x:(h[0].x+h[5].x+h[17].x)/3,y:(h[0].y+h[5].y+h[17].y)/3});
function signedTurn(a,b,c){
  const ax=a.x-c.x,ay=a.y-c.y,bx=b.x-c.x,by=b.y-c.y;
  return Math.atan2(ax*by-ay*bx,ax*bx+ay*by);
}

// Require two distinct hands for the live rose effect. A pinch used to set up
// a snap must never accidentally qualify as a one-handed heart.
function isTwoHandHeart(hands){
  if(hands.length<2)return false;
  const [a,b]=hands;
  const scale=(palmScale(a)+palmScale(b))/2;
  const upper=(a[8].y+b[8].y)/2, lower=(a[4].y+b[4].y)/2;
  return dist(a[0],b[0])>scale*.67 && dist(a[8],b[8])<scale*.56 &&
    dist(a[4],b[4])<scale*.57 && lower-upper>scale*.28 &&
    [a,b].every(h=>dist(h[8],h[4])>scale*.38);
}

function arcFit(points,scale){
  if(points.length<6)return null;
  let mx=0,my=0;
  for(const p of points){mx+=p.x;my+=p.y;}
  mx/=points.length;my/=points.length;
  let xx=0,yy=0,xy=0,xrr=0,yrr=0;
  for(const p of points){
    const x=p.x-mx,y=p.y-my,rr=x*x+y*y;
    xx+=x*x;yy+=y*y;xy+=x*y;xrr+=x*rr;yrr+=y*rr;
  }
  const det=xx*yy-xy*xy;
  if(det<.028*(xx+yy)**2)return null;
  const c={x:mx+(yy*xrr-xy*yrr)/(2*det),y:my+(xx*yrr-xy*xrr)/(2*det)};
  const radii=points.map(p=>dist(p,c));
  const r=radii.reduce((a,b)=>a+b,0)/radii.length;
  if(r<scale*.13||r>scale*1.6||radii.some(v=>Math.abs(v-r)>r*.58))return null;
  let total=0,activity=0;
  for(let i=1;i<points.length;i++){
    const turn=signedTurn(points[i-1],points[i],c);total+=turn;activity+=Math.abs(turn);
  }
  if(Math.abs(total)<1.20||Math.abs(total)<.73*activity)return null;
  return {c,r,sign:Math.sign(total)};
}

function createSingleHandRecognizer(){
  let lastHand=null,lastTime=-Infinity,pinchAt=null,lastPinch=null,lastSnap=-Infinity;
  let trail=[],pointAt=-Infinity,stirLatched=false,sweep=[],palmAt=-Infinity;
  let lastWave=-Infinity,lastWaveDirection=0;
  const recognize=(h,now)=>{
    const actions=[];
    recognize.phase='tracking';
    if(!h){
      // Don't infer hand positions during blur. Keep the last real wrist
      // samples through a short gap, but never join unrelated motions.
      if(now-lastTime>175){sweep=[];palmAt=-Infinity;}
      if(now-lastTime>165){pinchAt=null;lastPinch=null;}
      if(now-pointAt>225){trail=[];stirLatched=false;}
      return actions;
    }
    if(now-lastTime>175||lastHand&&dist(h[0],lastHand[0])>palmScale(h)*1.8){
      pinchAt=null;lastPinch=null;trail=[];stirLatched=false;sweep=[];palmAt=-Infinity;
    }
    lastTime=now;lastHand=h;
    const s=palmScale(h), gap=dist(h[4],h[12])/s, base=center(h);
    const middleRelative={x:(h[12].x-base.x)/s,y:(h[12].y-base.y)/s};
    const middleReach=Math.hypot(middleRelative.x,middleRelative.y);
    const fingers=[5,9,13,17].map(j=>extension(h,j,s));
    const palmOpen=fingers.filter(Boolean).length>=3 || [5,9,13,17].filter(j=>
      angle(h[j],h[j+1],h[j+3])>2.05 && dist(h[j+3],h[9])>s*.50).length>=3;

    // A thumb/middle pinch owns its release. An upright index during either
    // frame must not hide the pinch or turn the release into a ribbon gesture.
    if(gap<.31&&middleReach>=.62){
      recognize.phase='snap-ready';
      if(pinchAt===null)pinchAt=now;
      lastPinch={at:now,gap,relative:middleRelative,reach:middleReach};
      trail=[];sweep=[];palmAt=-Infinity;
      if(now-pointAt>225)stirLatched=false;
      return actions;
    }
    if(lastPinch){
      const held=lastPinch.at-pinchAt,elapsed=Math.max(1,now-lastPinch.at);
      const change=gap-lastPinch.gap,relativeShift=dist(middleRelative,lastPinch.relative);
      // The middle fingertip snaps toward the palm; a rotating hand can
      // separate the thumb without that recoil.
      const recoil=lastPinch.reach-middleReach;
      const poised=held>=22||lastPinch.gap<.235;
      if(poised&&elapsed<=175&&gap>.35&&change>.14&&change/elapsed>.0016&&relativeShift>.105&&recoil>.145&&now-lastSnap>=670){
        actions.push({kind:'snap'});lastSnap=now;
        pinchAt=null;lastPinch=null;pointAt=-Infinity;stirLatched=false;
        return actions;
      }
      if(gap<=.64&&elapsed<=175){recognize.phase='snap-ready';return actions;}
      pinchAt=null;lastPinch=null;
    }

    const rise=h[5].y-h[8].y, tilt=Math.abs(h[5].x-h[8].x);
    const fingerUp=rise>s*.43&&h[6].y-h[8].y>s*.13&&tilt<rise*.98&&angle(h[5],h[6],h[8])>2.20;
    const curled=[9,13,17].every((j,i)=>!fingers[i+1]&&
      (angle(h[j],h[j+1],h[j+3])<2.60||dist(h[j+3],base)<s*.73));
    const pointing=fingerUp&&curled&&gap>.31;
    if(pointing){
      recognize.phase='stir-ready';
      if(now-lastSnap<470)return actions;
      sweep=[];palmAt=-Infinity;
      const prev=trail.at(-1), tip=h[8];
      const p=prev?{x:prev.x*.24+tip.x*.76,y:prev.y*.24+tip.y*.76,t:now}:{x:tip.x,y:tip.y,t:now};
      trail.push(p);trail=trail.filter(q=>now-q.t<1350);pointAt=now;
      if(!stirLatched&&prev&&dist(p,prev)>s*.01&&arcFit(trail,s)){
        actions.push({kind:'stir'});stirLatched=true;
      }
      return actions;
    }
    // Let the pointer survive a brief tracking wobble without opening the
    // competing snap/wave gates. No ribbon events are emitted during the gap.
    if(now-pointAt<=140)return actions;
    trail=[];if(now-pointAt>225)stirLatched=false;

    if(palmOpen&&gap>.24){palmAt=now;recognize.phase='wave-ready';}
    if(now-palmAt<=180&&gap>.24&&now-lastSnap>270){
      const tip=[8,12,16,20].reduce((p,j)=>({x:p.x+h[j].x*.25,y:p.y+h[j].y*.25}),{x:0,y:0});
      const p={x:base.x*.50+tip.x*.29+h[0].x*.21,y:base.y*.50+tip.y*.29+h[0].y*.21,t:now};
      sweep.push(p);sweep=sweep.filter(q=>now-q.t<=245);
      const first=sweep[0];
      if(first&&now-first.t>=68){
        const dx=p.x-first.x,dy=p.y-first.y,direction=Math.sign(-dx);
        if(Math.abs(dx)>s*.32&&Math.abs(dx)>Math.abs(dy)*1.30&&now-lastWave>(direction===lastWaveDirection?420:235)){
          actions.push({kind:'wave',direction});lastWave=now;lastWaveDirection=direction;sweep=[];
        }
      }
    }else sweep=[];
    return actions;
  };
  return recognize;
}

export function createMotionRecognizer(){
  let tracks=[];
  let previousKind=null,previousAt=-Infinity;
  const heartLatch=createLatch({hold:345,release:195,cooldown:950});
  const priority={snap:3,stir:2,wave:1};
  const phaseOrder=['snap-ready','stir-ready','wave-ready'];
  const recognize=(hands,now)=>{
    const seen=hands.filter(h=>h?.length===21).slice(0,2);
    const heart=isTwoHandHeart(seen);
    const heartEvent=heartLatch(heart?'heart':null,now);
    if(heart){
      tracks=[];recognize.phase='heart-ready';
      return heartEvent?[{kind:'heart'}]:[];
    }
    // A second hand in frame is not a mode lock. Match wrist positions so
    // neither hand can accidentally finish the other hand's gesture.
    tracks=tracks.filter(t=>now-t.at<=175);
    const available=new Set(seen),events=[],livePhases=[];
    const matches=[];
    for(const track of tracks)for(const hand of seen){
      const distance=dist(track.last[0],hand[0]);
      if(distance<palmScale(hand)*1.5)matches.push({track,hand,distance});
    }
    matches.sort((a,b)=>a.distance-b.distance);
    const assigned=new Set();
    for(const {track,hand} of matches){
      if(assigned.has(track)||!available.has(hand))continue;
      assigned.add(track);available.delete(hand);
      track.last=hand;track.at=now;
      events.push(...track.recognize(hand,now));livePhases.push(track.recognize.phase);
    }
    for(const track of tracks)if(!assigned.has(track))track.recognize(null,now);
    for(const hand of available){
      const step=createSingleHandRecognizer();
      events.push(...step(hand,now));livePhases.push(step.phase);
      tracks.push({last:hand,at:now,recognize:step});
    }
    recognize.phase=phaseOrder.find(phase=>livePhases.includes(phase))||(seen.length?'tracking':'no-hand');
    const event=events.sort((a,b)=>priority[b.kind]-priority[a.kind])[0];
    if(!event)return [];
    if(now-previousAt<470 && ((event.kind==='snap'&&previousKind==='stir')||(event.kind==='stir'&&previousKind==='snap')))return [];
    previousKind=event.kind;previousAt=now;
    return [event];
  };
  return recognize;
}
