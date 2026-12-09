const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;
const LIMIT = 90;
const FORMATS = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

function ready(source) {
  return Boolean(source?.videoWidth || source?.naturalWidth || source?.width);
}

function cover(ctx, source, x, y, width, height) {
  if (!ready(source)) return;
  const sw = source.videoWidth || source.naturalWidth;
  const sh = source.videoHeight || source.naturalHeight;
  const scale = Math.max(width / sw, height / sh);
  ctx.drawImage(source, (sw - width / scale) / 2, (sh - height / scale) / 2,
    width / scale, height / scale, x, y, width, height);
}

function stagePosition(element, stageBounds) {
  const bounds = element.getBoundingClientRect();
  const scaleX = WIDTH / stageBounds.width;
  const scaleY = HEIGHT / stageBounds.height;
  return [
    (bounds.left - stageBounds.left) * scaleX, (bounds.top - stageBounds.top) * scaleY,
    bounds.width * scaleX, bounds.height * scaleY,
  ];
}

export function createVideoRecorder(stage,recordingAudio,{setText,t}) {
  const select = selector => document.querySelector(selector);
  const button = select('#video-record');
  const label = select('#video-record-label');
  const status = select('#video-status');
  const timer = select('#video-timer');
  const download = select('#video-download');
  const posterDeck = select('.poster-deck');
  const forest = select('.forest');
  const posterDark = select('.poster-dark');
  const poster = select('.poster');
  const effects = select('#effects');
  const feed = select('#camera-feed');
  const video = select('#video');
  const output = document.createElement('canvas');
  output.width = WIDTH;
  output.height = HEIGHT;
  const ctx = output.getContext('2d', {alpha:false});
  const picture = document.createElement('canvas');
  picture.width = Math.round(WIDTH * .66);
  picture.height = Math.round(HEIGHT * 1.08);
  const view = picture.getContext('2d');
  let session = null;
  let downloadUrl = '';

  function paintForest(bounds,live) {
    if (!live) {
      if (!ready(forest)) return;
      ctx.save();
      ctx.filter = forest.style.filter || 'none';
      ctx.drawImage(forest,...stagePosition(forest,bounds));
      ctx.restore();
      return;
    }
    const surface=ctx.createLinearGradient(0,0,0,HEIGHT);
    surface.addColorStop(0,'#080f17');
    surface.addColorStop(.56,'#101d2a');
    surface.addColorStop(.73,'#303e54');
    surface.addColorStop(.88,'#5c6f88');
    surface.addColorStop(1,'#73849b');
    ctx.fillStyle=surface;
    ctx.fillRect(0,0,WIDTH,HEIGHT);
    if (!ready(forest)) return;

    const pw=picture.width,ph=picture.height;
    const [x,y,w,h]=stagePosition(forest,bounds);
    const top=y*ph/HEIGHT, imageHeight=h*ph/HEIGHT;
    const fade=view.createLinearGradient(0,top,0,top+imageHeight);
    fade.addColorStop(.58,'#000');
    fade.addColorStop(.68,'#0009');
    fade.addColorStop(.77,'transparent');
    view.globalCompositeOperation='source-over';
    view.clearRect(0,0,pw,ph);
    view.save();
    view.filter=forest.style.filter || 'none';
    view.drawImage(forest,x*pw/WIDTH,top,w*pw/WIDTH,imageHeight);
    view.restore();
    view.globalCompositeOperation='destination-in';
    view.fillStyle=fade;
    view.fillRect(0,0,pw,ph);
    ctx.drawImage(picture,0,0,WIDTH,HEIGHT);
  }

  function paintFallback(bounds) {
    const pw = picture.width, ph = picture.height;
    view.globalCompositeOperation = 'source-over';
    view.clearRect(0, 0, pw, ph);
    if (ready(posterDark)) view.drawImage(posterDark, 0, 0, pw, ph);
    if (ready(poster)) {
      view.save();
      view.globalAlpha = Number(getComputedStyle(poster).opacity);
      view.filter = 'brightness(.76) saturate(.78)';
      view.drawImage(poster, 0, 0, pw, ph);
      view.restore();
    }
    if (effects.width && effects.height) view.drawImage(effects, 0, 0, pw, ph);
    const fade = view.createLinearGradient(0, 0, pw, 0);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(.17, '#000');
    fade.addColorStop(.83, '#000');
    fade.addColorStop(1, 'transparent');
    view.globalCompositeOperation = 'destination-in';
    view.fillStyle = fade;
    view.fillRect(0, 0, pw, ph);
    ctx.drawImage(picture, ...stagePosition(posterDeck, bounds));
  }

  function paintCamera(bounds) {
    if (feed.hidden || video.readyState < 2) return;
    const [x, y, w, h] = stagePosition(feed, bounds);
    const radius = Math.min(10, w * .08);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.clip();
    ctx.save();
    ctx.translate(2 * x + w, 0);
    ctx.scale(-1, 1);
    cover(ctx, video, x, y, w, h);
    ctx.restore();
    const shade = ctx.createLinearGradient(0, y, 0, y + h * .24);
    shade.addColorStop(0, '#101620db');
    shade.addColorStop(1, 'transparent');
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, w, h * .24);
    ctx.fillStyle = '#ffe0ae';
    ctx.font = `${Math.max(10, w * .053)}px system-ui, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(t('cameraCaption'), x + w * .05, y + w * .035);
    ctx.restore();
    ctx.strokeStyle = '#bd9e6e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function paint(webgl) {
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    ctx.fillStyle = '#080f17';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    paintForest(bounds,Boolean(webgl));
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#182b5894');
    sky.addColorStop(.46, '#1526515e');
    sky.addColorStop(.71, '#47366e66');
    sky.addColorStop(.84, '#2a3b6b15');
    sky.addColorStop(1, 'transparent');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalCompositeOperation = 'source-over';
    if (webgl) ctx.drawImage(webgl, 0, 0, WIDTH, HEIGHT);
    else paintFallback(bounds);
    const shade = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 390, WIDTH / 2, HEIGHT / 2, 735);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, '#070d2460');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    paintCamera(bounds);
  }

  function finish(take) {
    take.audio?.release();
    take.stream.getVideoTracks().forEach(track => track.stop());
    session = null;
    timer.hidden = true;
    button.disabled = false;
    button.setAttribute('aria-pressed', 'false');
    setText(label,'videoStart');
    if (take.failed || !take.chunks.length) {
      setText(status,'videoEmpty');
      return;
    }
    const mime = take.chunks[0].type || take.recorder.mimeType;
    const extension = mime.includes('mp4') ? 'mp4' : 'webm';
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = URL.createObjectURL(new Blob(take.chunks, {type:mime}));
    download.href = downloadUrl;
    download.download = `Golden-Christmas.${extension}`;
    download.hidden = false;
    setText(status,'videoReady');
    download.click();
  }

  function stop() {
    if (!session || session.recorder.state === 'inactive') return;
    button.disabled = true;
    setText(status,'videoSaving');
    session.recorder.stop();
  }

  function startEncoder(stream) {
    const formats=FORMATS.filter(type=>MediaRecorder.isTypeSupported?.(type));
    for(const mimeType of [...formats,undefined]){
      try{
        const recorder=new MediaRecorder(stream,{videoBitsPerSecond:6_000_000,...(mimeType&&{mimeType})});
        recorder.start(1000);
        return recorder;
      }catch(error){
        if(!mimeType)throw error;
      }
    }
  }

  function start() {
    let stream,audio;
    try {
      stream = output.captureStream(FPS);
      audio = recordingAudio?.();
      if(audio)stream.addTrack(audio.track);
      const recorder = startEncoder(stream);
      const take = {recorder, stream, audio, chunks:[], last:-Infinity, started:performance.now()};
      recorder.addEventListener('dataavailable', event => {
        if (event.data.size) take.chunks.push(event.data);
      });
      recorder.addEventListener('stop', () => finish(take), {once:true});
      recorder.addEventListener('error', () => {
        take.failed = true;
        stop();
      });
      session = take;
      download.hidden = true;
      button.setAttribute('aria-pressed', 'true');
      setText(label,'videoStop');
      timer.textContent = '0:00';
      timer.hidden = false;
      setText(status,audio?'videoRecordingAudio':'videoRecordingSilent');
    } catch {
      audio?.release();
      stream?.getVideoTracks().forEach(track => track.stop());
      setText(status,'videoError');
    }
  }

  if (typeof output.captureStream !== 'function' || !globalThis.MediaRecorder || !ctx?.roundRect || !view) {
    button.disabled = true;
    setText(status,'videoUnsupported');
  }
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => session ? stop() : start());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });

  return {
    capture(now, webgl) {
      const take = session;
      if (!take || take.recorder.state !== 'recording' || now - take.last < 1000 / FPS - 1) return;
      try {
        paint(webgl);
        take.last = now;
      } catch {
        take.failed = true;
        stop();
        return;
      }
      const seconds = Math.max(0, Math.floor((now - take.started) / 1000));
      const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
      if (timer.textContent !== time) timer.textContent = time;
      if (seconds >= LIMIT) stop();
    },
  };
}
