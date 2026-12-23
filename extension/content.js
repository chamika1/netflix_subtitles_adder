// Local subtitle overlay; does not modify streaming player internals.
(() => {
  if (globalThis.__localSubtitleManager) return;
  globalThis.__localSubtitleManager = true;
  const defaults = { size: 28, bottom: 12, color: '#ffffff', background: 80 };
  const settings = { ...defaults };
  let video = null, filename = '', active = false, delay = 0;
  let index = SubtitleParser.createIndex([]);
  let path = location.pathname, loadGeneration = 0;
  let lastText = '';
  const events = ['timeupdate', 'seeking', 'seeked', 'play', 'pause', 'loadedmetadata', 'emptied', 'ended'];
  const overlay = document.createElement('div');
  overlay.id = 'custom-subtitle-container';
  overlay.hidden = true;
  const caption = document.createElement('div');
  caption.id = 'custom-subtitle';
  overlay.append(caption);
  const button = document.createElement('button');
  button.id = 'subtitle-upload-button';
  button.type = 'button';
  button.textContent = 'CC · Load subtitles';
  button.hidden = true;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.srt,.vtt';
  input.hidden = true;
  button.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const generation = ++loadGeneration;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('File exceeds 5 MB');
      const content = SubtitleParser.decode(await file.arrayBuffer());
      if (generation !== loadGeneration || path !== location.pathname) return;
      load(content, file.name);
      notify('Subtitles loaded');
    } catch (error) {
      if (generation === loadGeneration) notify(error.message || 'Invalid subtitle file');
    }
  });

  function notify(text) {
    button.textContent = text;
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => { button.textContent = 'CC · Load subtitles'; }, 2500);
  }

  function clear() {
    loadGeneration++;
    index = SubtitleParser.createIndex([]);
    filename = '';
    delay = 0;
    active = false;
    render();
  }

  function load(content, name) {
    if (typeof content !== 'string' || content.length > 5 * 1024 * 1024) throw new Error('Invalid or oversized file');
    const ext = String(name).split('.').pop().toLowerCase();
    if (!['srt', 'vtt'].includes(ext)) throw new Error('Choose an SRT or VTT file');
    const cues = SubtitleParser.parse(content, ext);
    if (!cues.length) throw new Error('No valid subtitle cues');
    loadGeneration++;
    index = SubtitleParser.createIndex(cues);
    filename = String(name).slice(0, 256);
    delay = 0;
    active = true;
    render();
  }

  function findVideo() {
    const full = document.fullscreenElement;
    let best = null, bestScore = 0;
    for (const element of document.querySelectorAll('video')) {
      if (full && !full.contains(element)) continue;
      const r = element.getBoundingClientRect();
      if (r.width < 100 || r.height < 60 || getComputedStyle(element).visibility === 'hidden') continue;
      const w = Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left));
      const h = Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top));
      const score = w * h * (element.paused ? 1 : 2);
      if (score > bestScore) { best = element; bestScore = score; }
    }
    return best;
  }

  function attach() {
    // Avoid showing a previous episode's subtitles after SPA navigation.
    if (path !== location.pathname) {
      path = location.pathname;
      clear();
    }
    const next = findVideo();
    if (next !== video) {
      if (video) for (const event of events) video.removeEventListener(event, render);
      video = next;
      if (video) for (const event of events) video.addEventListener(event, render);
    }
    render();
  }

  function mount() {
    const full = document.fullscreenElement;
    // Native video fullscreen cannot render sibling DOM overlays.
    const parent = full && full.tagName !== 'VIDEO' ? full : document.body;
    if (!parent) return;
    for (const node of [overlay, button, input]) if (node.parentNode !== parent) parent.append(node);
  }

  function render() {
    mount();
    const full = document.fullscreenElement;
    const visible = video && video.isConnected && (!full || full.tagName !== 'VIDEO');
    button.hidden = !visible;
    if (!visible) { overlay.hidden = true; return; }
    const r = video.getBoundingClientRect();
    const left = Math.max(0, r.left), right = Math.min(innerWidth, r.right);
    const top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom);
    if (right <= left || bottom <= top) { overlay.hidden = true; button.hidden = true; return; }
    button.style.left = Math.max(left + 8, right - button.offsetWidth - 12) + 'px';
    button.style.top = (top + 12) + 'px';
    overlay.style.left = (left + (right - left) / 2) + 'px';
    overlay.style.bottom = (innerHeight - bottom + (bottom - top) * settings.bottom / 100) + 'px';
    overlay.style.width = (right - left) * 0.9 + 'px';
    caption.style.fontSize = Math.min(settings.size, (right - left) / 12) + 'px';
    caption.style.color = settings.color;
    caption.style.backgroundColor = 'rgba(0,0,0,' + settings.background / 100 + ')';
    const text = active && !video.ended && Number.isFinite(video.currentTime)
      ? SubtitleParser.activeAt(index, video.currentTime - delay).map(cue => cue.text).join('\n')
      : '';
    if (text !== lastText) { caption.textContent = text; lastText = text; }
    overlay.hidden = !text;
  }

  function applySettings(values) {
    for (const [key, min, max] of [['size', 16, 60], ['bottom', 2, 45], ['background', 0, 100]]) {
      if (typeof values[key] === 'number' && Number.isFinite(values[key])) settings[key] = Math.max(min, Math.min(max, values[key]));
    }
    if (typeof values.color === 'string' && /^#[0-9a-f]{6}$/i.test(values.color)) settings.color = values.color;
    render();
  }

  function status() {
    return { active, subtitlesLoaded: index.cues.length > 0, count: index.cues.length, filename,
      delay, videoFound: !!video, nativeFullscreen: document.fullscreenElement?.tagName === 'VIDEO', settings: { ...settings } };
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    try {
      switch (request.action) {
        case 'getStatus': break;
        case 'loadSubtitles': load(request.content, request.filename); break;
        case 'toggleSubtitles': active = !active && index.cues.length > 0; render(); break;
        case 'clearSubtitles': clear(); break;
        case 'setDelay':
          if (Number.isFinite(request.delay)) delay = Math.round(Math.max(-600, Math.min(600, request.delay)) * 100) / 100;
          render(); break;
        case 'setSettings': applySettings(request.settings || {}); break;
        default: return;
      }
      sendResponse(status());
    } catch (error) { sendResponse({ ...status(), error: error.message }); }
  });

  chrome.storage.local.get('subtitleSettings', result => {
    if (!chrome.runtime.lastError) applySettings(result.subtitleSettings || {});
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.subtitleSettings) applySettings(changes.subtitleSettings.newValue || defaults);
  });
  document.addEventListener('fullscreenchange', attach);
  window.addEventListener('resize', render);
  window.addEventListener('scroll', render, { passive: true });
  // Periodic re-selection also handles players replaced without a navigation event.
  attach();
  setInterval(attach, 500);
  setInterval(render, 100);
})();
