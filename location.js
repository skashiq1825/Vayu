/* ═══════════════════════════════════════════════════════
   VAYU — LOCATION SERVICE
   Automatic GPS retry system
═══════════════════════════════════════════════════════ */

const MAX_ATTEMPTS = 3;
const RETRY_DELAY = 3000;

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getPosition() {
    return new Promise((resolve, reject) => {

        if (!navigator.geolocation) {
            reject(new Error("Geolocation is not supported by this browser."));
            return;
        }

        navigator.geolocation.getCurrentPosition(

            (position) => {
                resolve({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy
                });
            },

            (error) => {
                reject(error);
            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    });
}

export async function getUserLocation() {

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {

        try {
            console.log(`📍 GPS attempt ${attempt}/${MAX_ATTEMPTS}`);

            const location = await getPosition();

            console.log("✅ Location detected:", location);
            console.log("GPS Accuracy:", location.accuracy, "meters");

            return location;

        } catch (error) {

            console.warn(`GPS attempt ${attempt} failed:`, error);

            // Permission denied — retry karne ka fayda nahi
            if (error.code === 1) {
                throw new Error("Location permission denied. Please allow location access.");
            }

            // Last attempt complete
            if (attempt === MAX_ATTEMPTS) {
                throw new Error("Unable to detect your location. Please move to an open area.");
            }

            console.log("⏳ Retrying GPS in 3 seconds...");

            await wait(RETRY_DELAY);
        }
    }
}