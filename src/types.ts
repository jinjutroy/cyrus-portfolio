/** Shapes of the content in src/data/*.json. */

export interface StationTab {
  name: string;
  /** board text on the company building */
  sign?: string;
  signColor?: string;
  summary?: string;
  body: string;
  /** listed under Top projects */
  project?: boolean;
  url?: string;
  /** shown on the project card and in the details */
  tech?: string[];
  /** full name in Top projects, when the tab name is short */
  detailTitle?: string;
}

export interface Station {
  id: string;
  name: string;
  short: string;
  /** label colour, CSS hex */
  color: string;
  title: string;
  subtitle?: string;
  /** [x, z] on the island; the station sits at the closest track point */
  anchor: [number, number];
  /** nothing else is built within this radius */
  clearRadius: number;
  scale?: [number, number, number];
  body?: string;
  building?: 'office' | 'kit' | 'tower';
  roofSign?: string;
  tabs?: StationTab[];
  project?: boolean;
  summary?: string;
  url?: string;
  tech?: string[];
  /** name in Top projects (the station title is the job) */
  projectTitle?: string;
}

export interface Fact {
  label: string;
  value: string;
  href?: string;
  email?: boolean;
}

export interface Job {
  company: string;
  title: string;
  /** ISO year-month, e.g. 2023-10 */
  start: string;
  end?: string;
  dates: string;
  summary: string;
  /** station (and tab) that tells this part of the story on the map */
  station: number;
  tab?: number;
}

export interface Profile {
  name: string;
  headline: string;
  role: string;
  intro: string;
  summary: string;
  facts: Fact[];
  experience: Job[];
  education: { school: string; field: string; dates: string };
  /** the skills a recruiter screens for: shown first and larger */
  coreSkills?: string[];
  skillGroups: { name: string; items: string[] }[];
  footer: string;
}
