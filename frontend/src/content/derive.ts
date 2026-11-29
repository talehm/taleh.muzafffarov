import type { District, DistrictItem } from '../types/city';

/** Items marked "[P]" in the CMS are placeholders and stay hidden from visitors. */
export const isPlaceholder = (it: DistrictItem) => /\[P\]/.test(it.label) || /\[P\]/.test(it.meta);
export const realItems = (d: District | null | undefined) => (d?.items ?? []).filter(it => !isPlaceholder(it));

/** "2016 → 2017", "2020 → now · Vue, Node", "2015" → { from, to } (to = null for "now"). */
export function parseYears(meta: string): { from: number; to: number | null } | null {
  const m = meta.match(/(\d{4})\s*(?:→\s*(\d{4}|now))?/);
  if (!m) return null;
  const from = +m[1];
  if (!m[2]) return { from, to: from };
  return { from, to: m[2] === 'now' ? null : +m[2] };
}
export const yearsLabel = (meta: string) => {
  const y = parseYears(meta);
  if (!y) return '';
  return y.to === y.from ? String(y.from) : `${y.from} → ${y.to ?? 'now'}`;
};

const split = (s: string) => s.split(/[·,]/).map(x => x.trim()).filter(Boolean);

/** Skills of an item: the skills field, else the part of meta after the years. */
export function skillsOf(it: DistrictItem): string[] {
  if (it.skills) return split(it.skills);
  const parts = it.meta.split('·').map(p => p.trim());
  if (parts.length > 1 && parseYears(parts[0])) return split(parts.slice(1).join(','));
  return [];
}

/** Technology Park items list the skills themselves ("Vue.js · React · …"). */
export function facilitySkills(d: District | undefined): { group: string; skills: string[] }[] {
  return realItems(d).map(it => ({ group: it.label.replace(/ Center| Yard/, ''), skills: split(it.meta) }));
}

/** Loose skill matching: "Vue" ↔ "Vue.js", "Node" ↔ "Node.js", "C#/.NET" ↔ "C#" / ".NET". */
export function skillMatch(a: string, b: string) {
  const n = (s: string) => s.toLowerCase().replace(/\.js$/, '').replace(/\s+/g, '');
  const x = n(a), y = n(b);
  if (x === y) return true;
  const parts = (s: string) => s.split('/').map(p => p.replace(/^\./, ''));
  return parts(x).some(p => parts(y).includes(p));
}

export interface Contact { email: string | null; links: { label: string; url: string }[]; languages: string | null; role: string | null; roleNote: string | null }

/** The City Entrance items hold the contact facts ("Contact", "Links", "Languages"). */
export function contactFrom(gate: District | undefined): Contact {
  const find = (k: string) => gate?.items.find(i => i.label.toLowerCase() === k)?.meta ?? null;
  const links = (find('links') ?? '').split('·').map(s => s.trim()).filter(Boolean).map(s => ({
    label: /linkedin/.test(s) ? 'LinkedIn' : /github/.test(s) ? 'GitHub' : s,
    url: /^https?:/.test(s) ? s : `https://${s}`,
    text: s,
  }));
  const first = gate?.items[0];
  return {
    email: find('contact'),
    links: links.map(({ label, url }) => ({ label, url })),
    languages: find('languages'),
    role: first && !/contact|languages|links|cv/i.test(first.label) ? first.label : null,
    roleNote: first?.meta ?? null,
  };
}

/** Word-overlap match between a CMS item label and a 3D building name. */
export function matchBuilding(label: string, names: string[], index: number): string | null {
  if (!names.length) return null;
  const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9#.+ ]/g, ' ').split(/\s+/).filter(w => w.length > 2));
  const lw = words(label.split(':')[0]);
  let best = -1, pick: string | null = null;
  names.forEach(n => {
    const nw = words(n.split('—')[0]); let score = 0;
    lw.forEach(w => { if (nw.has(w) || [...nw].some(x => x.startsWith(w.slice(0, 5)))) score++; });
    if (score > best) { best = score; pick = n; }
  });
  return best > 0 ? pick : names[Math.min(index, names.length - 1)];
}

// ---- role fit ----
export const ROLES: Record<string, string[]> = {
  'Frontend': ['vue', 'react', 'typescript', 'redux', 'sass', 'frontend', 'web engineering', 'full stack'],
  'Backend': ['node', 'express', 'c#', '.net', 'python', 'go', 'mongodb', 'mysql', 'rabbitmq', 'backend', 'full stack'],
  'Full-stack': ['full stack', 'vue', 'react', 'node', 'c#', '.net', 'typescript', 'web engineering', 'frontend', 'backend'],
  'Network & DevOps': ['network', 'cisco', 'ccna', 'zabbix', 'linux', 'docker', 'kubernetes', 'aws', 'devops', 'data center', 'field engineer'],
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Whole-word, case-insensitive keyword test ("go" must not match "google"). */
export function hasKeyword(text: string, k: string) {
  return new RegExp(`(^|[^a-z0-9#])${esc(k.toLowerCase())}($|[^a-z0-9#])`).test(text.toLowerCase());
}
export function itemText(it: DistrictItem) { return `${it.label} ${it.meta} ${it.skills ?? ''}`; }
/** Best role for a pasted job description, by how many of each role's keywords it mentions. */
export function roleFromText(text: string): { role: string; found: string[] } | null {
  let best: { role: string; found: string[] } | null = null;
  for (const [role, keys] of Object.entries(ROLES)) {
    const found = keys.filter(k => hasKeyword(text, k));
    if (found.length && (!best || found.length > best.found.length)) best = { role, found };
  }
  return best;
}
