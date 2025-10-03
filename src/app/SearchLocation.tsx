"use client";

import React, { useState, useEffect, useRef } from "react";

type SearchResult = {
  display_name: string;
  lat: string;
  lon: string;
  type: string;
  importance: number;
};

type SearchLocationProps = {
  onLocationSelect: (lat: number, lon: number, name: string) => void;
  onClear: () => void;
};

export default function SearchLocation({ onLocationSelect, onClear }: SearchLocationProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounced search function
  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      searchLocations(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [query]);

  // Close results when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
        setSelectedIndex(-1);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchLocations = async (searchQuery: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5&addressdetails=1&extratags=1`,
        {
          headers: {
            'User-Agent': 'WeatherApp/1.0'
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setResults(data);
        setShowResults(true);
        setSelectedIndex(-1);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showResults || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < results.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < results.length) {
          handleSelectResult(results[selectedIndex]);
        }
        break;
      case 'Escape':
        setShowResults(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const handleSelectResult = (result: SearchResult) => {
    const lat = parseFloat(result.lat);
    const lon = parseFloat(result.lon);
    const name = result.display_name.split(',')[0]; // Get the main location name
    
    onLocationSelect(lat, lon, name);
    setQuery(name);
    setShowResults(false);
    setSelectedIndex(-1);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setShowResults(false);
    setSelectedIndex(-1);
    onClear();
    inputRef.current?.focus();
  };

  // Auto-correct suggestions based on common misspellings
  const getAutoCorrectSuggestions = (query: string): string[] => {
    const commonMisspellings: { [key: string]: string[] } = {
      'london': ['london', 'londan', 'londom'],
      'paris': ['paris', 'parris', 'paries'],
      'new york': ['new york', 'newyork', 'new yrok', 'nyc'],
      'tokyo': ['tokyo', 'tokio', 'tokyio'],
      'mumbai': ['mumbai', 'mumbay', 'bombay'],
      'delhi': ['delhi', 'new delhi', 'delli'],
      'beijing': ['beijing', 'bejing', 'peking'],
      'shanghai': ['shanghai', 'shangai', 'shanghay'],
      'moscow': ['moscow', 'moskow', 'moscov'],
      'berlin': ['berlin', 'berlinn', 'berlin'],
      'madrid': ['madrid', 'madrid', 'madryd'],
      'rome': ['rome', 'roma', 'rom'],
      'amsterdam': ['amsterdam', 'amsterdamm', 'amsterdan'],
      'barcelona': ['barcelona', 'barcelone', 'barcelon'],
      'vienna': ['vienna', 'wien', 'viena'],
      'prague': ['prague', 'praha', 'prag'],
      'budapest': ['budapest', 'budapesta', 'budapast'],
      'warsaw': ['warsaw', 'warszawa', 'warsow'],
      'stockholm': ['stockholm', 'stockholme', 'stokholm'],
      'copenhagen': ['copenhagen', 'kobenhavn', 'copenagen'],
      'oslo': ['oslo', 'oslo', 'oslo'],
      'helsinki': ['helsinki', 'helsingfors', 'helsink'],
      'dublin': ['dublin', 'dubh linn', 'dubling'],
      'edinburgh': ['edinburgh', 'edinburg', 'edinburra'],
      'glasgow': ['glasgow', 'glasgo', 'glasgou'],
      'manchester': ['manchester', 'manchster', 'manchestr'],
      'birmingham': ['birmingham', 'birmingam', 'birminghm'],
      'liverpool': ['liverpool', 'liverpul', 'liverpoole'],
      'leeds': ['leeds', 'leed', 'leedz'],
      'sheffield': ['sheffield', 'sheffild', 'sheffeld'],
      'bristol': ['bristol', 'bristoll', 'bristal'],
      'cardiff': ['cardiff', 'cardif', 'cardif'],
      'belfast': ['belfast', 'belfas', 'belfast'],
      'sydney': ['sydney', 'sidney', 'sydny'],
      'melbourne': ['melbourne', 'melborn', 'melbourn'],
      'perth': ['perth', 'perth', 'perth'],
      'brisbane': ['brisbane', 'brisban', 'brisban'],
      'adelaide': ['adelaide', 'adelaid', 'adelaid'],
      'toronto': ['toronto', 'toranto', 'toront'],
      'vancouver': ['vancouver', 'vancuver', 'vancouve'],
      'montreal': ['montreal', 'montreal', 'montreale'],
      'calgary': ['calgary', 'calgari', 'calgry'],
      'ottawa': ['ottawa', 'ottawa', 'ottaw'],
      'edmonton': ['edmonton', 'edmontn', 'edmontn'],
      'winnipeg': ['winnipeg', 'winnipg', 'winnipg'],
      'quebec': ['quebec', 'quebec', 'quebec'],
      'hamilton': ['hamilton', 'hamiltn', 'hamiltn'],
      'kitchener': ['kitchener', 'kitchnr', 'kitchnr'],
      'windsor': ['windsor', 'windsr', 'windsr'],
      'halifax': ['halifax', 'halifx', 'halifx'],
      'victoria': ['victoria', 'victor', 'victor'],
      'saskatoon': ['saskatoon', 'saskatn', 'saskatn'],
      'regina': ['regina', 'regin', 'regin'],
      'st johns': ['st johns', 'st john', 'st john'],
      'charlottetown': ['charlottetown', 'charlott', 'charlott'],
      'yellowknife': ['yellowknife', 'yellowknf', 'yellowknf'],
      'whitehorse': ['whitehorse', 'whitehors', 'whitehors'],
      'iqaluit': ['iqaluit', 'iqalut', 'iqalut'],
      'fredericton': ['fredericton', 'frederic', 'frederic'],
      'moncton': ['moncton', 'monctn', 'monctn'],
      'saint john': ['saint john', 'st john', 'st john'],
      'dartmouth': ['dartmouth', 'dartmth', 'dartmth'],
      'saguenay': ['saguenay', 'sagueny', 'sagueny'],
      'sherbrooke': ['sherbrooke', 'sherbrok', 'sherbrok'],
      'trois rivieres': ['trois rivieres', 'trois riv', 'trois riv'],
      'chicoutimi': ['chicoutimi', 'chicoutm', 'chicoutm'],
      'drummondville': ['drummondville', 'drummondv', 'drummondv'],
      'granby': ['granby', 'granby', 'granby'],
      'saint jean sur richelieu': ['saint jean sur richelieu', 'st jean', 'st jean'],
      'saint jerome': ['saint jerome', 'st jerome', 'st jerome'],
      'saint hyacinthe': ['saint hyacinthe', 'st hyacinthe', 'st hyacinthe'],
      'joliette': ['joliette', 'joliett', 'joliett'],
      'saint georges': ['saint georges', 'st georges', 'st georges'],
      'saint augustin de desmaures': ['saint augustin de desmaures', 'st augustin', 'st augustin'],
      'saint constant': ['saint constant', 'st constant', 'st constant'],
      'saint bruno': ['saint bruno', 'st bruno', 'st bruno'],
      'saint lambert': ['saint lambert', 'st lambert', 'st lambert'],
    };

    const lowerQuery = query.toLowerCase();
    const suggestions: string[] = [];

    for (const [correct, variants] of Object.entries(commonMisspellings)) {
      if (variants.some(variant => variant.includes(lowerQuery) || lowerQuery.includes(variant))) {
        suggestions.push(correct);
      }
    }

    return suggestions.slice(0, 3); // Return top 3 suggestions
  };

  const autoCorrectSuggestions = getAutoCorrectSuggestions(query);

  return (
    <div className="relative" ref={searchRef}>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => query.length >= 2 && setShowResults(true)}
          placeholder="Search for a city or location..."
          className="w-full bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50"
        />
        {query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/60 hover:text-white/90 transition-colors"
          >
            ✕
          </button>
        )}
        {isLoading && (
          <div className="absolute right-10 top-1/2 transform -translate-y-1/2">
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          </div>
        )}
      </div>

      {/* Auto-correct suggestions */}
      {autoCorrectSuggestions.length > 0 && query.length >= 2 && !showResults && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white/10 backdrop-blur-xl border border-white/20 rounded-xl overflow-hidden z-50">
          <div className="p-2 text-white/60 text-sm border-b border-white/10">
            Did you mean?
          </div>
          {autoCorrectSuggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => setQuery(suggestion)}
              className="w-full text-left px-4 py-2 text-white hover:bg-white/10 transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Search results */}
      {showResults && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white/10 backdrop-blur-xl border border-white/20 rounded-xl overflow-hidden z-50 max-h-60 overflow-y-auto">
          {results.map((result, index) => (
            <button
              key={index}
              onClick={() => handleSelectResult(result)}
              className={`w-full text-left px-4 py-3 hover:bg-white/10 transition-colors ${
                index === selectedIndex ? 'bg-white/10' : ''
              }`}
            >
              <div className="text-white font-medium text-sm">
                {result.display_name.split(',')[0]}
              </div>
              <div className="text-white/60 text-xs mt-1">
                {result.display_name.split(',').slice(1, 3).join(',').trim()}
              </div>
              <div className="text-white/40 text-xs mt-1">
                {result.type} • {result.lat}, {result.lon}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No results */}
      {showResults && results.length === 0 && !isLoading && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white/10 backdrop-blur-xl border border-white/20 rounded-xl overflow-hidden z-50">
          <div className="p-4 text-white/60 text-center">
            No locations found for "{query}"
          </div>
        </div>
      )}
    </div>
  );
}

