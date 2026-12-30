// Online play. Everything travels as "presence": each page publishes its own full state and the latest always wins,
// so a dropped message can never put the two players out of step.
class Net {
  constructor(ui) { this.ui = ui; this.room = null; this.match = null; this.seeking = false; this.dead = false; }
  async start() {
    const room = await (window.claude?.use?.('room') ?? null);
    if (!room) { this.dead = true; this.ui.lobby(); return; }
    this.room = room; const gone = () => { this.dead = true; this.ui.lobby(); };
    room.onPeers(() => { this.pair(); this.ui.lobby(); }, gone);
    room.onConnection(() => this.ui.lobby(), gone);
    setInterval(() => { this.pair(); if (this.said && Date.now() - this.saidAt > 1500) this.say(this.said); }, 400); // repeat, in case one was lost
  }
  get ready() { return !!this.room && !this.dead && this.room.connected(); }
  me() { return this.room.peers().find(p => p.sameTab)?.peer; }
  others() { return this.room ? this.room.peers().filter(p => !p.sameTab && p.kind === 'viewer') : []; }
  say(o) { this.said = o; this.saidAt = Date.now(); this.room?.presence({ lobby: o }).catch(() => {}); }
  seek(word) { this.word = word; this.seeking = true; this.want = null; this.wantAt = 0; this.bad = {}; this.say({ st: 'seek', word, want: null }); this.pair(); }
  stop() { if (this.seeking) this.say(null); this.seeking = false; }
  pair() {
    if (!this.seeking || !this.ready) return; const me = this.me(); if (!me) return;
    const L = p => p.presence.lobby || {}, now = Date.now();
    // Already claimed by someone who saw us choose each other
    const claim = this.others().find(p => L(p).st === 'play' && L(p).opp === me && !(now - this.bad[p.peer] < 15000));
    if (claim) return this.begin(claim.peer);
    const open = this.others().filter(p => L(p).st === 'seek' && L(p).word === this.word && !(now - this.bad[p.peer] < 5000));
    const cur = open.find(p => p.peer === this.want);
    if (cur && L(cur).want === me) return this.begin(cur.peer);
    if (cur && now - this.wantAt < 1600) return;
    const suitor = open.filter(p => L(p).want === me).map(p => p.peer).sort()[0];
    const all = [me, ...open.map(p => p.peer)].sort(), i = all.indexOf(me);
    const pick = suitor || all[i ^ 1] || null;
    if (pick !== this.want) { this.want = pick; this.say({ st: 'seek', word: this.word, want: pick }); }
    this.wantAt = now;
  }
  async begin(opp) {
    this.seeking = false; const me = this.me(); this.say({ st: 'play', opp });
    const name = 'g-' + [me, opp].sort().map(s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)).join('-');
    try {
      const ch = await this.room.join(name);
      this.match = { ch, opp, name, round: 0, born: Date.now(), seen: Date.now(), beat: null, met: false, out: {} };
      this.ui.matched();
    } catch (e) { this.bad[opp] = Date.now(); this.ui.failed(); }
  }
  send(o) { const m = this.match; if (!m) return; Object.assign(m.out, o); m.ch.presence({ s: { ...m.out, h: Math.floor(Date.now() / 1500) } }).catch(() => {}); }
  rival() {                                 // the rival's latest state, checked field by field
    const m = this.match; if (!m) return null; const s = m.ch.peers().find(p => p.peer === m.opp)?.presence.s;
    if (!s || typeof s !== 'object') return null;
    m.met = true; if (s.h !== m.beat) { m.beat = s.h; m.seen = Date.now(); }
    return { nick: String(s.nick ?? 'Rival').slice(0, 12), rdy: s.rdy | 0, round: s.round | 0, st: ['won', 'lost', 'end', 'play'].includes(s.st) ? s.st : 'play', tm: +s.tm || 0, left: s.left | 0, bye: !!s.bye,
      b: /^[a-o012.]{128}$/.test(s.b) ? s.b : null, nx: /^[012]{2}$/.test(s.nx) ? s.nx : '', atk: Array.isArray(s.atk) ? s.atk.slice(0, 60).map(String).filter(a => /^[012]{2,4}$/.test(a)) : [] };
  }
  get silent() { return this.match ? Date.now() - this.match.seen : 0; }
  leave() { const m = this.match; if (!m) return; this.send({ bye: 1 }); this.match = null; this.say(null); setTimeout(() => m.ch.leave().catch(() => {}), 400); }
}
