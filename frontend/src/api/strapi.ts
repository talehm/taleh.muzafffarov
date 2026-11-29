import type { CityContent, District, DistrictItem, Milestone, Profile, Tour } from '../types/city';

const API_URL = (import.meta.env.VITE_STRAPI_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:1337';
const API_TOKEN = import.meta.env.VITE_STRAPI_TOKEN as string | undefined;

interface StrapiList<T> {
  data: T[];
}
interface StrapiSingle<T> {
  data: T | null;
}

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${API_URL}/api/${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url, {
    headers: API_TOKEN ? { Authorization: `Bearer ${API_TOKEN}` } : undefined,
  });
  if (!res.ok) throw new Error(`Strapi ${path} → ${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

/** Turns a Strapi media URL ("/uploads/…") into an absolute one. */
export function mediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return /^https?:\/\//.test(url) ? url : `${API_URL}${url}`;
}

interface RawDistrict extends Omit<District, 'items'> {
  items?: (Omit<DistrictItem, 'meta'> & { meta: string | null })[];
}
interface RawTour extends Omit<Tour, 'stops'> {
  stops?: { district?: { slug: string } | null }[];
}
interface RawProfile extends Omit<Profile, 'cvUrl'> {
  cv?: { url: string } | null;
}

export async function fetchCityContent(): Promise<CityContent> {
  const [profileRes, districtsRes, toursRes, milestonesRes] = await Promise.all([
    get<StrapiSingle<RawProfile>>('profile', { 'populate[cv][fields][0]': 'url' }),
    get<StrapiList<RawDistrict>>('districts', {
      'populate[items]': 'true',
      'sort[0]': 'dockOrder:asc',
      'pagination[pageSize]': '100',
    }),
    get<StrapiList<RawTour>>('tours', {
      'populate[stops][populate][district][fields][0]': 'slug',
      'sort[0]': 'order:asc',
      'pagination[pageSize]': '100',
    }),
    get<StrapiList<Milestone>>('milestones', { 'sort[0]': 'year:asc', 'pagination[pageSize]': '100' }),
  ]);

  if (!profileRes.data) throw new Error('Strapi profile is empty: run the seed or fill it in the admin.');
  const { cv, ...profile } = profileRes.data;

  return {
    profile: { ...profile, cvUrl: mediaUrl(cv?.url) },
    districts: districtsRes.data.map(({ items, ...d }) => ({
      ...d,
      items: (items ?? []).map(i => ({
        label: i.label, meta: i.meta ?? '', skills: i.skills ?? null,
        problem: i.problem ?? null, built: i.built ?? null, result: i.result ?? null,
        link: i.link ?? null, linkLabel: i.linkLabel ?? null,
      })),
    })),
    tours: toursRes.data.map(({ stops, ...t }) => ({
      ...t,
      stops: (stops ?? []).map(s => s.district?.slug).filter((s): s is string => !!s),
    })),
    milestones: milestonesRes.data.map(m => ({ year: m.year, text: m.text })),
  };
}
