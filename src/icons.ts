const paths: Record<string, string> = {
  yarn: '<circle cx="11" cy="12" r="8"/><path d="M4 10q8 2 11 9M6 6q9 3 12 10M9 4q6 3 10 8M4 15l4-3m-2 6 5-4m6 5q3 4 6 1M14 5l4-4m0 7 4-5"/>',
  book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',
  needles:
    '<path d="m3 21 15-16M21 21 7 5"/><circle cx="19" cy="4" r="2"/><circle cx="5" cy="4" r="2"/>',
  sound: '<path d="m3 9 4 0 5-4v14l-5-4H3zM16 8q5 4 0 8m3-11q8 7 0 14"/>',
  mute: '<path d="m3 9 4 0 5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
  mouse: '<rect x="6" y="2" width="12" height="19" rx="6"/><path d="M12 5v4"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M17 19l-1-4 4-1M4 14l4 1-1 4m10-14-1 4 4 1"/>',
  replay: '<path d="M3 10a9 9 0 1 1 1 8M3 4v6h6"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  play: '<path d="m8 4 12 8-12 8z"/>',
};
export function icon(name: string) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    paths[name] +
    "</svg>"
  );
}
