const AIR_QUALITY_API =
    "https://air-quality-api.open-meteo.com/v1/air-quality";

const WEATHER_API =
    "https://api.open-meteo.com/v1/forecast";

export async function getAirQuality(latitude, longitude) {

    const params = new URLSearchParams({
        latitude,
        longitude,
        current: [
            "us_aqi",
            "pm2_5",
            "pm10",
            "nitrogen_dioxide",
            "ozone",
            "sulphur_dioxide",
            "carbon_monoxide"
        ].join(","),
        hourly: "us_aqi",
        forecast_days: "2",
        timezone: "auto"
    });

    const weatherParams = new URLSearchParams({
        latitude,
        longitude,
        current: "temperature_2m",
        timezone: "auto"
    });

    const [aqiResponse, weatherResponse] = await Promise.all([
        fetch(`${AIR_QUALITY_API}?${params}`),
        fetch(`${WEATHER_API}?${weatherParams}`)
    ]);

    if (!aqiResponse.ok) {
        throw new Error("Unable to fetch air quality data.");
    }

    const data = await aqiResponse.json();

    if (!data.current) {
        throw new Error("Current air quality data unavailable.");
    }

    // Temperature is supplementary; AQI should still work if weather fails.
    if (weatherResponse.ok) {
        const weather = await weatherResponse.json();

        data.current.temperature_2m =
            weather.current?.temperature_2m ?? null;
    } else {
        data.current.temperature_2m = null;
    }

    return data;
}