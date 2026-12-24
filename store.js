// Память на этом устройстве
export const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem('sapar.' + k)); return v ?? d; } catch { return d; } };
export const set = (k, v) => { try { localStorage.setItem('sapar.' + k, JSON.stringify(v)); globalThis.dispatchEvent?.(new CustomEvent('kept', { detail: k })); return true; } catch { return false; } };
export function seen(id, how) { const h = get('history', []).filter(x => x.id !== id); h.unshift({ id, how, t: Date.now() }); set('history', h.slice(0, 40)); }
