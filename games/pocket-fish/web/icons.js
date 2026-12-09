const paths={
  buoy:'<path d="m15 2-2 5m-2 9-2 6m3-15c-2-.6-4 1.6-5 4.8s.1 5.1 2.4 5.8 4.3-1.3 5.2-4.3S14.4 7.6 12 7Z"/><path d="m8 12 6 2"/>',
  book:'<path d="M12 6c-3-2.5-6-3-10-2v14c4-1 7-.4 10 2 3-2.4 6-3 10-2V4c-4-1-7-.5-10 2Zm0 0v14"/>',
  tank:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M3 8q3-2 6 0t6 0 6 0m-14 5q3-3 6 0-3 4-6 0Zm6 0 3-2v4Z"/>',
  volume:'<path d="M3 9h4l5-4v14l-5-4H3Zm13-1q5 4 0 8m3-11q8 7 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6"/>',
  pad:'<path d="M7 7h10c4 0 5 6 5 10 0 3-3 3-6-1H8c-3 4-6 4-6 1 0-4 1-10 5-10Z"/><path d="M7 9v5m-2.5-2.5h5m6 1 .1 0m2-3 .1 0"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  moon:'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>',
  layers:'<path d="m2 8 10-5 10 5-10 5Zm0 4 10 5 10-5M2 16l10 5 10-5"/>',
  cycle:'<path d="M4 9a8 8 0 0 1 14-3l2 3M20 4v5h-5m5 6a8 8 0 0 1-14 3l-2-3m0 5v-5h5"/>',
  cast:'<path d="M3 21 17 5q3-4 4-2l-2 10q0 4-3 4-3 0-2.5-3l1 1M4 20l3-2"/>',
  feed:'<path d="m4 4 10-1 4 8-8 4Z"/><circle cx="15" cy="18" r="1"/><circle cx="20" cy="15" r="1"/><circle cx="19" cy="21" r=".6"/>',
  move:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
  check:'<path d="m5 12 4 4L19 6"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',
  mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 3v6"/>',
  fish:'<path d="M2 12s7-11 15-2l5-4v12l-5-4c-8 8-15-2-15-2Z"/><circle cx="7" cy="11" r=".7"/>'
};
export const icon=id=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(paths[id]||'')+'</svg>';
export const logo='<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="1" y="1" width="46" height="46" rx="13" fill="#244c3e"/><g stroke="#e8ecd6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 27c5-11 14-16 23-13l8-5-2 10 6 4-10 1c-6 9-15 11-25 3Z" stroke-width="1.7"/><path d="M17 18c4 2 4 8 1 12m3-14 3-5 5 2m-6 16 1 4 5-6m-8-6q4 1 10-1M9 35q5-3 10-1t10 0 9-1" stroke-width="1.2"/><circle cx="13" cy="24" r="1.4" fill="#e8ecd6" stroke="none"/></g></svg>';
