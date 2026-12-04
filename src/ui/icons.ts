// Small inline SVG icons (24x24, stroke = currentColor)
const svg = (d: string) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  auto: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  day: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  sunset: svg('<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 9v3M4.2 10.2l1.4 1.4M2 18h20M19.8 10.2l-1.4 1.4M22 22H2"/>'),
  night: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  cab: svg('<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14M9 21l-2-4M15 21l2-4"/><circle cx="9" cy="13.5" r=".5"/><circle cx="15" cy="13.5" r=".5"/>'),
  play: svg('<path d="M7 4l13 8-13 8z"/>'),
  pause: svg('<path d="M8 5v14M16 5v14"/>'),
};
