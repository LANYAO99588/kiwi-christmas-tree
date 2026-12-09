const clamp=value=>Math.max(0,Math.min(1,value));
const ease=t=>t*t*(3-2*t);
export const RIBBON_DURATION_MS=2200;

export function createTreeCues(){
  let power='standby';
  let change={at:-Infinity, ms:1, fromLight:0, toLight:0, fromEmber:1, toEmber:1};
  let ribbonAt=-Infinity;
  function read(now,reduced=false){
    const {at,ms,fromLight,toLight,fromEmber,toEmber}=change;
    const t=reduced?1:ease(clamp((now-at)/ms));
    const ribbon=Number.isFinite(ribbonAt)?(reduced?1:clamp((now-ribbonAt)/RIBBON_DURATION_MS)):0;
    return {power,light:fromLight+(toLight-fromLight)*t,ember:fromEmber+(toEmber-fromEmber)*t,ribbon};
  }
  return {
    read,
    toggle(now,reduced=false){
      const before=read(now,reduced);
      const on=power!=='on';power=on?'on':'off';
      change={at:now,ms:on?1310:610,fromLight:before.light,toLight:on?1:0,fromEmber:before.ember,toEmber:on?1:0};
      return power;
    },
    stir(now){
      if(now-ribbonAt<RIBBON_DURATION_MS+125)return false;
      ribbonAt=now;return true;
    },
  };
}
