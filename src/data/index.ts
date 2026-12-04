import type { Profile, Station } from '../types';
import stationsJson from './stations.json';
import profileJson from './profile.json';

/** The content, checked against the types in src/types.ts. */
export const stations = stationsJson as Station[];
export const profile: Profile = profileJson;
