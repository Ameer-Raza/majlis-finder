import { Majlis } from '../types/database';

// Swap this for your real domain once you own one — everything else
// (the web fallback route, assetlinks.json) keys off this one constant.
export const WEB_BASE_URL = 'https://majlisfinder.app';

export function getShareUrl(majlis: Majlis): string {
  return `${WEB_BASE_URL}/m/${majlis.share_id}`;
}

export function getShareMessage(majlis: Majlis): string {
  const anjumanNames = (majlis.anjumans ?? []).map((a) => a.name).join(', ');
  const lines = [
    majlis.title,
    majlis.gregorian_date,
    majlis.start_time.slice(0, 5),
    majlis.zakir_name ? `Zakir: ${majlis.zakir_name}` : null,
    anjumanNames ? `Anjuman: ${anjumanNames}` : null,
    majlis.location_name || majlis.address,
    getShareUrl(majlis),
  ].filter(Boolean);
  return lines.join('\n');
}

export function getDirectionsUrl(majlis: Majlis): string {
  if (majlis.maps_link) return majlis.maps_link;
  const query = encodeURIComponent(majlis.address);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/** Directions to a masjid: its own Google Maps link if given, else a search for it. */
export function getPlaceDirectionsUrl(query: string, mapsLink?: string | null): string {
  if (mapsLink) return mapsLink;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
