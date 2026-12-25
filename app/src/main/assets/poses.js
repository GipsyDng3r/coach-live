/* Hanae fait chaque exercice : un petit pantin articulé (épaule, coude, main, hanche, genou, pied) et son matériel. */
(() => {
if (!window.__coachArt || __coachArt.pose) return;
const K = '#15162f', S = '#ffdcc6', SH = '#f3b096', R = '#f0442e', N = '#2c3078', ND = '#1d1f55', HL = '#6f7fe6', G = '#ffc94d', M = '#8d95c9', MD = '#565d99', T = '#34e0c8';
const O = `stroke="${K}" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"`;
const p = a => a.map(v => Math.round(v * 10) / 10).join(' ');
/* coude ou genou : place l'articulation à distance l1 de a et l2 de b, du côté dir */
function ik(a, b, l1, l2, dir) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - .1)), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), u = Math.hypot(dx, dy) || 1, ux = dx / u, uy = dy / u;
  return [a[0] + ux * k - uy * h * dir, a[1] + uy * k + ux * h * dir];
}
const line = (pts, w, c) => { const d = 'M' + pts.map(p).join('L'); return `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` };
/* bras : [main x, main y, sens du coude] ; jambe : [pied x, pied y, sens du genou, angle du pied] */
const arm = (s, a, c = S) => { const e = ik(s, a, 27, 26, a[2] ?? 1); return line([s, e, a.slice(0, 2)], 10, c) + `<circle cx="${a[0]}" cy="${a[1]}" r="6.500" fill="${c}" ${O}/><path d="M${p([a[0] + (e[0] - a[0]) * .3 , a[1] + (e[1] - a[1]) * .3])}l.1 0" stroke="${R}" stroke-width="11" stroke-linecap="round"/>` };
const leg = (h, l, c = N) => { const u = l[4] ? Math.hypot(l[0] - h[0], l[1] - h[1]) * .505 : 42, k = ik(h, l, u, u, l[2] ?? -1); return line([h, k, l.slice(0, 2)], 15, c) + `<g transform="translate(${l[0]} ${l[1]}) rotate(${l[3] || 0})"><path d="M-8-7H6Q19-3 19 7H-8z" fill="${R}" ${O}/><path d="M-8 5H19" stroke="#fff" stroke-width="3"/></g>` };
/* tête : f = 1 (vers la droite), -1 (vers la gauche), 0 (de face) */
function head(x, y, rot = 0, f = 1, tress = 1) {
  const e = f ? [5, 16] : [-8, 8], eye = x => `<ellipse cx="${x}" cy="3" rx="3.600" ry="5.600" fill="${K}"/><ellipse cx="${x}" cy="5" rx="2.300" ry="2.600" fill="#2fc4b2"/><circle cx="${x - 1}" cy="0.500" r="1.500" fill="#fff"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${f < 0 ? -1 : 1} 1)">${tress ? `<path d="M-14 12C-30 20-34 36-26 52-18 44-10 30-6 18z" fill="${N}" ${O}/><path d="M-30 33l14 5" stroke="${R}" stroke-width="6" stroke-linecap="round"/>` : ''}<path d="M-24 2C-26-18-12-28 2-28S28-18 26 4C26 14 22 22 14 22H-14C-22 20-24 12-24 2z" fill="${ND}" ${O}/><path d="M${f ? '-12' : '-17'}-4C-14 12-4 23 ${f ? 7 : 0} 23S22 12 21-4C16-16-8-16-12-4z" fill="${S}" ${O}/>${e.map(eye).join('')}<path d="M${f ? 7 : -4} 13q4 5 8 0" fill="none" stroke="#9c2437" stroke-width="3" stroke-linecap="round"/><circle cx="${e[0] - 5}" cy="11" r="2.600" fill="#ff9d92"/><path d="M-24 8C-28-16-14-29 2-29S29-18 25 4C22-2 20-8 18-13 12-6 6-4 0-4 4-7 5-10 5-13-2-5-8-3-12-2-14 4-15 12-13 20-20 18-23 14-24 8z" fill="${N}" ${O}/><path d="M-13-16q6-7 14-7" fill="none" stroke="${HL}" stroke-width="4" stroke-linecap="round"/><g transform="translate(-13 -9)">${[0, 72, 144, 216, 288].map(a => `<ellipse transform="rotate(${a})" cy="-5" rx="3.200" ry="4.600" fill="#fff"/>`).join('')}<circle r="2.400" fill="${R}"/></g></g>`;
}
const torso = (n, h, w = 1) => { const dx = h[0] - n[0], dy = h[1] - n[1], l = Math.hypot(dx, dy), a = Math.atan2(dy, dx) * 57.296 - 90; return `<g transform="translate(${n[0]} ${n[1]}) rotate(${a}) scale(${w} 1)"><path d="M-15-5Q0-11 15-5 17 ${l * .4} 11 ${l * .66} 12 ${l * .85} 13 ${l + 6}H-13Q-12 ${l * .85}-11 ${l * .66}-17 ${l * .4}-15-5z" fill="#fff" ${O}/><path d="M-15-5l7-3q-2 ${l * .3} 2 ${l * .55}l-5 0Q-17 ${l * .3}-15-5zM15-5l-7-3q2 ${l * .3}-2 ${l * .55}l5 0Q17 ${l * .3} 15-5z" fill="${R}"/><path d="M-12 ${l * .8}h24l1 8h-26z" fill="${R}" ${O}/><path d="M-13 ${l * .8 + 9}h26v${l * .2}h-26z" fill="${N}" ${O}/></g>` };
/* matériel */
const db = (x, y, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-13 0h26" stroke="${K}" stroke-width="7"/><rect x="-19" y="-8" width="9" height="16" rx="3" fill="${G}" ${O}/><rect x="10" y="-8" width="9" height="16" rx="3" fill="${G}" ${O}/></g>`;
const disc = (x, y, r = 19) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${T}" ${O}/><circle cx="${x}" cy="${y}" r="${r * .52}" fill="none" stroke="${K}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="3.500" fill="${K}"/>`;
const bar = (x1, x2, y, r = 17) => line([[x1, y], [x2, y]], 3, '#dfe3f7') + [x1 + 6, x2 - 6].map(x => `<rect x="${x - 5}" y="${y - r}" width="10" height="${r * 2}" rx="4" fill="${T}" ${O}/>`).join('');
const steel = (...pts) => line(pts, 5, M);
const pad = (x, y, w, h, a = 0) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6" transform="translate(${x} ${y}) rotate(${a})" fill="${R}" ${O}/>`;
const cable = (...pts) => `<path d="M${pts.map(p).join('L')}" fill="none" stroke="${K}" stroke-width="3"/>`;
const stack = (x, y = 40) => `<rect x="${x}" y="${y}" width="30" height="${180 - y}" rx="5" fill="${MD}" ${O}/>${[0, 1, 2, 3, 4].map(i => `<path d="M${x + 5} ${178 - i * 11 - 5}h20" stroke="${i > 2 ? G : '#cfd4ee'}" stroke-width="7"/>`).join('')}`;
const bench = (x, y, w) => steel([x + 14, y + 6], [x + 14, 178]) + steel([x + w - 14, y + 6], [x + w - 14, 178]) + pad(x + w / 2, y, w, 13);
const mat = `<rect x="24" y="177" width="252" height="8" rx="4" fill="${T}" ${O}/>`;
const arc = d => `<path d="${d}" fill="none" stroke="${G}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>`;
/* assemble : b = derrière, m = entre le corps et le bras avant, f = devant */
function fig(o) {
  const n = o.n, h = o.h, n1 = o.n1 || n, n2 = o.n2 || n, h1 = o.h1 || h, h2 = o.h2 || h;
  return (o.b || '') + (o.a1 ? arm(n1, o.a1, o.front ? S : SH) : '') + (o.l1 ? leg(h1, o.l1, o.front ? N : ND) : '') + (o.l2 && o.legBack ? leg(h2, o.l2) : '') + torso(n, h, o.w) + (o.l2 && !o.legBack ? leg(h2, o.l2) : '') + head(...o.H) + (o.m || '') + (o.a2 ? arm(n2, o.a2) : '') + (o.f || '');
}
const front = (o = {}) => ({ front: 1, n: [150, 56], h: [150, 100], n1: [136, 58], n2: [164, 58], h1: [143, 104], h2: [157, 104], l1: [132, 172, 1, 0, 1], l2: [168, 172, -1, 0, 1], H: [150, 24, 0, 0], w: 1.05, ...o });
const seatF = (o = {}) => front({ n: [150, 76], h: [150, 120], n1: [136, 78], n2: [164, 78], h1: [142, 124], h2: [158, 124], l1: [126, 172, 1], l2: [174, 172, -1], H: [150, 44, 0, 0], ...o });
const side = (o = {}) => ({ n: [146, 56], h: [144, 100], l1: [134, 172, -1, 0, 1], l2: [152, 172, -1, 0, 1], H: [152, 24, 0, 1], ...o });
const seatS = (o = {}) => ({ n: [128, 74], h: [126, 122], l1: [170, 172, -1], l2: [178, 172, -1], H: [134, 42, 0, 1], b: steel([126, 140], [126, 178]) + pad(128, 138, 56, 13), ...o });
const lying = (o = {}) => ({ n: [104, 128], h: [152, 132], l1: [196, 172, -1], l2: [206, 172, -1], H: [74, 122, -86, 1, 0], ...o });
const P = {
  echauffement: () => fig(front({ a1: [88, 40, -1], a2: [212, 40, 1], b: arc('M70 62Q58 34 84 14') + arc('M230 62Q242 34 216 14') })),
  arc: () => fig(side({ a1: [186, 92, 1], a2: [196, 84, -1], b: `<path d="M70 40Q24 110 70 180" fill="none" stroke="${K}" stroke-width="10" stroke-linecap="round"/><path d="M70 40Q24 110 70 180" fill="none" stroke="${G}" stroke-width="4" stroke-linecap="round"/>` + cable([70, 40], [70, 180]), f: db(198, 84, 90) + arc('M216 104Q232 84 218 62') })),
  lfly: () => fig(front({ a1: [102, 86, 1], a2: [198, 86, -1], b: `<path d="M102 86H198" stroke="${K}" stroke-width="11"/><path d="M102 86H198" stroke="#3fa9ff" stroke-width="5"/>` + arc('M84 70Q66 84 80 102') + arc('M216 70Q234 84 220 102') })),
  frontale: () => fig(side({ a1: [150, 108, 1], a2: [200, 56, -1], b: arc('M178 118Q214 104 218 78'), f: db(203, 56, 90), m: db(152, 110, 0) })),
  laterale: () => fig(front({ a1: [84, 60, 1], a2: [216, 60, -1], b: arc('M92 116Q66 104 62 82') + arc('M208 116Q234 104 238 82'), f: db(80, 60, 90) + db(220, 60, 90) })),
  pullover: () => fig(seatS({ a1: [150, 26, -1], a2: [160, 30, -1], b: stack(40) + steel([58, 20], [104, 20], [156, 28]) + steel([126, 140], [126, 178]) + pad(128, 138, 56, 13) + pad(106, 100, 12, 62), f: arc('M184 40Q206 68 194 100') })),
  oiseau: () => fig(seatF({ a1: [92, 80, 1], a2: [208, 80, -1], b: steel([150, 8], [150, 20]) + steel([66, 24], [234, 24]) + steel([84, 24], [84, 80]) + steel([216, 24], [216, 80]) + pad(150, 140, 60, 13), f: arc('M112 104Q90 116 70 108') + arc('M188 104Q210 116 230 108') })),
  convergent: () => fig(seatS({ a1: [176, 80, -1], a2: [180, 84, -1], b: stack(36, 60) + steel([64, 40], [150, 30], [182, 66], [182, 94]) + steel([126, 140], [126, 178]) + pad(128, 138, 56, 13) + pad(106, 98, 12, 66), f: arc('M196 82H232') })),
  pecfly: () => fig(seatF({ a1: [128, 100, 1], a2: [172, 100, -1], b: steel([80, 18], [220, 18]) + steel([92, 18], [108, 70]) + steel([208, 18], [192, 70]) + pad(150, 140, 60, 13), f: steel([124, 76], [124, 112]) + steel([176, 76], [176, 112]) + arc('M84 84Q92 116 112 122') + arc('M216 84Q208 116 188 122') })),
  tiragehaut: () => fig(seatF({ a1: [104, 34, -1], a2: [196, 34, 1], b: cable([150, -14], [150, 12]) + pad(150, 140, 60, 13) + line([[78, 38], [100, 28], [200, 28], [222, 38]], 5, M) + cable([150, 10], [150, 28]) })),
  tiragebas: () => fig({ n: [112, 86], h: [106, 134], l1: [196, 158, 1, -70], l2: [202, 154, 1, -70], H: [116, 54, 0, 1], a1: [146, 120, 1], a2: [150, 118, 1], b: stack(248, 50) + cable([152, 118], [250, 132]) + bench(76, 152, 104) + steel([212, 134], [220, 176]), f: `<path d="M152 108v20" stroke="${K}" stroke-width="9" stroke-linecap="round"/>` + arc('M196 104H226') }),
  curl: () => fig(side({ a1: [180, 72, -1], a2: [184, 74, -1], f: disc(186, 74, 21) + arc('M196 126Q222 114 218 92') })),
  front: () => fig(lying({ b: bench(66, 150, 116), a1: [88, 80, 1], a2: [92, 78, 1], f: disc(86, 74, 20) + arc('M116 44Q138 40 146 60') })),
  gainage: () => mat + fig({ n: [100, 128], h: [152, 140], l1: [230, 164, -1, 60, 1], l2: [234, 166, -1, 60, 1], H: [70, 108, 0, -1], a1: [66, 170, -1], a2: [76, 171, -1] }),
  presse: () => fig({ n: [82, 98], h: [112, 142], l1: [180, 86, 1, -128], l2: [186, 92, 1, -128], H: [70, 68, -14, 1], a1: [122, 128, 1], a2: [116, 150, 1], b: pad(72, 112, 14, 86, -34) + steel([70, 150], [70, 178]) + steel([120, 176], [262, 34]) + pad(110, 162, 50, 13, 12) + pad(200, 78, 12, 78, 45) + disc(228, 52, 23), f: arc('M150 48Q166 34 184 32') }),
  fentes: () => fig({ n: [142, 68], h: [140, 114], l1: [84, 168, -1, 50], l2: [184, 172, -1], H: [148, 36, 0, 1], a1: [132, 118, 1], a2: [150, 120, 1], m: '', b: db(130, 124, 0), f: db(152, 126, 0) + arc('M206 148H240') }),
  hipthrust: () => fig({ n: [92, 116], h: [146, 122], l1: [190, 172, -1], l2: [198, 172, -1], H: [62, 104, -52, 1, 0], a1: [132, 104, 1], b: bench(48, 142, 62), a2: [144, 100, 1], f: disc(152, 100, 24) + arc('M184 92V64') }),
  legext: () => fig(seatS({ l1: [168, 172, -1], l2: [206, 116, -1, -72], a1: [110, 128, 1], a2: [138, 130, 1], b: steel([126, 140], [126, 178]) + steel([150, 142], [190, 132]) + pad(128, 138, 56, 13) + pad(106, 100, 12, 66), f: pad(196, 104, 22, 14, 0) + arc('M214 164Q236 144 232 116') })),
  legcurl: () => fig(side({ h: [140, 100], l1: [142, 172, -1, 0, 1], l2: [104, 132, 1, 90], n: [150, 58], H: [158, 26, 0, 1], a1: [190, 78, 1], a2: [192, 86, 1], b: steel([204, 40], [204, 178]) + steel([204, 82], [188, 82]) + pad(170, 106, 13, 46) + steel([204, 178], [120, 178]), f: pad(96, 120, 22, 13, 0) + arc('M96 172Q70 160 70 134') })),
  oblique: () => mat + fig({ n: [104, 116], h: [154, 138], l1: [230, 170, -1, 0, 1], l2: [232, 162, -1, 0, 1], H: [80, 88, -18, 0], a1: [92, 168, -1], a2: [118, 66, -1], f: arc('M168 106V84') }),
  twist: () => mat + fig({ n: [108, 100], h: [126, 152], l1: [196, 138, 1, -30], l2: [204, 146, 1, -30], H: [98, 68, -10, 1], a1: [146, 126, 1], a2: [150, 130, 1], f: disc(156, 132, 16) + arc('M178 100Q152 84 130 90') }),
  talon: () => mat + fig(lying({ n: [102, 146], h: [148, 162], H: [76, 124, -40, 1, 0], l1: [190, 170, -1], l2: [198, 171, -1], a1: [148, 150, 1], a2: [154, 164, 1], f: arc('M160 150H180') })),
  crunch: () => mat + fig(lying({ n: [106, 136], h: [148, 160], H: [84, 110, -30, 1, 0], l1: [194, 170, -1], l2: [202, 171, -1], a2: [86, 128, 1], f: arc('M112 92Q134 92 142 112') })),
  squat: () => fig({ n: [146, 80], h: [122, 122], l1: [140, 172, -1], l2: [150, 172, -1], H: [158, 50, 0, 1], a1: [140, 74, -1], a2: [142, 78, 1], f: disc(132, 74, 25) + arc('M206 76V122') }),
  terre: () => fig({ n: [150, 88], h: [106, 104], l1: [128, 172, -1], l2: [138, 172, -1], H: [176, 66, 10, 1], a1: [158, 138, 1], a2: [162, 140, 1], f: disc(164, 150, 27) + arc('M208 140V100') }),
  couche: () => fig(lying({ b: bench(66, 150, 116) + steel([60, 60], [60, 178]), a1: [106, 78, 1], a2: [112, 78, 1], f: disc(110, 72, 24) + arc('M146 92V62') })),
  militaire: () => fig(front({ n: [150, 70], h: [150, 110], n1: [136, 72], n2: [164, 72], h1: [143, 114], h2: [157, 114], H: [150, 40, 0, 0], a1: [110, 22, 1], a2: [190, 22, -1], b: bar(60, 240, 18), f: '' })),
  pompe: () => mat + fig({ n: [98, 116], h: [152, 134], l1: [230, 164, -1, 60, 1], l2: [234, 166, -1, 60, 1], H: [70, 96, 0, -1], a1: [88, 170, 1], a2: [100, 171, 1], f: arc('M126 82V104') }),
  traction: () => fig(front({ n: [150, 66], h: [150, 110], n1: [136, 68], n2: [164, 68], h1: [143, 114], h2: [157, 114], H: [150, 34, 0, 0], a1: [106, 12, -1], a2: [194, 12, 1], l1: [132, 176, 1, 30], l2: [160, 176, -1, 30], b: steel([56, 8], [244, 8]) + steel([60, 8], [60, 180]) + steel([240, 8], [240, 180]) })),
  dips: () => fig(side({ n: [146, 62], h: [146, 106], H: [152, 30, 0, 1], a1: [152, 106, -1], a2: [140, 108, 1], l1: [112, 152, -1, 60], l2: [118, 158, -1, 60], b: steel([96, 112], [200, 112]) + steel([104, 112], [104, 180]) + steel([192, 112], [192, 180]) })),
  rowing: () => fig({ n: [152, 84], h: [108, 100], l1: [126, 172, -1], l2: [136, 172, -1], H: [178, 62, 10, 1], a1: [152, 118, 1], a2: [146, 112, 1], f: disc(148, 116, 22) + arc('M194 142V114') }),
  triceps: () => fig(side({ a1: [170, 104, 1], a2: [174, 106, 1], b: steel([212, -6], [212, 180]) + steel([212, -6], [176, -6]) + cable([176, -6], [176, 96]) + stack(226, 60), f: `<path d="M166 100l8-8 10 8" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` + arc('M194 62V96') })),
  mollets: () => fig(side({ l1: [138, 164, -1, 24, 1], l2: [148, 164, -1, 24, 1], n: [146, 48], h: [144, 92], H: [152, 16, 0, 1], a1: [138, 100, 1], a2: [152, 102, 1], b: pad(146, 178, 60, 12) + db(134, 106), f: db(154, 108) + arc('M190 150V116') })),
  cardio: () => fig({ n: [150, 62], h: [140, 106], l1: [82, 140, 1, 50], l2: [186, 160, -1, -14], H: [160, 32, 6, 1], a1: [180, 84, -1], a2: [118, 92, 1], b: arc('M50 70H84') + arc('M36 96H72') + arc('M52 122H70') }),
  libre: () => fig(front({ a1: [104, 32, 1], a2: [186, 108, -1], f: db(102, 26, 0) }))
};
/* du nom écrit par le coach vers le mouvement : le premier qui correspond gagne */
const RULES = [[/[ée]chauff|mobilit|[ée]tirement/, 'echauffement'], [/russian|twist|rotation du buste/, 'twist'], [/touche.*talon|talon/, 'talon'], [/gainage.*(obli|lat)|planche.*lat/, 'oblique'], [/gainage|planche|plank/, 'gainage'], [/crunch|abdo|relev[ée].*(jambe|buste)|sit.?up/, 'crunch'],
  [/avant.?bras|poignet/, 'arc'], [/l.?fly|rotation (ext|int)|coiffe/, 'lfly'], [/[ée]l[ée]vation.*front/, 'frontale'], [/[ée]l[ée]vation|lat[ée]rale/, 'laterale'], [/pull.?over/, 'pullover'], [/oiseau|reverse|face.?pull/, 'oiseau'], [/hip.?thrust|pont|glute|fessier/, 'hipthrust'], [/fente|lunge|bulgar|step/, 'fentes'], [/leg.?ext|extension.*(jambe|quadri)/, 'legext'], [/leg.?curl|ischio/, 'legcurl'], [/presse/, 'presse'], [/mollet/, 'mollets'], [/squat/, 'squat'], [/soulev|deadlift|terre/, 'terre'],
  [/barre.*front|extension.*(front|couch)|skull/, 'front'], [/tricep|corde|pushdown/, 'triceps'], [/curl|bicep/, 'curl'], [/dips/, 'dips'], [/pompe|push.?up/, 'pompe'], [/pec.?(fly|deck)|[ée]cart[ée]|papillon|butterfly|fly/, 'pecfly'], [/militaire|[ée]paule|overhead|d[ée]velopp.*nuque|arnold/, 'militaire'], [/d[ée]velopp.*(converg|machine|assis)|chest/, 'convergent'], [/d[ée]velopp|bench/, 'couche'], [/(traction|tirage|tractions?).*(haut|poitrine|poulie h|nuque)|lat pull/, 'tiragehaut'], [/tirage|rowing.*(assis|poulie|machine)/, 'tiragebas'], [/traction|pull.?up/, 'traction'], [/row/, 'rowing'], [/course|tapis|cardio|v[ée]lo|rameur|corde [àa] sauter|burpee|jump/, 'cardio']];
const which = n => { const t = String(n).toLowerCase(); return RULES.find(r => r[0].test(t))?.[1] || 'libre' };
const TINT = { gainage: 'g', oblique: 'g', twist: 'g', talon: 'g', crunch: 'g', echauffement: 'y', cardio: 'y', libre: 'y', presse: 'b', fentes: 'b', hipthrust: 'b', legext: 'b', legcurl: 'b', squat: 'b', terre: 'b', mollets: 'b' };
const memo = {};
__coachArt.pose = n => { const k = which(n); return memo[k] ||= `<svg viewBox="0 -18 300 206" class="pose" aria-hidden="true"><ellipse cx="150" cy="181" rx="120" ry="6" fill="#15162f" opacity=".25"/>${P[k]()}</svg>` };
__coachArt.tint = n => 'k-' + (TINT[which(n)] || 'r');
__coachArt.poses = Object.keys(P); __coachArt.which = which; __coachArt.draw = k => `<svg viewBox="0 -18 300 206">${P[k]()}</svg>`;
})();
