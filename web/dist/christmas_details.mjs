import * as THREE from 'three';

const wood = new THREE.MeshStandardMaterial({color:0x493732,roughness:.91});
const trim = new THREE.MeshStandardMaterial({color:0x654639,roughness:.84});
const darkWood = new THREE.MeshStandardMaterial({color:0x332729,roughness:.85});
const snow = new THREE.MeshStandardMaterial({color:0x9eb4cc,roughness:.98,side:THREE.DoubleSide});
const pane = new THREE.MeshStandardMaterial({color:0xa76c37,emissive:0xffa65c,emissiveIntensity:1.15});
const crimson = new THREE.MeshStandardMaterial({color:0x521d29,roughness:.89});
const wool = crimson.clone();
const cream = new THREE.MeshStandardMaterial({color:0xe4d7c5,roughness:.96});
const brass = new THREE.MeshStandardMaterial({color:0xd3a253,metalness:.55,roughness:.38});
const leather = new THREE.MeshStandardMaterial({color:0x271c20,roughness:.8});
const coat = new THREE.MeshStandardMaterial({color:0x79513b,roughness:.93});
const muzzle = new THREE.MeshStandardMaterial({color:0xb58c6e,roughness:.94});
const skin = new THREE.MeshStandardMaterial({color:0xd49a76,roughness:.94});
const grayStone = new THREE.MeshStandardMaterial({color:0x565257,roughness:1});
const evergreen = new THREE.MeshStandardMaterial({color:0x173b2e,roughness:.95});
const cube = new THREE.BoxGeometry(1,1,1);
const ball = new THREE.SphereGeometry(1,16,10);

for(const material of [wood,trim,darkWood]){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vTimber;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vTimber=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 vTimber;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
       float warp=sin(vTimber.x*2.8+vTimber.z*3.4)*1.4+sin(vTimber.x*12.7-vTimber.z*8.1)*.29;
       float fine=sin(vTimber.y*287.+warp);
       float rings=sin(vTimber.y*103.+warp*1.3);
       float fleck=sin(vTimber.x*72.+vTimber.z*49.)*sin(vTimber.y*211.);
       diffuseColor.rgb*=.91+.075*rings+.032*fine+.028*fleck;`);
  };
}

function grainCanvas(size,draw){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  draw(ctx,size);
  return new THREE.CanvasTexture(canvas);
}

function seededNoise(seed){
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
}

let frost;
function prepareMaterials(){
  if(frost)return;
  const rope=(ctx,size,seed,density,aspect)=>{
    const random=seededNoise(seed);
    ctx.fillStyle='#777777';ctx.fillRect(0,0,size,size);
    for(let i=0;i<density;i++){
      const x=random()*size,y=random()*size;
      const value=45+Math.round(random()*180);
      ctx.strokeStyle=`rgb(${value} ${value} ${value} / ${.26+random()*.40})`;
      ctx.lineWidth=.5+random()*1.45;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+(random()-.5)*5,y+aspect*.8,x+random()*4,y+aspect*(.55+random()));
      ctx.stroke();
    }
  };
  wood.bumpMap=grainCanvas(128,(ctx,size)=>rope(ctx,size,711,1300,11));
  wood.bumpScale=.022;
  wool.bumpMap=grainCanvas(128,(ctx,size)=>rope(ctx,size,81,1700,3));
  wool.bumpScale=.021;
  cream.bumpMap=grainCanvas(128,(ctx,size)=>rope(ctx,size,653,1050,7));
  cream.bumpScale=.036;
  coat.bumpMap=grainCanvas(256,(ctx,size)=>rope(ctx,size,19,3700,10));
  coat.bumpScale=.036;
  muzzle.bumpMap=coat.bumpMap;
  muzzle.bumpScale=.023;
  frost=grainCanvas(128,(ctx,size)=>{
    const random=seededNoise(807);
    for(let i=0;i<1400;i++){
      const x=random()*size,y=random()*size;
      const edge=Math.min(x,y,size-x,size-y);
      const reach=7+11*(.5+.5*Math.sin(x*.086+y*.092));
      if(edge>reach*random())continue;
      ctx.fillStyle=`rgba(201,220,232,${.12+.44*random()})`;
      ctx.fillRect(x,y,.8+random()*2.1,.5+random()*1.6);
    }
    for(let i=0;i<21;i++){
      const x=random()*size,y=size-random()*17;
      const branch=7+random()*15,tilt=(random()-.5)*9;
      ctx.strokeStyle='rgba(215,231,242,.36)';ctx.lineWidth=.7;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+tilt,y-branch);
      for(let j=1;j<4;j++){
        const t=j/4,px=x+t*tilt,py=y-t*branch;
        ctx.moveTo(px-4,py-5);ctx.lineTo(px,py);ctx.lineTo(px+4,py-5);
      }
      ctx.stroke();
    }
  });
  frost.colorSpace=THREE.SRGBColorSpace;
}

function edgeTufts(parent,material,origin,radii,count,seed,length){
  const random=seededNoise(seed),vertices=[];
  for(let i=0;i<count;i++){
    const angle=random()*Math.PI*2;
    const c=Math.cos(angle),s=Math.sin(angle);
    const [x,y,z]=origin;
    const px=x+c*radii[0],pz=z+s*radii[2];
    const py=y+(random()-.5)*radii[1];
    const tip=length*(.45+random());
    vertices.push(px-s*.003,py,pz+c*.003,px+s*.003,py,pz-c*.003,
      px+c*tip,py-tip*.78,pz+s*tip);
  }
  const detail=material.clone();
  detail.side=THREE.DoubleSide;
  detail.bumpMap=null;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  parent.add(new THREE.Mesh(geometry,detail));
}

function piece(parent, geometry, material, position, dimensions) {
  const mesh = new THREE.Mesh(geometry,material);
  mesh.position.set(...position);
  mesh.scale.set(...dimensions);
  parent.add(mesh);
  return mesh;
}

function box(parent, material, at, size) {
  return piece(parent,cube,material,at,size);
}

function oval(parent, material, at, size) {
  return piece(parent,ball,material,at,size);
}

function line(parent, material, points, radius) {
  const path = new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path,Math.max(5,points.length*4),radius,6,false),material);
  parent.add(mesh);
  return mesh;
}

function place(parent, group, at, yaw) {
  group.position.set(...at);
  group.rotation.y=yaw;
  parent.add(group);
}

function cabinWindow(parent, x, y, z, width, height) {
  box(parent,darkWood,[x,y,z],[width+.092,height+.092,.064]);
  box(parent,pane,[x,y,z+.039],[width,height,.026]);
  const frostFilm=new THREE.MeshBasicMaterial({map:frost,transparent:true,alphaTest:.045,depthWrite:false});
  const glaze=new THREE.Mesh(new THREE.PlaneGeometry(width,height),frostFilm);
  glaze.position.set(x,y,z+.055);parent.add(glaze);
  box(parent,trim,[x,y,z+.062],[.035,height+.01,.03]);
  box(parent,trim,[x,y,z+.062],[width+.01,.034,.03]);
  box(parent,snow,[x,y-height/2-.042,z+.055],[width+.14,.038,.17]);
}

function roofSnow(side){
  const vertices=[],indices=[];
  const columns=18,rows=9;
  // A thicker cap at the ridge and irregular low drips at the eaves.
  for(let row=0;row<=rows;row++){
    const t=row/rows;
    for(let col=0;col<=columns;col++){
      const z=.78*(2*col/columns-1);
      const drift=.027*Math.sin(z*13.2+side)*t**5+.014*Math.cos(z*27.2)*t**8;
      const height=.036+.038*Math.sin(t*Math.PI)+.012*Math.cos(z*9.1+t*3);
      vertices.push(side*t*(.93+drift),1.760-.59*t+height-.038*t**9,z);
      if(row<rows&&col<columns){
        const a=row*(columns+1)+col,b=a+columns+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry,snow);
}

function makeCabin() {
  const cabin=new THREE.Group();
  const stone=grayStone;
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=-.68+i*.27;
    oval(cabin,stone,[x,.04,side*.56],[.148,.067,.092]);
  }
  box(cabin,darkWood,[0,.66,0],[1.49,1.06,1.06]);
  const log=new THREE.CylinderGeometry(1,1,1,14);
  const stains=[wood,trim,darkWood,wood,wood,trim,darkWood,wood,trim];
  for(let i=0;i<9;i++){
    const y=.17+i*.113;
    const material=stains[i];
    const protrusion=i%2===0?.045:0;
    for(const side of [-1,1]){
      const front=piece(cabin,log,material,[0,y,side*.533],[.063,1.63+protrusion,.064]);
      front.rotation.z=Math.PI/2;
      const end=piece(cabin,log,material,[side*.748,y+.014,0],[.061,1.18-protrusion,.062]);
      end.rotation.x=Math.PI/2;
    }
  }
  const gable=new THREE.Shape();
  gable.moveTo(-.79,0);gable.lineTo(.79,0);gable.lineTo(0,.54);gable.closePath();
  const loft=new THREE.Mesh(new THREE.ExtrudeGeometry(gable,{depth:1.12,bevelEnabled:false}),darkWood);
  loft.position.set(0,1.14,-.56);cabin.add(loft);
  for(const side of [-1,1]){
    const angle=-side*.57;
    box(cabin,darkWood,[side*.466,1.44,0],[1.10,.079,1.46]).rotation.z=angle;
    const rim=box(cabin,wood,[side*.466,1.43,.737],[1.095,.071,.056]);
    rim.rotation.z=angle;
    cabin.add(roofSnow(side));
    for(const z of [-.59,-.31,-.02,.26,.56]){
      oval(cabin,snow,[side*.93,1.195,z],[.048,.043+.019*Math.cos(z*17),.155]);
    }
  }
  box(cabin,darkWood,[-.41,1.62,-.24],[.173,.53,.174]);
  const shale=stone.clone();
  shale.color.setHex(0x373b43);
  for(let row=0;row<8;row++){
    for(let brick=0;brick<4;brick++){
      const angle=brick*Math.PI/2+(row%2)*.37;
      const x=-.41+Math.cos(angle)*.054,z=-.24+Math.sin(angle)*.056;
      const rock=oval(cabin,(row+brick)%3===0?shale:stone,
        [x,1.43+row*.057+.005*Math.cos(brick*3+row),z],
        [.066+.007*Math.cos(brick+row),.032,.073]);
      rock.rotation.y=angle;
    }
  }
  oval(cabin,snow,[-.41,1.89,-.24],[.153,.043,.157]);
  cabinWindow(cabin,-.443,.74,.607,.235,.29);
  cabinWindow(cabin,.423,.74,.607,.235,.29);
  const sideWindow=new THREE.Group();
  cabinWindow(sideWindow,-.08,.74,0,.215,.25);
  place(cabin,sideWindow,[.813,0,0],Math.PI/2);
  box(cabin,darkWood,[0,.471,.620],[.316,.723,.070]);
  for(const x of [-.092,0,.092]){
    box(cabin,wood,[x,.468,.655],[.086,.633,.042]);
  }
  oval(cabin,brass,[.091,.446,.682],[.017,.02,.015]);
  const wreath=new THREE.Mesh(new THREE.TorusGeometry(.061,.014,8,18),evergreen);
  wreath.position.set(0,.616,.688);cabin.add(wreath);
  oval(cabin,crimson,[0,.563,.702],[.019,.014,.012]);
  box(cabin,stone,[0,.047,.77],[.40,.080,.23]);
  const windowLight=new THREE.PointLight(0xffb063,.72,1.72,2);
  windowLight.position.set(-.12,.51,.92);cabin.add(windowLight);
  return cabin;
}

function shapedCloth(profile,wrinkle,material){
  const positions=[],uvs=[],indices=[],segments=32;
  for(const [row,[y,center,wide,deep]] of profile.entries()){
    for(let column=0;column<=segments;column++){
      const theta=column/segments*Math.PI*2;
      const ripple=wrinkle*Math.sin(theta*5+y*11)*Math.sin(row*Math.PI/(profile.length-1));
      positions.push(center+(wide+ripple)*Math.cos(theta),y,(deep+ripple*.7)*Math.sin(theta));
      uvs.push(column/segments,row/(profile.length-1));
      if(row<profile.length-1&&column<segments){
        const first=row*(segments+1)+column, next=first+segments+1;
        indices.push(first,next,first+1,next,next+1,first+1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry,material);
}

function makeSanta() {
  const santa=new THREE.Group();
  for(const side of [-1,1]){
    oval(santa,wool,[side*.112,.22,.011],[.105,.23,.102]);
    oval(santa,leather,[side*.112,.074,.064],[.109,.074,.142]);
  }
  const jacket=shapedCloth([
    [.315,0,.20,.139],[.346,-.006,.244,.164],[.396,.006,.263,.178],
    [.46,.002,.232,.158],[.52,-.005,.243,.166],[.59,-.008,.237,.162],
    [.66,-.018,.227,.153],[.715,-.009,.207,.143],[.765,-.017,.171,.128],[.797,-.014,.09,.099],
  ],.014,wool);
  santa.add(jacket);
  line(santa,wool,[[.026,.377,.170],[.043,.412,.174],[.058,.457,.154]],.009);
  line(santa,wool,[[.026,.535,.164],[.031,.623,.157],[.018,.711,.146],[.008,.772,.114]],.008);
  oval(santa,cream,[0,.349,.008],[.235,.055,.166]);
  edgeTufts(santa,cream,[0,.335,.008],[.231,.05,.163],160,9,.015);
  oval(santa,leather,[0,.458,.015],[.251,.061,.174]);
  box(santa,brass,[0,.46,.186],[.104,.076,.029]);
  box(santa,leather,[0,.46,.204],[.058,.039,.015]);
  for(const side of [-1,1]){
    const arm=oval(santa,wool,[side*.237,.586,.011],[.075,.175,.077]);
    arm.rotation.z=side*.41;
    oval(santa,cream,[side*.283,.466,.032],[.076,.047,.080]);
    edgeTufts(santa,cream,[side*.283,.451,.032],[.071,.032,.076],55,side+21,.011);
    oval(santa,leather,[side*.289,.415,.04],[.058,.065,.065]);
    oval(santa,cream,[side*.053,.784,.137],[.074,.052,.045]).rotation.z=-side*.20;
  }
  oval(santa,skin,[0,.851,.022],[.139,.147,.133]);
  oval(santa,cream,[0,.754,.104],[.139,.126,.087]);
  oval(santa,skin,[0,.849,.151],[.034,.033,.028]);
  for(const x of [-.054,.054]){
    oval(santa,leather,[x,.880,.141],[.011,.013,.007]);
  }
  oval(santa,cream,[0,.952,.013],[.162,.047,.149]);
  edgeTufts(santa,cream,[0,.937,.013],[.156,.029,.144],101,112,.012);
  santa.add(shapedCloth([
    [.951,0,.141,.132],[.993,-.003,.130,.119],[1.039,.012,.114,.103],
    [1.085,.039,.086,.078],[1.114,.082,.055,.059],[1.123,.125,.031,.035],[1.111,.160,.012,.014],
  ],.009,wool));
  oval(santa,cream,[.166,1.104,.014],[.041,.038,.043]);
  return santa;
}

function makeReindeer() {
  const deer=new THREE.Group();
  const body=shapedCloth([
    [-.437,0,.025,.036],[-.379,-.026,.122,.106],[-.283,-.009,.191,.147],[-.16,.019,.186,.15],
    [-.04,.015,.166,.138],[.083,-.012,.201,.161],[.193,-.034,.215,.147],[.27,-.054,.175,.121],
    [.324,-.084,.106,.074],[.353,-.10,.033,.037],
  ],.006,coat);
  body.rotation.z=-Math.PI/2;
  body.position.y=.554;
  deer.add(body);
  oval(deer,muzzle,[.159,.488,.005],[.171,.116,.125]).rotation.z=.29;
  edgeTufts(deer,coat,[-.07,.53,0],[.296,.13,.130],154,638,.016);
  edgeTufts(deer,muzzle,[.153,.481,0],[.141,.115,.109],128,478,.025);
  const head=new THREE.Group();
  oval(head,coat,[.235,.703,0],[.115,.239,.124]).rotation.z=-.39;
  edgeTufts(head,muzzle,[.225,.657,0],[.096,.155,.118],110,109,.024);
  oval(head,coat,[.343,.871,0],[.178,.124,.101]);
  oval(head,muzzle,[.459,.827,0],[.137,.081,.091]);
  oval(head,leather,[.57,.846,0],[.046,.043,.059]);
  oval(deer,muzzle,[-.407,.612,0],[.09,.059,.056]).rotation.z=-.4;
  for(const side of [-1,1]){
    oval(head,leather,[.393,.897,side*.087],[.012,.012,.008]);
    oval(head,coat,[.255,.945,side*.109],[.079,.034,.062]).rotation.y=-side*.35;
    const setback=side*.022;
    const legZ=side*.108;
    // Both front toes stay under their shoulders and both hocks bear weight.
    line(deer,coat,[[.162,.47,legZ],[.179,.275,legZ],[.184+setback,.057,legZ]],.030);
    line(deer,coat,[[-.253,.49,legZ],[-.194,.338,legZ],[-.287,.196,legZ],[-.273+setback,.057,legZ]],.034);
    oval(deer,coat,[-.254,.436,legZ],[.079,.114,.049]);
    for(const toeX of [.194,-.263]){
      box(deer,leather,[toeX+setback,.028,legZ],[.086,.056,.063]);
    }
    line(head,darkWood,[[.307,.952,side*.06],[.25,1.12,side*.12],[.171,1.23,side*.169],[.089,1.29,side*.198]],.017);
    line(head,darkWood,[[.234,1.143,side*.132],[.291,1.23,side*.169],[.31,1.274,side*.175]],.013);
    line(head,darkWood,[[.169,1.23,side*.167],[.18,1.31,side*.196]],.011);
  }
  oval(head,crimson,[.232,.697,0],[.128,.044,.142]).rotation.z=-.32;
  oval(head,brass,[.254,.668,.124],[.032,.037,.026]);
  head.position.set(.235,.703,0);
  for(const part of head.children)part.position.sub(head.position);
  deer.add(head);
  return {deer,head};
}

function makeSleigh() {
  const sleigh=new THREE.Group();
  box(sleigh,crimson,[0,.257,0],[.94,.13,.43]);
  box(sleigh,darkWood,[-.21,.363,0],[.49,.097,.37]);
  box(sleigh,crimson,[-.46,.405,0],[.13,.35,.44]).rotation.z=.16;
  for(const z of [-.218,.218]){
    box(sleigh,crimson,[-.04,.362,z],[.81,.17,.052]).rotation.z=.03;
    for(const x of [-.30,.315]){
      box(sleigh,brass,[x,.176,z],[.037,.23,.035]);
    }
    line(sleigh,brass,[[-.57,.102,z],[-.44,.024,z],[.32,.024,z],[.49,.079,z],[.565,.202,z]],.022);
    line(sleigh,brass,[[-.49,.485,z],[-.32,.44,z],[.28,.454,z],[.403,.491,z]],.015);
  }
  oval(sleigh,darkWood,[-.239,.546,.007],[.228,.217,.165]);
  oval(sleigh,trim,[-.278,.744,.008],[.064,.080,.060]);
  return sleigh;
}

function makeChimneySmoke(){
  const count=13;
  const geometry=new THREE.BufferGeometry();
  const seeds=Array.from({length:count},(_,i)=>i/count);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(count*3),3));
  geometry.setAttribute('phase',new THREE.Float32BufferAttribute(seeds,1));
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{uAge:{value:0},uPixel:{value:Math.min(devicePixelRatio,1.55)}},
    vertexShader:`attribute float phase; uniform float uAge,uPixel;
      varying float vFade; varying float vPhase;
      void main(){
        float age=fract(phase+uAge*.17);
        vec3 offset=vec3(age*age*.48 + sin(age*7.6+phase*5.)*age*.055,
          age*.83, sin(age*5.+phase*7.)*age*.13);
        vec4 p=modelViewMatrix*vec4(offset,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=uPixel*(8.+age*39.)*clamp(8./-p.z,.5,1.2);
        vFade=smoothstep(0.,.14,age)*(1.-smoothstep(.31,1.,age))*.27;
        vPhase=phase;
      }`,
    fragmentShader:`varying float vFade,vPhase;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float mist=exp(-dot(q,q)*13.)*(1.-smoothstep(.29,.5,length(q)));
        mist*=.75+.25*sin(q.x*11.+q.y*6.+vPhase*11.);
        gl_FragColor=vec4(.48,.55,.67,vFade*mist);
        #include <colorspace_fragment>
      }`,
  });
  const smoke=new THREE.Points(geometry,material);
  smoke.position.set(-.41,1.928,-.24);
  smoke.frustumCulled=false;
  return smoke;
}

export function makeChristmasDetails(ground) {
  prepareMaterials();
  const group=new THREE.Group();
  const cabin=makeCabin();
  const smoke=makeChimneySmoke();
  cabin.add(smoke);
  cabin.scale.setScalar(.88);
  place(group,cabin,[-3.08,.018,-1.66],.24);
  const visitor=new THREE.Group();
  const {deer,head}=makeReindeer();
  place(visitor,makeSleigh(),[-.31,0,0],0);
  place(visitor,makeSanta(),[-.43,.015,.50],-.21);
  place(visitor,deer,[.76,0,.045],-.17);
  line(visitor,leather,[[.15,.39,.24],[.55,.36,.19],[.915,.65,.138]],.011);
  const visitorLight=new THREE.PointLight(0xffc88d,2.1,3,2);
  visitorLight.position.set(-.26,1.51,1.05);
  visitor.add(visitorLight);
  place(group,visitor,[3.06,0,-1.45],.39);
  if(ground){
    ground.updateWorldMatrix(true,true);
    const stance=deer.getWorldPosition(new THREE.Vector3());
    stance.y=2;
    const ray=new THREE.Raycaster(stance,new THREE.Vector3(0,-1,0),0,4);
    const [surface]=ray.intersectObject(ground,true);
    visitor.position.y=surface?.point.y ?? 0;
  }
  return {group,update(time,reduced){
    smoke.material.uniforms.uAge.value=reduced ? 0 : time;
    if(reduced){head.rotation.set(0,0,0);return;}
    const cycle=(time+4)%24;
    const dip=Math.max(0,Math.sin((cycle-7)*Math.PI/3.1));
    const turn=Math.max(0,Math.sin((cycle-16)*Math.PI/2.6));
    head.rotation.z=cycle>7&&cycle<10.1 ? -.51*dip*dip : 0;
    head.rotation.y=cycle>16&&cycle<18.6 ? .39*turn*turn : .036*Math.sin(time*.82);
  }};
}
