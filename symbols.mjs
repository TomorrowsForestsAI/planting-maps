// Original 24-unit field symbols. All paths use a common line weight.
const paths={
 fit:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
 line:'M3 17l6-9 6 6 6-10 M2 16h3v3H2z M19 3h3v3h-3z',
 area:'M4 17L8 4l12 4-2 12z M2 16h4v4H2z M6 2h4v4H6z M18 6h4v4h-4z',
 radius:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0z M12 12l6-6 M11 12h2',
 track:'M3 19c2 3 5 1 6-2l1-6c1-4 4-4 7-2s5 0 4-3 M2 18h3v3H2z M19 3h3v3h-3z',
 map:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3z M8 2v17 M16 5v17',
 layers:'M2 7l10-5 10 5-10 5z M3 12l9 5 9-5 M3 17l9 5 9-5',
 folder:'M2 7V5a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z M3 9h18',
 compass:'M12 2a10 10 0 1 0 .01 0z M16.5 7.5l-2.7 6.3-6.3 2.7 2.7-6.3z',
 gps:'M12 5a7 7 0 1 0 .01 0z M12 2v4 M12 18v4 M2 12h4 M18 12h4 M12 10a2 2 0 1 0 .01 0z',
 pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0z M12 8a2 2 0 1 0 .01 0z',
 gate:'M3 4v17 M21 4v17 M3 7h18v9H3z M4 15l16-7',
 trees:'M9 2l5 7h-2l4 6H2l4-6H4z M9 15v6 M17 7l5 8h-3l3 4h-6 M18 19v3',
 water:'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13z M9 15c0 2 1 3 3 3',
 hazard:'M12 3l10 17H2z M12 9v5 M12 17v.5',back:'M19 12H4l7-7 M4 12l7 7',arrow:'M4 12h15l-6-6 M19 12l-6 6', chevron:'M9 5l7 7-7 7',search:'M10 3a7 7 0 1 0 .01 0z M15 15l6 6',sun:'M12 7a5 5 0 1 0 .01 0z M12 1v2 M12 21v2 M1 12h2 M21 12h2 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2',moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',import:'M12 2v12l-5-5 M12 14l5-5 M3 16v5h18v-5',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 .01 0z'
};
export const pinSymbols={pin:'Location',gate:'Access gate',trees:'Planting',water:'Watercourse',hazard:'Hazard'};
export function icon(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[key]||paths.pin)+'"/></svg>';}
