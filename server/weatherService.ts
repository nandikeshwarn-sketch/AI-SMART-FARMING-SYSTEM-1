export interface WeatherResponse {
  location: {
    name: string;
    region: string;
    country: string;
    latitude: number;
    longitude: number;
  };
  current: {
    temperatureC: number;
    feelsLikeC: number;
    humidityPercent: number;
    precipitationMm: number;
    windSpeedKmh: number;
    weatherCode: number;
    condition: string;
    observedAt: string;
  };
  daily: Array<{
    date: string;
    tempMaxC: number;
    tempMinC: number;
    precipitationSumMm: number;
    precipitationProbPercent: number;
    weatherCode: number;
    condition: string;
  }>;
  hourly: Array<{
    time: string;
    temperatureC: number;
    humidityPercent: number;
    precipitationMm: number;
  }>;
  source: string;
  advisory: string;
}

const WMO_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  80: 'Light rain showers',
  81: 'Moderate rain showers',
  82: 'Heavy rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Severe thunderstorm',
};

function describeWmo(code: number): string {
  return WMO_LABELS[code] || 'Variable conditions';
}

function buildFarmAdvisory(
  tempC: number,
  humidity: number,
  rainMm: number,
  next24hRain: number
): string {
  const tips: string[] = [];
  if (next24hRain >= 10 || rainMm >= 5) {
    tips.push('Meaningful rain expected — pause irrigation and postpone foliar sprays.');
  } else if (tempC >= 33) {
    tips.push('High daytime heat — irrigate during early morning or evening hours to limit evaporation.');
  } else {
    tips.push('Moderate field conditions suitable for routine scouting and soil care.');
  }
  if (humidity >= 80) {
    tips.push('High humidity raises fungal blight risk — check lower leaves and maintain canopy airflow.');
  }
  return tips.join(' ');
}

export async function fetchLiveWeather(locationQuery: string): Promise<WeatherResponse> {
  const cleanedQuery = locationQuery.trim();
  if (!cleanedQuery || cleanedQuery.length < 2) {
    throw new Error('Please enter a valid district or city name.');
  }

  // Geocode using genuine Open-Meteo Geocoding API (no API key required)
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    cleanedQuery
  )}&count=5&language=en&format=json`;

  const geoRes = await fetch(geoUrl, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  });

  if (!geoRes.ok) {
    throw new Error(`Weather location lookup failed (HTTP ${geoRes.status}).`);
  }

  const geoData = (await geoRes.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>;
  };

  if (!geoData.results || geoData.results.length === 0) {
    throw new Error(`Location "${cleanedQuery}" was not found. Try a Karnataka district like Mysuru, Bengaluru, Mandya, Dharwad, or Belagavi.`);
  }

  // Prefer Indian match when multiple places share a name
  const match =
    geoData.results.find((r) => (r.country || '').toLowerCase() === 'india') ||
    geoData.results[0];

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${match.latitude}&longitude=${match.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
    `&timezone=Asia%2FKolkata&forecast_days=7`;

  const fcRes = await fetch(forecastUrl, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
  });

  if (!fcRes.ok) {
    throw new Error(`Live weather forecast service returned HTTP ${fcRes.status}.`);
  }

  const data = (await fcRes.json()) as {
    current: {
      time: string;
      temperature_2m: number;
      relative_humidity_2m: number;
      apparent_temperature: number;
      precipitation: number;
      weather_code: number;
      wind_speed_10m: number;
    };
    hourly: {
      time: string[];
      temperature_2m: number[];
      relative_humidity_2m: number[];
      precipitation: number[];
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_sum: number[];
      precipitation_probability_max: number[];
    };
  };

  const daily = data.daily.time.map((date, idx) => ({
    date,
    tempMaxC: Math.round(data.daily.temperature_2m_max[idx] * 10) / 10,
    tempMinC: Math.round(data.daily.temperature_2m_min[idx] * 10) / 10,
    precipitationSumMm: Math.round((data.daily.precipitation_sum[idx] || 0) * 10) / 10,
    precipitationProbPercent: Math.round(data.daily.precipitation_probability_max[idx] || 0),
    weatherCode: data.daily.weather_code[idx] || 0,
    condition: describeWmo(data.daily.weather_code[idx] || 0),
  }));

  const nowPrefix = data.current.time.slice(0, 13);
  const startIdx = Math.max(
    0,
    data.hourly.time.findIndex((t) => t.startsWith(nowPrefix))
  );
  const hourly = data.hourly.time.slice(startIdx, startIdx + 24).map((t, i) => {
    const idx = startIdx + i;
    return {
      time: t.slice(11, 16),
      temperatureC: Math.round((data.hourly.temperature_2m[idx] || 0) * 10) / 10,
      humidityPercent: Math.round(data.hourly.relative_humidity_2m[idx] || 0),
      precipitationMm: Math.round((data.hourly.precipitation[idx] || 0) * 10) / 10,
    };
  });

  const next24hRain = hourly.reduce((acc, h) => acc + h.precipitationMm, 0);

  return {
    location: {
      name: match.name,
      region: match.admin1 || '',
      country: match.country || '',
      latitude: match.latitude,
      longitude: match.longitude,
    },
    current: {
      temperatureC: Math.round(data.current.temperature_2m * 10) / 10,
      feelsLikeC: Math.round(data.current.apparent_temperature * 10) / 10,
      humidityPercent: Math.round(data.current.relative_humidity_2m),
      precipitationMm: Math.round((data.current.precipitation || 0) * 10) / 10,
      windSpeedKmh: Math.round((data.current.wind_speed_10m || 0) * 10) / 10,
      weatherCode: data.current.weather_code,
      condition: describeWmo(data.current.weather_code),
      observedAt: data.current.time,
    },
    daily,
    hourly,
    source: 'Open-Meteo Live Meteorological API',
    advisory: buildFarmAdvisory(
      data.current.temperature_2m,
      data.current.relative_humidity_2m,
      data.current.precipitation || 0,
      next24hRain
    ),
  };
}
