/**
 * fetchPestData.ts
 * 
 * Utility functions for fetching and generating pest data.
 * Includes:
 * - Real data fetching from open APIs (with fallbacks)
 * - Synthetic data generation for demo/offline use
 * - Weather-modulated risk calculation
 * - Data normalization utilities
 */

import axios from 'axios';

// Types
export interface PestDataPoint {
    latitude: number;
    longitude: number;
    severity: number; // 0-1 normalized
    pestType: string;
    cropType: string;
    timestamp: string;
    weatherModulated?: boolean;
}

export interface WeatherData {
    temperature: number;
    humidity: number;
    precipitation: number;
}

// Common pest types in India and globally
export const PEST_TYPES = [
    'Brown Planthopper',
    'Stem Borer',
    'Leaf Folder',
    'Aphids',
    'Whitefly',
    'Armyworm',
    'Bollworm',
    'Thrips',
    'Mealybug',
    'Red Spider Mite',
    'Fruit Fly',
    'Pod Borer',
    'Jassids',
    'Cutworm',
    'Grasshopper',
];

// Common crop types
export const CROP_TYPES = [
    'Rice',
    'Wheat',
    'Cotton',
    'Sugarcane',
    'Maize',
    'Soybean',
    'Groundnut',
    'Vegetables',
    'Pulses',
    'Oilseeds',
];

// Indian state/region centers for data generation
const INDIA_REGIONS = [
    { name: 'Punjab', lat: 31.1471, lon: 75.3412 },
    { name: 'Haryana', lat: 29.0588, lon: 76.0856 },
    { name: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462 },
    { name: 'Bihar', lat: 25.0961, lon: 85.3131 },
    { name: 'West Bengal', lat: 22.9868, lon: 87.8550 },
    { name: 'Odisha', lat: 20.9517, lon: 85.0985 },
    { name: 'Andhra Pradesh', lat: 15.9129, lon: 79.7400 },
    { name: 'Telangana', lat: 18.1124, lon: 79.0193 },
    { name: 'Karnataka', lat: 15.3173, lon: 75.7139 },
    { name: 'Tamil Nadu', lat: 11.1271, lon: 78.6569 },
    { name: 'Kerala', lat: 10.8505, lon: 76.2711 },
    { name: 'Maharashtra', lat: 19.7515, lon: 75.7139 },
    { name: 'Gujarat', lat: 22.2587, lon: 71.1924 },
    { name: 'Madhya Pradesh', lat: 22.9734, lon: 78.6569 },
    { name: 'Rajasthan', lat: 27.0238, lon: 74.2179 },
    { name: 'Chhattisgarh', lat: 21.2787, lon: 81.8661 },
    { name: 'Jharkhand', lat: 23.6102, lon: 85.2799 },
    { name: 'Assam', lat: 26.2006, lon: 92.9376 },
    { name: 'Davangere', lat: 14.4644, lon: 75.9218 },
    { name: 'Mysore', lat: 12.2958, lon: 76.6394 },
];

// Global agricultural regions for international data
const GLOBAL_REGIONS = [
    { name: 'Central Valley, USA', lat: 36.7783, lon: -119.4179 },
    { name: 'Mekong Delta, Vietnam', lat: 10.0452, lon: 105.7469 },
    { name: 'Punjab, Pakistan', lat: 31.5204, lon: 74.3587 },
    { name: 'Nile Delta, Egypt', lat: 30.8025, lon: 31.0000 },
    { name: 'Sao Paulo, Brazil', lat: -23.5505, lon: -46.6333 },
    { name: 'Ganges Plain, Bangladesh', lat: 23.6850, lon: 90.3563 },
    { name: 'Java, Indonesia', lat: -7.6145, lon: 110.7122 },
    { name: 'Yangtze Delta, China', lat: 31.2304, lon: 121.4737 },
    { name: 'Murray-Darling, Australia', lat: -34.9285, lon: 138.6007 },
    { name: 'Po Valley, Italy', lat: 45.0703, lon: 10.0000 },
];

/**
 * Attempts to fetch real pest data from open sources
 * Falls back to weather-modulated synthetic data if APIs are unavailable
 */
export async function fetchPestData(): Promise<PestDataPoint[]> {
    try {
        console.log('🌍 Fetching pest data with weather modulation...');
        
        // Try to get weather-modulated pest data (uses Open-Meteo - FREE, no API key)
        const weatherModulatedData = await fetchWeatherModulatedPestData();
        if (weatherModulatedData && weatherModulatedData.length > 0) {
            console.log('✅ Got weather-modulated pest data:', weatherModulatedData.length, 'points');
            return weatherModulatedData;
        }

        // Fallback to basic synthetic data
        console.log('⚠️ Falling back to basic synthetic data');
        return generateSyntheticPestData(150);

    } catch (error) {
        console.error('Error fetching pest data:', error);
        return generateSyntheticPestData(150);
    }
}

/**
 * Fetch real weather from Open-Meteo (FREE, no API key needed)
 * and generate weather-modulated pest data
 */
async function fetchWeatherModulatedPestData(): Promise<PestDataPoint[]> {
    try {
        // Fetch real weather for India center
        const weatherResponse = await axios.get('https://api.open-meteo.com/v1/forecast', {
            params: {
                latitude: 20.5937,
                longitude: 78.9629,
                current: 'temperature_2m,relative_humidity_2m,precipitation',
                timezone: 'auto'
            },
            timeout: 5000
        });
        
        const current = weatherResponse.data.current;
        const weather: WeatherData = {
            temperature: current.temperature_2m,
            humidity: current.relative_humidity_2m,
            precipitation: current.precipitation || 0
        };
        
        console.log('🌤️ Real weather data:', weather);
        
        // Generate pest data modulated by real weather
        return generateWeatherBasedPestData(weather, 150);
        
    } catch (error) {
        console.log('Open-Meteo API error, using fallback:', error);
        return [];
    }
}

/**
 * Generate pest data based on real weather conditions
 */
function generateWeatherBasedPestData(weather: WeatherData, count: number): PestDataPoint[] {
    const data: PestDataPoint[] = [];
    const now = new Date();
    
    // Pest-crop associations with weather sensitivity
    const pestProfiles: { [key: string]: { crops: string[], humidityBoost: boolean, tempRange: [number, number], rainBoost: boolean } } = {
        'Brown Planthopper': { crops: ['Rice'], humidityBoost: true, tempRange: [25, 35], rainBoost: true },
        'Stem Borer': { crops: ['Rice', 'Sugarcane', 'Maize'], humidityBoost: true, tempRange: [25, 35], rainBoost: true },
        'Leaf Folder': { crops: ['Rice'], humidityBoost: true, tempRange: [25, 32], rainBoost: true },
        'Aphids': { crops: ['Wheat', 'Vegetables', 'Pulses'], humidityBoost: true, tempRange: [15, 25], rainBoost: false },
        'Whitefly': { crops: ['Cotton', 'Vegetables'], humidityBoost: true, tempRange: [25, 35], rainBoost: false },
        'Armyworm': { crops: ['Maize', 'Rice', 'Wheat'], humidityBoost: false, tempRange: [20, 30], rainBoost: true },
        'Bollworm': { crops: ['Cotton', 'Pulses'], humidityBoost: false, tempRange: [25, 35], rainBoost: false },
        'Thrips': { crops: ['Cotton', 'Groundnut', 'Vegetables'], humidityBoost: false, tempRange: [25, 35], rainBoost: false },
        'Red Spider Mite': { crops: ['Vegetables', 'Cotton'], humidityBoost: false, tempRange: [30, 40], rainBoost: false },
    };
    
    const pestTypes = Object.keys(pestProfiles);
    
    for (let i = 0; i < count; i++) {
        const region = INDIA_REGIONS[Math.floor(Math.random() * INDIA_REGIONS.length)];
        const latOffset = (Math.random() - 0.5) * 2;
        const lonOffset = (Math.random() - 0.5) * 2;
        
        const pestType = pestTypes[Math.floor(Math.random() * pestTypes.length)];
        const profile = pestProfiles[pestType];
        const cropType = profile.crops[Math.floor(Math.random() * profile.crops.length)];
        
        // Calculate base severity
        let severity = 0.2 + Math.random() * 0.4; // Base: 0.2-0.6
        
        // Apply weather modulation based on pest profile
        const temp = weather.temperature;
        const humidity = weather.humidity;
        const rain = weather.precipitation;
        
        // Temperature effect
        if (temp >= profile.tempRange[0] && temp <= profile.tempRange[1]) {
            severity *= 1.3; // Optimal temperature = higher risk
        } else if (temp < profile.tempRange[0] - 10 || temp > profile.tempRange[1] + 10) {
            severity *= 0.5; // Far from optimal = lower risk
        }
        
        // Humidity effect
        if (profile.humidityBoost && humidity > 70) {
            severity *= 1.4; // High humidity boosts humidity-loving pests
        } else if (!profile.humidityBoost && humidity < 40) {
            severity *= 1.3; // Dry conditions boost mites/thrips
        }
        
        // Rain effect
        if (profile.rainBoost && rain > 5) {
            severity *= 1.25; // Recent rain boosts certain pests
        }
        
        // Create some hotspots (20% chance)
        if (Math.random() < 0.2) {
            severity = Math.max(severity, 0.7 + Math.random() * 0.3);
        }
        
        // Clamp severity
        severity = Math.max(0.1, Math.min(1, severity));
        
        const daysAgo = Math.floor(Math.random() * 14);
        const timestamp = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        
        data.push({
            latitude: region.lat + latOffset,
            longitude: region.lon + lonOffset,
            severity,
            pestType,
            cropType,
            timestamp: timestamp.toISOString(),
            weatherModulated: true
        });
    }
    
    return data;
}

/**
 * Fetch data from data.gov.in / Bhuvan (placeholder for future integration)
 */
async function fetchIndiaGovData(): Promise<PestDataPoint[]> {
    // Reserved for future Bhuvan WMS integration
    // When you get API access, implement here
    return [];
}

/**
 * Fetch data from FAO
 */
async function fetchFAOData(): Promise<PestDataPoint[]> {
    try {
        // FAO API placeholder
        // Actual implementation would use FAO's AGRIS or similar
        return [];
    } catch (error) {
        console.log('FAO data not available');
        return [];
    }
}

/**
 * Fetch data from CABI
 */
async function fetchCABIData(): Promise<PestDataPoint[]> {
    try {
        // CABI API placeholder
        // Actual implementation would use CABI's invasive species database
        return [];
    } catch (error) {
        console.log('CABI data not available');
        return [];
    }
}

/**
 * Generate synthetic pest data for demo/offline use
 * Creates realistic distribution patterns across India and globally
 */
export function generateSyntheticPestData(count: number = 500): PestDataPoint[] {
    const data: PestDataPoint[] = [];
    const now = new Date();

    // Pest-crop associations (some pests affect specific crops more)
    const pestCropAssociations: { [key: string]: string[] } = {
        'Brown Planthopper': ['Rice'],
        'Stem Borer': ['Rice', 'Sugarcane', 'Maize'],
        'Leaf Folder': ['Rice'],
        'Aphids': ['Wheat', 'Vegetables', 'Pulses'],
        'Whitefly': ['Cotton', 'Vegetables'],
        'Armyworm': ['Maize', 'Rice', 'Wheat'],
        'Bollworm': ['Cotton', 'Pulses'],
        'Thrips': ['Cotton', 'Groundnut', 'Vegetables'],
        'Mealybug': ['Cotton', 'Sugarcane'],
        'Red Spider Mite': ['Vegetables', 'Cotton'],
        'Fruit Fly': ['Vegetables'],
        'Pod Borer': ['Pulses', 'Soybean'],
        'Jassids': ['Cotton', 'Vegetables'],
        'Cutworm': ['Vegetables', 'Maize'],
        'Grasshopper': ['Wheat', 'Rice', 'Vegetables'],
    };

    // Generate data points
    for (let i = 0; i < count; i++) {
        // 80% India data, 20% global
        const useIndia = Math.random() < 0.8;
        const regions = useIndia ? INDIA_REGIONS : GLOBAL_REGIONS;
        
        // Pick a random region
        const region = regions[Math.floor(Math.random() * regions.length)];
        
        // Add some randomness around the region center (within ~100km)
        const latOffset = (Math.random() - 0.5) * 2; // ±1 degree
        const lonOffset = (Math.random() - 0.5) * 2;
        
        // Pick a random pest
        const pestType = PEST_TYPES[Math.floor(Math.random() * PEST_TYPES.length)];
        
        // Pick associated crop or random crop
        const associatedCrops = pestCropAssociations[pestType] || CROP_TYPES;
        const cropType = associatedCrops[Math.floor(Math.random() * associatedCrops.length)];
        
        // Generate severity with some clustering (hotspots)
        let severity = Math.random();
        
        // Create some hotspots with higher severity
        if (Math.random() < 0.2) {
            severity = 0.7 + Math.random() * 0.3; // 0.7-1.0
        } else if (Math.random() < 0.3) {
            severity = 0.4 + Math.random() * 0.3; // 0.4-0.7
        }
        
        // Seasonal variation - pests are worse in certain months
        const month = now.getMonth();
        // Monsoon season (June-September) - higher pest activity
        if (month >= 5 && month <= 8) {
            severity = Math.min(1, severity * 1.3);
        }
        // Winter (November-February) - lower pest activity
        if (month >= 10 || month <= 1) {
            severity = severity * 0.7;
        }
        
        // Random date within last 30 days
        const daysAgo = Math.floor(Math.random() * 30);
        const timestamp = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        
        data.push({
            latitude: region.lat + latOffset,
            longitude: region.lon + lonOffset,
            severity: Math.max(0, Math.min(1, severity)),
            pestType,
            cropType,
            timestamp: timestamp.toISOString(),
        });
    }

    return data;
}

/**
 * Fetch weather data for a location
 * Uses Tomorrow.io or WeatherAPI
 */
export async function fetchWeatherData(lat: number, lon: number): Promise<WeatherData | null> {
    try {
        // Tomorrow.io API (requires API key)
        // const response = await axios.get('https://api.tomorrow.io/v4/weather/realtime', {
        //     params: {
        //         location: `${lat},${lon}`,
        //         apikey: 'YOUR_API_KEY',
        //     }
        // });

        // For demo, return simulated weather data
        return {
            temperature: 25 + Math.random() * 15, // 25-40°C
            humidity: 40 + Math.random() * 50, // 40-90%
            precipitation: Math.random() * 50, // 0-50mm
        };
    } catch (error) {
        console.error('Error fetching weather data:', error);
        return null;
    }
}

/**
 * Calculate weather-modulated pest risk
 * Higher temperature + humidity = higher pest risk
 */
export function calculateWeatherModulatedRisk(
    baseSeverity: number,
    weather: WeatherData
): number {
    let modifier = 1.0;

    // Temperature factor (optimal pest activity: 25-35°C)
    if (weather.temperature >= 25 && weather.temperature <= 35) {
        modifier *= 1.2;
    } else if (weather.temperature < 15 || weather.temperature > 40) {
        modifier *= 0.7;
    }

    // Humidity factor (high humidity increases pest activity)
    if (weather.humidity > 70) {
        modifier *= 1.3;
    } else if (weather.humidity < 40) {
        modifier *= 0.8;
    }

    // Precipitation factor (recent rain can increase certain pests)
    if (weather.precipitation > 20) {
        modifier *= 1.15;
    }

    return Math.max(0, Math.min(1, baseSeverity * modifier));
}

/**
 * Normalize severity values to 0-1 range
 */
export function normalizeSeverity(value: number, min: number, max: number): number {
    if (max === min) return 0.5;
    return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/**
 * Convert pest data to GeoJSON format
 */
export function toGeoJSON(data: PestDataPoint[]): any {
    return {
        type: 'FeatureCollection',
        features: data.map(point => ({
            type: 'Feature',
            properties: {
                severity: point.severity,
                pestType: point.pestType,
                cropType: point.cropType,
                timestamp: point.timestamp,
            },
            geometry: {
                type: 'Point',
                coordinates: [point.longitude, point.latitude],
            },
        })),
    };
}

/**
 * Get pest risk summary for a region
 */
export function getRegionRiskSummary(data: PestDataPoint[]): {
    averageRisk: number;
    maxRisk: number;
    dominantPest: string;
    affectedCrops: string[];
    hotspotCount: number;
} {
    if (data.length === 0) {
        return {
            averageRisk: 0,
            maxRisk: 0,
            dominantPest: 'None',
            affectedCrops: [],
            hotspotCount: 0,
        };
    }

    const totalSeverity = data.reduce((sum, p) => sum + p.severity, 0);
    const averageRisk = totalSeverity / data.length;
    const maxRisk = Math.max(...data.map(p => p.severity));

    // Count pest types
    const pestCounts: { [key: string]: number } = {};
    const cropSet = new Set<string>();

    data.forEach(p => {
        pestCounts[p.pestType] = (pestCounts[p.pestType] || 0) + 1;
        cropSet.add(p.cropType);
    });

    const dominantPest = Object.entries(pestCounts)
        .sort((a, b) => b[1] - a[1])[0][0];

    const hotspotCount = data.filter(p => p.severity > 0.7).length;

    return {
        averageRisk,
        maxRisk,
        dominantPest,
        affectedCrops: Array.from(cropSet),
        hotspotCount,
    };
}
