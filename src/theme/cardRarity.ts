import type {Rarity} from './index';

export interface CardRarityVisual {
  label: string;
  letter: string;
  frameColors: string[];
  frameLocations?: number[];
  bodyColors: string[];
  bodyLocations?: number[];
  windowBorderColors: string[];
  windowBorderLocations?: number[];
  glowColor: string;
  titleColor: string;
  metaColor: string;
  flavorColor: string;
  powerColor: string;
  powerBg: string;
  faceGradient?: string[];
  glowPulse: boolean;
  crystals: boolean;
  holo: boolean;
  flavorText: string;
}

export const CARD_RARITY: Record<Rarity, CardRarityVisual> = {
  common: {
    label: 'COMMON',
    letter: 'C',
    frameColors: ['#D6DADE', '#9AA2AA', '#ECEFF1', '#8F979E'],
    frameLocations: [0, 0.38, 0.62, 1],
    bodyColors: ['#F2F3F5', '#E5E7EA', '#D5D8DC'],
    bodyLocations: [0, 0.5, 1],
    windowBorderColors: ['#FFFFFF', '#A9B0B7', '#F1F3F5'],
    windowBorderLocations: [0, 0.55, 1],
    glowColor: 'rgba(120, 130, 140, 0.28)',
    titleColor: '#1A1D21',
    metaColor: '#3A4046',
    flavorColor: '#5A6168',
    powerColor: '#1A1D21',
    powerBg: 'rgba(255,255,255,0.55)',
    glowPulse: false,
    crystals: false,
    holo: false,
    flavorText: 'A quiet moment, kept as it was.',
  },
  rare: {
    label: 'RARE',
    letter: 'R',
    frameColors: ['#F0C08A', '#A8672C', '#6EE6EA', '#C78843', '#35B8C4'],
    frameLocations: [0, 0.3, 0.55, 0.78, 1],
    bodyColors: ['#0F2A30', '#123C44', '#1A2A28'],
    bodyLocations: [0, 0.45, 1],
    windowBorderColors: ['#7CF0F5', '#B9793A', '#E8C9A0'],
    windowBorderLocations: [0, 0.55, 1],
    glowColor: 'rgba(64, 208, 220, 0.4)',
    titleColor: '#F5FBFC',
    metaColor: '#E8C9A0',
    flavorColor: '#9AD8DC',
    powerColor: '#7CF0F5',
    powerBg: 'rgba(15,58,66,0.85)',
    faceGradient: [
      'rgba(110,230,234,0.12)',
      'transparent',
      'rgba(240,192,138,0.1)',
    ],
    glowPulse: false,
    crystals: false,
    holo: false,
    flavorText: 'Bronze light caught the edge of the frame.',
  },
  epic: {
    label: 'EPIC',
    letter: 'E',
    frameColors: ['#F472D0', '#7B2FF7', '#FF4FD8', '#4C1D95', '#FF7AE0'],
    frameLocations: [0, 0.34, 0.58, 0.82, 1],
    bodyColors: ['#1B0733', '#2D0B52', '#14041F'],
    bodyLocations: [0, 0.46, 1],
    windowBorderColors: ['#FF86E4', '#7B2FF7', '#FFB4F0'],
    windowBorderLocations: [0, 0.52, 1],
    glowColor: 'rgba(232, 80, 214, 0.55)',
    titleColor: '#FFF0FB',
    metaColor: '#FF86E4',
    flavorColor: '#D48BFF',
    powerColor: '#FFB4F0',
    powerBg: 'rgba(45,11,82,0.9)',
    faceGradient: ['rgba(255,79,216,0.15)', 'transparent'],
    glowPulse: true,
    crystals: false,
    holo: false,
    flavorText: 'Neon veins hum beneath the ink.',
  },
  legendary: {
    label: 'LEGENDARY',
    letter: 'L',
    frameColors: [
      '#FFE9A8',
      '#C9962F',
      '#1B3A8C',
      '#A97C1C',
      '#FFDF8A',
      '#071A4D',
    ],
    frameLocations: [0, 0.22, 0.44, 0.66, 0.86, 1],
    bodyColors: ['#071A4D', '#0D2A7A', '#041033'],
    bodyLocations: [0, 0.4, 1],
    windowBorderColors: ['#FFF3C4', '#C99A2E', '#FFE8A3'],
    windowBorderLocations: [0, 0.5, 1],
    glowColor: 'rgba(255, 205, 90, 0.55)',
    titleColor: '#FFFFFF',
    metaColor: '#FFDF8A',
    flavorColor: '#C9962F',
    powerColor: '#FFE9A8',
    powerBg: 'rgba(7,26,77,0.9)',
    faceGradient: ['rgba(255,233,168,0.12)', 'transparent'],
    glowPulse: false,
    crystals: true,
    holo: false,
    flavorText: 'Full-art memory — the scene spills past the frame.',
  },
  iconic: {
    label: 'ICONIC',
    letter: 'I',
    frameColors: [
      '#FFF8E1',
      '#8EF0FF',
      '#B28CFF',
      '#FF8AD4',
      '#FFD98A',
      '#7DFFD0',
      '#9EC2FF',
      '#FFF8E1',
    ],
    frameLocations: [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1],
    bodyColors: ['#08080C', '#14121C', '#05050A'],
    bodyLocations: [0, 0.44, 1],
    windowBorderColors: [
      '#FFF6D6',
      '#9FF0FF',
      '#C9A5FF',
      '#FFA5E0',
      '#FFE3A5',
      '#A5FFE0',
      '#FFF6D6',
    ],
    windowBorderLocations: [0, 0.18, 0.34, 0.5, 0.68, 0.84, 1],
    glowColor: 'rgba(255, 235, 180, 0.48)',
    titleColor: '#FFFFFF',
    metaColor: '#F5F5F7',
    flavorColor: '#B28CFF',
    powerColor: '#FFFFFF',
    powerBg: 'rgba(255,255,255,0.12)',
    glowPulse: false,
    crystals: false,
    holo: true,
    flavorText: 'Rainbow rare — tilt the world and the colors follow.',
  },
};

export function getCardRarity(rarity: Rarity): CardRarityVisual {
  return CARD_RARITY[rarity];
}
