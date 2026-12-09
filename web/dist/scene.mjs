import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {kiwiPose} from './kiwi_motion.mjs';
import {makeChristmasDetails} from './christmas_details.mjs';

const TAU=Math.PI*2;
const approach=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
const flamePositions=[[-1.53,.389,1.44],[1.63,.303,.95]];

function installLook(root,state,kind){
  const materials=new Set();
  root?.traverse(obj=>{
    if(obj.isMesh)for(const mat of (Array.isArray(obj.material)?obj.material:[obj.material]))if(mat)materials.add(mat);
  });
  for(const mat of materials){
    const bulb=kind==='tree'&&mat.name.startsWith('Fairy lights');
    const star=kind==='tree'&&mat.name.startsWith('Star · lit face');
    const flame=kind==='flame'&&mat.name.startsWith('Candles');
    if(kind==='lights'&&mat.name.startsWith('Fairy lights'))continue;
    if(kind==='flame'&&!flame)continue;
    if(bulb&&mat.emissive)mat.emissive.setHex(0xffa950);
    const snowSurface=kind==='snow'||kind==='snowBank';
    const needles=(kind==='tree'||kind==='forest')&&/^Pine (?:black green|deep green|needle tips)$|^Frost on needles$/.test(mat.name);
    if(snowSurface)mat.transparent=true,mat.depthWrite=false;
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,state);
      shader.vertexShader=`uniform float uTime; uniform float uMotion; uniform vec3 uKiwiPose; varying vec3 vSetPosition;\n${shader.vertexShader}`;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vSetPosition=(modelMatrix*vec4(transformed,1.)).xyz;
        ${needles?`
          float branchPhase=vSetPosition.y*5.7+vSetPosition.x*3.1+vSetPosition.z*2.2;
          float treePhase=floor(vSetPosition.x*.47+.5)*1.83+floor(-vSetPosition.z*.31+.5)*.83;
          float tips=smoothstep(.18,.77,length(vSetPosition.xz));
          float flex=.013*uMotion*tips*smoothstep(.39,.87,vSetPosition.y);
          float breeze=sin(uTime*(.93+.15*sin(treePhase))+branchPhase+treePhase);
          vec3 shift=flex*vec3(breeze,.34*sin(branchPhase+uTime*1.19),.48*breeze);
          transformed+=inverse(mat3(modelMatrix))*shift;`:''}
        ${kind==='kiwi'?`
          vec3 p=vSetPosition;
          float body=smoothstep(.075,.25,p.y);
          p.x+=(p.x+.96)*uKiwiPose.x*body;
          p.y+=uKiwiPose.x*.39*body;
          p.z+=(p.z-1.55)*uKiwiPose.x*body;
          float neck=smoothstep(-.887,-.758,p.x)*smoothstep(.135,.284,p.y);
          vec3 hinge=vec3(-.843,.290,1.55);
          vec3 d=p-hinge;
          float up=uKiwiPose.y*neck, turn=uKiwiPose.z*neck;
          d.xy=mat2(cos(up),sin(up),-sin(up),cos(up))*d.xy;
          d.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*d.xz;
          transformed+=inverse(mat3(modelMatrix))*(hinge+d-vSetPosition);`:''}
        ${flame?`
          float y0=vSetPosition.x<0.? .388 : .304;
          float tip=smoothstep(y0-.018,y0+.022,vSetPosition.y);
          vec3 shimmer=uMotion*tip*vec3(.0055*sin(uTime*11.+vSetPosition.x*3.),.0060*cos(uTime*9.4),.004*sin(uTime*7.8));
          transformed+=inverse(mat3(modelMatrix))*shimmer;`:''}`);
      shader.fragmentShader=`uniform float uTime; uniform float uIgnite; uniform float uMotion; uniform float uNight; uniform float uEmber; varying vec3 vSetPosition;\n${shader.fragmentShader}`;
      if(bulb||star||kind==='lights'||flame){
        const fade=flame?'(0.92 + uMotion*.08*sin(uTime*10. + vSetPosition.x*7.))':
          star?'(0.88 + uMotion*.12*sin(uTime*1.32)) * max(uEmber,uNight)':
          'mix(uEmber*(.36 + uMotion*.050*sin(uTime*1.32 + vSetPosition.x*9. + vSetPosition.y*5.)), 1.58, smoothstep(vSetPosition.y-.28,vSetPosition.y+.15,uIgnite)) * (1. + uMotion*.10*sin(uTime*2. + vSetPosition.x*16. + vSetPosition.y*9. + vSetPosition.z*13.))';
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\n totalEmissiveRadiance*= ${fade};`);
      }
      if(snowSurface){
        shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',
          `vec2 iceShade=(vSetPosition.xz-vec2(0.,.37))*vec2(.77,1.04);
          float contactShade=mix(.61,1.,smoothstep(.43,2.15,length(iceShade)));
          float surfaceGrain=.95+.05*sin(vSetPosition.x*18.+sin(vSetPosition.z*19.))*cos(vSetPosition.z*12.);
          diffuseColor.rgb*=mix(vec3(.34,.46,.67),vec3(.27,.40,.61),uNight)*contactShade*surfaceGrain;
          float forestDepth=-vSetPosition.z;
          float depthHaze=smoothstep(1.2,8.0,forestDepth);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.117,.211),depthHaze*.66);
          ${kind==='snowBank'?`
            float seam=max(smoothstep(.90,3.2,forestDepth),smoothstep(4.1,6.1,abs(vSetPosition.x)));
            diffuseColor.a*=seam*(1.-smoothstep(5.1,10.,forestDepth))*(1.-smoothstep(8.2,11.5,abs(vSetPosition.x)));
          `:`
            diffuseColor.a*=(1.-smoothstep(.95,2.80,forestDepth))*(1.-smoothstep(4.9,7.15,abs(vSetPosition.x)));
          `}
          #include <alphatest_fragment>`);
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec2 ground=vSetPosition.xz;
          vec2 leftLamp=ground-vec2(-1.53,1.44);
          vec2 rightLamp=ground-vec2(1.63,.95);
          vec2 underTree=(ground-vec2(0.,.64))*vec2(.72,1.18);
          vec2 leftEdge=ground-vec2(-2.72,1.02);
          vec2 rightEdge=ground-vec2(3.61,-2.38);
          vec2 cabin=ground-vec2(-2.85,-.90);
          float candleSnow=.045*exp(-dot(leftLamp,leftLamp)*3.7)+.036*exp(-dot(rightLamp,rightLamp)*4.4)
            +.025*(exp(-dot(leftEdge,leftEdge)*4.)+exp(-dot(rightEdge,rightEdge)*4.))
            +.060*exp(-dot(cabin,cabin)*1.95);
          float crownSnow=(.008*uEmber+.059*uNight)*exp(-dot(underTree,underTree)*1.24);
          totalEmissiveRadiance+=vec3(1.,.52,.20)*(candleSnow+crownSnow);`);
      }
      if(kind==='forest'){
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\n diffuseColor.rgb*=mix(.89,.60,uNight);');
      }
    };
    mat.customProgramCacheKey=()=>`golden-${kind}-${bulb}-${star}-${flame}-${needles}`;
    mat.needsUpdate=true;
  }
}

function makeRibbon(){
  const geometry=new THREE.BufferGeometry(), positions=[], coords=[], indices=[];
  const length=300;
  for(let i=0;i<=length;i++){
    const t=i/length, angle=t*TAU*3+1.25, y=.63+2.53*t;
    const radius=1.39*Math.pow(Math.max(.02,(1-y/3.62)/.91),.95)+.116;
    for(let side=0;side<2;side++){
      positions.push(Math.cos(angle)*(radius+.014*side),y+(side-.5)*(.142-.047*t),Math.sin(angle)*radius);
      coords.push(t,side);
    }
    const k=i*2;
    if(i<length)indices.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));
  geometry.setIndex(indices);
  const material=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{uReveal:{value:0},uTime:{value:0}},
    vertexShader:`varying vec2 vRibbon; void main(){vRibbon=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vRibbon; uniform float uReveal; uniform float uTime;
      void main(){
        float edge=min(vRibbon.y,1.-vRibbon.y);
        float soft=smoothstep(0.,.12,edge);
        float revealed=(1.-smoothstep(uReveal-.018,uReveal+.007,vRibbon.x))*smoothstep(0.,.016,uReveal);
        float leading=exp(-100.*abs(vRibbon.x-uReveal))*smoothstep(0.,.012,uReveal);
        float piping=exp(-pow((edge-.14)*22.,2.));
        float satinLight=pow(max(0.,sin(vRibbon.y*3.14159)),3.);
        float glint=pow(max(0.,sin(153.*vRibbon.x+6.*vRibbon.y-uTime*2.0)),18.);
        vec3 satin=vec3(1.0,.52,.14);
        satin+=revealed*(piping*vec3(1.0,.73,.36)+satinLight*vec3(.68,.42,.14)+glint*vec3(.55,.40,.18));
        gl_FragColor=vec4(satin+leading*vec3(1.0,.64,.21),soft*(revealed*.87+leading*.12));
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(geometry,material);
}

function makeHeartFountain(){
  const count=118,stamp=document.createElement('canvas');
  stamp.width=stamp.height=64;
  const ink=stamp.getContext('2d');
  const sheen=ink.createLinearGradient(10,9,53,58);
  sheen.addColorStop(0,'#fff9f8');sheen.addColorStop(.42,'#fff');sheen.addColorStop(1,'#dbc4ce');
  ink.fillStyle=sheen;
  ink.beginPath();ink.moveTo(32,55);
  ink.bezierCurveTo(29,52,7,39,5,24);ink.bezierCurveTo(3,8,21,4,32,17);
  ink.bezierCurveTo(43,4,61,8,59,24);ink.bezierCurveTo(57,39,35,52,32,55);ink.fill();
  const texture=new THREE.CanvasTexture(stamp);
  const geometry=new THREE.BufferGeometry();
  const positions=new Float32Array(count*3),opacities=new Float32Array(count),
    sizes=new Float32Array(count),tilts=new Float32Array(count),colors=new Float32Array(count*3);
  const attr=(name,array,n)=>{
    const attribute=new THREE.BufferAttribute(array,n).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name,attribute);return attribute;
  };
  const location=attr('position',positions,3),alpha=attr('strength',opacities,1),size=attr('visualSize',sizes,1),
    rotation=attr('turn',tilts,1),tint=attr('tint',colors,3);
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{uStamp:{value:texture},uPixel:{value:Math.min(devicePixelRatio,1.6)}},
    vertexShader:`uniform float uPixel; attribute float strength,visualSize,turn; attribute vec3 tint;
      varying float vOpacity,vTurn; varying vec3 vTint;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      gl_PointSize=uPixel*visualSize*clamp(8.5/-p.z,.61,1.8);vOpacity=strength;vTurn=turn;vTint=tint;}`,
    fragmentShader:`uniform sampler2D uStamp;varying float vOpacity,vTurn;varying vec3 vTint;void main(){
      vec2 uv=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)-.5;
      uv=mat2(cos(vTurn),sin(vTurn),-sin(vTurn),cos(vTurn))*uv+.5;
      if(vOpacity<.005||any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))discard;
      vec4 stamp=texture2D(uStamp,uv);
      gl_FragColor=vec4(stamp.rgb*vTint,stamp.a*vOpacity);
      #include <colorspace_fragment>
    }`,
  });
  const mesh=new THREE.Points(geometry,mat);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=9;
  const palette=['#ffc0d9','#f987b5','#ffdae8','#ff9d9c','#ffe1bc'].map(hex=>new THREE.Color(hex));
  let launched=-Infinity,particles=[];
  return {mesh,go(now){
    launched=now;mesh.visible=true;
    particles=Array.from({length:count},(_,i)=>{
      const colour=palette[Math.floor(Math.random()*palette.length)];
      colors.set(colour.toArray(),i*3);
      sizes[i]=10+Math.pow(Math.random(),.72)*28;
      return {delay:Math.random()*.49,x:(Math.random()-.5)*.98,z:1.6+(Math.random()-.5)*1.8,
        vx:(Math.random()-.5)*1.70,vy:1.36+Math.random()*1.79,vz:(Math.random()-.5)*.72,
        rotate:(Math.random()-.5)*1.8,life:1.6+Math.random()*1.67,phase:Math.random()*TAU};
    });
    tint.needsUpdate=true;size.needsUpdate=true;
  },step(now,reduced){
    if(!mesh.visible)return;
    const duration=(now-launched)/1000;
    let alive=false;
    particles.forEach((p,i)=>{
      const age=duration-p.delay;
      opacities[i]=0;
      if(age<p.life)alive=true;
      if(age<0||age>=p.life)return;
      const t=reduced?Math.min(.92,p.life*.62):age;
      positions[i*3]=p.x+p.vx*t+.075*Math.sin(t*4.1+p.phase);
      positions[i*3+1]=.20+p.vy*t-.38*t*t;
      positions[i*3+2]=p.z+p.vz*t;
      tilts[i]=p.rotate*t*.42+.22*Math.sin(p.phase+t*2.6);
      opacities[i]=.92*Math.min(1,age/.115)*Math.min(1,(p.life-age)/.51);
    });
    mesh.visible=alive;
    location.needsUpdate=alpha.needsUpdate=rotation.needsUpdate=true;
  }};
}

function makeBulbGlow(points,state){
  const geometry=new THREE.BufferGeometry();
  // Blender exports three 230-light strands in traversal order. Weave a
  // second strand between each pair; reflect a small offset onto the crown.
  const dense=Array.from(points);
  for(let i=0;i+5<points.length;i+=3){
    if(i/3%230===229)continue;
    const x=(points[i]+points[i+3])*.5,y=(points[i+1]+points[i+4])*.5,z=(points[i+2]+points[i+5])*.5;
    const angle=Math.atan2(z,x),r=Math.hypot(x,z);
    const offset=.095*Math.sin(i*.138);
    dense.push(Math.cos(angle+offset)*(r+.026),y+.024*Math.sin(i*.267),Math.sin(angle+offset)*(r+.026));
    if(i%2===0)dense.push(Math.cos(angle-offset-.13)*(r+.048),y+.050*Math.cos(i*.071),Math.sin(angle-offset-.13)*(r+.048));
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(dense,3));
  const gain={value:1};
  function lightLayer(halo){return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:!halo,blending:THREE.AdditiveBlending,
    uniforms:{...state,uPixel:{value:Math.min(devicePixelRatio,1.55)},uGlowGain:gain,uHalo:{value:halo?1:0}},
    vertexShader:`uniform float uTime,uMotion,uIgnite,uPixel,uGlowGain,uHalo,uEmber; varying float vLight;
      void main(){
        vec3 p=position;
        float lit=smoothstep(p.y-.23,p.y+.08,uIgnite);
        float chosen=step(.48,fract(sin(dot(position,vec3(31.7,13.3,67.1)))*43758.54));
        float breath=.86+uMotion*.14*sin(uTime*1.28+position.x*12.+position.y*7.);
        float ember=mix(.105,.55,chosen)*breath*uEmber;
        vLight=mix(ember,1.,lit);
        vLight*=uGlowGain*(.85+uMotion*.15*sin(uTime*2.1+p.x*17.+p.y*14.));
        // Only forward-facing halos expand in front of the silhouette. The
        // separate bright cores still respect the depth buffer on both sides.
        vLight*=mix(1.,smoothstep(-.02,.38,p.z),uHalo);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float size=mix(5.0+vLight*3.1,18.+vLight*19.,uHalo);
        gl_PointSize=uPixel*size*clamp(9./-mv.z,.65,1.55);
      }`,
    fragmentShader:`uniform float uHalo; varying float vLight; void main(){
      float r=length(gl_PointCoord-.5);
      float core=exp(-r*r*21.)*.94;
      float halo=(exp(-r*r*37.)*.41+exp(-r*r*12.)*.19);
      float alpha=vLight*mix(core,halo,uHalo)*(1.-smoothstep(.33,.5,r));
      vec3 honey=mix(vec3(1.,.70,.28),vec3(1.,.33,.054),uHalo);
      gl_FragColor=vec4(honey,alpha);
      #include <colorspace_fragment>
    }`,
  });}
  const group=new THREE.Group();
  const halo=new THREE.Points(geometry,lightLayer(true)),core=new THREE.Points(geometry,lightLayer(false));
  halo.renderOrder=3;core.renderOrder=4;group.add(halo,core);
  return {group,gain};
}

function makeCrownHalo(state, star=false){
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,
    uniforms:{...state,uStar:{value:star?1:0}},
    vertexShader:`varying vec2 vGlow;void main(){vGlow=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vGlow;uniform float uTime,uMotion,uNight,uStar,uEmber;void main(){
      float y=vGlow.y;
      float width=mix(.74,.13,clamp((y+.68)/1.52,0.,1.));
      float d=max(0.,abs(vGlow.x)-width*.58);
      float fineAir=exp(-pow(d/.20,2.));
      float softAir=exp(-pow(d/.41,2.))*(.77+.23*sin(y*12.+vGlow.x*6.));
      float crown=(fineAir*.83 + softAir*.27)*(1.-smoothstep(.65,1.,abs(y)));
      float rr=length(vGlow);
      float spot=(exp(-rr*rr*16.)*.87+exp(-rr*rr*3.9)*.38)*(1.-smoothstep(.78,1.,rr));
      float pulse=1.+uMotion*.09*sin(uTime*1.32);
      float alpha=mix(crown*(.018*uEmber+.172*uNight),spot*(.19*uEmber+.77*uNight),uStar)*pulse;
      gl_FragColor=vec4(1.,.34+.27*uStar,.048+.11*uStar,alpha);
      #include <colorspace_fragment>
    }`,
  });
  const layer=new THREE.Mesh(star?new THREE.PlaneGeometry(1.22,1.22):new THREE.PlaneGeometry(4.65,4.56),material);
  layer.position.set(0,star?3.77:1.94,star?.22:-1.10);
  layer.renderOrder=star?6:1;
  return layer;
}

function makeSnow(){
  const layers=[
    {n:306, min:9.7, max:14.1, fall:.31, spread:.43, base:.90, glow:.55},
    {n:498, min:4.1, max:9.7, fall:.57, spread:.47, base:.66, glow:.86},
    {n:60, min:1.8, max:4.0, fall:.92, spread:.44, base:.22, glow:.53},
  ];
  const points=layers.reduce((n,layer)=>n+layer.n,0),geo=new THREE.BufferGeometry();
  const data=new Float32Array(points*3),opacity=new Float32Array(points),sizes=new Float32Array(points),
    depth=new Float32Array(points),flakes=[];
  function respawn(i,initial){
    const f=flakes[i], d=f.layer.min+Math.random()*(f.layer.max-f.layer.min), offset=i*3;
    f.d=d;
    data[offset]=(Math.random()*2-1)*d*f.layer.spread;
    const center=1.32+.065*d, top=center+d*.34, bottom=Math.max(.035,center-d*.38);
    data[offset+1]=initial?bottom+Math.random()*(top-bottom):top+Math.random()*.35;
    data[offset+2]=8.75-d;
  }
  for(const [index,layer] of layers.entries())for(let j=0;j<layer.n;j++){
    const i=flakes.length;
    flakes.push({layer,speed:layer.fall*(.57+Math.random()*.94),phase:Math.random()*TAU,threshold:j/layer.n});
    sizes[i]=.65+Math.pow(Math.random(),1.3)*1.08;
    depth[i]=index;respawn(i,true);
  }
  const positions=new THREE.BufferAttribute(data,3).setUsage(THREE.DynamicDrawUsage);
  const alphas=new THREE.BufferAttribute(opacity,1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',positions);geo.setAttribute('visibility',alphas);
  geo.setAttribute('flakeSize',new THREE.BufferAttribute(sizes,1));
  geo.setAttribute('depthLayer',new THREE.BufferAttribute(depth,1));
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{uPixel:{value:Math.min(devicePixelRatio,1.7)},uStorm:{value:0},uTreeLight:{value:0}},
    vertexShader:`attribute float visibility,flakeSize,depthLayer; varying float vFade,vLayer,vWarm;
      uniform float uPixel,uStorm,uTreeLight;
      void main(){
        vFade=visibility;vLayer=depthLayer;
        float warmArea=(1.-smoothstep(.48,1.85,abs(position.x)))*(1.-smoothstep(1.1,4.4,position.z));
        vWarm=warmArea*(.19+.70*uTreeLight);
        vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
        float fine=mix(2.0,5.0,step(.5,depthLayer));
        float nearFlake=15.0+uStorm*12.7;
        gl_PointSize=uPixel*flakeSize*mix(fine+uStorm*2.45,nearFlake,step(1.5,depthLayer));
      }`,
    fragmentShader:`varying float vFade,vLayer,vWarm;void main(){
      float r=length(gl_PointCoord-.5);
      float clearDisc=1.-smoothstep(.17,.49,r);
      float softFlake=exp(-r*r*15.)*(1.-smoothstep(.31,.5,r));
      float fuzzy=step(1.5,vLayer);
      vec3 ice=mix(vec3(.61,.74,.98),vec3(.84,.91,1.),step(.5,vLayer));
      vec3 colour=mix(ice,vec3(1.0,.78,.47),vWarm);
      gl_FragColor=vec4(colour,vFade*mix(clearDisc,softFlake*.79,fuzzy));
      #include <colorspace_fragment>
    }`,
  });
  const mesh=new THREE.Points(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=8;
  return {mesh,gust(direction){
    for(let i=0;i<points;i++){
      if(opacity[i]>.19||depth[i]===0)continue;
      const f=flakes[i],k=i*3;
      data[k]=direction*f.d*(-.36+Math.random()*.37);
      data[k+1]=Math.max(.15,1.32+.065*f.d+(Math.random()-.42)*f.d*.57);
    }
  },step(time,dt,amount,wind,reduced,treeLight){
    mat.uniforms.uStorm.value=Math.max(0,(amount-.105)/.81);
    mat.uniforms.uTreeLight.value=treeLight;
    for(let i=0;i<points;i++){
      const f=flakes[i],k=i*3,layer=depth[i];
      if(!reduced){
        const cross=layer===2?.98:layer===1?.73:.31;
        data[k]+=dt*(wind*cross+(.085+layer*.037)*Math.sin(time*(.52+layer*.12)+f.phase));
        data[k+1]-=f.speed*dt;
        if(data[k+1]<-.03||Math.abs(data[k])>f.d*.56)respawn(i,false);
      }
      const density=amount>0.17?amount*(layer===0?.72:1):amount*f.layer.base;
      const target=f.threshold<density?f.layer.glow*(.57+amount*.42):0;
      opacity[i]=approach(opacity[i],target,target>opacity[i]?6:1.55,dt);
    }
    positions.needsUpdate=true;alphas.needsUpdate=true;
  }};
}

function makeForestMist(state){
  const group=new THREE.Group();
  for(const [x,y,z,width,level] of [[-2.58,1.58,-3.17,7.7,.46],[2.61,1.48,-5.06,8.2,.41]]){
    const mat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{...state,uLevel:{value:level}},
      vertexShader:`varying vec2 vMist;void main(){vMist=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float uTime,uMotion,uLevel;varying vec2 vMist;void main(){
        float wind=.055*uMotion*sin(uTime*.37+vMist.x*2.);
        float edge=1.-smoothstep(.28,1.,abs(vMist.x));
        float veil=exp(-pow((vMist.y+wind)/.34,2.))*edge;
        float vapor=.66+.34*sin(vMist.x*4.5+vMist.y*3.+uTime*.18*uMotion);
        vec3 colour=mix(vec3(.063,.112,.29),vec3(.176,.102,.285),smoothstep(-1.,1.,vMist.x));
        gl_FragColor=vec4(colour,veil*vapor*uLevel);
        #include <colorspace_fragment>
      }`,
    });
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(width,3.2),mat);
    sheet.position.set(x,y,z);sheet.renderOrder=-2;
    group.add(sheet);
  }
  return group;
}

function makeDriftingDust(state){
  const geo=new THREE.BufferGeometry(),positions=[];
  for(let i=0;i<62;i++){
    const a=i*2.39996,r=1.14+Math.random()*.83;
    positions.push(Math.cos(a)*r,.20+Math.random()*2.62,Math.sin(a)*r*.77+.64);
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const mat=new THREE.ShaderMaterial({
    depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    uniforms:{...state,uPixel:{value:Math.min(devicePixelRatio,1.55)}},
    vertexShader:`uniform float uTime,uMotion,uNight,uPixel; varying float vGlow;void main(){
      float seed=position.x*11.+position.y*8.;
      vec3 p=position+uMotion*vec3(.13*sin(uTime*.42+seed),.21*sin(uTime*.29+seed),.10*cos(uTime*.37+seed));
      vGlow=(.30+uNight*.19)*(.82+uMotion*.18*sin(uTime*.74+seed));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=uPixel*(4.35+1.75*sin(seed));}`,
    fragmentShader:`varying float vGlow;void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(1.,.58,.21,exp(-r*r*27.)*(1.-smoothstep(.34,.5,r))*vGlow);
      #include <colorspace_fragment>
    }`,
  });
  const dust=new THREE.Points(geo,mat);dust.renderOrder=7;return dust;
}

function makeLensSnow(camera){
  // A gust sweeps a few flakes through the near field. Camera-space placement
  // makes the large, defocused flakes readable at narrow and wide viewport sizes.
  const count=29,geometry=new THREE.BufferGeometry(),positions=new Float32Array(count*3),
    sizes=new Float32Array(count),fades=new Float32Array(count);
  const position=new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage);
  const fade=new THREE.BufferAttribute(fades,1).setUsage(THREE.DynamicDrawUsage);
  const size=new THREE.BufferAttribute(sizes,1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',position);geometry.setAttribute('fade',fade);geometry.setAttribute('visualSize',size);
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{uPixel:{value:Math.min(devicePixelRatio,1.55)}},
    vertexShader:`uniform float uPixel;attribute float fade,visualSize;varying float vFade;void main(){
      vFade=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=uPixel*visualSize;}`,
    fragmentShader:`varying float vFade;void main(){
      float r=length(gl_PointCoord-.5);
      float blur=exp(-r*r*10.)*(1.-smoothstep(.26,.5,r));
      gl_FragColor=vec4(.76,.86,1.,blur*vFade);
      #include <colorspace_fragment>
    }`,
  });
  const mesh=new THREE.Points(geometry,material);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=10;
  camera.add(mesh);
  let start=-Infinity,drift=1,flakes=[];
  return {gust(now,direction){
    start=now;drift=direction;mesh.visible=true;
    flakes=Array.from({length:count},(_,i)=>{
      sizes[i]=18+Math.pow(Math.random(),.75)*34;
      return {delay:(i%6)*.18+Math.random()*.42,x:-1.12+Math.random()*1.41,
        y:-.50+Math.random()*1.49,pace:.53+Math.random()*.54,fall:.18+Math.random()*.33,
        life:1.15+Math.random()*1.40,phase:Math.random()*TAU};
    });
    size.needsUpdate=true;
  },step(now,reduced){
    if(!mesh.visible)return;
    const elapsed=(now-start)/1000;
    const halfHeight=Math.tan(THREE.MathUtils.degToRad(camera.fov)*.5)*1.05;
    let alive=false;
    flakes.forEach((f,i)=>{
      const age=elapsed-f.delay;
      fades[i]=0;
      if(age<f.life)alive=true;
      if(age<0||age>=f.life) return;
      const t=reduced?.57:age;
      positions[i*3]=(f.x+f.pace*t)*drift*halfHeight*camera.aspect;
      positions[i*3+1]=(f.y-f.fall*t+.07*Math.sin(t*3.4+f.phase))*halfHeight;
      positions[i*3+2]=-1.05;
      fades[i]=.61*Math.min(1,age/.20)*Math.min(1,(f.life-age)/.48);
    });
    mesh.visible=alive;position.needsUpdate=fade.needsUpdate=true;
  }};
}

function makeClearingFog(state){
  const group=new THREE.Group();
  for(const [x,y,z,width,depth] of [[4.35,.10,-5.36,10.3,.69],[5.05,.14,-6.46,11.0,.57]]){
    const geometry=new THREE.PlaneGeometry(width,1.9);
    const material=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{...state,uDepth:{value:depth}},
      vertexShader:`varying vec2 vFog;void main(){vFog=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float uMotion,uTime,uDepth;varying vec2 vFog;
        void main(){
          float edge=1.-smoothstep(.37,1.,abs(vFog.x));
          float wave=.09*sin(vFog.x*4.7+.12*uTime*uMotion);
          float veil=exp(-pow((vFog.y+wave)/.46,2.))*edge;
          veil*=.75+.25*sin(vFog.x*8.7+vFog.y*4.5+.08*uTime*uMotion);
          vec3 blue=mix(vec3(.09,.132,.234),vec3(.18,.205,.31),smoothstep(-.60,.34,vFog.y));
          gl_FragColor=vec4(blue,veil*uDepth);
          #include <colorspace_fragment>
        }`,
    });
    const sheet=new THREE.Mesh(geometry,material);
    sheet.position.set(x,y,z);
    sheet.renderOrder=-1;
    group.add(sheet);
  }
  return group;
}

function makeSnowBanks(state){
  const geometry=new THREE.PlaneGeometry(24,22,106,98);
  geometry.rotateX(-Math.PI/2);
  geometry.translate(0,0,-3);
  const positions=geometry.getAttribute('position');
  const mounds=[[4.05,-2.79,1.03,.95,.20],[5.79,-3.83,1.45,1.02,.32],
    [6.68,-1.18,1.55,.89,.20],[8.20,-5.0,1.34,1.30,.28],[-5.09,-5.5,2.37,1.20,.17]];
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i);
    let elevation=-.125+.046*Math.sin(x*.83+z*.73)*Math.cos(z*.67);
    for(const [cx,cz,w,d,h] of mounds){
      elevation+=h*Math.exp(-(((x-cx)/w)**2+((z-cz)/d)**2));
    }
    positions.setY(i,elevation);
  }
  geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({color:0xdbe3ed,roughness:.96});
  const banks=new THREE.Mesh(geometry,material);
  banks.renderOrder=-4;
  installLook(banks,state,'snowBank');
  return banks;
}

function makeFootprints(ground,banks){
  ground?.updateWorldMatrix(true,true);
  banks.updateWorldMatrix(true,true);
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0),0,4);
  const vertices=[],uvs=[],opacity=[],indices=[];
  const turn=[
    [1.78,4.05],[2.16,2.80],[2.67,1.52],[3.23,.48],[3.88,-.50],[4.37,-1.40],
    [4.87,-2.39],[5.54,-3.83],[6.45,-5.61],[7.62,-7.90],[8.88,-10.63],[9.60,-12.90],
  ];
  const curve=new THREE.CatmullRomCurve3(turn.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const count=Math.ceil(curve.getLength()/.43);
  const path=curve.getSpacedPoints(count);
  for(let step=0;step<path.length-1;step++){
    const {x:cx,z:cz}=path[step];
    const {x:tx,z:tz}=curve.getTangentAt(step/count);
    const heading=new THREE.Vector2(tx,tz).normalize();
    const cross=new THREE.Vector2(-heading.y,heading.x);
    const progress=step/count;
    const size=1.23-.72*progress;
    const stride=(step%2===0 ? 1 : -1)*.087*size;
    const fade=1-THREE.MathUtils.smoothstep(progress,.60,.995);
    const first=vertices.length/3;
    for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
      const edge=(u-.5)*.269*size+stride,advance=(v-.5)*.381*size;
      const x=cx+edge*cross.x+advance*heading.x;
      const z=cz+edge*cross.y+advance*heading.y;
      ray.ray.origin.set(x,2,z);
      const blend=THREE.MathUtils.smoothstep(z,-2.72,-1.84);
      const near=ground&&blend>0 ? ray.intersectObject(ground,true)[0]?.point.y : undefined;
      const far=blend<1||near===undefined ? ray.intersectObject(banks)[0]?.point.y : undefined;
      const y=THREE.MathUtils.lerp(far??near??0,near??far??0,blend);
      vertices.push(x,y+.009,z);
      uvs.push(u,v);
      opacity.push(fade);
    }
    indices.push(first,first+1,first+2,first+2,first+1,first+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('aOpacity',new THREE.Float32BufferAttribute(opacity,1));
  geometry.setIndex(indices);
  const material=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`attribute float aOpacity;varying vec2 vMark;varying float vVisibility;
      void main(){vMark=uv*2.-1.;vVisibility=aOpacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vMark;varying float vVisibility;
      void main(){
        float toe=length(vec2(vMark.x/.69,(vMark.y-.22)/.67));
        float heel=length(vec2(vMark.x/.51,(vMark.y+.51)/.41));
        float edge=min(toe,heel);
        float rim=1.-smoothstep(.115,.28,abs(edge-.92));
        float hollow=1.-smoothstep(.52,.94,edge);
        vec3 shade=mix(vec3(.032,.052,.096),vec3(.48,.58,.70),rim*(1.-hollow)*.81);
        gl_FragColor=vec4(shade,max(hollow*.80,rim*.48)*vVisibility);
        #include <colorspace_fragment>
      }`,
  });
  const track=new THREE.Mesh(geometry,material);
  track.renderOrder=-2;
  return track;
}

function makeSnowyClearing(edgeFir,state){
  const clearing=new THREE.Group();
  if(edgeFir){
    const bounds=new THREE.Box3().setFromObject(edgeFir);
    const center=bounds.getCenter(new THREE.Vector3());
    const height=bounds.max.y-bounds.min.y;
    edgeFir.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
    installLook(edgeFir,state,'forest');
    for(const [x,z,size,angle] of [[-4.40,-3.95,3.84,.53],[4.96,-5.34,3.19,-.82]]){
      const placement=new THREE.Group();
      placement.position.set(x,-.06,z);
      placement.rotation.y=angle;
      placement.scale.setScalar(size/height);
      placement.add(edgeFir.clone());
      clearing.add(placement);
    }
  }
  const metal=new THREE.MeshStandardMaterial({color:0x393230,metalness:.73,roughness:.45});
  const wick=new THREE.MeshBasicMaterial({color:0xffb75e});
  const frame=new THREE.BoxGeometry(.24,.031,.24);
  const post=new THREE.BoxGeometry(.018,.31,.018);
  const roofGeometry=new THREE.ConeGeometry(.176,.12,4);
  const candleGeometry=new THREE.CylinderGeometry(.044,.055,.127,12);
  for(const [x,z] of [[-2.72,1.02],[3.61,-2.38]]){
    const lantern=new THREE.Group();
    lantern.position.set(x,.065,z);
    lantern.rotation.y=x*.31;
    for(const y of [.03,.34]){
      const plate=new THREE.Mesh(frame,metal);plate.position.y=y;lantern.add(plate);
    }
    for(const u of [-.107,.107])for(const v of [-.107,.107]){
      const bar=new THREE.Mesh(post,metal);bar.position.set(u,.184,v);lantern.add(bar);
    }
    const roof=new THREE.Mesh(roofGeometry,metal);
    roof.position.y=.41;roof.rotation.y=Math.PI/4;lantern.add(roof);
    const candle=new THREE.Mesh(candleGeometry,wick);candle.position.y=.112;lantern.add(candle);
    const light=new THREE.PointLight(0xffab67,1.2,1.4,2);
    light.position.y=.22;lantern.add(light);
    clearing.add(lantern);
  }
  return clearing;
}

export async function buildScene(root,cues,onFrame){
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.91;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(29.6,16/9,.08,65);
  camera.position.set(.06,1.32,8.75);
  camera.lookAt(.02,1.82,0);
  scene.add(camera);
  const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(room,.045).texture;
  scene.environmentIntensity=.47;
  room.dispose();pmrem.dispose();
  const skyLight=new THREE.HemisphereLight(0xd2e2ff,0x8d6b4d,1.26);
  scene.add(skyLight);
  const warm=new THREE.DirectionalLight(0xffd8a6,1.85);
  warm.position.set(2,4,4.9);scene.add(warm);
  const blue=new THREE.DirectionalLight(0xd2e2ff,1.2);
  blue.position.set(-3,6,-4);scene.add(blue);
  const candleLights=flamePositions.map(p=>{
    const l=new THREE.PointLight(0xffab67,1.6,1.55,2);
    l.position.set(...p);scene.add(l);return l;
  });
  const state={uTime:{value:0},uIgnite:{value:-.45},uMotion:{value:1},uNight:{value:0},uEmber:{value:1},uKiwiPose:{value:new THREE.Vector3()}};
  const ribbon=makeRibbon(),hearts=makeHeartFountain(),snow=makeSnow(),lensSnow=makeLensSnow(camera);
  scene.add(makeForestMist(state),ribbon,hearts.mesh,snow.mesh,makeDriftingDust(state),makeCrownHalo(state),makeCrownHalo(state,true));
  const glowAsset=fetch('assets/bulbs.json').then(response=>response.ok?response.json():[]).catch(()=>[]);
  const draco=new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/').setWorkerLimit(2);
  const loader=new GLTFLoader().setDRACOLoader(draco);
  let gltf,edgeFir;
  try{
    [gltf,edgeFir]=await Promise.all([
      loader.loadAsync('assets/tree.glb'),
      loader.loadAsync('assets/edge-fir.glb').catch(()=>null),
    ]);
  }
  catch(error){renderer.dispose();throw error;}
  finally{draco.dispose();}
  const ground=gltf.scene.getObjectByName('Snow_surface')||gltf.scene.getObjectByName('Snow surface');
  if(ground){
    ground.scale.x*=1.55;
    ground.traverse(obj=>{obj.renderOrder=-3;});
  }
  const christmas=makeChristmasDetails(ground);
  const banks=makeSnowBanks(state);
  scene.add(gltf.scene,banks,makeFootprints(ground,banks),makeClearingFog(state),
    makeSnowyClearing(edgeFir?.scene,state),christmas.group);
  const coordinates=await glowAsset;
  const bulbGlow=coordinates.length?makeBulbGlow(coordinates,state):null;
  if(bulbGlow)scene.add(bulbGlow.group);
  installLook(gltf.scene.getObjectByName('Tree'),state,'tree');
  const nearForest=gltf.scene.getObjectByName('Near_firs')||gltf.scene.getObjectByName('Near firs');
  const forestMaterials=new Map();
  nearForest?.traverse(obj=>{
    if(!obj.isMesh)return;
    const separate=mat=>{
      if(!forestMaterials.has(mat))forestMaterials.set(mat,mat.clone());
      return forestMaterials.get(mat);
    };
    obj.material=Array.isArray(obj.material)?obj.material.map(separate):separate(obj.material);
  });
  installLook(nearForest,state,'forest');
  installLook(ground,state,'snow');
  installLook(gltf.scene.getObjectByName('Gifts'),state,'flame');
  const kiwi=gltf.scene.getObjectByName('Kiwi_body')||gltf.scene.getObjectByName('Kiwi body');
  installLook(kiwi,state,'kiwi');
  // The positive emissive material slots and meshes for bulbs are in the lights group.
  const bulbGroup=gltf.scene.getObjectByName('Practical_lights')||gltf.scene.getObjectByName('Practical lights');
  installLook(bulbGroup,state,'tree');
  const resize=()=>{
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  };
  root.appendChild(renderer.domElement);
  resize();
  let shaderFailed=false;
  renderer.debug.onShaderError=()=>{shaderFailed=true;};
  renderer.render(scene,camera);
  if(shaderFailed){renderer.dispose();renderer.domElement.remove();throw new Error('Scene shader did not compile');}
  const observer=new ResizeObserver(resize);observer.observe(root);
  renderer.domElement.addEventListener('webglcontextlost',()=>{
    renderer.setAnimationLoop(null);observer.disconnect();renderer.domElement.remove();
    root.dispatchEvent(new Event('winter-render-failed'));
  },{once:true});
  const prefers=matchMedia('(prefers-reduced-motion: reduce)');
  let start=performance.now(),previous=start,attentionAt=-Infinity;
  let kiwiReaction=null;
  let fall=.105,fallTarget=.105,wind=0,windTarget=0;
  const farForest=root.parentElement?.querySelector('.forest');
  const stage=root.closest('.stage');
  let ambience=0,framing=0;
  renderer.setAnimationLoop(now=>{
    if(document.hidden){previous=now;return;}
    const dt=Math.min(.04,Math.max(.001,(now-previous)/1000)),t=(now-start)/1000;
    previous=now;
    const reduced=prefers.matches;
    state.uMotion.value=reduced?0:1;
    state.uTime.value=t;
    christmas.update(t,reduced);
    const pose=kiwiPose(t,(now-attentionAt)/1000,reduced,kiwiReaction);
    state.uKiwiPose.value.set(pose.breath,pose.pitch,pose.yaw);
    const {light:lit,ember,ribbon:reveal}=cues.read(now,reduced);
    state.uIgnite.value=-.45+4.47*lit;
    state.uEmber.value=ember;
    // Bring up the overlapping halos with the travelling wave, then hold.
    // The previous bell-shaped burst returned the lamps to their weaker level.
    const peakHold=.43*THREE.MathUtils.smoothstep(lit,.49,.83);
    ambience=approach(ambience,lit,2.4,dt);
    state.uNight.value=ambience;
    warm.intensity=1.68-ambience*.83;
    blue.intensity=1.20-ambience*.33;
    skyLight.intensity=1.26-ambience*.24;
    scene.environmentIntensity=.47-ambience*.095;
    if(bulbGlow)bulbGlow.gain.value=1.2+peakHold+(reduced?0:.048*Math.sin(t*1.32));
    candleLights.forEach((l,i)=>l.intensity=1.7+(reduced?0:.18*Math.sin(t*7+i*2)+.08*Math.sin(t*13.7+i)));
    hearts.step(now,reduced);
    ribbon.visible=reveal>.001;
    ribbon.material.uniforms.uReveal.value=reveal;
    ribbon.material.uniforms.uTime.value=reduced?0:t;
    fallTarget=approach(fallTarget,.105,.36,dt);fall=approach(fall,fallTarget,fallTarget>fall?6.2:1.35,dt);
    windTarget=approach(windTarget,0,.9,dt);wind=approach(wind,windTarget,2.9,dt);
    snow.step(t,dt,fall,wind,reduced,lit);
    lensSnow.step(now,reduced);
    const targetFraming=stage?.classList.contains('camera-on') ? .45 : 0;
    framing=reduced?targetFraming:approach(framing,targetFraming,5,dt);
    camera.lookAt(.02+framing,1.82,0);
    if(farForest){
      farForest.style.filter=`brightness(${.90-ambience*.20})`;
    }
    renderer.render(scene,camera);
    onFrame?.(now,renderer.domElement);
  });
  return ({kind,direction=1})=>{
    if(['snap','wave','heart'].includes(kind)){attentionAt=performance.now();kiwiReaction=kind;}
    if(kind==='wave'){fallTarget=Math.min(.99,Math.max(.73,fallTarget)+.23);windTarget=direction*2.9;snow.gust(direction);lensSnow.gust(attentionAt,direction);}
    if(kind==='heart')hearts.go(attentionAt);
  };
}
