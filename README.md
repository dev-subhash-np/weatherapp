# WeatherVision - Interactive Weather App

A beautiful, interactive weather application that allows users to draw areas on a map and get real-time weather data for those locations. Built with Next.js, React, and Leaflet.

## Features

- 🗺️ **Interactive Map**: Draw areas on a world map using Leaflet
- 🌤️ **Real-time Weather**: Get current weather conditions and 5-day forecasts
- 🏙️ **City Detection**: Automatically detect city names from coordinates
- 📊 **Beautiful UI**: Modern, responsive design with weather report cards
- 🔄 **Fallback APIs**: Multiple free weather services for reliability
- 📱 **Mobile Friendly**: Responsive design that works on all devices

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Maps**: Leaflet with React-Leaflet
- **Styling**: Tailwind CSS
- **APIs**: OpenWeatherMap, wttr.in (fallback), OpenStreetMap Nominatim
- **Drawing**: Leaflet Draw

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd weatherapp
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables (optional):
Create a `.env.local` file in the root directory:
```bash
# Optional: Get your free API key from https://openweathermap.org/api
OPENWEATHER_API_KEY=your_api_key_here
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Use

1. **Draw an Area**: Use the drawing tools on the map to select a region
2. **Get Weather**: Click "Get Weather Forecast" to fetch weather data
3. **View Report**: See detailed weather information in a beautiful report card
4. **Explore Forecast**: Check the 5-day weather forecast

## API Services

The app uses multiple free weather services:

1. **Primary**: OpenWeatherMap API (requires free API key)
2. **Fallback**: wttr.in service (completely free)
3. **Geocoding**: OpenStreetMap Nominatim (free)

## Features in Detail

### Interactive Map
- Draw rectangles or polygons on the map
- Real-time coordinate extraction
- Responsive design for all screen sizes

### Weather Data
- Current temperature and conditions
- Feels-like temperature
- Humidity, wind speed, and pressure
- Visibility and UV index
- 5-day weather forecast

### City Detection
- Automatic city name detection from coordinates
- Country information
- Fallback handling for unknown locations

## Customization

### Adding New Weather Services
Edit `src/app/api/weather/route.ts` to add new weather APIs.

### Styling
Modify `src/app/globals.css` and component styles for custom themes.

### Map Configuration
Update `src/app/LeafletDrawMap.tsx` for different map providers or drawing options.

## Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Other Platforms
The app can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- DigitalOcean App Platform
- AWS Amplify

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the [MIT License](LICENSE).

## Support

If you encounter any issues or have questions, please open an issue on GitHub.

---

**Note**: This app uses free APIs with rate limits. For production use, consider upgrading to paid API plans for better reliability and higher limits.
