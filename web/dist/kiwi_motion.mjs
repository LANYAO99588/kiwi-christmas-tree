const ease=value=>{
  const t=Math.max(0,Math.min(1,value));
  return t*t*(3-2*t);
};
const beat=(time,center,width)=>{
  const t=1-Math.abs(time-center)/width;
  return ease(t);
};

// A few readable actions separated by genuinely still moments. Only the body
// mesh uses these parameters; the feet retain their original ground contact.
export function kiwiPose(time,attentionAge=Infinity,reduced=false,action=null){
  if(reduced)return {breath:0,pitch:0,yaw:0};
  const cycle=((time%12.4)+12.4)%12.4;
  const pecks=.43*beat(cycle,5.44,.52)+.30*beat(cycle,6.23,.39);
  const investigate=.20*beat(cycle,3.88,1.04);
  const attention=beat(attentionAge,1.03,1.03);
  const lookUp=(action==='snap'?.27:action==='heart'?.085:.055)*attention;
  const ruffle=action==='wave' && attentionAge>.12 && attentionAge<.91
    ? .050*Math.sin((attentionAge-.12)*38)*beat(attentionAge,.45,.33)
    : 0;
  return {breath:.017*Math.sin(time*2.75)+ruffle*.36,
    pitch:(investigate*.46-pecks)*(1-attention*.94)+lookUp+ruffle,
    yaw:investigate*(1-attention)+(action==='heart'?.28:.105)*attention-.08*beat(cycle,8.25,.96)+ruffle*.68};
}
