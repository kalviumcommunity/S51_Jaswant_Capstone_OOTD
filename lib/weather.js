/**
 * Live Weather & Geocoding Service via Open-Meteo (zero API key required).
 * Grounds AI outfit recommendations in real-time temperature, humidity, and rain conditions.
 */

const WEATHER_CODE_MAP = {
  0: 'Clear Sky',
  1: 'Mainly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime Fog',
  51: 'Light Drizzle',
  53: 'Moderate Drizzle',
  55: 'Dense Drizzle',
  61: 'Slight Rain',
  63: 'Moderate Rain',
  65: 'Heavy Rain',
  71: 'Light Snow',
  73: 'Moderate Snow',
  75: 'Heavy Snow',
  80: 'Rain Showers',
  81: 'Moderate Showers',
  82: 'Violent Showers',
  95: 'Thunderstorm',
};

export async function getCityWeather(cityName) {
  if (!cityName || !cityName.trim()) {
    return null;
  }

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName.trim())}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl, { next: { revalidate: 3600 } });
    if (!geoRes.ok) return null;

    const geoData = await geoRes.json();
    const place = geoData?.results?.[0];
    if (!place) return null;

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto`;
    const weatherRes = await fetch(weatherUrl, { next: { revalidate: 900 } });
    if (!weatherRes.ok) return null;

    const weatherData = await weatherRes.json();
    const current = weatherData?.current;
    if (!current) return null;

    const tempC = Math.round(current.temperature_2m);
    const feelsLikeC = Math.round(current.apparent_temperature);
    const humidity = current.relative_humidity_2m;
    const isRainy = current.precipitation > 0 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95].includes(current.weather_code);
    const condition = WEATHER_CODE_MAP[current.weather_code] || 'Mild Conditions';

    let dressingGuidance = 'Breathable cotton or linen layers work best.';
    if (tempC >= 30) {
      dressingGuidance = 'Hot weather: prioritize breathable linen, lightweight cotton, open collars, and light colors.';
    } else if (tempC >= 22) {
      dressingGuidance = 'Warm-mild weather: single lightweight layers, chinos or relaxed denim, breathable loafers or sneakers.';
    } else if (tempC >= 14) {
      dressingGuidance = 'Cool breeze: ideal for layering with overshirts, light blazers, bombers, or fine-knit polos.';
    } else {
      dressingGuidance = 'Cold weather: structured overcoat, wool/knit layering, and boots recommended.';
    }

    if (isRainy) {
      dressingGuidance += ' Rain detected: avoid suede footwear; opt for water-resistant leather boots/derbies and darker trousers.';
    }

    return {
      city: `${place.name}${place.country ? `, ${place.country}` : ''}`,
      tempC,
      feelsLikeC,
      humidity,
      windKmh: Math.round(current.wind_speed_10m || 0),
      condition,
      isRainy,
      dressingGuidance,
    };
  } catch (err) {
    console.error('Weather lookup error:', err.message);
    return null;
  }
}
