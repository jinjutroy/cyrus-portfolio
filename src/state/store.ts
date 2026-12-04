import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Station } from '../types';

export const SKY_MODES = ['auto', 'day', 'sunset', 'night'] as const;
export type SkyMode = (typeof SKY_MODES)[number];

export interface AppState {
  /** index of the current station */
  station: number;
  /** open tab at a station that has tabs */
  tab: number;
  visited: Set<number>;
  /** keys "station:tab" */
  visitedTabs: Set<string>;
  /** bumps on every goTo, so the scene reacts even to the same station */
  rideId: number;
  skyMode: SkyMode;
  skyLabel: string;
  cabView: boolean;
  autoTour: boolean;
  trainMoving: boolean;
  /** station the current ride started from */
  rideFrom: number;
  /** ride progress 0..1, written by the scene while the train moves (rounded to 1%) */
  rideP: number;

  goTo(i: number): void;
  next(): void;
  prev(): void;
  setTab(j: number): void;
  setSky(mode: string): void;
  cycleSky(): void;
  setCab(on: boolean): void;
  toggleCab(): void;
  setTour(on: boolean): void;
  toggleTour(): void;
}

export type AppStore = StoreApi<AppState>;

const isSky = (m: string): m is SkyMode => (SKY_MODES as readonly string[]).includes(m);

/**
 * One store for everything the UI and the 3D scene share.
 * Per-frame values (train position, camera angles) stay inside the scene.
 */
export function createAppStore(stations: Station[]): AppStore {
  const N = stations.length;
  const tabCount = (i: number) => stations[i]?.tabs?.length ?? 0;

  return createStore<AppState>((set, get) => ({
    station: 0,
    tab: 0,
    visited: new Set([0]),
    visitedTabs: new Set(stations[0]?.tabs ? ['0:0'] : []),
    rideId: 0,
    skyMode: 'auto',
    skyLabel: 'Sky: live',
    cabView: false,
    autoTour: false,
    trainMoving: false,
    rideFrom: 0,
    rideP: 1,

    goTo(i) {
      if (i < 0 || i >= N) return;
      const s = get();
      // the train only runs forward: going back starts a new journey from the first stop, so the tickets are cleared
      const fresh = i < s.station;
      const visited = fresh ? new Set([0, i]) : new Set(s.visited).add(i);
      const tab = s.station !== i ? 0 : s.tab;
      const baseTabs = fresh ? new Set<string>() : s.visitedTabs;
      const visitedTabs = tabCount(i) ? new Set(baseTabs).add(`${i}:${tab}`) : baseTabs;
      set({ station: i, tab, visited, visitedTabs, rideId: s.rideId + 1, rideFrom: fresh ? 0 : s.station });
    },
    next() { const s = get(); s.goTo(s.station < N - 1 ? s.station + 1 : 0); },
    prev() { const s = get(); s.goTo(s.station - 1); },
    setTab(j) {
      const s = get();
      if (j < 0 || j >= tabCount(s.station)) return;
      set({ tab: j, visitedTabs: new Set(s.visitedTabs).add(`${s.station}:${j}`) });
    },
    setSky(mode) { if (isSky(mode)) set({ skyMode: mode }); },
    cycleSky() { const s = get(); set({ skyMode: SKY_MODES[(SKY_MODES.indexOf(s.skyMode) + 1) % SKY_MODES.length] }); },
    setCab(on) { set({ cabView: !!on }); },
    toggleCab() { set({ cabView: !get().cabView }); },
    setTour(on) { set({ autoTour: !!on }); },
    toggleTour() { set({ autoTour: !get().autoTour }); },
  }));
}

/** Read ?station=3&sky=night&cab=1&tour=1 (station is 1-based or an id) and apply it. */
export function applyUrlState(store: AppStore, stations: Station[]): void {
  const q = new URLSearchParams(location.search);
  const s = store.getState();
  const st = q.get('station');
  if (st) {
    const byId = stations.findIndex(x => x.id === st);
    const i = byId >= 0 ? byId : parseInt(st, 10) - 1;
    if (i >= 0) s.goTo(i);
  }
  const tab = q.get('tab'), sky = q.get('sky');
  if (tab) s.setTab(parseInt(tab, 10) - 1);
  if (sky) s.setSky(sky === 'live' ? 'auto' : sky);
  if (q.get('cab') === '1') s.setCab(true);
  if (q.get('tour') === '1') s.setTour(true);
}
