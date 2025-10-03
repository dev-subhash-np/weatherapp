"use client";

import React from "react";

type WeatherSuggestion = {
  city: string;
  country: string;
  condition: string;
  temperature: number;
  description: string;
  intensity: string;
  emoji: string;
};

type WeatherSuggestionsProps = {
  currentWeather: any;
  onLocationSelect: (lat: number, lon: number, name: string) => void;
};

export default function WeatherSuggestions({ currentWeather, onLocationSelect }: WeatherSuggestionsProps) {
  // Generate suggestions based on current weather
  const getWeatherSuggestions = (): WeatherSuggestion[] => {
    if (!currentWeather?.summary) return [];

    const currentTemp = currentWeather.summary.tempC;
    const currentCondition = currentWeather.summary.description?.toLowerCase() || "";
    const currentWind = currentWeather.summary.windKph || 0;

    const suggestions: WeatherSuggestion[] = [];

    // If current weather is mild, suggest extreme locations
    if (currentTemp > 15 && currentTemp < 30 && !currentCondition.includes("rain") && !currentCondition.includes("storm")) {
      suggestions.push(
        {
          city: "Death Valley",
          country: "USA",
          condition: "Extreme Heat",
          temperature: 45,
          description: "Hottest place on Earth",
          intensity: "extreme",
          emoji: "🔥"
        },
        {
          city: "Oymyakon",
          country: "Russia",
          condition: "Extreme Cold",
          temperature: -50,
          description: "Coldest inhabited place",
          intensity: "extreme",
          emoji: "🥶"
        },
        {
          city: "Mount Washington",
          country: "USA",
          condition: "Extreme Wind",
          temperature: -20,
          description: "Windiest place on Earth",
          intensity: "extreme",
          emoji: "💨"
        }
      );
    }

    // If current weather is rainy, suggest dry places
    if (currentCondition.includes("rain") || currentCondition.includes("storm")) {
      suggestions.push(
        {
          city: "Atacama Desert",
          country: "Chile",
          condition: "Extremely Dry",
          temperature: 25,
          description: "Driest place on Earth",
          intensity: "extreme",
          emoji: "🏜️"
        },
        {
          city: "Dubai",
          country: "UAE",
          condition: "Sunny & Hot",
          temperature: 42,
          description: "Consistently sunny",
          intensity: "high",
          emoji: "☀️"
        },
        {
          city: "Phoenix",
          country: "USA",
          condition: "Desert Heat",
          temperature: 38,
          description: "Arid and sunny",
          intensity: "high",
          emoji: "🌵"
        }
      );
    }

    // If current weather is sunny, suggest stormy places
    if (currentCondition.includes("sunny") || currentCondition.includes("clear")) {
      suggestions.push(
        {
          city: "Cherrapunji",
          country: "India",
          condition: "Heavy Rain",
          temperature: 20,
          description: "Wettest place on Earth",
          intensity: "extreme",
          emoji: "🌧️"
        },
        {
          city: "Mount Waialeale",
          country: "Hawaii",
          condition: "Constant Rain",
          temperature: 18,
          description: "Rainiest place on Earth",
          intensity: "extreme",
          emoji: "🌧️"
        },
        {
          city: "Tornado Alley",
          country: "USA",
          condition: "Severe Storms",
          temperature: 25,
          description: "Tornado capital",
          intensity: "extreme",
          emoji: "🌪️"
        }
      );
    }

    // If current weather is cold, suggest hot places
    if (currentTemp < 10) {
      suggestions.push(
        {
          city: "Kuwait City",
          country: "Kuwait",
          condition: "Extreme Heat",
          temperature: 50,
          description: "One of the hottest cities",
          intensity: "extreme",
          emoji: "🔥"
        },
        {
          city: "Timbuktu",
          country: "Mali",
          condition: "Desert Heat",
          temperature: 45,
          description: "Sahara desert heat",
          intensity: "extreme",
          emoji: "🏜️"
        }
      );
    }

    // If current weather is hot, suggest cold places
    if (currentTemp > 35) {
      suggestions.push(
        {
          city: "Vostok Station",
          country: "Antarctica",
          condition: "Extreme Cold",
          temperature: -89,
          description: "Coldest temperature recorded",
          intensity: "extreme",
          emoji: "🧊"
        },
        {
          city: "Yakutsk",
          country: "Russia",
          condition: "Siberian Cold",
          temperature: -40,
          description: "Coldest major city",
          intensity: "extreme",
          emoji: "❄️"
        }
      );
    }

    // Add some general extreme weather locations
    suggestions.push(
      {
        city: "Mawsynram",
        country: "India",
        condition: "Heavy Rain",
        temperature: 17,
        description: "Highest annual rainfall",
        intensity: "extreme",
        emoji: "🌧️"
      },
      {
        city: "Barrow",
        country: "Alaska",
        condition: "Polar Night",
        temperature: -30,
        description: "Months of darkness",
        intensity: "extreme",
        emoji: "🌙"
      },
      {
        city: "Cairns",
        country: "Australia",
        condition: "Tropical Storms",
        temperature: 28,
        description: "Cyclone prone area",
        intensity: "high",
        emoji: "🌀"
      }
    );

    // Remove duplicates and limit to 6 suggestions
    const uniqueSuggestions = suggestions.filter((suggestion, index, self) => 
      index === self.findIndex(s => s.city === suggestion.city)
    );

    return uniqueSuggestions.slice(0, 6);
  };

  const suggestions = getWeatherSuggestions();

  const handleSuggestionClick = (suggestion: WeatherSuggestion) => {
    // For demo purposes, we'll use approximate coordinates
    // In a real app, you'd want to geocode these locations
    const coordinates: { [key: string]: { lat: number; lon: number } } = {
      "Death Valley": { lat: 36.5054, lon: -117.0794 },
      "Oymyakon": { lat: 63.4608, lon: 142.7897 },
      "Mount Washington": { lat: 44.2581, lon: -71.3032 },
      "Atacama Desert": { lat: -24.5000, lon: -69.2500 },
      "Dubai": { lat: 25.2048, lon: 55.2708 },
      "Phoenix": { lat: 33.4484, lon: -112.0740 },
      "Cherrapunji": { lat: 25.3000, lon: 91.7000 },
      "Mount Waialeale": { lat: 22.0833, lon: -159.5000 },
      "Tornado Alley": { lat: 35.4676, lon: -97.5164 },
      "Kuwait City": { lat: 29.3759, lon: 47.9774 },
      "Timbuktu": { lat: 16.7666, lon: -3.0026 },
      "Vostok Station": { lat: -78.4647, lon: 106.8378 },
      "Yakutsk": { lat: 62.0355, lon: 129.6755 },
      "Mawsynram": { lat: 25.3000, lon: 91.5833 },
      "Barrow": { lat: 71.2906, lon: -156.7886 },
      "Cairns": { lat: -16.9186, lon: 145.7781 }
    };

    const coords = coordinates[suggestion.city];
    if (coords) {
      onLocationSelect(coords.lat, coords.lon, suggestion.city);
    }
  };

  if (suggestions.length === 0) return null;

  return (
    <div className="mt-8 bg-white/5 border border-white/10 rounded-2xl p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="text-2xl">🌍</div>
        <h3 className="text-white text-lg font-semibold">Extreme Weather Locations</h3>
      </div>
      <p className="text-white/70 text-sm mb-4">
        Discover places with extreme weather conditions around the world
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => handleSuggestionClick(suggestion)}
            className="text-left p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-200 hover:scale-105"
          >
            <div className="flex items-start gap-3">
              <div className="text-2xl">{suggestion.emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium text-sm truncate">
                  {suggestion.city}
                </div>
                <div className="text-white/60 text-xs">
                  {suggestion.country}
                </div>
                <div className="text-white/80 text-xs font-medium mt-1">
                  {suggestion.condition}
                </div>
                <div className="text-white/60 text-xs mt-1">
                  {suggestion.temperature > 0 ? '+' : ''}{suggestion.temperature}°C
                </div>
                <div className="text-white/50 text-xs mt-1 truncate">
                  {suggestion.description}
                </div>
                <div className={`inline-block px-2 py-1 rounded-full text-xs mt-2 ${
                  suggestion.intensity === 'extreme' 
                    ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                    : 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                }`}>
                  {suggestion.intensity}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
