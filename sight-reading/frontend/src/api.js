// Calls go through a same-origin proxy: Vite (dev) or nginx (Docker) forwards /api to Spring Boot.
const json = { 'Content-Type': 'application/json' };

// Fire-and-forget: the quiz keeps working if the backend is offline.
export const logAttempt = (body) =>
  fetch('/api/attempts', { method: 'POST', headers: json, body: JSON.stringify(body) }).catch(() => {});

const get = (path) =>
  fetch('/api' + path).then((r) => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  });

export const fetchStats = () =>
  Promise.all([get('/stats/summary'), get('/stats/notes'), get('/stats/confusions'), get('/stats/daily')]);

export const resetStats = () => fetch('/api/attempts', { method: 'DELETE' });
