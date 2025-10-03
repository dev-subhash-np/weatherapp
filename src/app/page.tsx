"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LeafletDrawMap from "./LeafletDrawMap";
import SearchLocation from "./SearchLocation";
import WeatherEffects from "./WeatherEffects";
import WeatherSounds from "./WeatherSounds";
import WeatherSuggestions from "./WeatherSuggestions";

// Types
type Point = { x: number; y: number };
type Mode = "rectangle" | "polygon";

type GeoJSONPolygon = {
  type: "Feature";
  geometry: {
    type: "Polygon";
    coordinates: number[][][]; // [ [ [lon, lat], ... ] ]
  };
  properties: Record<string, unknown>;
};

// Sound helper using Web Audio API (no external files)
function useTone(enabled: boolean) {
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (audioRef.current) return;
    // Lazy init on first enable
    audioRef.current = typeof window !== "undefined"
      ? new (window.AudioContext || (window as any).webkitAudioContext)()
      : null;
  }, [enabled]);

  const play = useCallback((freq: number, durMs: number, vol = 0.08) => {
    if (!enabled || !audioRef.current) return;
    const ctx = audioRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = vol;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    osc.start(now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durMs / 1000);
    osc.stop(now + durMs / 1000);
  }, [enabled]);

  return { play };
}

// Coordinate transforms (very rough equirectangular for demo)
function latLonFromCanvas(p: Point, width: number, height: number) {
  const lon = (p.x / width) * 360 - 180;
  const lat = 90 - (p.y / height) * 180;
  return { lat, lon };
}

function polygonToGeoJSON(points: Point[], width: number, height: number): GeoJSONPolygon | null {
  if (points.length < 3) return null;
  const coords = points.map((pt) => {
    const { lon, lat } = latLonFromCanvas(pt, width, height);
    return [lon, lat];
  });
  // close ring
  coords.push(coords[0]);
  return {
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [coords] },
    properties: {},
  };
}

function rectToPolygon(a: Point, b: Point): Point[] {
  const x1 = Math.min(a.x, b.x);
  const y1 = Math.min(a.y, b.y);
  const x2 = Math.max(a.x, b.x);
  const y2 = Math.max(a.y, b.y);
  return [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 },
  ];
}

// (Removed faux SimpleDrawMap; using real Leaflet map instead)

function MoodModal({ mood, onClose, onReadySound }: { mood: "sunny" | "rainy" | "stormy" | "windy" | "snowy"; onClose: () => void; onReadySound: () => void }) {
  useEffect(() => {
    onReadySound();
  }, [onReadySound]);

  const moodMap = {
    sunny: { label: "Sunny", emoji: "☀️", bg: "from-amber-400/30 to-pink-500/30" },
    rainy: { label: "Rainy", emoji: "🌧️", bg: "from-sky-400/30 to-cyan-500/30" },
    stormy: { label: "Storm", emoji: "⛈️", bg: "from-purple-500/30 to-gray-700/30" },
    windy: { label: "Windy", emoji: "🌬️", bg: "from-emerald-400/30 to-teal-500/30" },
    snowy: { label: "Snowy", emoji: "❄️", bg: "from-blue-200/30 to-sky-300/30" },
  } as const;

  const m = moodMap[mood];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className={`relative z-[61] w-[min(92vw,560px)] rounded-3xl border border-white/15 p-8 text-center text-white bg-gradient-to-br ${m.bg} shadow-2xl animate-pop-in`}>
        <div className="text-6xl mb-4 animate-float">{m.emoji}</div>
        <h3 className="text-3xl font-bold mb-2">{m.label} vibes</h3>
        <p className="text-white/80 mb-6">Immersive sound and visuals tuned to the current mood.</p>
        <button onClick={onClose} className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 transition">Close</button>
      </div>
      <style jsx>{`
        @keyframes fade-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes pop-in { 0% { transform: scale(.9); opacity: 0 } 100% { transform: scale(1); opacity: 1 } }
        .animate-fade-in { animation: fade-in .3s ease both }
        .animate-pop-in { animation: pop-in .35s cubic-bezier(.2,.8,.2,1) both }
        @keyframes float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
        .animate-float { animation: float 4s ease-in-out infinite }
      `}</style>
    </div>
  );
}

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [mood, setMood] = useState<"sunny" | "rainy" | "stormy" | "windy" | "snowy" | null>(null);
  const [lastGeoJSON, setLastGeoJSON] = useState<any | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<any | null>(null);
  const [searchMode, setSearchMode] = useState(false);
  const [searchCoordinates, setSearchCoordinates] = useState<{ lat: number; lon: number; name: string } | null>(null);
  const [weatherEffects, setWeatherEffects] = useState<{ type: string; intensity: string; active: boolean }>({ type: "sunny", intensity: "light", active: false });
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const { play } = useTone(soundOn);

  useEffect(() => { setMounted(true); }, []);

  // Function to get user's current location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by this browser.");
      return;
    }

    setIsGettingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        // Get city name from coordinates with better error handling
        try {
          console.log('Getting location for coordinates:', lat, lon);
          
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1&zoom=10`,
            {
              headers: {
                'User-Agent': 'WeatherApp/1.0'
              }
            }
          );
          
          if (response.ok) {
            const data = await response.json();
            console.log('Reverse geocoding response:', data);
            
            const address = data.address || {};
            // Try multiple address fields to get the best location name
            const cityName = address.city || 
                           address.town || 
                           address.village || 
                           address.municipality || 
                           address.county ||
                           address.state ||
                           address.country ||
                           `Location (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
            
            console.log('Detected location:', cityName);
            
            // Set current location and fetch weather
            setSearchCoordinates({ lat, lon, name: cityName });
            setSearchMode(true);
            setLastGeoJSON(null);
            
            // Fetch weather for current location
            const date = (document.querySelector("input[type='date']") as HTMLInputElement | null)?.value;
            const time = (document.querySelector("input[type='time']") as HTMLInputElement | null)?.value;
            const payload = {
              timeRange: { startIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString(), endIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString() },
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              geometry: {
                type: "Point",
                coordinates: [lon, lat]
              },
              mode: "summary",
            };
            fetchWeather(payload);
          } else {
            console.error('Reverse geocoding failed:', response.status);
            // Fallback if reverse geocoding fails
            setSearchCoordinates({ lat, lon, name: `Current Location (${lat.toFixed(4)}, ${lon.toFixed(4)})` });
            setSearchMode(true);
            setLastGeoJSON(null);
            
            const date = (document.querySelector("input[type='date']") as HTMLInputElement | null)?.value;
            const time = (document.querySelector("input[type='time']") as HTMLInputElement | null)?.value;
            const payload = {
              timeRange: { startIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString(), endIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString() },
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              geometry: {
                type: "Point",
                coordinates: [lon, lat]
              },
              mode: "summary",
            };
            fetchWeather(payload);
          }
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          // Still fetch weather even if reverse geocoding fails
          setSearchCoordinates({ lat, lon, name: `Current Location (${lat.toFixed(4)}, ${lon.toFixed(4)})` });
          setSearchMode(true);
          setLastGeoJSON(null);
          
          const date = (document.querySelector("input[type='date']") as HTMLInputElement | null)?.value;
          const time = (document.querySelector("input[type='time']") as HTMLInputElement | null)?.value;
          const payload = {
            timeRange: { startIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString(), endIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString() },
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            geometry: {
              type: "Point",
              coordinates: [lon, lat]
            },
            mode: "summary",
          };
          fetchWeather(payload);
        }
        
        setIsGettingLocation(false);
      },
      (error) => {
        setIsGettingLocation(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError("Location access denied. Please allow location access to use this feature.");
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError("Location information is unavailable.");
            break;
          case error.TIMEOUT:
            setLocationError("Location request timed out.");
            break;
          default:
            setLocationError("An unknown error occurred while getting location.");
            break;
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  // Function to determine weather effects from API response
  const getWeatherEffects = (weatherData: any) => {
    if (!weatherData?.summary?.description) return { type: "sunny", intensity: "light", active: false };
    
    const description = weatherData.summary.description.toLowerCase();
    const temp = weatherData.summary.tempC;
    const windSpeed = weatherData.summary.windKph;
    
    let type = "sunny";
    let intensity = "light";
    
    // Determine weather type
    if (description.includes("rain") || description.includes("drizzle")) {
      type = "rain";
      intensity = description.includes("heavy") || description.includes("intense") ? "heavy" : 
                  description.includes("moderate") ? "medium" : "light";
    } else if (description.includes("snow") || description.includes("blizzard")) {
      type = "snow";
      intensity = description.includes("heavy") || description.includes("blizzard") ? "heavy" : 
                  description.includes("moderate") ? "medium" : "light";
    } else if (description.includes("storm") || description.includes("thunder")) {
      type = "stormy";
      intensity = "heavy";
    } else if (description.includes("wind") || windSpeed > 30) {
      type = "windy";
      intensity = windSpeed > 50 ? "heavy" : windSpeed > 30 ? "medium" : "light";
    } else if (description.includes("fog") || description.includes("mist") || description.includes("haze")) {
      type = "foggy";
      intensity = "medium";
    } else if (description.includes("cloud") || description.includes("overcast")) {
      type = "cloudy";
      intensity = description.includes("overcast") ? "heavy" : "medium";
    } else if (description.includes("clear") || description.includes("sunny")) {
      type = "sunny";
      intensity = temp > 30 ? "heavy" : temp > 20 ? "medium" : "light";
    }
    
    return { type, intensity, active: true };
  };

  const handleFetch = () => {
    play(880, 120);
    const date = (document.querySelector("input[type='date']") as HTMLInputElement | null)?.value;
    const time = (document.querySelector("input[type='time']") as HTMLInputElement | null)?.value;
    
    let payload;
    if (searchMode && searchCoordinates) {
      // Use search coordinates
      payload = {
        timeRange: { startIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString(), endIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString() },
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        geometry: {
          type: "Point",
          coordinates: [searchCoordinates.lon, searchCoordinates.lat]
        },
        mode: "summary",
      };
    } else {
      // Use drawn area
      payload = {
        timeRange: { startIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString(), endIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString() },
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        geometry: lastGeoJSON?.geometry ?? null,
        mode: "summary",
      };
    }
    fetchWeather(payload);
  };

  const onArea = (feature: any | null) => {
    setLastGeoJSON(feature);
    setSearchMode(false);
    setSearchCoordinates(null);
    if (feature) {
      // Immediately fetch when user draws an area
      const date = (document.querySelector("input[type='date']") as HTMLInputElement | null)?.value;
      const time = (document.querySelector("input[type='time']") as HTMLInputElement | null)?.value;
      const payload = {
        timeRange: { startIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString(), endIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString() },
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        geometry: feature.geometry,
        mode: "summary",
      };
      fetchWeather(payload);
    }
  };

  const handleSearchSelect = (lat: number, lon: number, name: string) => {
    setSearchCoordinates({ lat, lon, name });
    setSearchMode(true);
    setLastGeoJSON(null);
    
    // Immediately fetch weather for searched location
    const date = (document.querySelector("input[type='date']") as HTMLInputElement | null)?.value;
    const time = (document.querySelector("input[type='time']") as HTMLInputElement | null)?.value;
    const payload = {
      timeRange: { startIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString(), endIso: new Date(`${date ?? ""}T${time ?? "00:00"}:00Z`).toISOString() },
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      geometry: {
        type: "Point",
        coordinates: [lon, lat]
      },
      mode: "summary",
    };
    fetchWeather(payload);
  };

  const handleSearchClear = () => {
    setSearchCoordinates(null);
    setSearchMode(false);
  };

  const fetchWeather = async (payload: any) => {
    setError(null);
    setLoading(true);
    setShowReport(true);
    setReport(null);
    try {
      const base = process.env.NEXT_PUBLIC_BACKEND_URL;
      const url = base ? `${base}/weather` : `/api/weather`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      setReport(data);
      
      // Activate weather effects based on the weather data
      const effects = getWeatherEffects(data);
      setWeatherEffects(effects);
      
      // Optional: mood from backend else simple heuristic
      const backendMood = data?.mood?.id as typeof mood | undefined;
      if (backendMood) setMood(backendMood);
    } catch (e: any) {
      console.error(e);
      setError(e?.message || "Failed to fetch weather");
      // Fallback sample to let UX proceed during hackathon
      setReport({
        city: "Some City",
        summary: { tempC: 20, humidityPct: 50, windKph: 20, pressureHpa: 1010 },
        timeline: [
          { day: "SUN", temp: "+25°C", emoji: "☀️" },
          { day: "MON", temp: "+19°C", emoji: "⛅" },
          { day: "TUE", temp: "+19°C", emoji: "☁️" },
          { day: "WED", temp: "+15°C", emoji: "🌧️" },
          { day: "THU", temp: "+10°C", emoji: "🌨️" },
          { day: "FRI", temp: "+8°C", emoji: "⛈️" },
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  // Dynamic background based on weather
  const getWeatherBackground = () => {
    if (!weatherEffects.active) return "bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900";
    
    switch (weatherEffects.type) {
      case "rain":
        return "bg-gradient-to-br from-gray-800 via-blue-900 to-slate-900";
      case "snow":
        return "bg-gradient-to-br from-blue-100 via-blue-200 to-white";
      case "sunny":
        return "bg-gradient-to-br from-yellow-200 via-orange-300 to-pink-400";
      case "cloudy":
        return "bg-gradient-to-br from-gray-600 via-gray-700 to-slate-800";
      case "stormy":
        return "bg-gradient-to-br from-purple-900 via-gray-800 to-black";
      case "windy":
        return "bg-gradient-to-br from-green-800 via-teal-900 to-slate-900";
      case "foggy":
        return "bg-gradient-to-br from-gray-400 via-gray-500 to-gray-600";
      default:
        return "bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900";
    }
  };

  return (
    <div className={`min-h-screen w-full overflow-x-hidden relative ${getWeatherBackground()}`}>
      {/* Weather Effects */}
      <WeatherEffects 
        weatherType={weatherEffects.type as any}
        intensity={weatherEffects.intensity as any}
        isActive={weatherEffects.active}
      />
      
      {/* Weather Sounds */}
      <WeatherSounds 
        weatherType={weatherEffects.type as any}
        intensity={weatherEffects.intensity as any}
        isActive={weatherEffects.active && soundOn}
        volume={0.3}
      />
      <div className={`relative z-10 max-w-6xl mx-auto px-4 py-8 ${mounted ? "opacity-100" : "opacity-0 translate-y-2"} transition-all`}>
        <header className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 grid place-items-center text-white shadow-lg">☁️</div>
            <div>
              <h1 className="text-white text-2xl font-semibold leading-none">WeatherVision</h1>
              <p className="text-white/60 text-xs">Team API • NASA Space Apps</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={getCurrentLocation}
              disabled={isGettingLocation}
              className={`px-3 py-2 rounded-lg border transition flex items-center gap-2 ${
                isGettingLocation 
                  ? "bg-white/10 border-white/20 text-white/60 cursor-not-allowed" 
                  : "bg-white/5 border-white/20 text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              {isGettingLocation ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Getting Location...
                </>
              ) : (
                <>
                  📍
                  Current Location
                </>
              )}
            </button>
            <button
              onClick={() => setSoundOn((s) => !s)}
              className={`px-3 py-2 rounded-lg border transition ${soundOn ? "bg-white/20 border-white/40 text-white" : "bg-white/5 border-white/20 text-white/80"}`}
            >
              {soundOn ? "Sound: On" : "Sound: Off"}
            </button>
          </div>
        </header>

        <section className="text-center mb-10">
          <h2 className="text-white text-4xl md:text-5xl font-bold tracking-tight">
            Experience Weather
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-fuchsia-400 to-rose-400">Like Never Before</span>
          </h2>
          <p className="text-white/70 mt-3">Search for a location or draw an area on the map to get real-time weather data.</p>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h3 className="text-white font-semibold mb-4">Time & Date</h3>
              <div className="space-y-4">
              <input type="date" defaultValue={new Date().toISOString().split("T")[0]} className="w-full bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/50" />
              <input type="time" defaultValue="12:00" className="w-full bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/50" />
              <div className="text-white/70 text-sm">Timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}</div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold">Location</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setSearchMode(false)}
                  className={`px-3 py-1 rounded-lg text-sm transition ${
                    !searchMode ? 'bg-blue-500 text-white' : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  Draw Area
                </button>
                <button
                  onClick={() => setSearchMode(true)}
                  className={`px-3 py-1 rounded-lg text-sm transition ${
                    searchMode ? 'bg-blue-500 text-white' : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  Search
                </button>
              </div>
            </div>
            
            {searchMode ? (
              <div className="space-y-4">
                <SearchLocation 
                  onLocationSelect={handleSearchSelect}
                  onClear={handleSearchClear}
                />
                {searchCoordinates && (
                  <div className="bg-white/5 border border-white/20 rounded-xl p-3">
                    <div className="text-white/80 text-sm">Selected Location:</div>
                    <div className="text-white font-medium">{searchCoordinates.name}</div>
                    <div className="text-white/60 text-xs">
                      Coordinates: {searchCoordinates.lat.toFixed(6)}, {searchCoordinates.lon.toFixed(6)}
                    </div>
                    <div className="text-white/50 text-xs mt-1">
                      Click "Current Location" to refresh location detection
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <LeafletDrawMap onArea={onArea} />
            )}
          </div>
        </section>

        <div className="mt-10 text-center">
          <button 
            onClick={handleFetch} 
            disabled={loading || (!lastGeoJSON && !searchCoordinates)}
            className={`px-8 py-4 rounded-2xl text-white font-semibold shadow-lg transition ${
              loading || (!lastGeoJSON && !searchCoordinates)
                ? 'bg-gray-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:shadow-xl'
            }`}
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Fetching Weather...
              </div>
            ) : (
              'Get Weather Forecast'
            )}
          </button>
          {!lastGeoJSON && !searchCoordinates && (
            <p className="text-white/60 text-sm mt-2">
              {searchMode ? 'Please search for a location first' : 'Please draw an area on the map first'}
            </p>
          )}
          
          {/* Location Error Display */}
          {locationError && (
            <div className="mt-4 p-3 bg-red-500/20 border border-red-500/30 rounded-xl max-w-md mx-auto">
              <div className="text-red-300 font-medium text-sm">Location Error</div>
              <div className="text-red-200 text-xs mt-1">{locationError}</div>
              <button 
                onClick={() => setLocationError(null)}
                className="text-red-300 hover:text-red-200 text-xs mt-2 underline"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {lastGeoJSON && (
          <div className="mt-8 bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="text-white/80 text-sm mb-2">Preview payload (geometry only):</div>
            <pre className="text-xs text-white/80 overflow-auto max-h-48">{JSON.stringify(lastGeoJSON.geometry, null, 2)}</pre>
            </div>
        )}

        {/* Weather Suggestions */}
        {report && (
          <WeatherSuggestions 
            currentWeather={report}
            onLocationSelect={handleSearchSelect}
          />
        )}
      </div>

      {mood && (
        <MoodModal
          mood={mood}
          onClose={() => setMood(null)}
          onReadySound={() => {
            if (!soundOn) return;
            const seq = [660, 880, 990];
            seq.forEach((f, i) => setTimeout(() => play(f, 140, 0.06), i * 120));
          }}
        />
      )}
      {showReport && (
        <div className="fixed inset-0 z-[55] flex items-end md:items-center md:justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowReport(false)} />
          <div className="relative z-[56] w-full md:w-[800px] m-0 md:m-8 rounded-3xl overflow-hidden bg-white/10 backdrop-blur-xl border border-white/15 shadow-2xl">
            {/* Header */}
            <div className="p-6 md:p-8 border-b border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-white text-2xl font-bold">Weather Report</h2>
                  <p className="text-white/70 text-sm mt-1">
                    {report?.metadata?.lastUpdated 
                      ? `Last updated: ${new Date(report.metadata.lastUpdated).toLocaleString()}`
                      : 'Real-time data'
                    }
                  </p>
                </div>
                <button 
                  onClick={() => setShowReport(false)}
                  className="text-white/60 hover:text-white/90 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Main Weather Display */}
            <div className="p-6 md:p-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Current Weather */}
                <div className="lg:col-span-2">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <div className="text-white text-6xl font-bold mb-2">
                        {loading ? "…" : `${Math.round(report?.summary?.tempC ?? 20)}°C`}
                      </div>
                      <div className="text-white/80 text-xl mb-1">
                        {report?.city ?? "Selected Area"}
                        {report?.metadata?.country && `, ${report.metadata.country}`}
                      </div>
                      <div className="text-white/60 text-lg capitalize">
                        {report?.summary?.description ?? "Clear sky"}
                      </div>
                    </div>
                    <div className="text-8xl">
                      {report?.summary?.description?.includes('rain') ? '🌧️' :
                       report?.summary?.description?.includes('cloud') ? '☁️' :
                       report?.summary?.description?.includes('sun') ? '☀️' :
                       report?.summary?.description?.includes('snow') ? '❄️' :
                       report?.summary?.description?.includes('storm') ? '⛈️' : '⛅'}
                    </div>
                  </div>

                  {/* Weather Details Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <div className="text-white/60 text-sm mb-1">Feels Like</div>
                      <div className="text-white text-xl font-semibold">
                        {Math.round(report?.summary?.feelsLike ?? 20)}°C
                      </div>
                    </div>
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <div className="text-white/60 text-sm mb-1">Humidity</div>
                      <div className="text-white text-xl font-semibold">
                        {report?.summary?.humidityPct ?? 50}%
                      </div>
                    </div>
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <div className="text-white/60 text-sm mb-1">Wind Speed</div>
                      <div className="text-white text-xl font-semibold">
                        {report?.summary?.windKph ?? 20} km/h
                      </div>
                    </div>
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <div className="text-white/60 text-sm mb-1">Pressure</div>
                      <div className="text-white text-xl font-semibold">
                        {report?.summary?.pressureHpa ?? 1010} hPa
                      </div>
                    </div>
                  </div>

                  {/* Additional Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <div className="text-white/60 text-sm mb-1">Visibility</div>
                      <div className="text-white text-lg font-semibold">
                        {report?.summary?.visibility ?? 10} km
                      </div>
                    </div>
                    <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                      <div className="text-white/60 text-sm mb-1">Data Source</div>
                      <div className="text-white text-lg font-semibold">
                        {report?.metadata?.source ?? 'OpenWeatherMap'}
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="mt-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl">
                      <div className="text-red-300 font-medium">Error</div>
                      <div className="text-red-200 text-sm mt-1">{error}</div>
                    </div>
                  )}
                </div>

                {/* Forecast Timeline */}
                <div className="lg:col-span-1">
                  <h3 className="text-white text-lg font-semibold mb-4">5-Day Forecast</h3>
                  <div className="space-y-3">
                    {(report?.timeline ?? [
                      { day: "SUN", temp: "+25°C", emoji: "☀️", description: "Sunny" },
                      { day: "MON", temp: "+19°C", emoji: "⛅", description: "Partly cloudy" },
                      { day: "TUE", temp: "+19°C", emoji: "☁️", description: "Cloudy" },
                      { day: "WED", temp: "+15°C", emoji: "🌧️", description: "Light rain" },
                      { day: "THU", temp: "+10°C", emoji: "🌨️", description: "Snow" },
                      { day: "FRI", temp: "+8°C", emoji: "⛈️", description: "Thunderstorm" },
                    ]).map((item: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="text-2xl">{item.emoji ?? "⛅"}</div>
                          <div>
                            <div className="text-white font-medium">{item.day ?? ""}</div>
                            <div className="text-white/60 text-sm capitalize">{item.description ?? ""}</div>
                          </div>
                        </div>
                        <div className="text-white font-semibold">{item.temp ?? ""}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 md:px-8 py-4 bg-white/5 border-t border-white/10">
              <div className="flex items-center justify-between text-white/60 text-sm">
                <div>
                  Coordinates: {report?.metadata?.lat?.toFixed(4)}, {report?.metadata?.lon?.toFixed(4)}
                </div>
                <div>
                  Powered by {report?.metadata?.source ?? 'OpenWeatherMap'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}