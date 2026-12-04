/**
 * HTML and text for everything a recruiter, a search engine or an AI assistant needs to read.
 * Pure functions of the data files: the build writes this HTML straight into index.html (so it is
 * crawlable without JavaScript and without the 3D canvas), and the page renders the same markup at runtime.
 */
import type { Fact, Profile, Station } from '../types.js';

const ext = ' target="_blank" rel="noopener"';
// transit-map style icons (24x24, stroke = currentColor), one per kind of info
const ic = (d: string) => `<svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const MAPICONS: Record<string, string> = {
  Name: ic('<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M9 9.5h6M9 13h4"/>'),
  Role: ic('<rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M8 20l2-4M16 20l-2-4"/><circle cx="9" cy="13" r=".6"/><circle cx="15" cy="13" r=".6"/>'),
  Experience: ic('<path d="M4 20 20 4"/><path d="M6 14l4 4M10 10l4 4M14 6l4 4"/>'),
  Now: ic('<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'),
  Location: ic('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  Education: ic('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>'),
  Languages: ic('<path d="M4 5h11v8H9l-4 3v-3H4z"/><path d="M15 9h5v7h-1v3l-3-3h-4v-3"/>'),
  Email: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
  LinkedIn: ic('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v6M8 7v.01M12 16v-6M12 13a2.5 2.5 0 0 1 5 0v3"/>'),
  CV: ic('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>'),
  projects: ic('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
  skills: ic('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>'),
  line: ic('<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H14a4 4 0 0 1 0 8h-4a4 4 0 0 0 0 8"/>'),
};
const fact = (profile: Profile, label: string): Partial<Fact> => profile.facts.find(f => f.label === label) || {};

/** A project for the Top projects list: title, description, link, and the station (i) and tab (j) that tell its story. */
export interface ProjectItem { t: string; d?: string; url?: string; i: number; j: number }

export function projectsOf(stations: Station[]) {
  const out: ProjectItem[] = [];
  stations.forEach((s, i) => {
    if (s.project) out.push({ t: s.title, d: s.summary, url: s.url, i, j: 0 });
    (s.tabs || []).forEach((t, j) => { if (t.project) out.push({ t: `${s.name}: ${t.name}`, d: t.summary, url: t.url, i, j }); });
  });
  return out.reverse();
}

export const introHTML = (p: Profile) => `<h1>${p.headline}</h1><p class="role">${p.role}</p><p>${p.intro}</p>`;

export const ctaHTML = (p: Profile) => `<a class="btn pri" href="${fact(p, 'Email').href}">Email me</a><a class="btn" href="${fact(p, 'CV').href}"${ext}>View CV (PDF)</a><a class="btn" href="${fact(p, 'LinkedIn').href}"${ext}>LinkedIn</a><button class="btn" id="copy" type="button">Copy email</button>`;

export const factsHTML = (p: Profile) => p.facts.map(f =>
  `<dt>${MAPICONS[f.label] || ''}${f.label}</dt><dd${f.email ? ' id="mail"' : ''}>${f.href ? `<a href="${f.href}"${/^https?:/.test(f.href) ? ext : ''}>${f.value}</a>` : f.value}</dd>`).join('');

export const skillsHTML = (p: Profile) => p.skillGroups.map(g => `<dt>${g.name}</dt><dd>${g.items.map(x => `<span class="chip">${x}</span>`).join('')}</dd>`).join('');

export const experienceHTML = (p: Profile) => p.experience.map(e =>
  `<li${e.end ? '' : ' class="now"'}><p class="when"><time datetime="${e.start}">${e.dates.split(' to ')[0]}</time> to ${e.end ? `<time datetime="${e.end}">${e.dates.split(' to ')[1]}</time>` : 'now'}</p><h4>${e.title} <span>· ${e.company}</span></h4><p>${e.summary}</p><button class="link" type="button" data-i="${e.station}" data-j="${e.tab || 0}">See on the map</button></li>`).join('')
  + `<li class="edu"><p class="when">${p.education.dates}</p><h4>${p.education.field} <span>· ${p.education.school}</span></h4></li>`;

export const projectsHTML = (stations: Station[]) => projectsOf(stations).map(x =>
  `<article><b>${x.url ? `<a href="${x.url}"${ext}>${x.t}</a>` : x.t}</b><p>${x.d}</p><button class="link" type="button" data-i="${x.i}" data-j="${x.j}">See on the map</button></article>`).join('');

export const footerHTML = (p: Profile) => `
   <div class="thanks"><span class="tk" aria-hidden="true">Y</span><div><h2>Thanks for riding along</h2><p>Thank you for taking the time to look through my portfolio and CV. If the next stop could be your team, I would love to hear from you.</p></div></div>
   <div class="who"><b>${fact(p, 'Name').value}</b><span>${p.role}</span><span>${fact(p, 'Location').value || ''}</span></div>
   <nav class="links" aria-label="Contact">
    <a href="${fact(p, 'Email').href}">Email</a>
    <a href="${fact(p, 'LinkedIn').href}"${ext}>LinkedIn</a>
    <a href="${fact(p, 'CV').href}"${ext}>CV (PDF)</a>
    <a href="#" class="top">Ride again ↑</a>
   </nav>
   <p class="copy">${p.footer}</p>`;

const strip = (s?: string) => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const plainName = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

/** schema.org data: a profile page about a person, with work history, education, skills and links. */
export function jsonLd(p: Profile, stations: Station[], url?: string) {
  const name = fact(p, 'Name').value ?? '', skills = p.skillGroups.flatMap(g => g.items);
  const person: Record<string, unknown> = {
    '@type': 'Person', '@id': (url || '') + '#person', name, alternateName: plainName(name),
    jobTitle: 'Software Engineer (Frontend)', description: p.summary,
    email: fact(p, 'Email').href, sameAs: [fact(p, 'LinkedIn').href],
    address: { '@type': 'PostalAddress', addressLocality: 'Ho Chi Minh City', addressCountry: 'VN' },
    worksFor: { '@type': 'Organization', name: p.experience[0].company },
    alumniOf: { '@type': 'CollegeOrUniversity', name: p.education.school },
    knowsAbout: skills, knowsLanguage: ['vi', 'en'],
    hasOccupation: { '@type': 'Occupation', name: 'Frontend Engineer', skills: skills.join(', '),
      occupationLocation: { '@type': 'City', name: 'Ho Chi Minh City' } },
    subjectOf: { '@type': 'DigitalDocument', name: `${name} CV (PDF)`, url: fact(p, 'CV').href, encodingFormat: 'application/pdf' },
  };
  if (url) person.url = url;
  const work = p.experience.map(e => ({ '@type': 'OrganizationRole', roleName: e.title, startDate: e.start, ...(e.end ? { endDate: e.end } : {}),
    description: e.summary, worksFor: { '@type': 'Organization', name: e.company } }));
  const projects = projectsOf(stations).map(x => ({ '@type': 'CreativeWork', name: x.t, description: strip(x.d), ...(x.url ? { url: x.url } : {}), creator: { '@id': person['@id'] } }));
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ProfilePage', name: `${name} · Frontend Engineer Portfolio`, description: p.summary, inLanguage: 'en', ...(url ? { url } : {}), mainEntity: { '@id': person['@id'] } },
    person, { '@type': 'ItemList', name: 'Work history', itemListElement: work.map((w, k) => ({ '@type': 'ListItem', position: k + 1, item: w })) },
    ...projects,
  ] };
}

/** llms.txt: a plain summary for AI assistants and crawlers that read text, not canvases. */
export function llmsTxt(p: Profile, stations: Station[], url?: string) {
  const f = (l: string) => fact(p, l);
  return `# ${f('Name').value} (${plainName(f('Name').value ?? '')}): Frontend Engineer

> ${p.summary}

${url ? `Portfolio: ${url}\n` : ''}Email: ${f('Email').value}
LinkedIn: ${f('LinkedIn').href}
CV (PDF): ${f('CV').href}
Location: ${f('Location').value}
Languages: ${f('Languages').value}

## Experience
${p.experience.map(e => `- ${e.title}, ${e.company} (${e.dates}): ${e.summary}`).join('\n')}

## Selected projects
${projectsOf(stations).map(x => `- ${x.t}${x.url ? ` (${x.url})` : ''}: ${strip(x.d)}`).join('\n')}

## Skills
${p.skillGroups.map(g => `- ${g.name}: ${g.items.join(', ')}`).join('\n')}

## Education
- ${p.education.field}, ${p.education.school} (${p.education.dates})
`;
}
