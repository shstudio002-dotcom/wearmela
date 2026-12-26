const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

function getBoundingBox(lat, lng, radiusKm) {
  const latDelta = radiusKm / 111.32;
  const cosLat = Math.max(Math.cos(toRad(lat)), 0.01);
  const lngDelta = radiusKm / (111.32 * cosLat);
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}

function extractStoreCoords(store) {
  if (store.location && typeof store.location.latitude === 'number' && typeof store.location.longitude === 'number') {
    return { lat: store.location.latitude, lng: store.location.longitude };
  }
  if (typeof store.lat === 'number' && typeof store.lng === 'number') {
    return { lat: store.lat, lng: store.lng };
  }
  if (store.location && typeof store.location.lat === 'number' && typeof store.location.lng === 'number') {
    return { lat: store.location.lat, lng: store.location.lng };
  }
  return null;
}

module.exports = { haversineKm, getBoundingBox, extractStoreCoords };