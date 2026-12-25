/* Coach Live : lit l'espace SCP Gym de la personne connectée, dans sa propre session, et l'affiche autrement.
   Une seule écriture possible : l'évaluation d'un exercice, quand la personne touche « Envoyer à mon coach ». */
(() => {
if (window.__coach) return;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const get = (k, d) => { try { return JSON.parse(localStorage.getItem('coach-' + k)) ?? d } catch { return d } };
const put = (k, v) => { try { localStorage.setItem('coach-' + k, JSON.stringify(v)) } catch {} };
const txt = e => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
const shown = e => !!e && e.getClientRects().length > 0;
const nice = s => { s = String(s || '').trim(); return s === s.toUpperCase() || s === s.toLowerCase() ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s };

/* ================= LECTURE DU SITE ================= */
const path = () => location.pathname;
const inside = () => path().startsWith('/tabs');
function page() {
  let p = [...document.querySelectorAll('.ion-page')].filter(e => shown(e) && !e.querySelector('ion-router-outlet') && !e.matches('.ion-page-hidden,.ion-page-invisible'));
  if (!p.length) p = [...document.querySelectorAll('ion-content,main')].filter(shown);
  return p.at(-1) || document.body;
}
const all = sel => [...page().querySelectorAll(sel)].filter(shown);
/* attend qu'une lecture donne un résultat, puis qu'il ne bouge plus */
async function wait(read, { max = 12000, still = 300, empty = 0 } = {}) {
  const t0 = Date.now(); let sig = null, since = 0;
  while (Date.now() - t0 < max) {
    if (!inside()) throw Error('login');
    let v = null; try { v = read() } catch {}
    const has = v && (!Array.isArray(v) || v.length);
    if (has) { const s = JSON.stringify(v, (k, x) => x instanceof Element ? undefined : x); if (s !== sig) { sig = s; since = Date.now() } else if (Date.now() - since >= still) return v }
    else { sig = null; if (empty && Date.now() - t0 > empty) return v || [] }
    await sleep(70);
  }
  throw Error('timeout');
}
async function until(ok, max) { const t = Date.now(); while (Date.now() - t < max) { if (ok()) return true; await sleep(50) } return false }
async function press(el, ok) {
  const host = el.closest('a,button,ion-card,ion-item,ion-button,ion-card,[role=button]');
  for (const f of [() => el.click(), () => host?.click(), () => host?.shadowRoot?.querySelector('button,a')?.click()]) {
    f(); if (await until(ok, 1200)) return; if (!inside()) throw Error('login');
  }
  throw Error('timeout');
}
const ROOTS = ['/tabs/home', '/tabs/program', '/tabs/nutrition', '/tabs/evolution'];
async function root(n) {
  const want = ROOTS[n];
  for (let i = 0; i < 4; i++) {
    if (path() === want) return;
    const bar = document.querySelector('ion-tab-bar') || [...document.querySelectorAll('[role=tablist]')].find(t => t.querySelectorAll('[role=tab]').length === 5);
    const b = bar && bar.querySelectorAll('ion-tab-button,[role=tab]')[n];
    if (b) { b.click(); if (await until(() => path() === want, 900)) return }
    else await sleep(400);
  }
  history.pushState({}, '', want); dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  if (!await until(() => path() === want, 1500)) throw Error('timeout');
}
const picture = a => {
  const i = a.querySelector('img,ion-img'); let u = i && (i.currentSrc || i.src || i.getAttribute('src'));
  if (!u) for (const e of [a, ...a.querySelectorAll('*')]) { const m = getComputedStyle(e).backgroundImage.match(/url\("?([^")]+)/); if (m) { u = m[1]; break } }
  if (!u) return '';
  try { u = new URL(u, location.href).href; return /^https?:/.test(u) ? u : '' } catch { return '' }
};
const num = s => parseFloat(String(s).replace(',', '.'));

/* les cartes Ionic portent leur lien en propriété ou dans leur shadow DOM, pas en attribut */
const link = e => { const v = e.getAttribute('href') || (typeof e.href === 'string' && e.href) || e.shadowRoot?.querySelector('a[href]')?.getAttribute('href') || e.getAttribute('router-link') || e.getAttribute('ng-reflect-router-link') || ''; return String(v) };
const links = re => { const l = all('a,ion-card,ion-item,ion-button,ion-router-link,[router-link],[ng-reflect-router-link]').filter(e => re.test(link(e))); return l.filter(e => !l.some(o => o !== e && o.contains(e))) };
const weekLinks = () => links(/\/program\/week\/[^:/?]+(\?|$)/);
const weekId = a => link(a).match(/week\/([^/?]+)/)?.[1];
const sessLinks = () => links(/\/lessons\/[^:/?]+(\?|$)/);
const sessId = a => link(a).match(/lessons\/([^/?]+)/)?.[1];
const foodLinks = (k = '') => links(RegExp('nutriment=' + k));

const READ = {
  async me() { await root(0); return wait(() => { const h = all('h2').map(txt).find(t => t && !/bienvenue|s[ée]ance/i.test(t)); return h ? { name: h } : null }, { still: 100 }) },
  async weeks() {
    await root(1);
    return wait(() => weekLinks().map(a => ({ id: weekId(a), name: txt(a.querySelector('h1,h2,h3')), pic: picture(a), ok: !!a.querySelector('.check-picto') })));
  },
  async week(w) {
    if (!path().endsWith('/week/' + w)) {
      await root(1); await wait(() => weekLinks().map(weekId));
      const a = weekLinks().find(a => weekId(a) === w); if (!a) throw Error('absent');
      await press(a, () => path().endsWith('/week/' + w));
    }
    return wait(() => sessLinks().map(a => ({ id: sessId(a), name: txt(a.querySelector('h1,h2,h3')) || txt(a), pic: picture(a) })));
  },
  rows: () => all('p').filter(p => txt(p)),
  async session(w, s) {
    const here = () => path().endsWith('/lessons/' + s);
    if (!here() && path().includes('/lesson/')) { history.back(); await until(here, 1200) }
    if (!here()) { await READ.week(w); const a = sessLinks().find(a => sessId(a) === s); if (!a) throw Error('absent'); await press(a, here) }
    return wait(() => READ.rows().map(txt));
  },
  async exercise(w, s, i) {
    const names = await READ.session(w, s), p = READ.rows()[i]; if (!p) throw Error('absent');
    const at = () => path().includes('/lesson/');
    await press(p, at);
    const e = await wait(() => {
      const ps = READ.rows().map(txt), f = r => { const x = ps.find(t => r.test(t)); return x ? num(x) : null };
      const sets = f(/^\d+\s*s[ée]rie/i); if (sets == null) return null;
      const title = all('h1').map(txt)[0]; if (!title || title.toLowerCase() !== names[i].toLowerCase()) return null;
      const t = txt(page()), h = all('h2').find(h => /^conseils/i.test(txt(h)));
      let tip = h ? txt(h.nextElementSibling) || txt(h.parentElement).replace(/^conseils\s*/i, '') : ''; if (/n.a pas indiqu/i.test(tip)) tip = '';
      const src = all('iframe').map(f => f.src).find(u => /embed\//.test(u)) || '';
      return { name: title, sets, reps: f(/r[ée]p[ée]tition/i), kg: f(/kgs?$/i) || 0, rest: +(t.match(/repos\s*:\s*(\d+)/i)?.[1] || 0), tip, video: src.match(/embed\/([\w-]{11})/)?.[1] || '' };
    });
    history.back(); await until(() => !at(), 1500);
    return e;
  },
  async nutrition() {
    await root(2);
    return wait(() => {
      const ps = READ.rows().map(txt), m = {};
      ps.forEach((t, i) => { const g = t.match(/^([\d.,]+)\s*g\s*\/\s*portion/i), n = ps[i + 1] || ''; if (g) m[/^prot/i.test(n) ? 'protein' : /^glu/i.test(n) ? 'carbohydrate' : 'lipid'] = num(g[1]) });
      const h = all('h2').find(h => /^di[èe]te/i.test(txt(h))); if (!Object.keys(m).length) return null;
      const box = h?.nextElementSibling || h?.parentElement;
      const leaf = box ? [...box.querySelectorAll('p,li')].filter(e => !e.querySelector('p,li')) : [];
      return { macros: m, diet: (leaf.length ? leaf.map(txt) : (box?.innerText || '').split('\n').map(s => s.trim())).filter(t => t && !/^-+$/.test(t)) };
    });
  },
  async foods(k) {
    await root(2); await wait(() => foodLinks().length);
    await press(foodLinks(k)[0], () => path().endsWith('/nutriment'));
    const r = await wait(() => {
      const ps = READ.rows(), o = [];
      ps.forEach((p, i) => { const g = txt(p).match(/^([\d.,]+)\s*grs?$/i); if (g && i) o.push({ n: txt(ps[i - 1]), g: num(g[1]), c: dot(ps[i - 1]) }) }); return o;
    });
    history.back(); await until(() => path() === ROOTS[2], 1500); return r;
  },
  async measure(k) {
    await root(3); const re = MES[k][1]; await wait(() => READ.rows().map(txt));
    await press(READ.rows().find(p => re.test(txt(p))), () => path().endsWith('/graph'));
    const r = await wait(() => { const ps = READ.rows().map(txt), o = []; ps.forEach((t, i) => { const d = t.match(/^(\d\d)\/(\d\d)\/(\d{4})$/); if (d && ps[i + 1]) o.push({ d: `${d[3]}-${d[2]}-${d[1]}`, v: num(ps[i + 1]) }) }); return o.filter(x => x.v) }, { empty: 5000 });
    history.back(); await until(() => path() === ROOTS[3], 1500); return r;
  }
};
/* envoi d'une évaluation : un seul essai, et un seul clic sur « Continuer », pour ne jamais envoyer deux fois */
async function sendRating(id) {
  const o = sent[id], [, s, i] = id.split('|'); let clicked = false;
  const mark = (st) => { o.st = st; put('sent', sent) };
  try {
    const names = await READ.session(o.w, s), p = READ.rows()[+i];
    if (!p || names[+i].toLowerCase() !== o.name.toLowerCase()) throw Error('absent');
    await press(p, () => path().includes('/lesson/'));
    await wait(() => { const t = all('h1').map(txt)[0]; return t && t.toLowerCase() === o.name.toLowerCase() ? t : null });
    const end = await wait(() => links(/\/rating(\?|$)/)); await press(end[0], () => path().endsWith('/rating'));
    const pick = await wait(() => all('p').filter(e => txt(e).toLowerCase() === o.level.toLowerCase())); pick[0].click();
    if (o.note) { const t = page().querySelector('textarea'); if (!t) throw Error('timeout'); t.value = o.note; for (const n of ['input', 'change', 'blur']) t.dispatchEvent(new Event(n, { bubbles: true })) }
    const go = () => all('ion-button,button').find(b => /^continuer$/i.test(txt(b)));
    const ready = () => { const b = go(); return b && !b.disabled && !b.classList.contains('button-disabled') && b.getAttribute('aria-disabled') !== 'true' };
    if (!await until(ready, 3000)) throw Error('timeout');
    if (paused) throw Error('timeout');
    clicked = true; mark('maybe'); go().click();
    if (await until(() => !path().endsWith('/rating'), 10000) && path().includes('/lesson')) mark('ok'); else snap('envoi|', 'a verifier');
  } catch (e) { if (!clicked) mark('ko'); snap('envoi|', e.message) }
}
/* pastille de couleur d'un aliment : v(ert), o(range), r(ouge) */
function dot(p) {
  const box = p.closest('button,ion-item,[role=button]') || p.parentElement;
  for (const e of [p, ...p.querySelectorAll('*'), box, ...box.querySelectorAll('*')]) for (const ps of ['', '::before', '::after']) {
    const s = getComputedStyle(e, ps || null); if (ps && (s.content === 'none' || s.content === 'normal')) continue;
    for (const c of [s.backgroundColor, s.fill, ps ? s.color : '']) {
      const m = (c || '').match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/); if (!m || m[4] === '0') continue;
      const [r, g, b] = [+m[1], +m[2], +m[3]]; if (Math.max(r, g, b) - Math.min(r, g, b) < 90) continue;
      return g > r ? 'v' : g > 90 ? 'o' : 'r';
    }
  }
  return '';
}
const MES = { poids: ['Poids', /^poids/i, 'kg'], epaule: ['Épaules', /[ée]paule/i, 'cm'], bras: ['Bras', /bras/i, 'cm'], poitrine: ['Poitrine', /poitrine/i, 'cm'], taille: ['Taille', /taille/i, 'cm'], fessier: ['Fessiers', /fessier/i, 'cm'], cuisse: ['Cuisses', /cuisse/i, 'cm'] };

/* file d'attente : une seule lecture à la fois, la plus urgente d'abord */
let sent = get('sent', {}); for (const k in sent) if (sent[k].st === 'wait') sent[k].st = 'ko';
let store = get('store', {}), err = {}, jobs = [], busy = null, paused = false;
function ask(key, prio = 1, force = true) {
  if (busy === key) return; const j = jobs.find(j => j.key === key); if (j) { j.prio = Math.max(j.prio, prio); return }
  if (!force && store[key] && Date.now() - store[key].t < 60000) return;
  delete err[key]; jobs.push({ key, prio, n: ask.n = (ask.n || 0) + 1 }); pump();
}
const drop = keep => jobs = jobs.filter(j => j.key.startsWith('SEND|') || keep(j.key));
async function pump() {
  if (busy || paused || !inside()) return;
  jobs.sort((a, b) => b.prio - a.prio || a.n - b.n); const j = jobs.shift(); if (!j) return paint();
  busy = j.key; status();
  if (j.key.startsWith('SEND|')) { await sendRating(j.key.slice(5)); busy = null; paint(); return pump() }
  try { const [f, ...a] = j.key.split('|'); store[j.key] = { t: Date.now(), v: await READ[f](...a) }; put('store', store) }
  catch (e) { if (e.message !== 'login') { if (!j.again) jobs.push({ ...j, again: 1 }); else { err[j.key] = e.message; snap(j.key, e.message) } } }
  const k = busy; busy = null; paint(k); pump();
}
const val = k => store[k]?.v;

/* ================= INTERFACE ================= */
const host = document.createElement('div'); host.id = 'coach-root'; const $ = host.attachShadow({ mode: 'open' });
const I = { home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', bolt: 'M2 9h3v6H2zM6 6h3v12H6zM15 6h3v12h-3zM19 9h3v6h-3zM9 11h6v2H9z', food: 'M12 7c-2-3-8-2-8 4 0 5 4 10 6 10 1 0 1-.6 2-.6s1 .6 2 .6c2 0 6-5 6-10 0-6-6-7-8-4zM12 6c0-2 1-4 4-4 0 2-1 4-4 4z', up: 'M3 17l6-7 4 4 6-8 2 2-8 10-4-4-4 5zM3 20h18v2H3z', back: 'M15 4l-8 8 8 8 2-2-6-6 6-6z', play: 'M7 4v16l13-8z', check: 'M9 17l-5-5-2 2 7 7L22 8l-2-2z', ext: 'M5 5h6v2H7v10h10v-4h2v6H5zM13 5h6v6h-2V8.500l-6 6-1.500-1.500 6-6H13z', sync: 'M12 5V1L7 6l5 5V7a5 5 0 11-5 5H5a7 7 0 107-7z' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
$.innerHTML = `<style>
:host{all:initial;position:fixed;inset:0;z-index:2147483647;color-scheme:dark}
*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}[hidden]{display:none!important}
.app{--bg:#101114;--card:#1b1d22;--hi:#272a31;--mut:#a9adb8;--red:#ff4055;--grn:#38d47e;position:absolute;inset:0;display:flex;flex-direction:column;background:var(--bg);color:#fff;font:500 16px/1.4 Roboto,"Google Sans",system-ui,sans-serif}
#view{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px 18px 28px}
h1,h2,h3,p{margin:0}h1{font-size:30px;line-height:1.1;font-weight:800;letter-spacing:-.5px}h2{font-size:20px;font-weight:800;margin:28px 0 12px}h3{font-size:17px;font-weight:700}
.m{color:var(--mut);font-size:14px}button{font:inherit;color:inherit;background:none;border:0;padding:0;text-align:left;cursor:pointer}button:focus-visible,input:focus-visible{outline:3px solid var(--red);outline-offset:2px}
svg{width:24px;height:24px;fill:currentColor;flex:none}
#st{display:flex;align-items:center;gap:8px;padding:10px 18px 6px;font-size:13px;color:var(--mut)}#st i{width:8px;height:8px;border-radius:50%;background:var(--grn)}#st.on i{background:var(--red);animation:b 1s infinite}#st span{flex:1}#st button{min-height:40px;padding:0 6px;display:flex;align-items:center;gap:6px;color:#fff;font-weight:600}#st svg{width:18px;height:18px}
@keyframes b{50%{opacity:.25}}@keyframes sk{50%{opacity:.45}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
nav{display:flex;background:var(--card);padding:6px 6px 8px}nav button{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;color:var(--mut);padding:8px 0;min-height:54px}nav [aria-current]{color:var(--red)}
.pic{position:relative;overflow:hidden;border-radius:24px;background:#3a1219;background-size:cover;background-position:center;display:flex;flex-direction:column;justify-content:flex-end;width:100%}.pic::before{content:"";position:absolute;inset:0;background:linear-gradient(#10111400 15%,#101114f2 85%)}.pic>*{position:relative}
.hero{min-height:300px;padding:20px;margin-top:18px}.hero h2{font-size:30px;margin:0 0 4px}
.cta{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:56px;border-radius:18px;background:var(--red);color:#190306;font-weight:800;font-size:17px;margin-top:16px;text-align:center}.cta.alt{background:var(--hi);color:#fff}
.rail{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -18px;padding:0 18px;scrollbar-width:none}.rail>*{flex:none;scroll-snap-align:center}
.wk{width:150px;height:116px;padding:12px;border-radius:18px;font-weight:700}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.card{background:var(--card);border-radius:22px;padding:16px;width:100%;display:block}.big{font-size:32px;font-weight:800;line-height:1.1}.big small{font-size:16px}
.mac{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.mac .card{padding:14px 12px}.mac .card i{display:block;width:26px;height:6px;border-radius:3px;margin-bottom:10px}.P{background:#ff6f7f}.G{background:#ffc53d}.L{background:#5cb8ff}
.ex{display:flex;align-items:center;gap:14px;width:100%;padding:10px 0;min-height:76px}.ex .th{width:84px;height:58px;border-radius:14px;background:var(--hi) center/cover;flex:none;display:grid;place-items:center;font-weight:800;color:var(--mut)}.ex div:nth-child(2){flex:1}.ex .ok{color:var(--grn)}
.bad{color:#ff9aa6}textarea{font:inherit;color:#fff;background:var(--card);border:0;border-radius:18px;width:100%;min-height:110px;padding:14px 16px;margin-top:10px;resize:none}textarea:focus-visible{outline:3px solid var(--red)}.lv{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.lv button{min-height:76px;border-radius:18px;background:var(--card);text-align:center;font-weight:700}.lv [aria-pressed=true]{background:#fff;color:#101114}.cta:disabled{opacity:.4}
.sk{background:var(--card);border-radius:20px;animation:sk 1.2s infinite}
.err{background:#3a1a20;border-radius:18px;padding:16px;margin-top:14px}.err button{font-weight:700;min-height:44px;margin-right:18px;color:#ff9aa6}
.head{display:flex;align-items:center;gap:12px;margin-bottom:14px}.ib{width:48px;height:48px;border-radius:16px;background:var(--card);display:grid;place-items:center;flex:none}
.chips{display:flex;gap:8px;overflow-x:auto;margin:16px -18px 0;padding:0 18px;scrollbar-width:none}.chips button{flex:none;min-height:44px;padding:0 16px;border-radius:22px;background:var(--card);font-weight:600;font-size:15px}.chips [aria-pressed=true]{background:#fff;color:#101114}
input{font:inherit;color:#fff;background:var(--card);border:0;border-radius:16px;min-height:52px;width:100%;padding:0 16px;margin-top:14px}
.fd{display:flex;align-items:center;gap:12px;padding:13px 0;border-bottom:1px solid var(--hi)}.fd span{flex:1}.fd i{width:12px;height:12px;border-radius:50%;background:#666;flex:none}.fd .v{background:var(--grn)}.fd .o{background:#ff9f2e}.fd .r{background:#ff4055}
.d{background:var(--card);border-radius:20px;padding:16px;margin-top:12px}.d p{margin-top:7px;color:#dadce2}.d h3{color:#fff}
#gr{width:100%;height:230px;display:block;margin-top:14px}.li{display:flex;justify-content:space-between;padding:13px 0;border-bottom:1px solid var(--hi)}
.app.play nav,.app.play #st{display:none}.bars{display:flex;gap:4px;margin:4px 0 14px}.bars i{flex:1;height:5px;border-radius:3px;background:var(--hi)}.bars .y{background:var(--grn)}.bars .c{background:#fff}
.vid{aspect-ratio:16/9;border-radius:22px;overflow:hidden;background:var(--card) center/cover;display:grid;place-items:center;width:100%}.vid iframe{width:100%;height:100%;border:0}.vid span{width:68px;height:68px;border-radius:50%;background:#fff;color:#101114;display:grid;place-items:center}
.tri{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;margin:18px 0}.tri b{display:block;font-size:44px;font-weight:800;line-height:1.05}
.dots{display:flex;gap:10px}.dots button{flex:1;height:52px;border-radius:16px;background:var(--card);display:grid;place-items:center;font-weight:800}.dots .y{background:var(--grn);color:#04210f}
.tip{background:var(--card);border-radius:18px;padding:14px 16px;margin-top:14px}
#rest{position:absolute;inset:0;background:var(--red);color:#190306;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center}#rest b{font-size:112px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}#rest .cta{background:#190306;color:#fff;margin:0}#rest .bar{width:100%;height:10px;border-radius:5px;background:#19030633;overflow:hidden}#rest .bar i{display:block;height:100%;background:#190306}
#pill{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#ff4055;color:#190306;font:800 16px Roboto,sans-serif;border-radius:28px;padding:16px 22px;pointer-events:auto;white-space:nowrap}
</style><div class="app"><div id="st"><i></i><span role="status"></span><button id="site">${ic('ext')}Voir le site</button></div><div id="view"></div><nav></nav><div id="rest" hidden></div></div><button id="pill" hidden>Revenir à Coach Live</button>`;
const q = s => $.querySelector(s), app = q('.app'), view = q('#view');
const TABS = [['home', 'Accueil', 'home'], ['train', 'Programme', 'bolt'], ['food', 'Nutrition', 'food'], ['prog', 'Progrès', 'up']];
let V = { s: 'home' }, stack = [], tab = 'home', done = get('done', {}), logs = get('logs', []);
const bg = u => u ? `style="background-image:url('${esc(encodeURI(decodeURI(u)))}')"` : '';
const thumb = id => id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
const sk = (h, n = 1) => Array(n).fill(`<div class="sk" style="height:${h}px;margin-top:12px"></div>`).join('');
const fr = n => String(Math.round(n * 10) / 10).replace('.', ',');
const dfr = d => d.split('-').reverse().join('/');
const wname = w => w?.name ? nice(w.name) : 'Semaine sans nom';
const hold = (k, h, n) => err[k] ? `<div class="err"><p>${err[k] === 'absent' ? 'Cet élément n\'est plus sur SCP Gym.' : 'SCP Gym n\'a pas répondu comme prévu.'}</p><button data-retry="${esc(k)}">Réessayer</button><button data-site>Voir le site</button><button data-diag>Copier le diagnostic</button></div>` : sk(h, n);
const head = t => `<div class="head"><button class="ib" data-back aria-label="Retour">${ic('back')}</button><h1 style="font-size:24px">${esc(t)}</h1></div>`;
const ek = (w, s, i) => `exercise|${w}|${s}|${i}`;
const sk1 = (w, s, i) => `${w}|${s}|${i}`;
const count = s => Object.values(done[s] || {}).reduce((a, b) => a + b, 0);

const SCREEN = {
  home() {
    const w = val('weeks'), w0 = w?.[0], ss = w0 && val('week|' + w0.id), me = val('me'), nu = val('nutrition'), po = val('measure|poids'), next = ss && (ss.find(s => logs.filter(l => l.s === s.id).length === 0) || ss[0]);
    return `<h1>${me ? 'Salut ' + esc(nice(me.name.split(' ')[0])) : 'Bonjour'}</h1><p class="m">Prêt pour ta séance ?</p>` +
      (next ? `<div class="pic hero" ${bg(next.pic || w0.pic)}><p>${esc(wname(w0))}</p><h2>${esc(nice(next.name))}</h2><button class="cta" data-go="session" data-w="${esc(w0.id)}" data-x="${esc(next.id)}">${ic('play')}Voir la séance</button></div>` : hold(err.weeks || !w0 ? 'weeks' : 'week|' + w0.id, 300)) +
      (ss?.length > 1 ? `<h2>Cette semaine</h2><div class="two">${ss.map(s => sess(w0.id, s)).join('')}</div>` : '') +
      `<h2>En ce moment</h2><div class="two"><button class="card" data-tab="prog"><p class="m">Poids</p>${po ? po.length ? `<p class="big">${fr(po[0].v)} <small>kg</small></p><p class="m">${dfr(po[0].d)}</p>` : '<p>Aucune mesure</p>' : hold('measure|poids', 50)}</button><button class="card" data-tab="food"><p class="m">Par portion</p>${nu ? `<p>${['protein', 'carbohydrate', 'lipid'].map((k, i) => `<b>${fr(nu.macros[k] ?? 0)} g</b> ${['protéines', 'glucides', 'lipides'][i]}`).join('<br>')}</p>` : hold('nutrition', 50)}</button></div>`;
  },
  train() { const w = val('weeks'); return `<h1>Programme</h1>` + (w ? `<p class="m">${w.length} semaines</p>` + w.map((x, i) => `<button class="pic" style="min-height:${i ? 110 : 200}px;padding:18px;margin-top:14px;${x.pic ? `background-image:url('${esc(encodeURI(decodeURI(x.pic)))}')` : ''}" data-go="week" data-w="${esc(x.id)}"><h3 style="font-size:${i ? 20 : 26}px">${esc(wname(x))}</h3>${x.ok ? '<p class="m">Semaine faite</p>' : i ? '' : '<p class="m">La plus récente</p>'}</button>`).join('') : hold('weeks', 130, 4)) },
  week() { const k = 'week|' + V.w, s = val(k); return head(wname(val('weeks')?.find(x => x.id === V.w))) + (s ? s.map(x => `<button class="pic hero" ${bg(x.pic)} data-go="session" data-w="${esc(V.w)}" data-x="${esc(x.id)}"><h2>${esc(nice(x.name))}</h2><p class="m">Voir les exercices</p></button>`).join('') : hold(k, 280, 2)) },
  session() {
    const k = `session|${V.w}|${V.x}`, L = val(k), s = val('week|' + V.w)?.find(x => x.id === V.x), c = count(V.x);
    return head(nice(s?.name || 'Séance')) + (L ? `<button class="cta" data-start>${ic('play')}${c ? 'Reprendre' : 'Commencer'}</button><h2>${L.length} exercices</h2>` + L.map((n, i) => {
      const e = val(ek(V.w, V.x, i)), d = done[V.x]?.[i] || 0;
      return `<button class="ex" data-ex="${i}"><div class="th" ${bg(thumb(e?.video))}>${e?.video ? '' : i + 1}</div><div><h3>${esc(nice(n))}</h3><p class="m">${e ? `${e.sets} × ${e.reps}${e.kg ? `, ${fr(e.kg)} kg` : ''}` : err[ek(V.w, V.x, i)] ? 'Toucher pour relire' : 'Lecture…'}</p></div>${{ wait: '<span class="m">Envoi…</span>', ok: '<span class="m ok">Envoyé</span>', ko: '<span class="m bad">Pas envoyé</span>', maybe: '<span class="m bad">À vérifier</span>' }[sent[sk1(V.w, V.x, i)]?.st] || ''}${e && d >= e.sets ? `<span class="ok">${ic('check')}</span>` : ''}</button>`;
    }).join('') : hold(k, 76, 6));
  },
  play() {
    const L = val(`session|${V.w}|${V.x}`) || [], k = ek(V.w, V.x, V.i), e = val(k), d = done[V.x]?.[V.i] || 0;
    const bars = `<div class="head" style="margin-bottom:6px"><button class="ib" data-back aria-label="Quitter la séance">${ic('back')}</button><p class="m">Exercice ${V.i + 1} sur ${L.length}</p></div><div class="bars">${L.map((_, i) => { const x = val(ek(V.w, V.x, i)); return `<i class="${i === V.i ? 'c' : x && (done[V.x]?.[i] || 0) >= x.sets ? 'y' : ''}"></i>` }).join('')}</div>`;
    if (!e) return bars + `<h1>${esc(nice(L[V.i]))}</h1>` + hold(k, 200, 2);
    return bars + `<div id="vbox">${e.video ? `<button class="vid" data-vid="${e.video}" aria-label="Lire la vidéo" ${bg(thumb(e.video))}><span>${ic('play')}</span></button>` : ''}</div><h1 style="margin-top:18px">${esc(nice(e.name))}</h1>
<div class="tri"><div><b>${e.sets}</b>séries</div><div><b>${e.reps}</b>rép.</div><div><b>${e.kg ? fr(e.kg) : '–'}</b>kg</div></div>
<div class="dots">${Array.from({ length: e.sets }, (_, n) => `<button data-set="${n}" class="${n < d ? 'y' : ''}" aria-pressed="${n < d}" aria-label="Série ${n + 1}">${n < d ? ic('check') : n + 1}</button>`).join('')}</div>
<button class="cta" data-next>${d < e.sets ? `Série ${d + 1} faite` : V.i < L.length - 1 ? 'Exercice suivant' : 'Terminer la séance'}</button>
${d < e.sets ? `<button class="cta alt" data-skip>${V.i < L.length - 1 ? 'Passer cet exercice' : 'Terminer la séance'}</button>` : ''}
${e.tip ? `<div class="tip"><p class="m">Conseil du coach</p><p>${esc(e.tip)}</p></div>` : ''}<p class="m" style="margin-top:14px">Repos : ${e.rest} s</p>`;
  },
  rate() {
    const e = val(ek(V.w, V.x, V.i)), o = sent[sk1(V.w, V.x, V.i)];
    return head('Exercice terminé') + `<h2 style="margin-top:8px">${esc(nice(e.name))}</h2>${o?.st === 'maybe' ? '<p class="err">Le dernier envoi est peut-être déjà arrivé. Vérifie sur le site avant de renvoyer.</p>' : ''}<h2>Difficulté ressentie</h2><div class="lv">${['Facile', 'Moyen', 'Difficile'].map(l => `<button data-lv="${l}" aria-pressed="false">${l}</button>`).join('')}</div><h2>Un mot pour ton coach</h2><textarea id="note" maxlength="1000" placeholder="Facultatif" aria-label="Commentaire pour le coach"></textarea><button class="cta" data-send disabled>Envoyer à mon coach</button><button class="cta alt" data-nosend>Continuer sans envoyer</button><p class="m" style="margin-top:14px">L'envoi valide cet exercice sur SCP Gym, avec ta difficulté et ton commentaire.</p>`;
  },
  end() { return `<div style="min-height:70vh;display:flex;flex-direction:column;justify-content:center"><h1>Séance terminée</h1><p class="big" style="margin-top:20px">${V.n} séries</p><p class="m">${endMsg()}</p>${Object.keys(sent).some(k => k.startsWith(`${V.w}|${V.x}|`) && /ko|maybe/.test(sent[k].st)) ? '<button class="cta" data-site>Vérifier sur SCP Gym</button>' : ''}<button class="cta alt" data-tab="home">Retour à l'accueil</button></div>` },
  food() {
    const n = val('nutrition'); if (!n) return '<h1>Nutrition</h1>' + hold('nutrition', 120, 3);
    const B = []; for (const t of n.diet) { if (!B.length || /^(à faire|voici|petit d|d[ée]jeuner|collation|d[iî]ner|suppl[ée]mentation|à lire|conversion)/i.test(t)) B.push([t]); else B.at(-1).push(t) }
    return `<h1>Nutrition</h1><h2>Une portion</h2><div class="mac">${KS.map(([k, t, c]) => `<button class="card" data-go="foods" data-k="${k}"><i class="${c}"></i><p class="big">${fr(n.macros[k] ?? 0)}<small> g</small></p><p class="m">${t}</p></button>`).join('')}</div><p class="m" style="margin-top:10px">Touche une carte pour voir les aliments.</p><h2>Ton plan</h2>` + B.map(b => `<div class="d"><h3>${esc(nice(b[0].replace(/\s*:$/, '')))}</h3>${b.slice(1).map(t => `<p>${esc(nice(t.replace(/\*\*/g, '').replace(/^-\s*/, '')))}</p>`).join('')}</div>`).join('');
  },
  foods() { const k = 'foods|' + V.k, f = val(k); return head(KS.find(x => x[0] === V.k)[1]) + (f ? `<input id="fq" type="search" placeholder="Chercher un aliment" aria-label="Chercher un aliment"><p class="m" style="margin-top:12px">Poids pour une portion. Vert : à volonté. Orange : à modérer. Rouge : exceptionnel.</p><div id="fl"></div>` : hold(k, 48, 8)) },
  prog() {
    const m = V.m ||= 'poids', k = 'measure|' + m, a = val(k), u = MES[m][2];
    return `<h1>Progrès</h1><div class="chips">${Object.keys(MES).map(x => `<button data-m="${x}" aria-pressed="${x === m}">${MES[x][0]}</button>`).join('')}</div>` + (a ? a.length ? `<p class="big" style="font-size:54px;margin-top:22px">${fr(a[0].v)} <small>${u}</small></p><p class="m">Le ${dfr(a[0].d)}${a[1] ? `, ${a[0].v > a[1].v ? '+' : a[0].v < a[1].v ? '−' : ''}${fr(Math.abs(a[0].v - a[1].v))} ${u} depuis le ${dfr(a[1].d)}` : ''}</p><svg id="gr" role="img" aria-label="Courbe"></svg><h2>Historique</h2>${a.map(x => `<div class="li"><span>${dfr(x.d)}</span><b>${fr(x.v)} ${u}</b></div>`).join('')}` : '<p style="margin-top:20px">Aucune mesure sur SCP Gym pour le moment.</p>' : hold(k, 200, 2));
  }
};
/* structure de la page, sans aucun texte ni identifiant, pour réparer la lecture si le site change */
const hide = u => (u || '').split('?')[0].replace(/^https?:\/\/[^/]+/, '').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID');
function outline(e, n = 0) {
  const l = link(e), kids = /^(svg|iframe)$/i.test(e.tagName) ? [] : [...e.children].map(c => outline(c, n + 1)), out = [];
  kids.forEach((k, i) => { if (k !== kids[i - 1]) { let c = 1; while (kids[i + c] === k) c++; out.push(c > 1 ? k + ' ×' + c : k) } });
  return ' '.repeat(n) + e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].join('.') : '') + (l ? ' ' + hide(l) : '') + (shown(e) ? '' : ' (masqué)') + (out.length ? '\n' + out.join('\n') : '');
}
const snaps = {};
const snap = (k, m) => { try { snaps[k.split('|')[0]] = `== ${k.split('|')[0]} : ${m}\n${hide(path())}\n${outline(page()).slice(0, 5000)}` } catch {} };
function diag() {
  const t = document.createElement('textarea'); t.value = 'Coach Live v4\n' + (Object.values(snaps).join('\n\n') || hide(path()) + '\n' + outline(page())); document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
}
function endMsg() {
  const a = Object.keys(sent).filter(k => k.startsWith(`${V.w}|${V.x}|`)).map(k => sent[k].st), n = x => a.filter(y => y === x).length, p = (k, t, u) => k ? [k + ' ' + (k > 1 ? u : t)] : [];
  return [...p(n('ok'), 'exercice envoyé', 'exercices envoyés'), ...p(n('wait'), 'envoi en cours, garde l\'appli ouverte', 'envois en cours, garde l\'appli ouverte'), ...p(n('ko'), 'exercice pas envoyé', 'exercices pas envoyés'), ...p(n('maybe'), 'envoi à vérifier', 'envois à vérifier')].join(', ') || 'Rien n\'a été envoyé à SCP Gym.';
}
const KS = [['protein', 'Protéines', 'P'], ['carbohydrate', 'Glucides', 'G'], ['lipid', 'Lipides', 'L']];
const sess = (w, s) => `<button class="pic" style="min-height:130px;padding:14px;${s.pic ? `background-image:url('${esc(encodeURI(decodeURI(s.pic)))}')` : ''}" data-go="session" data-w="${esc(w)}" data-x="${esc(s.id)}"><h3>${esc(nice(s.name))}</h3></button>`;
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function foodList() { const b = q('#fl'); if (!b) return; const t = plain(q('#fq').value.trim()), r = val('foods|' + V.k).filter(x => plain(x.n).includes(t)); b.innerHTML = r.map(x => `<div class="fd"><i class="${x.c}"></i><span>${esc(nice(x.n))}</span><b>${fr(x.g)} g</b></div>`).join('') || '<p style="margin-top:20px">Aucun aliment trouvé.</p>' }
function graph() {
  const s = q('#gr'); if (!s) return; const a = [...val('measure|' + V.m)].reverse(), W = s.clientWidth, H = 230, v = a.map(x => x.v), lo = Math.floor(Math.min(...v) - .5), hi = Math.ceil(Math.max(...v) + .5), T = d => Date.parse(d), t0 = T(a[0].d), t1 = Math.max(t0 + 1, T(a.at(-1).d)), X = d => 38 + (T(d) - t0) / (t1 - t0) * (W - 48), Y = n => 12 + (hi - n) / (hi - lo) * (H - 44), P = a.map(x => X(x.d) + ' ' + Y(x.v)).join(' L');
  s.innerHTML = [lo, (lo + hi) / 2, hi].map(n => `<line x1="38" x2="${W}" y1="${Y(n)}" y2="${Y(n)}" stroke="#272a31"/><text x="0" y="${Y(n) + 5}" fill="#a9adb8" font-size="13">${fr(n)}</text>`).join('') + `<path d="M${P} L${X(a.at(-1).d)} ${H - 32} L38 ${H - 32}z" fill="#ff405533"/><path d="M${P}" fill="none" stroke="#ff4055" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(a.at(-1).d)}" cy="${Y(a.at(-1).v)}" r="6" fill="#fff"/><text x="38" y="${H - 8}" fill="#a9adb8" font-size="13">${dfr(a[0].d)}</text><text x="${W}" y="${H - 8}" text-anchor="end" fill="#a9adb8" font-size="13">${dfr(a.at(-1).d)}</text>`;
}
/* ce que chaque écran relit sur le site à l'ouverture */
const NEED = {
  home: () => ['weeks', ...(val('weeks')?.[0] ? ['week|' + val('weeks')[0].id] : []), 'measure|poids', 'nutrition', 'me'], train: () => ['weeks'], week: () => ['week|' + V.w],
  session: () => [`session|${V.w}|${V.x}`], play: () => [ek(V.w, V.x, V.i)], rate: () => [], end: () => [], food: () => ['nutrition'], foods: () => ['foods|' + V.k], prog: () => ['measure|' + V.m]
};
let last = '', built = '';
function render(keep) {
  const y = view.scrollTop, f = q('#fq')?.value;
  const h = SCREEN[V.s](); if (h !== built || !keep) { const v = keep && q('#vbox iframe') ? q('#vbox') : null; view.innerHTML = built = h; if (v) q('#vbox')?.replaceWith(v) }
  if (keep) view.scrollTop = y; else view.scrollTop = 0;
  if (q('#fq')) { if (keep && f) q('#fq').value = f; q('#fq').oninput = foodList; foodList() } graph();
  app.classList.toggle('play', /^(play|rate|end)$/.test(V.s));
  q('nav').innerHTML = TABS.map(([k, t, i]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${ic(i)}${t}</button>`).join(''); status();
}
function show(v, push = true) { if (push) stack.push(V); V = v; render(); drop(() => false); NEED[V.s]().forEach((k, i) => ask(k, 9 - i * .1)); if (V.s === 'session') prefetch(); pump() }
function prefetch() { if (V.s !== 'session' && V.s !== 'play') return; (val(`session|${V.w}|${V.x}`) || []).forEach((_, i) => ask(ek(V.w, V.x, i), V.s === 'play' && i > V.i ? 2 : 1, false)) }
function paint(k) {
  if (k === 'weeks' && V.s === 'home' && val('weeks')?.[0]) ask('week|' + val('weeks')[0].id, 8.95);
  if (k?.startsWith('session|')) prefetch();
  if (V.s === 'rate') return status();
  if (k && V.s === 'play' && k !== ek(V.w, V.x, V.i)) return status();
  if (k && document.activeElement === host && $.activeElement?.id === 'fq') return status();
  render(true);
}
function status() {
  const b = NEED[V.s]?.()[0], t = b && store[b]?.t; q('#st').classList.toggle('on', !!busy);
  q('#st span').textContent = busy ? 'Lecture en direct…' : t ? 'Lu sur SCP Gym à ' + new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
}
function back() {
  if (!q('#pill').hidden) { site(false); return true }
  if (restEnd) { restEnd = 0; tick(); return true }
  if (app.hidden || host.hidden) return false;
  if (V.s === 'end') { go('home'); return true }
  if (stack.length) { show(stack.pop(), false); return true } if (tab !== 'home') { go('home'); return true } return false;
}
function go(t) { tab = t; stack = []; show({ s: t }, false) }
/* afficher le vrai site : l'appli s'efface et cesse de naviguer */
function site(on) { paused = on; app.hidden = on; q('#pill').hidden = !on; host.style.pointerEvents = on ? 'none' : ''; host.style.inset = on ? 'auto 0 0' : ''; if (!on) show(V.s === 'end' ? { s: 'home' } : V, false) }

/* séance guidée */
let restEnd = 0, restLen = 1, ac;
function finish() { const n = count(V.x); logs.push({ s: V.x, w: V.w, t: Date.now(), n }); put('logs', logs); delete done[V.x]; put('done', done); stack = []; tab = 'home'; show({ s: 'end', n, w: V.w, x: V.x }, false) }
function nextEx() { const L = val(`session|${V.w}|${V.x}`); if (V.i < L.length - 1) show({ s: 'play', w: V.w, x: V.x, i: V.i + 1 }, false); else finish() }
const startRest = sec => { if (!sec) return; restLen = sec * 1000; restEnd = Date.now() + restLen; try { ac ??= new AudioContext; ac.resume() } catch {} tick() };
const rate = () => show({ s: 'rate', w: V.w, x: V.x, i: V.i });
function setDone(n) { const e = val(ek(V.w, V.x, V.i)); (done[V.x] ||= {})[V.i] = n; put('done', done); if (n >= e.sets) return rate(); render(true); startRest(e.rest) }
/* après l'évaluation : exercice suivant, avec le repos */
function leave() { const e = val(ek(V.w, V.x, V.i)); stack.pop(); nextEx(); if (V.s === 'play') startRest(e.rest) }
function tick() {
  const r = q('#rest'); if (!restEnd) { r.hidden = true; return }
  const l = restEnd - Date.now(); if (l <= 0) { restEnd = 0; try { navigator.vibrate?.([200, 100, 200]); const o = ac.createOscillator(); o.frequency.value = 880; o.connect(ac.destination); o.start(); o.stop(ac.currentTime + .4) } catch {} return tick() }
  if (r.hidden) { r.hidden = false; r.innerHTML = `<p>Repos</p><b></b><div class="bar"><i></i></div><button class="cta" data-plus>+15 secondes</button><button class="cta" data-rx>Reprendre maintenant</button>` }
  const s = Math.ceil(l / 1000); r.querySelector('b').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); r.querySelector('i').style.width = Math.min(100, l / restLen * 100) + '%';
}
setInterval(tick, 200);

$.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset, h = k => k in d;
  if (b.id === 'site' || h('site')) return site(true); if (b.id === 'pill') return site(false);
  if (h('tab')) return go(d.tab); if (h('back')) return void back();
  if (h('retry')) { ask(d.retry, 9); return render(true) }
  if (h('diag')) { diag(); b.textContent = 'Copié'; return }
  if (h('go')) return show({ s: d.go, w: d.w, x: d.x, k: d.k });
  if (h('lv')) { V.lv = d.lv; $.querySelectorAll('[data-lv]').forEach(x => x.setAttribute('aria-pressed', x === b)); q('[data-send]').disabled = false; return }
  if (h('send')) { const id = sk1(V.w, V.x, V.i); if (!V.lv || sent[id]?.st === 'wait') return; b.disabled = true; sent[id] = { w: V.w, name: val(ek(V.w, V.x, V.i)).name, level: V.lv, note: q('#note').value.trim(), st: 'wait' }; put('sent', sent); leave(); return ask('SEND|' + id, 99) }
  if (h('nosend')) return leave();
  if (h('start')) { if (!count(V.x)) { for (const k in sent) if (k.startsWith(`${V.w}|${V.x}|`) && sent[k].st !== 'wait') delete sent[k]; put('sent', sent) } const L = val(`session|${V.w}|${V.x}`); let i = L.findIndex((_, i) => { const e = val(ek(V.w, V.x, i)); return !e || (done[V.x]?.[i] || 0) < e.sets }); return show({ s: 'play', w: V.w, x: V.x, i: Math.max(0, i) }) }
  if (h('ex')) return show({ s: 'play', w: V.w, x: V.x, i: +d.ex });
  if (h('m')) return show({ s: 'prog', m: d.m }, false);
  if (h('vid')) { q('#vbox').innerHTML = `<div class="vid"><iframe allow="autoplay;encrypted-media;fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube.com/embed/${encodeURIComponent(d.vid)}?autoplay=1&playsinline=1&rel=0"></iframe></div>`; return }
  if (h('set')) { const n = +d.set, w = done[V.x]?.[V.i] || 0; if (n < w) { done[V.x][V.i] = n; put('done', done); return render(true) } return setDone(n + 1) }
  if (h('next')) { const e = val(ek(V.w, V.x, V.i)), w = done[V.x]?.[V.i] || 0; return w < e.sets ? setDone(w + 1) : sent[sk1(V.w, V.x, V.i)] ? nextEx() : rate() }
  if (h('skip')) return nextEx(); if (h('plus')) { restEnd += 15000; restLen += 15000; return tick() } if (h('rx')) { restEnd = 0; return tick() }
});

/* connexion : tant que la personne n'est pas connectée, on laisse la vraie page du site */
let was = null;
setInterval(() => {
  const on = inside(); if (on === was) return; was = on;
  if (on) { document.documentElement.append(host); host.hidden = false; host.style.display = ''; if (!paused) show(V, false) }
  else { host.style.display = 'none'; host.hidden = true; for (const k in sent) if (sent[k].st === 'wait') sent[k].st = 'ko'; put('sent', sent); jobs = []; if (path() === '/login') { store = {}; put('store', store) } }
}, 250);
window.__coach = { back: () => !host.hidden && host.isConnected && back(), READ, state: () => ({ V, store, err, busy }) };
})();
