import { useRef, useState } from 'react';
import { directionsUrl } from '../maps';
import { useSettings } from '../settings';

const GEO_OPTIONS = { enableHighAccuracy: true, timeout: 10000, maximumAge: 2 * 60 * 1000 };

/** Opens Google Maps in a new tab; if the browser blocks that (e.g. Safari after a wait), in this tab. */
function openMaps(url) {
  const win = window.open(url, '_blank');
  if (win) win.opener = null;
  else window.location.assign(url);
}

/**
 * «Si të vish»: asks the browser for the visitor's position and opens Google Maps with the route
 * from there to the restaurant straight away. If the position is not available (permission
 * refused, no GPS, timeout, old browser) it opens the plain directions link instead, where Google
 * uses whatever location it can find. Without JavaScript the link itself still works.
 */
export default function DirectionsLink({ className, locatingLabel, children }) {
  const settings = useSettings();
  const plainUrl = directionsUrl(settings);
  const [locating, setLocating] = useState(false);
  const busy = useRef(false);

  function onClick(e) {
    if (!navigator.geolocation) return; // the link opens plainUrl by itself
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setLocating(true);
    const done = (url) => {
      busy.current = false;
      setLocating(false);
      openMaps(url);
    };
    navigator.geolocation.getCurrentPosition(
      (pos) => done(directionsUrl(settings, pos.coords)),
      () => done(plainUrl),
      GEO_OPTIONS
    );
  }

  return (
    <a className={className} href={plainUrl} target="_blank" rel="noopener noreferrer" onClick={onClick} aria-busy={locating || undefined}>
      {locating && locatingLabel ? locatingLabel : children}
    </a>
  );
}
