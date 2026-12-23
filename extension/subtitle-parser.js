// Shared, dependency-free SRT / WebVTT parser.
class SubtitleParser {
  static timestamp(value) {
    const match = /^(?:(\d+):)?(\d{2}):(\d{2})[,.](\d{3})$/.exec(value);
    if (!match || +match[2] > 59 || +match[3] > 59) return NaN;
    return this.timeToSeconds(+(match[1] || 0), +match[2], +match[3], +match[4]);
  }

  static parse(text, format) {
    const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    const cues = [];
    for (const block of clean.split(/\n[ \t]*\n+/)) {
      const lines = block.split('\n');
      if (format === 'vtt' && /^(WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0])) continue;
      const index = lines[0].includes('-->') ? 0 : 1;
      const match = /^\s*(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/.exec(lines[index] || '');
      if (!match) continue;
      const start = this.timestamp(match[1]);
      const end = this.timestamp(match[2]);
      const payload = lines.slice(index + 1).join('\n')
        .replace(/<br\s*\/?\s*>/gi, '\n')
        .replace(/<[^>]*>/g, '').trim()
        .replace(/&(amp|lt|gt|nbsp|quot|apos);/g, (_, name) =>
          ({ amp: '&', lt: '<', gt: '>', nbsp: '\u00a0', quot: '"', apos: "'" })[name]);
      if (Number.isFinite(start) && Number.isFinite(end) && end > start && payload) {
        cues.push({ start, end, text: payload });
      }
    }
    return cues.sort((a, b) => a.start - b.start);
  }

  static parseSRT(text) { return this.parse(text, 'srt'); }
  static parseVTT(text) { return this.parse(text, 'vtt'); }
  static timeToSeconds(h, m, s, ms) { return h * 3600 + m * 60 + s + ms / 1000; }
  static secondsToTime(seconds, format = 'srt') {
    const total = Math.max(0, Math.round(seconds * 1000));
    const pad = (n, size = 2) => String(n).padStart(size, '0');
    return [pad(Math.floor(total / 3600000)), pad(Math.floor(total / 60000) % 60),
      pad(Math.floor(total / 1000) % 60)].join(':') +
      (format === 'vtt' ? '.' : ',') + pad(total % 1000, 3);
  }

  // Prefix maximum end times allow fast lookup, including overlapping cues.
  static createIndex(cues) {
    let max = -Infinity;
    const ends = cues.map(cue => (max = Math.max(max, cue.end)));
    return { cues, ends };
  }

  static activeAt({ cues, ends }, time) {
    let low = 0, high = cues.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (cues[mid].start <= time) low = mid + 1;
      else high = mid;
    }
    const active = [];
    for (let i = low - 1; i >= 0 && ends[i] > time; i--) {
      if (cues[i].end > time) active.push(cues[i]);
    }
    return active.reverse();
  }

  static findSubtitleAtTime(cues, time) {
    return cues.find(cue => cue.start <= time && time < cue.end) || null;
  }

  static validate(text) {
    if (!text || !text.trim()) return { valid: false, format: null, error: 'Empty file' };
    const format = /^\uFEFF?WEBVTT(?:\s|$)/.test(text.trim()) ? 'vtt' : 'srt';
    return this.parse(text, format).length
      ? { valid: true, format, error: null }
      : { valid: false, format: null, error: 'No valid subtitle cues' };
  }

  static decode(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
}
if (typeof module !== 'undefined' && module.exports) module.exports = SubtitleParser;
