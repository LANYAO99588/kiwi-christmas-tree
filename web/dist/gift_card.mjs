const WIDTH=960;
const HEIGHT=1280;
const SERIF='Georgia, "Songti SC", "Noto Serif CJK SC", serif';

function wrapLines(ctx,text,width){
  const segmenter=new Intl.Segmenter(undefined,{granularity:'word'});
  const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'});
  return text.split(/\r?\n/).flatMap(paragraph=>{
    const lines=[];
    let line='';
    for(const {segment} of segmenter.segment(paragraph)){
      if(ctx.measureText(line+segment).width<=width){
        line+=segment;
        continue;
      }
      if(line.trim())lines.push(line.trim());
      line=segment.trimStart();
      if(ctx.measureText(line).width<=width)continue;
      let part='';
      for(const {segment:character} of graphemes.segment(line)){
        if(part&&ctx.measureText(part+character).width>width){
          lines.push(part);
          part='';
        }
        part+=character;
      }
      line=part;
    }
    lines.push(line.trim());
    return lines;
  });
}

function textBlock(ctx,text,y,width,maxLines,maximumFont,minimumFont){
  let size=maximumFont,lines=[];
  for(;size>=minimumFont;size-=2){
    ctx.font=`${size}px ${SERIF}`;
    lines=wrapLines(ctx,text,width);
    if(lines.length<=maxLines&&(lines.length-1)*size*1.36+size*.5<1206-y)break;
  }
  if(size<minimumFont){
    size=minimumFont;
    ctx.font=`${size}px ${SERIF}`;
    lines=wrapLines(ctx,text.replace(/\s+/g,' '),width);
  }
  const visible=lines.slice(0,maxLines);
  if(lines.length>maxLines)visible[maxLines-1]+='…';
  visible.forEach((line,index)=>ctx.fillText(line,WIDTH/2,y+index*size*1.36));
}

export function drawGiftCard(canvas,paper,{recipient,wish}){
  canvas.width=WIDTH;
  canvas.height=HEIGHT;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(paper,0,0,WIDTH,HEIGHT);
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle='#802f2c';
  textBlock(ctx,recipient,499,710,2,52,30);
  ctx.fillStyle='#493126';
  textBlock(ctx,wish,660,710,8,44,26);
}
