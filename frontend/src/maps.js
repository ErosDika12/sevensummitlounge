// Map and directions, built from what is saved in Admin → Kontakti: the Google Maps link, the
// name and the address. Directions use Google's official URLs
// (https://developers.google.com/maps/documentation/urls/get-started).

/** "lat,lng" from a Google Maps link (.../@42.65,20.29,17z), or '' for a link without coordinates. */
export function mapCoordinates(mapsUrl) {
  const m = /(?:@|[?&](?:q|query|ll|destination)=|!3d)(-?\d{1,2}\.\d+)(?:,|%2C|!4d)(-?\d{1,3}\.\d+)/i.exec(String(mapsUrl || ''));
  return m ? `${m[1]},${m[2]}` : '';
}

const placeText = (settings) => [settings.site_name, settings.address].filter(Boolean).join(', ');

/**
 * Route to the restaurant. With `origin` ({ latitude, longitude }) Google shows the route from that
 * exact point at once; without it Google starts from the location it can find itself, if any.
 */
export function directionsUrl(settings, origin) {
  const from = origin ? `&origin=${origin.latitude.toFixed(6)},${origin.longitude.toFixed(6)}` : '';
  const destination = mapCoordinates(settings.maps_url) || placeText(settings);
  return `https://www.google.com/maps/dir/?api=1${from}&destination=${encodeURIComponent(destination)}`;
}

/** The map on the Contact page. */
export function mapEmbedUrl(settings) {
  const at = mapCoordinates(settings.maps_url);
  const q = at ? `${at} (${settings.site_name})` : placeText(settings);
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&hl=${settings.lang}&z=17&output=embed`;
}
