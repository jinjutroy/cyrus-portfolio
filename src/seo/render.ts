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

/** A project for the Top projects list: title, company, years, one line, tech, details, and the station (i) and tab (j) that tell its story. */
export interface ProjectItem { t: string; d?: string; url?: string; i: number; j: number; co: string; yrs: string; tech: string[]; body: string; color: string }

const years = (s: Station) => { const y = (s.subtitle || '').match(/\d{4}|now/g) || []; return y.slice(0, 2).join(' – '); };

export function projectsOf(stations: Station[]) {
  // newest company first; inside a company, its projects keep their order (the one led comes first)
  const groups: ProjectItem[][] = [];
  stations.forEach((s, i) => {
    const base = { i, co: s.name, yrs: years(s), color: s.color }, out: ProjectItem[] = [];
    if (s.project) out.push({ ...base, t: s.projectTitle || s.title, d: s.summary, url: s.url, j: 0, tech: s.tech || [], body: s.body || '' });
    (s.tabs || []).forEach((t, j) => { if (t.project) out.push({ ...base, t: t.detailTitle || t.name, d: t.summary, url: t.url, j, tech: t.tech || [], body: t.body }); });
    groups.push(out);
  });
  return groups.reverse().flat();
}

/** intro card: avatar, "Open to work", headline, role and intro; away from the first stop it folds into a bar with Email and CV */
export const introHTML = (p: Profile) => {
  const first = (fact(p, 'Name').value || '').split(' ').pop() || '';
  return `<div class="who"><span class="av" aria-hidden="true">${first.charAt(0)}</span><div class="who-t"><p class="otw"><i aria-hidden="true"></i>Open to work</p><h1>${p.headline}</h1><p class="cname">${first} · ${p.role.split(' · ')[0]}</p></div>`
    + `<p class="qa"><a class="btn pri" href="${fact(p, 'Email').href}">Email</a><a class="btn" href="${fact(p, 'CV').href}"${ext}>CV</a></p></div>`
    + `<p class="role">${p.role}</p><p class="lead-in">${p.intro}</p>`;
};

export const ctaHTML = (p: Profile) => `<a class="btn pri" href="${fact(p, 'Email').href}">Email me</a><a class="btn" href="${fact(p, 'CV').href}"${ext}>View CV (PDF)</a><a class="btn" href="${fact(p, 'LinkedIn').href}"${ext}>LinkedIn</a><a class="btn" href="${fact(p, 'GitHub').href}"${ext}>GitHub</a>`;

/** contact facts are already buttons above, so the quick view lists only the facts a recruiter screens for */
const SHOWN = ['Now', 'Experience', 'Location', 'Education', 'Languages'];
export const factsHTML = (p: Profile) => p.facts.filter(f => SHOWN.includes(f.label)).map(f =>
  `<div><dt>${MAPICONS[f.label] || ''}${f.label}</dt><dd>${f.value}</dd></div>`).join('');

export const mailHTML = (p: Profile) => `<span>${fact(p, 'Email').value}</span><button class="link" id="copy" type="button">Copy email</button>`;

export const skillsHTML = (p: Profile) => {
  const core = p.coreSkills || [];
  return (core.length ? `<div class="core"><dt>Core stack</dt><dd>${core.map(x => `<span class="chip key">${x}</span>`).join('')}</dd></div>` : '')
    + p.skillGroups.map(g => `<div><dt>${g.name}</dt><dd>${g.items.map(x => `<span class="chip${core.includes(x) ? ' key' : ''}">${x}</span>`).join('')}</dd></div>`).join('');
};

const PINI = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>';
/** a metro line down the middle: stops alternate left and right, each date sits across the line from its card */
export const experienceHTML = (p: Profile) => p.experience.map((e, k) =>
  `<li class="${k % 2 ? 'r' : 'l'}${e.end ? '' : ' now'}" style="--row:${k + 1}"><p class="when"><time datetime="${e.start}">${e.dates.split(' to ')[0]}</time> to ${e.end ? `<time datetime="${e.end}">${e.dates.split(' to ')[1]}</time>` : 'now'}</p><div class="xc"><h4>${e.title} <span>· ${e.company}</span></h4><p>${e.summary}</p><button class="link map" type="button" data-i="${e.station}" data-j="${e.tab || 0}">${PINI}See on the map</button></div></li>`).join('')
  + `<li class="${p.experience.length % 2 ? 'r' : 'l'} edu" style="--row:${p.experience.length + 1}"><p class="when">${p.education.dates}</p><div class="xc"><h4>${p.education.field} <span>· ${p.education.school}</span></h4></div></li>`;

/** small cards with what a recruiter scans (name, company, years, one line, stack); the full story opens in a dialog */
export const projectsHTML = (stations: Station[]) => projectsOf(stations).map((x, k) =>
  `<article style="--c:${x.color}"><button class="pc" type="button" data-p="${k}" aria-haspopup="dialog"><span class="pc-co">${x.co} · ${x.yrs}</span><b>${x.t}</b><span class="pc-d">${x.d}</span><span class="pc-tech">${x.tech.slice(0, 3).map(t => `<span class="chip">${t}</span>`).join('')}</span><span class="pc-more">Details →</span></button>`
  + `<div class="pd-src" hidden data-i="${x.i}" data-j="${x.j}" data-url="${x.url || ''}"><p class="kick">${x.co} · ${x.yrs}</p><h3>${x.t}</h3>${x.body}${x.tech.length ? `<p class="pd-tech">${x.tech.map(t => `<span class="chip">${t}</span>`).join('')}</p>` : ''}</div></article>`).join('');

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
