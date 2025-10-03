import { NextResponse } from "next/server";

type RequestBody = {
  timeRange: { startIso: string; endIso: string };
  timezone?: string;
  geometry: { type: string; coordinates: any } | null;
  mode?: string;
};

type WeatherData = {
  city: string;
  summary: {
    tempC: number;
    humidityPct: number;
    windKph: number;
    pressureHpa: number;
    description: string;
    feelsLike: number;
    visibility: number;
    uvIndex: number;
  };
  timeline: Array<{
    day: string;
    temp: string;
    emoji: string;
    description: string;
  }>;
  mood: { id: string };
  metadata: {
    source: string;
    lat: number;
    lon: number;
    country: string;
    lastUpdated: string;
  };
};

function centroidOfPolygon(coords: number[][]) {
  // coords: [[lon, lat], ...] (closed ring)
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
    const [x0, y0] = coords[j];
    const [x1, y1] = coords[i];
    const f = x0 * y1 - x1 * y0;
    area += f;
    cx += (x0 + x1) * f;
    cy += (y0 + y1) * f;
  }
  area *= 0.5;
  if (area === 0) {
    // fallback to first point
    const [x, y] = coords[0] ?? [0, 0];
    return { lat: y, lon: x };
  }
  cx = cx / (6 * area);
  cy = cy / (6 * area);
  return { lat: cy, lon: cx };
}

// Free reverse geocoding using OpenStreetMap Nominatim API
async function getCityFromCoordinates(lat: number, lon: number): Promise<{ city: string; country: string }> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'WeatherApp/1.0'
        }
      }
    );
    
    if (!response.ok) {
      throw new Error('Reverse geocoding failed');
    }
    
    const data = await response.json();
    const address = data.address || {};
    
    return {
      city: address.city || address.town || address.village || address.municipality || 'Unknown City',
      country: address.country || 'Unknown Country'
    };
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return { city: 'Unknown City', country: 'Unknown Country' };
  }
}

// Fallback weather service using free APIs
async function getFallbackWeatherData(lat: number, lon: number): Promise<WeatherData> {
  try {
    // Use wttr.in as a free fallback weather service
    const response = await fetch(
      `https://wttr.in/${lat},${lon}?format=j1`,
      {
        headers: {
          'User-Agent': 'WeatherApp/1.0'
        }
      }
    );
    
    if (!response.ok) {
      throw new Error('Fallback weather service failed');
    }
    
    const data = await response.json();
    const current = data.current_condition[0];
    const nearestArea = data.nearest_area[0];
    
    // Get city name from coordinates
    const { city, country } = await getCityFromCoordinates(lat, lon);
    
    const summary = {
      tempC: Math.round(parseFloat(current.temp_C)),
      humidityPct: parseInt(current.humidity),
      windKph: Math.round(parseFloat(current.windspeedKmph)),
      pressureHpa: parseInt(current.pressure),
      description: current.weatherDesc[0].value,
      feelsLike: Math.round(parseFloat(current.FeelsLikeC)),
      visibility: parseInt(current.visibility),
      uvIndex: parseInt(current.uvIndex)
    };
    
    // Create a simple timeline from the weather data
    const timeline = data.weather.slice(0, 6).map((day: any, index: number) => {
      const date = new Date(day.date);
      const dayName = date.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
      const temp = `${day.avgtempC}°C`;
      const emoji = getWeatherEmoji(day.hourly[0].weatherDesc[0].value, day.hourly[0].weatherDesc[0].value);
      
      return {
        day: dayName,
        temp,
        emoji,
        description: day.hourly[0].weatherDesc[0].value
      };
    });
    
    const mood = getWeatherMood(current.weatherDesc[0].value, summary.tempC);
    
    return {
      city,
      summary,
      timeline,
      mood,
      metadata: {
        source: 'wttr.in',
        lat,
        lon,
        country,
        lastUpdated: new Date().toISOString()
      }
    };
    
  } catch (error) {
    console.error('Fallback weather service error:', error);
    throw new Error('All weather services failed');
  }
}

// Free weather data using OpenWeatherMap API (requires free API key)
async function getWeatherData(lat: number, lon: number): Promise<WeatherData> {
  // Get API key from environment variables
  const API_KEY = process.env.OPENWEATHER_API_KEY || 'demo';
  
  try {
    // Check if we have a valid API key
    if (API_KEY === 'demo') {
      console.log('Using demo API key, falling back to wttr.in service...');
      return await getFallbackWeatherData(lat, lon);
    }
    
    // Get current weather
    const currentResponse = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
    );
    
    if (!currentResponse.ok) {
      if (currentResponse.status === 401) {
        console.log('Invalid API key, falling back to wttr.in service...');
        return await getFallbackWeatherData(lat, lon);
      }
      throw new Error(`Weather API request failed: ${currentResponse.status}`);
    }
    
    const currentData = await currentResponse.json();
    
    // Get 5-day forecast
    const forecastResponse = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
    );
    
    if (!forecastResponse.ok) {
      throw new Error('Forecast API request failed');
    }
    
    const forecastData = await forecastResponse.json();
    
    // Get city name from coordinates
    const { city, country } = await getCityFromCoordinates(lat, lon);
    
    // Process current weather
    const current = currentData;
    const summary = {
      tempC: Math.round(current.main.temp),
      humidityPct: current.main.humidity,
      windKph: Math.round(current.wind.speed * 3.6), // Convert m/s to km/h
      pressureHpa: current.main.pressure,
      description: current.weather[0].description,
      feelsLike: Math.round(current.main.feels_like),
      visibility: Math.round(current.visibility / 1000), // Convert m to km
      uvIndex: 0 // UV index not available in free tier
    };
    
    // Process forecast for timeline
    const timeline = forecastData.list
      .filter((_: any, index: number) => index % 8 === 0) // Get daily forecasts
      .slice(0, 6)
      .map((item: any) => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
        const temp = `${Math.round(item.main.temp)}°C`;
        const emoji = getWeatherEmoji(item.weather[0].main, item.weather[0].description);
        
        return {
          day,
          temp,
          emoji,
          description: item.weather[0].description
        };
      });
    
    // Determine mood based on weather conditions
    const mood = getWeatherMood(current.weather[0].main, current.main.temp);
    
    return {
      city,
      summary,
      timeline,
      mood,
      metadata: {
        source: 'OpenWeatherMap',
        lat,
        lon,
        country,
        lastUpdated: new Date().toISOString()
      }
    };
    
  } catch (error) {
    console.error('OpenWeatherMap API error:', error);
    console.log('Falling back to wttr.in service...');
    return await getFallbackWeatherData(lat, lon);
  }
}

function getWeatherEmoji(main: string, description: string): string {
  const weatherMap: { [key: string]: string } = {
    'Clear': '☀️',
    'Clouds': description.includes('few') || description.includes('scattered') ? '⛅' : '☁️',
    'Rain': description.includes('shower') ? '🌦️' : '🌧️',
    'Drizzle': '🌦️',
    'Thunderstorm': '⛈️',
    'Snow': '❄️',
    'Mist': '🌫️',
    'Fog': '🌫️',
    'Haze': '🌫️',
    'Dust': '🌫️',
    'Sand': '🌫️',
    'Ash': '🌫️',
    'Squall': '💨',
    'Tornado': '🌪️'
  };
  
  return weatherMap[main] || '⛅';
}

function getWeatherMood(main: string, temp: number): { id: string } {
  if (main === 'Clear' && temp > 25) return { id: 'sunny' };
  if (main === 'Rain' || main === 'Drizzle') return { id: 'rainy' };
  if (main === 'Thunderstorm') return { id: 'stormy' };
  if (main === 'Snow') return { id: 'snowy' };
  if (main === 'Clouds' || main === 'Mist' || main === 'Fog') return { id: 'windy' };
  return { id: 'windy' };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RequestBody;
    if (!body?.geometry) {
      return NextResponse.json({ error: "Missing geometry" }, { status: 400 });
    }

    // Compute a representative point (centroid) for sampling
    let lat = 0;
    let lon = 0;
    if (body.geometry.type === "Point") {
      // Direct coordinates for search results
      lat = body.geometry.coordinates[1]; // latitude
      lon = body.geometry.coordinates[0]; // longitude
    } else if (body.geometry.type === "Polygon") {
      const ring: number[][] = body.geometry.coordinates?.[0] ?? [];
      const c = centroidOfPolygon(ring);
      lat = c.lat; lon = c.lon;
    } else if (body.geometry.type === "MultiPolygon") {
      const first: number[][] = body.geometry.coordinates?.[0]?.[0] ?? [];
      const c = centroidOfPolygon(first);
      lat = c.lat; lon = c.lon;
    } else {
      return NextResponse.json({ error: "Unsupported geometry type" }, { status: 400 });
    }

    // Get weather data using the new service
    const weatherData = await getWeatherData(lat, lon);
    
    return NextResponse.json(weatherData);
  } catch (e: any) {
    console.error('Weather API error:', e);
    return NextResponse.json({ 
      error: e?.message || "Failed to fetch weather data",
      details: "Please check your internet connection and try again"
    }, { status: 500 });
  }
}


