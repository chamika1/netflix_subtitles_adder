const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('popup reflects connection, preview settings and timing controls', async () => {
  const html = fs.readFileSync(require.resolve('../extension/popup.html'), 'utf8');
  const elements = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => [id, {
    id, style: {}, dataset: {}, events: {}, setAttribute(k,v) { this[k] = v; },
    addEventListener(event, fn) { this.events[event] = fn; },
  }]));
  let response = { videoFound: true, subtitlesLoaded: true, active: true, filename: 'movie.srt', count: 22, delay: 0 };
  let saved, disconnected = false;
  const chrome = {
    runtime: { getManifest: () => ({ version: '2.1.2' }) },
    storage: { local: { async get() { return { subtitleSettings: { size: 36 } }; }, async set(value) { saved = value; } } },
    tabs: { async query() { return [{ id: 1 }]; }, async sendMessage(id, request) {
      if (disconnected) throw new Error('No connection');
      if (request.action === 'setDelay') response = { ...response, delay: request.delay };
      if (request.action === 'toggleSubtitles') response = { ...response, active: !response.active };
      return response;
    }, create() {} }
  };
  const context = { document: { getElementById: id => elements[id] }, chrome };
  await vm.runInNewContext(fs.readFileSync(require.resolve('../extension/popup.js'), 'utf8'), context);
  assert.equal(elements.version.textContent, 'v2.1.2');
  assert.equal(elements.status.textContent, 'movie.srt');
  assert.equal(elements['status-dot'].dataset.state, 'ready');
  assert.equal(elements.load.disabled, false);
  assert.equal(elements['preview-caption'].style.fontSize, '18px');
  elements.size.value = 44;
  elements.size.events.input();
  assert.equal(elements['preview-caption'].style.fontSize, '22px');
  await elements.size.events.change();
  assert.equal(saved.subtitleSettings.size, 44);
  await elements.later.events.click();
  assert.equal(elements.delay.textContent, '+0.50s');
  await elements.toggle.events.click();
  assert.equal(elements.toggle.textContent, 'Show');
  assert.equal(elements['status-dot'].dataset.state, 'ready');
  assert.match(elements.detail.textContent, /Hidden/);
  response = { ...response, videoFound: false, active: true };
  await elements.refresh.events.click();
  assert.equal(elements['status-dot'].dataset.state, 'waiting');
  assert.match(elements.detail.textContent, /Waiting for video/);
  response = { ...response, videoFound: true };
  await elements.refresh.events.click();
  assert.equal(elements['status-dot'].dataset.state, 'ready');
  disconnected = true;
  await elements.refresh.events.click();
  assert.equal(elements['status-dot'].dataset.state, 'offline');
  assert.equal(elements.load.disabled, true);
  assert.equal(elements.delay.textContent, '0.00s');
  disconnected = false;
  await elements.refresh.events.click();
  assert.equal(elements.load.disabled, false);
});

