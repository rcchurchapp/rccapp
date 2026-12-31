// Only called on a deliberate tap. Never fall back to IP-based location.
window.rccSuggestLocation = async () => {
  const position = await new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject,
      {enableHighAccuracy: false, timeout: 10000, maximumAge: 0}));
  const params = new URLSearchParams({
    latitude: position.coords.latitude.toFixed(2),
    longitude: position.coords.longitude.toFixed(2),
    localityLanguage: 'en',
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?' + params,
      {credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: controller.signal});
    if (!response.ok) throw Error('No city suggestion');
    const data = await response.json();
    const city = data.city?.trim() || data.locality?.trim();
    const country = data.countryName?.trim();
    if (!city || !country || city.length > 100 || country.length > 100) throw Error('No city suggestion');
    return JSON.stringify({city, country});
  } finally {
    clearTimeout(timer);
  }
};
