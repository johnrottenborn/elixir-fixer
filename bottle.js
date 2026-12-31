// The glass bottle on its riveted gold stand. The glass is SVG so it stays sharp at any size; the stand is a painted picture.
// Sizes are in board cells. The artwork itself is drawn on a grid where one cell is 52.5 units.
const SIDE = .35, TOP = 1.95, BASE = 1.75;   // glass wall, neck and stand around the 8 x 16 board
function paintBottle(back, front, cell) {
  const w = W + SIDE * 2, end = TOP + H + BASE;
  for (const s of [back, front]) { s.setAttribute('viewBox', `32 127.5 ${w * 52.5} ${end * 52.5}`); s.setAttribute('width', w * cell); s.setAttribute('height', end * cell); }
  const body = 'M146 160C146 179 140 186 118 194C92 203 72 206 56 214C40 222 33 234 33 252V1034Q33 1067 64 1067H457Q488 1067 488 1034V252C488 234 481 222 465 214C449 206 429 203 403 194C381 186 375 179 375 160Z';
  const inner = 'M157 160C157 184 146 193 122 202C98 210 78 214 65 222C52 230 47 240 47 256V1028Q47 1056 72 1058H449Q474 1056 474 1028V256C474 240 469 230 456 222C443 214 423 210 399 202C375 193 364 184 364 160Z';
  const spark = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r * .75}" fill="url(#bGlow)"/><path d="M0 ${-r}Q${r * .09} ${-r * .09} ${r} 0Q${r * .09} ${r * .09} 0 ${r}Q${-r * .09} ${r * .09} ${-r} 0Q${-r * .09} ${-r * .09} 0 ${-r}Z" fill="#fff"/></g>`;
  back.innerHTML = `<defs>
      <linearGradient id="bWall" x1="0" x2="1"><stop stop-color="#7fb4c8"/><stop offset=".035" stop-color="#41607f"/><stop offset=".3" stop-color="#57589a"/><stop offset=".7" stop-color="#57589a"/><stop offset=".965" stop-color="#41607f"/><stop offset="1" stop-color="#7fb4c8"/></linearGradient>
      <linearGradient id="bIn" x1="0" x2="1"><stop stop-color="#48507e"/><stop offset=".07" stop-color="#3d2f63"/><stop offset=".25" stop-color="#321d53"/><stop offset=".8" stop-color="#321d53"/><stop offset=".94" stop-color="#3d2f63"/><stop offset="1" stop-color="#48507e"/></linearGradient>
      <linearGradient id="bShelf" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#52407f"/><stop offset="1" stop-color="#6a3f8c"/></linearGradient>
      <linearGradient id="bL" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="210" y2="1050"><stop stop-color="#fff" stop-opacity=".62"/><stop offset=".17" stop-color="#e9e2f5" stop-opacity=".48"/><stop offset=".34" stop-color="#cfc2e6" stop-opacity=".2"/><stop offset=".6" stop-color="#cfc2e6" stop-opacity=".09"/><stop offset="1" stop-color="#d9cdea" stop-opacity=".34"/></linearGradient>
      <linearGradient id="bM" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="210" y2="700"><stop stop-color="#e5dcf5" stop-opacity=".36"/><stop offset=".45" stop-color="#d5c9ea" stop-opacity=".16"/><stop offset="1" stop-color="#d5c9ea" stop-opacity="0"/></linearGradient>
      <linearGradient id="bEdge" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#c4f1f5"/><stop offset=".3" stop-color="#8ccfdd"/><stop offset=".55" stop-color="#c0ecf4"/><stop offset=".8" stop-color="#7fc3d4"/><stop offset="1" stop-color="#a9e0ea"/></linearGradient>
      <linearGradient id="bLip" x1="0" x2="1"><stop stop-color="#9ad3df"/><stop offset=".2" stop-color="#6f8fb4"/><stop offset=".32" stop-color="#d5eaf4"/><stop offset=".5" stop-color="#6d76ab"/><stop offset=".85" stop-color="#7fb4c8"/><stop offset="1" stop-color="#a7dce6"/></linearGradient>
      <linearGradient id="bPool" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#4a5a90" stop-opacity=".55"/><stop offset="1" stop-color="#5f8fb0" stop-opacity=".9"/></linearGradient>
      <radialGradient id="bGlow"><stop stop-color="#fff" stop-opacity=".85"/><stop offset=".4" stop-color="#d8f4ff" stop-opacity=".3"/><stop offset="1" stop-color="#d8f4ff" stop-opacity="0"/></radialGradient>
      <clipPath id="bClip"><path d="${inner}"/></clipPath></defs>
    <path d="${body}" fill="url(#bWall)" fill-opacity=".92"/>
    <g clip-path="url(#bClip)">
      <path d="M47 248C120 226 400 226 474 248V1062H47Z" fill="url(#bIn)"/>
      <path d="M47 248C120 226 400 226 474 248C400 274 120 274 47 248Z" fill="url(#bShelf)"/><path d="M52 250C120 274 400 274 469 250" fill="none" stroke="#9561b5" stroke-width="3.500" stroke-opacity=".75"/>
      <path d="M476 298L44 730V902L476 470Z" fill="#cfc3f2" fill-opacity=".085"/>
      <path d="M112 1040C180 1031 340 1031 412 1040L474 1030V1062H47V1030Z" fill="url(#bPool)"/>
      <path d="M142 214C104 222 84 236 74 256C68 270 67 290 67 320V992Q68 1046 122 1048H400Q456 1046 457 992V330C457 280 452 262 436 246C424 232 404 220 372 212C396 224 412 244 420 266C427 288 428 310 428 350V975Q426 1022 380 1026H150Q108 1024 107 980V330C107 290 110 270 120 250C126 238 134 226 142 214Z" fill="url(#bL)"/>
      <path d="M150 214C186 214 200 214 210 216C176 226 164 244 158 268C154 290 153 310 153 350V700H107V330C107 290 110 270 120 250C126 238 136 224 150 214Z" fill="url(#bM)"/>
      <path d="M67 345Q110 362 153 374V384Q110 372 67 355Z" fill="#321d53" fill-opacity=".45"/>
      <path d="M70 320V480" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round"/></g>
    <path d="M74 238C100 248 150 256 194 256C160 262 104 258 82 250Z" fill="#fff" fill-opacity=".8"/><ellipse cx="223" cy="257.500" rx="11" ry="3" fill="#fff" fill-opacity=".7"/><path d="M362 256C410 252 440 242 450 234C444 248 410 258 362 256Z" fill="#fff" fill-opacity=".5"/>
    <path d="M165 172H190Q184 190 191 198L160 192Q168 184 165 172Z" fill="#eef4ff" fill-opacity=".5"/><path d="M333 172H357Q360 184 368 192L334 199Q336 186 333 172Z" fill="#8fe0ea" fill-opacity=".45"/><ellipse cx="172" cy="209" rx="17" ry="4" transform="rotate(8 172 209)" fill="#a8eef2" fill-opacity=".6"/><ellipse cx="358" cy="204" rx="22" ry="5" transform="rotate(-12 358 204)" fill="#7fdbe6" fill-opacity=".5"/>
    <path d="${inner}" fill="none" stroke="#a9b9e0" stroke-width="3.500" stroke-opacity=".8"/><path d="${body}" fill="none" stroke="#3d7f97" stroke-width="7" stroke-opacity=".55"/><path d="${body}" fill="none" stroke="url(#bEdge)" stroke-width="4"/>
    <path d="M42 262V1020" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/><path d="M480 246V1010" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>
    <path fill-rule="evenodd" d="M127 145C127 124 394 124 394 145V152C394 176 127 176 127 152ZM148 143C148 156 373 156 373 143C373 131 148 131 148 143Z" fill="url(#bLip)" fill-opacity=".72" stroke="url(#bEdge)" stroke-width="3"/>
    <path d="M148 143C148 156 373 156 373 143C373 131 148 131 148 143Z" fill="#3f3a72" fill-opacity=".6" stroke="#9fd9e4" stroke-width="2.500"/><path d="M165 157Q200 164 262 163" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="3.500" stroke-linecap="round"/><path d="M336 161Q356 159 372 154" fill="none" stroke="#c9fbff" stroke-opacity=".8" stroke-width="4" stroke-linecap="round"/>
    ${spark(56, 214, 13)}${spark(457, 208, 17)}${spark(55, 1050, 14)}${spark(473, 1034, 14)}${spark(68, 312, 7)}<circle cx="86" cy="282" r="4" fill="#fff" fill-opacity=".85"/>`;
  front.innerHTML = `<image href="base.webp" x="8" y="1055" width="505" height="112" preserveAspectRatio="none"/>`;
}
