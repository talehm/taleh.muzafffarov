export interface DistrictItem {
  label: string;
  meta: string;
  /** "Vue · Node"; falls back to the stack part of meta. */
  skills?: string | null;
  problem?: string | null;
  built?: string | null;
  result?: string | null;
  link?: string | null;
  linkLabel?: string | null;
}

export interface District {
  /** Matches the district id used by the 3D scene (gate, park, education, …). */
  slug: string;
  name: string;
  code: string;
  role: string;
  color: string;
  icon: string;
  /** true = real CV data, false = placeholder content. */
  isRealData: boolean;
  description: string;
  architecture: string;
  signature: string;
  /** Line Taleh says when a guided tour stops here. */
  subtitle: string;
  dockOrder: number;
  items: DistrictItem[];
}

export interface Tour {
  slug: string;
  name: string;
  order: number;
  stops: string[];
}

export interface Milestone {
  year: number;
  text: string;
}

export interface Profile {
  fullName: string;
  headline: string;
  tagline: string;
  welcomeTitle: string;
  welcomeText: string;
  idleStatus: string;
  currentYear: number;
  timelineStart: number;
  timelineEnd: number;
  cvUrl: string | null;
  /** Lines Taleh says at the entrance, one per line. */
  introLines?: string | null;
  availability?: string | null;
  calendarUrl?: string | null;
  thesisTitle?: string | null;
  thesisAbstract?: string | null;
}

export interface CityContent {
  profile: Profile;
  districts: District[];
  tours: Tour[];
  milestones: Milestone[];
}
