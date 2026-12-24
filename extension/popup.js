const $ = id => document.getElementById(id);
const defaults = { size: 28, bottom: 12, color: '#ffffff', background: 80 };
let settings = { ...defaults }, tabId, state = {}, busy = false;
const controls = ['load', 'toggle', 'clear', 'earlier', 'later', 'reset-delay'];
function error(message = '') {
  $('error').textContent = message;
  $('error').hidden = !message;
}
function renderControls() {
  for (const id of controls) $(id).disabled = busy || state.videoFound === undefined || (id !== 'load' && !state.subtitlesLoaded);
  $('refresh').disabled = busy;
}
function paint(s) {
  state = s;
  $('status-dot').dataset.state = s.videoFound ? 'ready' : 'waiting';
  $('status').textContent = s.subtitlesLoaded ? s.filename : s.videoFound ? 'Player connected' : 'Waiting for video';
  $('detail').textContent = s.nativeFullscreen ? 'Exit native fullscreen to see custom subtitles.' :
    s.subtitlesLoaded ? s.count + ' cues · ' + (s.videoFound ? (s.active ? 'Visible' : 'Hidden') : 'Waiting for video') : 'Choose a subtitle file to get started.';
  $('delay').textContent = (s.delay > 0 ? '+' : '') + (s.delay || 0).toFixed(2) + 's';
  $('toggle').textContent = s.active ? 'Hide' : 'Show';
  $('toggle').setAttribute('aria-pressed', String(!!s.active));
  renderControls();
}
function disconnected() {
  state = {};
  $('status-dot').dataset.state = 'offline';
  $('status').textContent = 'No connected player';
  $('detail').textContent = 'Open Netflix or Prime Video, or refresh your streaming tab.';
  $('delay').textContent = '0.00s';
  $('toggle').textContent = 'Show';
  $('toggle').setAttribute('aria-pressed', 'false');
  renderControls();
}
async function send(action, extra = {}) {
  if (tabId === undefined) throw new Error('Open a supported streaming page first.');
  const response = await chrome.tabs.sendMessage(tabId, { action, ...extra });
  if (!response) throw new Error('Refresh the streaming page and try again.');
  paint(response);
  if (response.error) throw new Error(response.error);
  return response;
}
async function run(action, extra) {
  if (busy) return;
  busy = true;
  renderControls();
  error();
  try { await send(action, extra); }
  catch (e) { error(e.message); }
  finally { busy = false; renderControls(); }
}
async function connect() {
  if (busy) return;
  busy = true;
  renderControls();
  error();
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    tabId = tab?.id;
    await send('getStatus');
  } catch { disconnected(); }
  finally { busy = false; renderControls(); }
}
function styleUI() {
  for (const key of ['size', 'bottom', 'background', 'color']) $(key).value = settings[key];
  $('size-value').textContent = settings.size + 'px';
  $('bottom-value').textContent = settings.bottom + '%';
  $('background-value').textContent = settings.background + '%';
  const preview = $('preview-caption');
  preview.style.fontSize = (settings.size * 0.5) + 'px';
  preview.style.bottom = settings.bottom + '%';
  preview.style.color = settings.color;
  preview.style.backgroundColor = 'rgba(0,0,0,' + settings.background / 100 + ')';
}
async function saveStyle() {
  styleUI();
  try { await chrome.storage.local.set({ subtitleSettings: { ...settings } }); }
  catch (e) { error(e.message); }
}
for (const key of ['size', 'bottom', 'background', 'color']) {
  $(key).addEventListener('input', () => {
    settings[key] = key === 'color' ? $(key).value : Number($(key).value);
    styleUI();
  });
  $(key).addEventListener('change', saveStyle);
}
$('reset-style').addEventListener('click', () => { settings = { ...defaults }; saveStyle(); });
$('refresh').addEventListener('click', connect);
$('load').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const file = $('file').files[0];
  if (!file) return;
  $('file').value = '';
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('File exceeds 5 MB.');
    await run('loadSubtitles', { content: SubtitleParser.decode(await file.arrayBuffer()), filename: file.name });
  } catch (e) { error(e.message); }
});
$('toggle').addEventListener('click', () => run('toggleSubtitles'));
$('clear').addEventListener('click', () => run('clearSubtitles'));
$('earlier').addEventListener('click', () => run('setDelay', { delay: (state.delay || 0) - 0.5 }));
$('later').addEventListener('click', () => run('setDelay', { delay: (state.delay || 0) + 0.5 }));
$('reset-delay').addEventListener('click', () => run('setDelay', { delay: 0 }));
$('netflix').addEventListener('click', () => chrome.tabs.create({ url: 'https://www.netflix.com/' }));
$('prime').addEventListener('click', () => chrome.tabs.create({ url: 'https://www.primevideo.com/' }));
(async () => {
  $('version').textContent = 'v' + chrome.runtime.getManifest().version;
  try {
    const result = await chrome.storage.local.get('subtitleSettings');
    settings = { ...defaults, ...result.subtitleSettings };
  } catch (e) { error(e.message); }
  styleUI();
  await connect();
})();

