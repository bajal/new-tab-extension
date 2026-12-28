import { el } from '../dom.js';

const LOCATION = {
  name: 'Dayton, NJ 08810',
  latitude: 40.3726,
  longitude: -74.5102,
  timezone: 'America/New_York',
};
const MAX_AGE = 15 * 60 * 1000;

// WMO weather codes: https://open-meteo.com/en/docs
const CONDITIONS = [
  [[0], 'Clear', '☀️', '🌙'],
  [[1], 'Mostly clear', '🌤️', '🌙'],
  [[2], 'Partly cloudy', '⛅', '☁️'],
  [[3], 'Overcast', '☁️'],
  [[45, 48], 'Fog', '🌫️'],
  [[51, 53, 55], 'Drizzle', '🌦️', '🌧️'],
  [[56, 57, 66, 67], 'Freezing rain', '🌧️'],
  [[61, 63, 65], 'Rain', '🌧️'],
  [[71, 73, 75, 77], 'Snow', '🌨️'],
  [[80, 81, 82], 'Showers', '🌧️'],
  [[85, 86], 'Snow showers', '🌨️'],
  [[95, 96, 99], 'Thunderstorm', '⛈️'],
];

function describe(code, isDay) {
  const [, label, day, night = day] =
    CONDITIONS.find(([codes]) => codes.includes(code)) ?? [[], 'Unknown', '🌡️'];
  return { label, icon: isDay ? day : night };
}

async function fetchWeather() {
  const params = new URLSearchParams({
    latitude: LOCATION.latitude,
    longitude: LOCATION.longitude,
    timezone: LOCATION.timezone,
    current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    forecast_days: 1,
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Weather request failed: ${response.status}`);
  const { current, daily } = await response.json();
  return {
    fetchedAt: Date.now(),
    code: current.weather_code,
    isDay: Boolean(current.is_day),
    temp: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    wind: current.wind_speed_10m,
    high: daily.temperature_2m_max[0],
    low: daily.temperature_2m_min[0],
    rain: daily.precipitation_probability_max[0],
  };
}

const degrees = (value) => `${Math.round(value)}°`;
const stat = (label, value) =>
  el('div', {}, el('dt', { textContent: label }), el('dd', { textContent: value }));

function view(data) {
  const { label, icon } = describe(data.code, data.isDay);
  const updated = new Date(data.fetchedAt).toLocaleString([], {
    weekday: 'short', hour: 'numeric', minute: '2-digit',
  });
  return [
    el('p', { className: 'weather-place', textContent: LOCATION.name }),
    el('p', { className: 'weather-now' },
      el('span', { className: 'weather-temp', textContent: degrees(data.temp) }),
      el('span', { className: 'weather-icon', textContent: icon, ariaHidden: 'true' })),
    el('p', { className: 'weather-label', textContent: label }),
    el('dl', { className: 'weather-stats' },
      stat('High / low', `${degrees(data.high)} / ${degrees(data.low)}`),
      stat('Feels like', degrees(data.feelsLike)),
      stat('Precipitation', `${data.rain ?? 0}%`),
      stat('Wind', `${Math.round(data.wind)} mph`)),
    el('p', { className: 'muted' }, `Updated ${updated} · `,
      el('a', { href: 'https://open-meteo.com/', textContent: 'Open-Meteo' })),
  ];
}

export default {
  id: 'weather',
  title: 'Today',
  async mount(root, store) {
    let loading = false;

    async function refresh() {
      if (loading) return;
      loading = true;
      try {
        const cached = await store.get();
        if (cached) root.replaceChildren(...view(cached));
        if (cached && Date.now() - cached.fetchedAt < MAX_AGE) return;
        if (!cached) root.replaceChildren(el('p', { className: 'muted', textContent: 'Loading weather…' }));
        try {
          const fresh = await fetchWeather();
          root.replaceChildren(...view(fresh));
          await store.set(fresh);
        } catch (error) {
          console.warn(error);
          const retry = el('button', { type: 'button', textContent: 'Try again', onclick: refresh });
          const message = el('p', { className: 'muted' }, "Couldn't update the weather. ", retry);
          if (cached) root.append(message);
          else root.replaceChildren(message);
        }
      } finally {
        loading = false;
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh();
    });
    setInterval(() => {
      if (!document.hidden) refresh();
    }, MAX_AGE);
    await refresh();
  },
};
