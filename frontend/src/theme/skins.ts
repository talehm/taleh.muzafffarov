export type SkinId = 'A' | 'B';

export interface Skin {
  panel: string;
  panelSolid: string;
  ink: string;
  sub: string;
  line: string;
  accent: string;
  accentInk: string;
  alt: string;
  display: string;
  body: string;
  mono: string;
  radius: string;
}

/** 1a "Blueprint Atelier" (day) and 1b "Night Shift" — values from the design. */
export const SKINS: Record<SkinId, Skin> = {
  A: {
    panel: 'rgba(246,242,233,0.94)', panelSolid: '#F6F2E9', ink: '#1B2A3A', sub: '#5B6675', line: '#DDD5C4',
    accent: '#2F6FED', accentInk: '#FFFFFF', alt: '#F2A93B',
    display: "'Bricolage Grotesque',sans-serif", body: "'Manrope',sans-serif", mono: "'JetBrains Mono',monospace", radius: '14px',
  },
  B: {
    panel: 'rgba(15,23,32,0.82)', panelSolid: '#121C27', ink: '#EAF0F6', sub: '#8EA0B4', line: 'rgba(255,255,255,0.12)',
    accent: '#FFB547', accentInk: '#0F1720', alt: '#3DD6B5',
    display: "'Unbounded',sans-serif", body: "'Manrope',sans-serif", mono: "'JetBrains Mono',monospace", radius: '10px',
  },
};

/** Exposes the skin as CSS custom properties so components style with var(--k-*). */
export function skinVars(k: Skin): Record<string, string> {
  return {
    '--k-panel': k.panel, '--k-panel-solid': k.panelSolid, '--k-ink': k.ink, '--k-sub': k.sub, '--k-line': k.line,
    '--k-accent': k.accent, '--k-accent-ink': k.accentInk, '--k-alt': k.alt,
    '--k-display': k.display, '--k-body': k.body, '--k-mono': k.mono, '--k-radius': k.radius,
  };
}
