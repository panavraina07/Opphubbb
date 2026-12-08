import { CategoryKey } from '../types/opportunity';

export interface ThemePalette {
  mode: 'dark' | 'light';
  bg: string;
  bgAlt: string;
  bgRaised: string;
  bgOverlay: string;
  border: string;
  borderHover: string;
  text: string;
  textDim: string;
  amber: string;
  coral: string;
  plum: string;
  teal: string;
  gradient: readonly [string, string, string];
  categories: Record<CategoryKey, string>;
}

/**
 * Color tokens mirrored directly from opphubb/frontend/css/variables.css.
 * Edit values here to re-skin the entire app.
 */
export const DARK_PALETTE: ThemePalette = {
  mode: 'dark',
  bg: '#0B0718',
  bgAlt: '#150E28',
  bgRaised: '#1E1636',
  bgOverlay: 'rgba(11, 7, 24, 0.82)',
  border: '#2C2148',
  borderHover: '#45346B',
  text: '#F5EEE2',
  textDim: '#A296B8',
  amber: '#FFC46B',
  coral: '#FF7A5C',
  plum: '#B37CFF',
  teal: '#46E4C4',
  gradient: ['#FFC46B', '#FF7A5C', '#B37CFF'],
  categories: {
    scholarship: '#FFC46B',
    internship: '#46E4C4',
    hackathon: '#FF7A5C',
    workshop: '#B37CFF',
    competition: '#FF8FB1',
    government: '#6BCBFF',
  },
};

export const LIGHT_PALETTE: ThemePalette = {
  mode: 'light',
  bg: '#EEF2F8',
  bgAlt: '#FFFFFF',
  bgRaised: '#DDE5F0',
  bgOverlay: 'rgba(238, 242, 248, 0.88)',
  border: '#CFD9E8',
  borderHover: '#A5B4CC',
  text: '#0A1628',
  textDim: '#5A6A82',
  amber: '#E87A2E',
  coral: '#D6336C',
  plum: '#4338CA',
  teal: '#0F766E',
  gradient: ['#4338CA', '#D6336C', '#E87A2E'],
  categories: {
    scholarship: '#B45309',
    internship: '#0F766E',
    hackathon: '#C2410C',
    workshop: '#4338CA',
    competition: '#BE185D',
    government: '#0369A1',
  },
};

export const RADII = {
  sm: 12,
  md: 16,
  lg: 20,
  pill: 999,
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
};
