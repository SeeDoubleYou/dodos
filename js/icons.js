/** Paper-style toolbar icons, 60 by 48. */
const svg = (inner) =>
  `<svg viewBox="-30 -26 60 52" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
export const ICONS = {
  dig: svg('<path d="M0-20V14M-11 3 0 15 11 3" stroke="#d9702f" stroke-width="8"/>'),
  bash: svg('<path d="M-20 0H14M4-12 17 0 4 12" stroke="#d9702f" stroke-width="8"/>'),
  build: svg(
    '<path d="M-25 9h26v10h-26z" fill="#b98552"/><path d="M-13-4h26V6h-26z" fill="#c99762"/><path d="M-1-17h26V-7H-1z" fill="#b98552"/>',
  ),
  block: svg(
    '<path d="M-10-20h20L20-10v20L10 20h-20l-10-10v-20z" fill="#c9503f"/><path d="M-12-4h24v8h-24z" fill="#f8efdd"/>',
  ),
  float: svg(
    '<path d="M0-4V19" stroke="#8b5d3b" stroke-width="5"/><path d="M-25 1C-23-30 23-30 25 1c-8-7-17-7-25 0-8-7-17-7-25 0z" fill="#4fae8d"/><path d="M-9-2C-8-16-3-22 0-22S8-16 9-2C5-5 3-3 0 1-3-3-5-5-9-2z" fill="#f7c7cf"/>',
  ),
  port: svg(
    '<ellipse rx="17" ry="22" fill="#8e5a9b"/><ellipse rx="10" ry="14" fill="#c79bcb"/><path d="M0 0c3-4 7 1 3 5s-11 1-9-6" stroke="#8e5a9b" stroke-width="3"/>',
  ),
  treb: svg(
    '<path d="M-14 19 0-4l14 23" stroke="#8b5d3b" stroke-width="6"/><path d="M-13 9 19-21" stroke="#b98552" stroke-width="6"/><path d="M-24 4h17v14h-17z" fill="#c9503f"/>',
  ),
  tramp: svg(
    '<path d="M-17 19 -14 4M17 19 14 4" stroke="#8b5d3b" stroke-width="5"/><ellipse cy="3" rx="25" ry="7" fill="#c9503f"/><ellipse cy="2" rx="18" ry="4" fill="#f8efdd"/><path d="M0-7v-14M-6-16l6-6 6 6" stroke="#d9702f" stroke-width="4"/>',
  ),
  climb: svg(
    '<path d="M13-22V21" stroke="#77808c" stroke-width="12"/><path d="M-9 19V-15M-19-5-9-17 1-5" stroke="#d9702f" stroke-width="8"/>',
  ),
  bomb: svg(
    '<circle cx="-3" cy="5" r="15" fill="#3a2b35"/><path d="M7-7c4-8 9-7 11-3" stroke="#8b5d3b" stroke-width="4"/><path d="M18-20v5M26-12h-4M25-19l-3 3" stroke="#e8604c" stroke-width="4"/><circle cx="-8" cy="0" r="3.5" fill="#f8efdd"/>',
  ),
  mine: svg('<path d="M-17-16 13 13M14-4V14H-4" stroke="#d9702f" stroke-width="8"/>'),
};

/** A note and a dodo with its beak open. CSS crosses them out when switched off. */
export const SOUND_ICONS = {
  music:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 24V7l14-3v17" fill="none" stroke="#3a2b35" stroke-width="3"/><ellipse cx="8.5" cy="24" rx="5" ry="4" fill="#8d5fa8"/><ellipse cx="22.5" cy="21" rx="5" ry="4" fill="#8d5fa8"/><path class="off" d="M4 4L28 28"/></svg>',
  sounds:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="17" r="10" fill="#2f8f9d"/><path d="M17 15L31 8 28 15ZM17 18L28 19 29 25Z" fill="#f39a2e"/><circle cx="12" cy="12" r="5.5" fill="#fff"/><circle cx="13.5" cy="12" r="2.2" fill="#3a2b35"/><path class="off" d="M4 4L28 28"/></svg>',
};
