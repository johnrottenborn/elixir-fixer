// The glass bottle on its carved stand, drawn as SVG so it stays sharp at any size. Sizes are in board cells.
const SIDE = .35, TOP = 1.95, BASE = 1.75;   // glass wall, neck and stand around the 8 x 16 board
function paintBottle(back, front, cell) {
  const w = W + SIDE * 2, cx = w / 2, bot = TOP + H + .22, end = TOP + H + BASE, n = 2.15;
  const glass = `M${cx - n} .4V.8C${cx - n} 1.45 0 1.1 0 2.35V${bot - .8}Q0 ${bot} .8 ${bot}H${w - .8}Q${w} ${bot} ${w} ${bot - .8}V2.35C${w} 1.1 ${cx + n} 1.45 ${cx + n} .8V.4Z`;
  for (const s of [back, front]) { s.setAttribute('viewBox', `0 0 ${w} ${end}`); s.setAttribute('width', w * cell); s.setAttribute('height', end * cell); }
  back.innerHTML = `<defs><linearGradient id="gl" x1="0" x2="1"><stop stop-color="#a9c6e2"/><stop offset=".12" stop-color="#e3f0fa"/><stop offset=".55" stop-color="#d3e4f3"/><stop offset=".9" stop-color="#dcebf7"/><stop offset="1" stop-color="#9db9da"/></linearGradient>
    <linearGradient id="pool" x1="0" x2="0" y1="0" y2="1"><stop offset=".6" stop-color="#b9a6e0" stop-opacity="0"/><stop offset="1" stop-color="#a48fd6" stop-opacity=".55"/></linearGradient></defs>
    <path d="${glass}" fill="url(#gl)"/><path d="${glass}" fill="url(#pool)"/><ellipse cx="${cx}" cy=".34" rx="${n}" ry=".2" fill="#8fb0d3"/>`;
  // one side of the carving, mirrored for the other
  const y = bot - .12, curl = `<path d="M.55 .98C1.2 1.25 2.1 1.15 2.45 .72C2.7 .36 2.2 .12 1.95 .4C1.8 .6 2 .78 2.18 .66M.6 .5C.9 .22 1.45 .3 1.4 .65C1.36 .92 .98 .9 1 .68M2.75 1.08C3.1 1.02 3.35 .8 3.42 .5M2.95 .5C3.2 .45 3.2 .2 3 .24" fill="none"/>`;
  const carve = `<g stroke-linecap="round"><g transform="translate(.03 .05)" stroke="#5d3412" stroke-width=".13">${curl}</g><g stroke="#f0c98c" stroke-width=".085">${curl}</g></g>`;
  front.innerHTML = `<defs><linearGradient id="wood" x1="0" x2="1"><stop stop-color="#7d4d22"/><stop offset=".25" stop-color="#cf9a58"/><stop offset=".5" stop-color="#b47b3f"/><stop offset=".75" stop-color="#cf9a58"/><stop offset="1" stop-color="#7d4d22"/></linearGradient>
    <linearGradient id="gem" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f3dcff"/><stop offset=".5" stop-color="#b57be8"/><stop offset="1" stop-color="#7a3fb8"/></linearGradient></defs>
    <g stroke="#4a2a10" stroke-width=".08" stroke-linejoin="round">
      <path d="M.05 ${y + .3}C.05 ${y + .8} -.3 ${y + .85} -.3 ${end - .3}H${w + .3}C${w + .3} ${y + .85} ${w - .05} ${y + .8} ${w - .05} ${y + .3}Z" fill="url(#wood)"/>
      <rect x="-.3" y="${end - .34}" width="${w + .6}" height=".34" rx=".16" fill="url(#wood)"/><rect x="-.12" y="${y}" width="${w + .24}" height=".36" rx=".17" fill="url(#wood)"/></g>
    <g transform="translate(.12 ${y + .3}) scale(1.02 .8)">${carve}</g><g transform="translate(${w - .12} ${y + .3}) scale(-1.02 .8)">${carve}</g>
    <path d="M${cx} ${y + .1}L${cx + .36} ${y + .72}L${cx} ${y + 1.38}L${cx - .36} ${y + .72}Z" fill="url(#gem)" stroke="#5d3412" stroke-width=".1"/><path d="M${cx} ${y + .2}L${cx - .13} ${y + .72}L${cx} ${y + 1.25}M${cx - .3} ${y + .72}H${cx + .3}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".04"/>
    <path d="${glass}" fill="none" stroke="#3f6591" stroke-width=".11"/><path d="M.17 2.6V${bot - .75}M${w - .17} 2.6V${bot - .75}" stroke="#fff" stroke-opacity=".75" stroke-width=".09" stroke-linecap="round"/>
    <path d="M.62 2.75C.62 2.1 1.2 2.05 1.75 1.9C1.2 2.5 1.15 3 1.15 6.2Q1.1 6.7 .86 6.7Q.62 6.7 .62 6.2Z" fill="#fff" opacity=".42"/><path d="M${w - .62} 2.9V5" stroke="#fff" stroke-opacity=".5" stroke-width=".16" stroke-linecap="round"/>
    <path fill-rule="evenodd" d="M${cx - n - .4} .3C${cx - n - .4} -.06 ${cx + n + .4} -.06 ${cx + n + .4} .3V.46C${cx + n + .4} .84 ${cx - n - .4} .84 ${cx - n - .4} .46ZM${cx - n} .3C${cx - n} .52 ${cx + n} .52 ${cx + n} .3C${cx + n} .1 ${cx - n} .1 ${cx - n} .3Z" fill="#dcecf9" fill-opacity=".9" stroke="#3f6591" stroke-width=".09"/>`;
}
