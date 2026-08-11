import type {Rarity} from '../theme';

export type {Rarity};

export interface CatCard {
  id: string;
  name: string;
  rarity: Rarity;
  /** Overall rating shown top-left; rolled on capture / rarity upgrade */
  score?: number;
  /** Display photo — prefer permanent local file on this device */
  imageUri?: string;
  /** Permanent on-device copy (survives cache wipes) */
  localImageUri?: string;
  /** HTTPS /media URL for multiplayer trades */
  remoteImageUri?: string;
  /** Compressed data-URI backup — always displayable */
  imageDataUri?: string;
  /** Untouched camera photo — for "orijinali gör" */
  originalImageUri?: string;
  emoji: string;
  level: number;
  maxLevel: number;
  stats: {
    charm: number;
    stealth: number;
    luck: number;
  };
  capturedAt: string;
  locationLabel?: string;
}

export interface PrismPackage {
  id: string;
  name: string;
  prisms: number;
  priceLabel: string;
  badge?: string;
  accent: 'coral' | 'turquoise' | 'legendary';
  emoji: string;
}

export interface MapPin {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  rarity: Rarity;
}

export interface UnchartedZone {
  id: string;
  latitude: number;
  longitude: number;
  radius: number;
  label: string;
}

export type RarityFilter = 'all' | Rarity;
