const AIR_QUALITY_API =
    "https://air-quality-api.open-meteo.com/v1/air-quality";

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

    const response = await fetch(`${AIR_QUALITY_API}?${params}`);

    if (!response.ok) {
        throw new Error("Unable to fetch air quality data.");
    }

    const data = await response.json();

    if (!data.current) {
        throw new Error("Current air quality data unavailable.");
    }

    return data;
}