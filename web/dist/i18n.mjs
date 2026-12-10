const messages={
  title:['点亮这一夜','Kiwi Christmas Tree'],
  pageTitle:['Golden Christmas · 雪夜里的金光','Kiwi Christmas Tree'],
  description:['在雪夜里，用手势亲手点亮一棵圣诞树。','Light up a Christmas tree on a snowy night with hand gestures.'],
  switchLanguage:['切换到英文','Switch to Chinese'],
  soundOn:['开启声音','Sound on'],
  soundOff:['关闭声音','Sound off'],
  cameraOn:['开启摄像头','Enable camera'],
  cameraOff:['关闭摄像头','Disable camera'],
  videoStart:['录制视频','Record video'],
  videoStop:['停止录制','Stop recording'],
  videoReady:['视频已录好。','Your video is ready.'],
  videoEmpty:['这次没有录到视频，可以再试一次。','No video was captured. Try again.'],
  videoSaving:['正在保存视频…','Saving video…'],
  videoRecordingAudio:['正在录制画面和网页声音，最长 90 秒。','Recording video and page audio, up to 90 seconds.'],
  videoRecordingSilent:['正在录制画面，最长 90 秒。','Recording video, up to 90 seconds.'],
  videoError:['这个浏览器没能启动视频录制。','This browser could not start recording.'],
  videoUnsupported:['这个浏览器暂不支持视频录制。','This browser does not support video recording.'],
  videoTimer:['录制时长','Recording time'],
  videoHint:['录制会收进舞台和已开启的手势镜头、声音。','Record the scene, plus the camera and sound if enabled.'],
  videoDownload:['下载视频','Download video'],
  effectsName:['用按钮或键盘触发特效','Trigger effects with buttons or keys'],
  snapGesture:['打响指','Snap your fingers'],
  snapButton:['开关灯串','Toggle lights'],
  stirGesture:['食指朝上画圈','Circle with one finger'],
  stirButton:['点亮丝带','Light the ribbon'],
  waveGesture:['挥手','Wave your hand'],
  waveButton:['下雪','Let it snow'],
  heartGesture:['双手比心','Make a heart'],
  heartButton:['爱心喷泉','Heart fountain'],
  snapLit:['暖灯亮起来了','The tree lights are on'],
  snapDark:['灯串关了','The tree lights are off'],
  stirLit:['丝带正在绕树亮起来','The ribbon is lighting up'],
  waveSnow:['下雪了','It’s snowing'],
  heartRise:['爱心往上飞','Hearts are floating up'],
  stageName:['香槟金圣诞树','Champagne-gold Christmas tree'],
  posterAlt:['雪松林里的香槟金圣诞树，树下放着烛灯、礼物和一只奇异鸟','A golden Christmas tree in a snowy forest, with lanterns, gifts and a kiwi.'],
  cameraPreview:['本地摄像头预览','Local camera preview'],
  cameraCaption:['手势镜头','Gesture camera'],
  noHand:['把手完整放入画面','Keep your whole hand in view'],
  snapReady:['响指已准备，弹开中指','Ready to snap. Flick your middle finger.'],
  stirReady:['食指朝上了，画个小圈','Point up and trace a small circle.'],
  waveReady:['手掌已张开，向一边挥','Wave your open palm sideways.'],
  heartReady:['双手比心，稍微停一下','Make a heart with both hands and hold.'],
  tracking:['在观察你的动作','Tracking your hand movements'],
  renderLoading:['正在加载 3D','Loading 3D'],
  sceneLoading:['正在准备 3D 场景','Preparing the 3D scene'],
  renderFallback:['图片预览','Image preview'],
  sceneFallback:['实时 3D 未启动，仍可用特效','Live 3D is unavailable. The effects still work.'],
  renderLive:['实时 3D','Live 3D'],
  cameraHint:['打开摄像头后，手势镜头会出现在右上角。','Enable the camera to see your hands in the top-right corner.'],
  cameraInactive:['摄像头未开启','Camera is off'],
  cameraClosed:['摄像头已关闭。','Camera turned off.'],
  cameraStarting:['正在启动…','Starting…'],
  cameraLoading:['正在加载手势识别模型…','Loading gesture recognition…'],
  cameraGuide:['举起手，保持一小会儿。','Raise your hand and hold it briefly.'],
  cameraInterrupted:['手势识别中断。你可以重新开启，或用下面的按钮。','Gesture tracking stopped. Re-enable the camera or use the effect buttons.'],
  cameraNeedsSecure:['摄像头需要 HTTPS 或本机预览。你仍然可以用按钮。','The camera needs HTTPS or a local preview. The effect buttons still work.'],
  cameraDenied:['摄像头权限未开启。你仍然可以用按钮。','Camera permission was denied. The effect buttons still work.'],
  cameraFailed:['摄像头或模型没能启动。你仍然可以用按钮。','The camera or gesture model could not start. The effect buttons still work.'],
  cameraReplay:['回放不需要打开摄像头。','Replay works with the camera off.'],
  extrasName:['分享与调试','Sharing and diagnostics'],
  shareTitle:['把这棵树送给谁','Send this tree to someone'],
  recipient:['名字','Name'],
  recipientPlaceholder:['例如：小鹿','e.g. Jamie'],
  wishLabel:['一句祝福','Holiday message'],
  wishPlaceholder:['愿你有个暖暖的圣诞','Wishing you a warm Christmas'],
  giftPreview:['预览贺卡','Preview card'],
  giftDialogTitle:['圣诞贺卡','Christmas card'],
  giftUnfold:['拆开贺卡','Open the card'],
  giftClose:['去点亮圣诞树','Light up the tree'],
  giftDownload:['下载图片','Download image'],
  giftDownloaded:['贺卡图片已准备下载。','Your card image is ready to download.'],
  giftDownloadFailed:['没能生成贺卡图片，请再试一次。','Could not create the card image. Try again.'],
  copyLink:['复制分享链接','Copy share link'],
  manualLink:['可复制的祝福链接','Share link to copy'],
  linkCopied:['祝福链接已复制。','Share link copied.'],
  linkSelected:['已选中链接，可以手动复制。','The link is selected. Copy it manually.'],
  localShare:['本机版可以下载贺卡图片。分享链接需要在线版。','Download the card image from this local preview. Share links require a hosted version.'],
  wishTo:['给 {name}','To {name}'],
  wishToYou:['给你','For you'],
  wishDefault:['愿你有个暖暖的圣诞。','Wishing you a warm Christmas.'],
  wishCustom:['{wish}','{wish}'],
  diagnosticsTitle:['手势诊断与回放','Gesture diagnostics and replay'],
  gestureStart:['录手势','Record gestures'],
  gestureStop:['停止录制','Stop recording'],
  replayStart:['回放','Replay'],
  replayStop:['停止回放','Stop replay'],
  gestureExport:['导出数据','Export data'],
  gestureImport:['导入录制','Import recording'],
  gestureHint:['最多录 30 秒，只有手部关键点，没有视频。','Records up to 30 seconds of hand landmarks without video.'],
  gestureSaved:['录好 {count} 帧关键点，可以回放或导出。','Recorded {count} frames. Ready to replay or export.'],
  gestureEmpty:['没有录到数据。','No hand data was captured.'],
  gestureProgress:['正在录制 {seconds} / 30 秒','Recording {seconds} / 30 seconds'],
  gestureRecording:['正在录制手部关键点。','Recording hand landmarks.'],
  gestureImported:['已导入 {count} 帧。','Imported {count} frames.'],
  gestureTooLarge:['录制文件太大。','The recording file is too large.'],
  gestureInvalid:['这个文件不是有效的手势录制。','This file is not a valid gesture recording.'],
  replaying:['正在回放关键点，摄像头已停。','Replaying hand landmarks. The camera is off.'],
  replayFinished:['回放完成。','Replay complete.'],
  replayStopped:['回放已停止。','Replay stopped.'],
  replayPrefix:['回放 · ','Replay · '],
  oneHand:['只手','hand'],
  manyHands:['只手','hands'],
  listSeparator:['、',', '],
  diagnosticLine:['{prefix}{count} {hands} · {status}','{prefix}{count} {hands} · {status}'],
};

const storageKey='kiwi-christmas-language';
const parameters=new WeakMap();
let language='en';
const supported=value=>value==='zh'||value==='en';

export function currentLanguage(){
  return language;
}

export function t(key,values={}){
  return messages[key][language==='zh' ? 0 : 1].replace(/\{(\w+)\}/g,(_,name)=>values[name]??'');
}

function renderText(element){
  const params=parameters.get(element);
  element.textContent=t(element.dataset.i18n,typeof params==='function' ? params(t) : params);
}

export function setText(element,key,params){
  if(key){
    element.dataset.i18n=key;
    parameters.set(element,params);
    renderText(element);
  }else{
    delete element.dataset.i18n;
    parameters.delete(element);
    element.textContent='';
  }
}

export function setupLanguage(button){
  let saved;
  try{saved=localStorage.getItem(storageKey);}catch{}
  const url=new URL(location.href);
  const requested=url.searchParams.get('lang');
  const preferred=navigator.languages?.[0]||navigator.language||'en';
  language=supported(requested) ? requested : supported(saved) ? saved : (/^zh(?:-|$)/i.test(preferred) ? 'zh' : 'en');

  function apply(){
    document.documentElement.lang=language==='zh' ? 'zh-Hans' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(renderText);
    for(const attribute of ['aria-label','alt','placeholder','content']){
      document.querySelectorAll(`[data-i18n-${attribute}]`).forEach(element=>{
        element.setAttribute(attribute,t(element.getAttribute(`data-i18n-${attribute}`)));
      });
    }
  }

  button.addEventListener('click',()=>{
    language=language==='zh' ? 'en' : 'zh';
    try{localStorage.setItem(storageKey,language);}catch{}
    if(supported(requested)){
      url.searchParams.set('lang',language);
      try{history.replaceState(history.state,'',url.href);}catch{}
    }
    apply();
  });
  apply();
}
