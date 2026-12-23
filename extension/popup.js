const $ = id => document.getElementById(id);
const defaults = { size: 28, bottom: 12, color: '#ffffff', background: 80 };
let settings = { ...defaults }, tabId, state = {}, busy = false;
const controls = ['load', 'toggle', 'clear', 'earlier', 'later', 'reset-delay'];
function error(message = '') { $('error').textContent = message; }
function paint(s) {
  state = s;
  $('status').textContent = s.subtitlesLoaded ? s.filename : s.videoFound ? 'Player detected' : 'Waiting for video';
  $('detail').textContent = s.nativeFullscreen ? 'Native video fullscreen cannot display overlays.' :
    s.subtitlesLoaded ? s.count + ' cues · ' + (s.active ? 'Visible' : 'Hidden') : 'Start playback and choose a subtitle file.';
  $('delay').textContent = (s.delay > 0 ? '+' : '') + (s.delay || 0).toFixed(2) + 's';
  $('toggle').textContent = s.active ? 'Hide' : 'Show';
  for (const id of controls) $(id).disabled = busy || (id !== 'load' && !s.subtitlesLoaded);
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
  error();
  try { await send(action, extra); }
  catch (e) { error(e.message); }
  finally { busy = false; if (state.videoFound !== undefined) paint(state); }
}
function styleUI() {
  for (const key of ['size', 'bottom', 'background', 'color']) $(key).value = settings[key];
  $('size-value').textContent = settings.size + 'px';
  $('bottom-value').textContent = settings.bottom + '%';
  $('background-value').textContent = settings.background + '%';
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
  try {
    const result = await chrome.storage.local.get('subtitleSettings');
    settings = { ...defaults, ...result.subtitleSettings };
    styleUI();
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    tabId = tab?.id;
    await send('getStatus');
  } catch {
    $('status').textContent = 'No connected streaming page';
    $('detail').textContent = 'Open Netflix or Prime Video. If already open, refresh the tab after installing.';
  }
})();
