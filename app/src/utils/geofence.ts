/**
 * Geofencing utilities for campus attendance validation.
 * Uses a circular radius around campus center (configurable).
 */

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

// Campus center - Main Building (example: replace with your campus coordinates)
export const CAMPUS_CENTER: GeoPoint = {
  latitude: 12.9716,
  longitude: 77.5946,
};

// Geofence radius in meters (e.g., 200m covers typical building area)
export const GEOFENCE_RADIUS_METERS = 200;

/**
 * Haversine formula: distance between two points on Earth in meters.
 */
function haversineDistance(a: GeoPoint, b: GeoPoint): number {
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Check if a point is inside the campus geofence.
 */
export function isInsideGeofence(point: GeoPoint): boolean {
  const distance = haversineDistance(point, CAMPUS_CENTER);
  return distance <= GEOFENCE_RADIUS_METERS;
}

/**
 * Get distance from campus center in meters.
 */
export function distanceFromCampus(point: GeoPoint): number {
  return Math.round(haversineDistance(point, CAMPUS_CENTER));
}

/**
 * Check if a point is inside a custom geofence (e.g. classroom).
 */
export function isInsideCustomGeofence(
  point: GeoPoint,
  center: GeoPoint,
  radiusMeters: number
): boolean {
  const distance = haversineDistance(point, center);
  return distance <= radiusMeters;
}

/**
 * Get distance from a custom center in meters.
 */
export function distanceFromPoint(point: GeoPoint, center: GeoPoint): number {
  return Math.round(haversineDistance(point, center));
}
