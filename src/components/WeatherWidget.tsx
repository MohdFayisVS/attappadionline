import { useCallback, useEffect, useState } from "react";
import { CloudSun, CloudRain, CloudLightning, Sun, Cloud, CloudFog, CloudSnow, RefreshCw } from "lucide-react";

type Language = "en" | "ml" | "ta";
type Forecast = {
  location: string; source: string; updatedAt: string;
  current: { temperature: number; humidity: number; windSpeed: number; weatherCode: number };
  tomorrow: { date: string; minTemperature: number; maxTemperature: number; rainProbability: number; weatherCode: number };
};

function condition(code: number, lang: Language) {
  const labels: Record<string, [string, string, string]> = {
    clear: ["Clear sky", "തെളിഞ്ഞ ആകാശം", "தெளிவான வானம்"],
    cloudy: ["Partly cloudy", "ഭാഗികമായി മേഘാവൃതം", "பகுதியளவு மேகமூட்டம்"],
    overcast: ["Cloudy", "മേഘാവൃതം", "மேகமூட்டம்"],
    fog: ["Foggy", "മൂടൽമഞ്ഞ്", "மூடுபனி"],
    drizzle: ["Light drizzle", "ചാറ്റൽമഴ", "லேசான தூறல்"],
    rain: ["Rain expected", "മഴയ്ക്ക് സാധ്യത", "மழை பெய்ய வாய்ப்பு"],
    snow: ["Snow", "മഞ്ഞുവീഴ്ച", "பனிப்பொழிவு"],
    thunder: ["Thunderstorms", "ഇടിമിന്നലോടുകൂടിയ മഴ", "இடியுடன் கூடிய மழை"]
  };
  const key = code === 0 ? "clear" : code <= 2 ? "cloudy" : code === 3 ? "overcast" : code <= 48 ? "fog" : code <= 57 ? "drizzle" : code <= 67 || (code >= 80 && code <= 82) ? "rain" : code >= 95 ? "thunder" : code >= 71 && code <= 86 ? "snow" : "cloudy";
  return labels[key][lang === "en" ? 0 : lang === "ml" ? 1 : 2];
}
function WeatherIcon({ code }: { code: number }) {
  const className = "size-4 shrink-0 text-[#36561b]";
  if (code >= 95) return <CloudLightning className={className} />;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return <CloudRain className={className} />;
  if (code >= 45 && code <= 48) return <CloudFog className={className} />;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return <CloudSnow className={className} />;
  if (code === 0) return <Sun className={className} />;
  if (code === 3) return <Cloud className={className} />;
  return <CloudSun className={className} />;
}
export default function WeatherWidget({ lang }: { lang: Language }) {
  const [weather, setWeather] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const fetchWeather = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/weather");
      if (!response.ok) throw new Error("Weather request failed");
      const result: Forecast = await response.json();
      if (!result.current || !result.tomorrow) throw new Error("Missing forecast");
      setWeather(result);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void fetchWeather();
    const timer = window.setInterval(() => { void fetchWeather(); }, 600000);
    return () => window.clearInterval(timer);
  }, [fetchWeather]);
  const unavailable = "Weather unavailable";
  return (
    <details lang="en" className="ao-header-weather">
      <summary aria-label={weather ? `Attappadi weather: now ${Math.round(weather.current.temperature)} degrees Celsius, tomorrow ${Math.round(weather.tomorrow.minTemperature)} to ${Math.round(weather.tomorrow.maxTemperature)} degrees Celsius. Show forecast details` : "Show Attappadi weather details"}>
        {weather ? (
          <>
            <span className="ao-weather-chip" title="Now"><WeatherIcon code={weather.current.weatherCode} />{Math.round(weather.current.temperature)}°</span>
            <span className="ao-weather-chip" title="Tomorrow"><WeatherIcon code={weather.tomorrow.weatherCode} />{Math.round(weather.tomorrow.minTemperature)}–{Math.round(weather.tomorrow.maxTemperature)}°</span>
          </>
        ) : <span className="ao-weather-chip"><WeatherIcon code={2} />{loading ? "Weather…" : "Weather"}</span>}
      </summary>
      <div className="ao-weather-popover">
        <div className="flex items-center justify-between gap-2">
          <strong>Weather · Agali</strong>
          <button type="button" onClick={() => void fetchWeather()} disabled={loading} aria-label="Refresh weather" className="grid size-9 place-items-center rounded-lg border border-[#dce7d8] hover:bg-[#f4f8ef]"><RefreshCw className={`size-4 ${loading ? "motion-safe:animate-spin" : ""}`} /></button>
        </div>
        <div lang={lang} className="ao-localized-content space-y-2">
          {weather && (
            <>
              <p><strong lang="en">Now · {Math.round(weather.current.temperature)}°C</strong><br />{condition(weather.current.weatherCode, lang)}</p>
              <p><strong lang="en">Tomorrow · {Math.round(weather.tomorrow.minTemperature)}–{Math.round(weather.tomorrow.maxTemperature)}°C</strong><br />{condition(weather.tomorrow.weatherCode, lang)}</p>
            </>
          )}
          {error && <p role="status" lang="en">{weather ? "Couldn’t refresh the forecast." : unavailable}</p>}
          {!weather && loading && <p role="status" lang="en">Loading weather…</p>}
        </div>
        <p className="border-t border-[#dce7d8] pt-2 text-xs text-[#525952]">Source: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">Open-Meteo</a>{weather?.updatedAt ? ` · ${weather.updatedAt.replace("T", " ")} IST` : ""}</p>
      </div>
    </details>
  );
}
