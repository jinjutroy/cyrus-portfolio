import { createStore } from 'zustand/vanilla';

export const SKY_MODES = ['auto', 'day', 'sunset', 'night'];

/**
 * One store for everything the UI and the 3D scene share.
 * Per-frame values (train position, camera angles) stay inside the scene.
 */
export function createAppStore(stations) {
  const N = stations.length;
  const tabCount = i => (stations[i]?.tabs ? stations[i].tabs.length : 0);

  return createStore((set, get) => ({
    station: 0,          // index of the current station
    tab: 0,              // open tab at a station that has tabs
    visited: new Set([0]),
    visitedTabs: new Set(stations[0]?.tabs ? ['0:0'] : []), // keys "station:tab"
    rideId: 0,           // bumps on every goTo, so the scene reacts even to the same station
    skyMode: 'auto',     // auto | day | sunset | night
    skyLabel: 'Sky: live',
    cabView: false,
    autoTour: false,
    trainMoving: false,
    rideFrom: 0,         // station the current ride started from
    rideP: 1,            // ride progress 0..1, written by the scene while the train moves (rounded to 1%)

    goTo(i) {
      if (i < 0 || i >= N) return;
      const s = get();
      // back to the first stop starts a new journey: the tickets are cleared
      const fresh = i === 0 && s.station > 0;
      const visited = fresh ? new Set([0]) : new Set(s.visited).add(i);
      const tab = s.station !== i ? 0 : s.tab;
      const baseTabs = fresh ? new Set() : s.visitedTabs;
      const visitedTabs = tabCount(i) ? new Set(baseTabs).add(`${i}:${tab}`) : baseTabs;
      set({ station: i, tab, visited, visitedTabs, rideId: s.rideId + 1, rideFrom: s.station });
    },
    next() { const s = get(); s.goTo(s.station < N - 1 ? s.station + 1 : 0); },
    prev() { const s = get(); s.goTo(s.station - 1); },
    setTab(j) {
      const s = get();
      if (j < 0 || j >= tabCount(s.station)) return;
      set({ tab: j, visitedTabs: new Set(s.visitedTabs).add(`${s.station}:${j}`) });
    },
    setSky(mode) { if (SKY_MODES.includes(mode)) set({ skyMode: mode }); },
    cycleSky() { const s = get(); set({ skyMode: SKY_MODES[(SKY_MODES.indexOf(s.skyMode) + 1) % SKY_MODES.length] }); },
    setCab(on) { set({ cabView: !!on }); },
    toggleCab() { set({ cabView: !get().cabView }); },
    setTour(on) { set({ autoTour: !!on }); },
    toggleTour() { set({ autoTour: !get().autoTour }); },
  }));
}

/** Read ?station=3&sky=night&cab=1&tour=1 (station is 1-based or an id) and apply it. */
export function applyUrlState(store, stations) {
  const q = new URLSearchParams(location.search);
  const s = store.getState();
  const st = q.get('station');
  if (st) {
    const byId = stations.findIndex(x => x.id === st);
    const i = byId >= 0 ? byId : parseInt(st, 10) - 1;
    if (i >= 0) s.goTo(i);
  }
  if (q.get('tab')) s.setTab(parseInt(q.get('tab'), 10) - 1);
  if (q.get('sky')) s.setSky(q.get('sky') === 'live' ? 'auto' : q.get('sky'));
  if (q.get('cab') === '1') s.setCab(true);
  if (q.get('tour') === '1') s.setTour(true);
}
