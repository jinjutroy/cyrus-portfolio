import type { AppState, AppStore } from './state/store.js';

declare global {
  interface Window {
    /** dev only: play with state from the console, e.g. yen.goTo(2) */
    yen?: AppState;
    yenStore?: AppStore;
    /** test hook, ?debugctx=1: the scene context and camera, for screenshots */
    __ctx?: unknown;
  }
}
