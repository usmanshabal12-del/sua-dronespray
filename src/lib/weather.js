const CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes

/**
 * Fetches 48-hour forecast (16 x 3-hour slots) from OpenWeatherMap and caches it
 * on the Field document in MongoDB for 60 minutes.
 */
export async function getFieldForecast48h(fieldDoc) {
  const now = Date.now();
  const cachedFetchedAt = fieldDoc.weatherCache?.fetchedAt
    ? new Date(fieldDoc.weatherCache.fetchedAt).getTime()
    : 0;

  if (
    cachedFetchedAt &&
    now - cachedFetchedAt < CACHE_TTL_MS &&
    Array.isArray(fieldDoc.weatherCache?.slots) &&
    fieldDoc.weatherCache.slots.length > 0
  ) {
    return {
      cached: true,
      fetchedAt: fieldDoc.weatherCache.fetchedAt,
      locationLabel: fieldDoc.weatherCache.locationLabel || fieldDoc.locationName,
      slots: fieldDoc.weatherCache.slots,
    };
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    throw new Error(
      'OPENWEATHER_API_KEY is not configured. Add OPENWEATHER_API_KEY to .env.local.'
    );
  }

  const { lat, lon } = fieldDoc.coordinates;
  const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lon)}&units=metric&cnt=16&appid=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenWeatherMap request failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawList = Array.isArray(data.list) ? data.list.slice(0, 16) : [];

  const slots = rawList.map((item) => {
    const windMs = Number(item.wind?.speed || 0);
    const gustMs = Number(item.wind?.gust ?? windMs * 1.25);
    return {
      dtTxt: item.dt_txt || '',
      timestamp: Number(item.dt || 0),
      tempC: Number((item.main?.temp ?? 25).toFixed(1)),
      humidity: Math.round(Number(item.main?.humidity ?? 50)),
      windSpeedKmh: Number((windMs * 3.6).toFixed(1)),
      windGustKmh: Number((gustMs * 3.6).toFixed(1)),
      windDeg: Math.round(Number(item.wind?.deg ?? 0)),
      rainProbPct: Math.round(Number(item.pop ?? 0) * 100),
      rainMm3h: Number((item.rain?.['3h'] ?? 0).toFixed(2)),
      description: item.weather?.[0]?.description || 'clear sky',
    };
  });

  const locationLabel = data.city?.name
    ? `${data.city.name}${data.city.country ? ', ' + data.city.country : ''}`
    : fieldDoc.locationName;

  const fetchedAt = new Date();
  fieldDoc.weatherCache = {
    fetchedAt,
    locationLabel,
    slots,
  };
  await fieldDoc.save();

  return {
    cached: false,
    fetchedAt,
    locationLabel,
    slots,
  };
}
