(() => {
  const key = (new URLSearchParams(location.search).has('dungeonTest')
    || document.documentElement.dataset.dungeonTest === '1' ? 'dungeon-android-online-test:' : '') + 'dungeon-client-diagnostics-v1';
  const limit = 250;
  const clean = value => String(value ?? '')
    .replace(/https?:\/\/[^\s"'<>]+/gi, '[URL]')
    .replace(/\b(?:bearer\s+)?[A-Za-z0-9_-]{32,}\b/g, '[redacted]')
    .replace(/\b(password|token|secret|authorization|cookie|api[_-]?key|email)\s*[:=]\s*[^\s,;]+/gi, '$1=[redacted]')
    .replace(/[\r\n\t]+/g, ' ').slice(0, 500);
  let memoryRows = [];
  const read = () => {
    try {
      const rows = JSON.parse(localStorage.getItem(key) || '[]');
      memoryRows = Array.isArray(rows) ? rows.slice(-limit).map(row => ({
        at: String(row?.at || '').slice(0, 40), stage: clean(row?.stage).slice(0, 80),
        outcome: clean(row?.outcome || 'info').slice(0, 20),
        durationMs: Number.isFinite(row?.durationMs) ? Math.max(0, Math.min(600000, Math.round(row.durationMs))) : null,
        detail: clean(row?.detail || ''),
      })) : [];
      return memoryRows;
    } catch { return memoryRows.slice(-limit); }
  };
  const persist = rows => { memoryRows = rows.slice(-limit); try { localStorage.setItem(key, JSON.stringify(memoryRows)); } catch {} };
  const record = (stage, outcome = 'info', detail = '', durationMs = null) => {
    const rows = read();
    rows.push({ at: new Date().toISOString(), stage: clean(stage).slice(0, 80), outcome: clean(outcome).slice(0, 20),
      durationMs: Number.isFinite(durationMs) ? Math.max(0, Math.min(600000, Math.round(durationMs))) : null,
      detail: clean(detail) });
    persist(rows);
    return rows[rows.length - 1];
  };
  const begin = (stage, detail = '') => {
    const token = { stage: clean(stage).slice(0, 80), startedAt: performance.now() };
    record(token.stage, 'start', detail);
    return token;
  };
  const end = (token, outcome = 'success', detail = '') => {
    if (token && !token.ended) {
      token.ended = true;
      record(token.stage, outcome, detail, performance.now() - token.startedAt);
    }
  };
  const entryStage = begin('entry-point', 'Emergency recorder initialized');
  window.dungeonEmergency = { record, begin, end, read, clean, entryStage,
    clear() { memoryRows = []; try { localStorage.removeItem(key); } catch {} } };
  window.addEventListener('error', event => record('emergency-error', 'failure', event.message || 'Script or resource error'));
  window.addEventListener('unhandledrejection', event => record('emergency-rejection', 'failure', event.reason?.message || 'Unhandled promise rejection'));
  document.addEventListener('DOMContentLoaded', () => end(entryStage, 'success', 'Document parsed'));
})();
