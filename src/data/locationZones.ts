import * as Location from 'expo-location';
import {EXPLORE_ZONES, pickRandomZone, type ExploreZoneId} from './quests';

/**
 * Map GPS to a stable zone cell (~2km grid). Same place → same zone;
 * moving between cells unlocks “3 farklı bölge” without fake randomness.
 */
export function zoneFromCoords(lat: number, lng: number): ExploreZoneId {
  const cellLat = Math.floor(lat * 50);
  const cellLng = Math.floor(lng * 50);
  const idx = Math.abs(cellLat * 31 + cellLng) % EXPLORE_ZONES.length;
  return EXPLORE_ZONES[idx].id;
}

export type LocationZoneResult = {
  zoneId: ExploreZoneId;
  fromGps: boolean;
  coords?: {lat: number; lng: number};
};

/** Optional GPS — falls back to random only when permission/coords unavailable */
export async function resolveCaptureZone(): Promise<LocationZoneResult> {
  try {
    const {status} = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {zoneId: pickRandomZone(), fromGps: false};
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    return {
      zoneId: zoneFromCoords(lat, lng),
      fromGps: true,
      coords: {lat, lng},
    };
  } catch {
    return {zoneId: pickRandomZone(), fromGps: false};
  }
}
