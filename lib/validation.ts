export function isValidYouTubeUrl(url: string): boolean {
  if (!url) return true; // optional field
  const pattern = /^(https?:\/\/)?(www\.)?(youtube\.com\/(watch\?v=|live\/|shorts\/)|youtu\.be\/)[\w-]+/i;
  return pattern.test(url.trim());
}

export function isValidPhoneNumber(phone: string): boolean {
  if (!phone) return true; // optional in most places
  const digitsOnly = phone.replace(/[^\d]/g, '');
  return digitsOnly.length >= 10 && digitsOnly.length <= 13;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPassword(password: string): boolean {
  return password.length >= 6;
}

/** Extracts lat/long from common Google Maps link formats, if present. */
export function extractLatLngFromMapsLink(url: string): { lat: number; lng: number } | null {
  if (!url) return null;

  // Format: .../@12.9716,77.5946,15z
  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  }

  // Format: ?q=12.9716,77.5946 or ...q=lat,lng
  const qMatch = url.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (qMatch) {
    return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
  }

  return null;
}

export function isNonEmpty(value: string | null | undefined): boolean {
  return !!value && value.trim().length > 0;
}
