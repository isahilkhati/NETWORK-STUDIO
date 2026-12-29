// Schematic packet paths above the projected Natural Earth land dots.
function studioGlobe() {
  const hubs = [[195,92],[324,139],[350,107],[371,182],[228,265],[235,145],[171,193],[248,90],[267,161],[115,191],[142,158]];
  const paths = [
    'M115 191 Q36 56 195 92','M195 92 Q252 15 324 139','M171 193 Q263 55 371 182',
    'M195 92 Q150 122 171 193','M171 193 Q228 177 228 265','M228 265 Q300 261 324 139',
    'M324 139 Q423 47 371 182','M195 92 Q244 99 235 145','M142 158 Q159 98 235 145',
    'M248 90 Q320 54 350 107','M267 161 Q250 218 171 193','M371 182 Q354 239 228 265'
  ];
  return `<div class="world" aria-hidden="true">
    <svg viewBox="0 0 480 320" fill="none">
      <defs>
        <radialGradient id="glow">
          <stop stop-color="#fff4e8"/><stop offset=".22" stop-color="#ff3644"/>
          <stop offset="1" stop-color="#fd0019" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g stroke="#ff4351" stroke-width=".8">
        <ellipse cx="245" cy="166" rx="203" ry="62" transform="rotate(-21 245 166)" opacity=".55"/>
        <ellipse class="orbit" cx="245" cy="166" rx="225" ry="82" transform="rotate(-21 245 166)" opacity=".65" stroke-dasharray="3 8"/>
        <circle class="dial" cx="245" cy="166" r="149" stroke-width="5" stroke-dasharray="1 11" opacity=".56"/>
        <circle cx="245" cy="166" r="150" opacity=".23"/>
        ${paths.map((d,i)=>`<path d="${d}" opacity=".93"/>
          <path class="packet" d="${d}" pathLength="100" style="animation-delay:-${i*.72}s;animation-duration:${3.4+i%4*.65}s"/>`).join('')}
      </g>
      ${[...hubs,[59,234],[432,98]].map(([x,y],i)=>`<g transform="translate(${x} ${y})">
        <circle class="hub" style="animation-delay:-${i*.65}s" r="${i%3===0?18:12}" fill="url(#glow)"/><circle r="${i%3===0?3.2:2}" fill="white"/>
      </g>`).join('')}
    </svg>
  </div>`;
}
