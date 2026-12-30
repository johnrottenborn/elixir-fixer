// Progress lives in this browser first, and is copied to the player's own private record when they are signed in.
// Every save reads the stored record, keeps the best of both, then writes, so two devices never undo each other.
class Cloud {
  constructor({ read, apply, status }) { Object.assign(this, { read, apply, status }); this.state = 'wait'; this.doc = null; this.busy = false; this.again = false; this.timer = 0; }
  set(s) { this.state = s; this.status(); }
  async start() {
    const c = window.claude; if (!c?.use) return this.set('off');
    const [user, db] = await Promise.all([c.use('user'), c.use('db')]).catch(() => []); const id = user && db ? await user.id() : null;
    if (!id) return this.set('off'); this.doc = db.doc('data/users/' + id + '/progress'); this.sync();
  }
  later() { if (this.doc) { clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), 800); } }
  async sync() {
    if (this.busy) { this.again = true; return; } this.busy = true;
    try {
      const snap = await this.doc.get(); if (!snap.exists && snap.metadata?.fromCache) throw new Error('not checked yet');
      const kept = snap.exists ? snap.data() : {}, all = Cloud.merge(this.read(), kept); this.apply(all);
      if (JSON.stringify(all) !== JSON.stringify(Cloud.clean(kept))) await this.doc.set(all);
      this.tries = 0; this.set('on');
    } catch (e) { this.tries = (this.tries || 0) + 1; this.set('off'); if (this.tries < 4) this.timer = setTimeout(() => this.sync(), 4000 * this.tries); }
    this.busy = false; if (this.again) { this.again = false; this.later(); }
  }
  static clean(d) {
    const int = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.floor(+v) || lo)), hi = {};
    for (let l = 1; l <= 20; l++) if (+d?.hi?.[l] > 0) hi[l] = Math.floor(+d.hi[l]);
    return { best: int(d?.best, 1, 20), hi, nick: String(d?.nick ?? '').slice(0, 12), nickAt: +d?.nickAt || 0 };
  }
  static merge(a, b) {
    a = Cloud.clean(a); b = Cloud.clean(b); const hi = {}; for (let l = 1; l <= 20; l++) { const m = Math.max(a.hi[l] || 0, b.hi[l] || 0); if (m) hi[l] = m; }
    const n = a.nick && a.nickAt >= b.nickAt ? a : b.nick ? b : a; return { best: Math.max(a.best, b.best), hi, nick: n.nick, nickAt: n.nickAt };
  }
}
