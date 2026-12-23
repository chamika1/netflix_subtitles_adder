const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../extension/subtitle-parser');

test('Sinhala SRT with BOM, CRLF and formatting', () => {
  assert.deepEqual(P.parseSRT('\uFEFF1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>ආයුබෝවන්</i><br>ලෝකය\r\n'), [
    { start: 1, end: 2.5, text: 'ආයුබෝවන්\nලෝකය' }
  ]);
});
test('VTT short timestamps, identifiers, comments and cue settings', () => {
  assert.deepEqual(P.parseVTT('WEBVTT\n\nNOTE ignore\n00:00.000 --> 00:01.000\nno\n\ncue-a\n00:01.250 --> 00:03.500 align:center\nHello &amp; world'), [
    { start: 1.25, end: 3.5, text: 'Hello & world' }
  ]);
});
test('sorts cues and retains overlaps at boundaries', () => {
  const cues = P.parseSRT('2\n00:00:02,000 --> 00:00:03,000\nB\n\n1\n00:00:01,000 --> 00:00:04,000\nA');
  const index = P.createIndex(cues);
  assert.deepEqual(P.activeAt(index, 2).map(c => c.text), ['A', 'B']);
  assert.deepEqual(P.activeAt(index, 3).map(c => c.text), ['A']);
  assert.deepEqual(P.activeAt(index, 4), []);
  assert.deepEqual(P.activeAt(index, 0), []);
});
test('rejects malformed, empty and reverse cues', () => {
  assert.equal(P.validate('WEBVTT').valid, false);
  assert.equal(P.validate('').valid, false);
  assert.equal(P.parseSRT('1\n00:99:00,000 --> 00:00:01,000\nX').length, 0);
  assert.equal(P.parseSRT('1\n00:00:05,000 --> 00:00:01,000\nX').length, 0);
});
test('accepts indexless SRT and normalizes CR', () => {
  assert.equal(P.parseSRT('00:00:01,000 --> 00:00:02,000\rText')[0].text, 'Text');
});
test('decodes Unicode and UTF-16 BOM', () => {
  assert.equal(P.decode(Buffer.from('සිංහල')), 'සිංහල');
  assert.equal(P.decode(Buffer.concat([Buffer.from([255,254]), Buffer.from('සිංහල','utf16le')])), 'සිංහල');
  assert.throws(() => P.decode(Uint8Array.of(255)));
});
test('rounds timestamp accurately', () => {
  assert.equal(P.secondsToTime(59.9999), '00:01:00,000');
  assert.equal(P.secondsToTime(1.234, 'vtt'), '00:00:01.234');
});
test('subtitle markup is parsed as plain text', () => {
  assert.equal(P.parseSRT('1\n00:00:01,000 --> 00:00:02,000\n&lt;img src=x&gt;')[0].text, '<img src=x>');
});
