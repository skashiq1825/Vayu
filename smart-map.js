import {
    Map,
    Marker,
    NavigationControl
} from "https://unpkg.com/maplibre-gl@6.20.0/dist/maplibre-gl.mjs";

import { getUserLocation } from "./location.js";

let map = null;

let userMarker = null;
let originMarker = null;
let destinationMarker = null;

let currentLocation = null;

let mapInitialized = false;
let drawerEventsInitialized = false;




// ═══════════════════════════════════════════════
// MAP INITIALIZATION
// ═══════════════════════════════════════════════

export async function initializeSmartMap() {
    const mapContainer = document.getElementById("vayu-map");
    const loading = document.getElementById("map-loading");
    const error = document.getElementById("map-error");
    const fromInput = document.getElementById("route-from");

    if (!mapContainer) return;

    setupRouteDrawer();

    if (mapInitialized) {
        map.resize();
        return;
    }

    loading.hidden = false;
    error.hidden = true;

    let hasUserLocation = false;
    let center = [0, 20];
    let zoom = 2;

    // Get actual browser GPS location
    try {
        currentLocation = await getUserLocation();
        console.log("📍 VAYU — DETECTED GPS LOCATION");

console.table({
    Latitude: currentLocation.latitude,
    Longitude: currentLocation.longitude,
    GoogleMaps: `https://www.google.com/maps?q=${currentLocation.latitude},${currentLocation.longitude}`
});

        center = [
            currentLocation.longitude,
            currentLocation.latitude
        ];

        zoom = 15.5;
        hasUserLocation = true;

        console.log("Actual GPS Location:", currentLocation);

    } catch (locationError) {
        currentLocation = null;

        console.warn(
            "GPS location unavailable:",
            locationError.code,
            locationError.message
        );
    }

    try {
        map = new Map({
            container: "vayu-map",
            style: "https://tiles.openfreemap.org/styles/bright",
            center: center,
            zoom: zoom,
            minZoom: 2,
            maxZoom: 19,
            attributionControl: true
        });

        map.addControl(
            new NavigationControl(),
            "top-right"
        );

        map.on("load", () => {
            loading.hidden = true;
            mapInitialized = true;

            if (hasUserLocation) {

                userMarker = new Marker({
                    color: "#557C65"
                })
                    .setLngLat(center)
                    .addTo(map);

                fromInput.value = "Current location";

                updateRouteStatus(
                    "Your current location has been detected.",
                    "success"
                );

            } else {

                fromInput.value = "";

                updateRouteStatus(
                    "Location unavailable. Allow location access or enter your starting point manually.",
                    "error"
                );
            }

            console.log("VAYU Smart Map initialized.");
        });

        map.on("error", (event) => {
            console.error("Map error:", event.error);
        });

    } catch (err) {
        console.error("Smart Map Error:", err);

        loading.hidden = true;
        error.hidden = false;
    }
}


// ═══════════════════════════════════════════════
// DRAWER DRAG FUNCTIONALITY
// ═══════════════════════════════════════════════

function setupRouteDrawer() {

    if (drawerEventsInitialized) return;

    const drawer = document.getElementById("route-drawer");
    const handle = document.getElementById("route-drag-handle");

    if (!drawer || !handle) return;

    drawerEventsInitialized = true;

    let startY = 0;
    let currentOffset = 0;
    let maxOffset = 0;

    function getCollapsedOffset() {

        return drawer.offsetHeight - 76;

    }

    function expandDrawer() {

        drawer.classList.add("is-expanded");
        drawer.classList.remove("is-dragging");

        drawer.style.transform = "";

    }

    function collapseDrawer() {

        drawer.classList.remove("is-expanded");
        drawer.classList.remove("is-dragging");

        drawer.style.transform = "";

    }

    handle.addEventListener("pointerdown", (event) => {

        startY = event.clientY;

        maxOffset = getCollapsedOffset();

        currentOffset = drawer.classList.contains("is-expanded")
            ? 0
            : maxOffset;

        drawer.classList.add("is-dragging");

        handle.setPointerCapture(event.pointerId);

    });

    handle.addEventListener("pointermove", (event) => {

        if (!drawer.classList.contains("is-dragging")) return;

        const difference = event.clientY - startY;

        const offset = Math.max(
            0,
            Math.min(maxOffset, currentOffset + difference)
        );

        drawer.style.transform =
            `translateX(-50%) translateY(${offset}px)`;

    });

    function finishDrag() {

        if (!drawer.classList.contains("is-dragging")) return;

        const matrix = new DOMMatrixReadOnly(
            getComputedStyle(drawer).transform
        );

        const offset = Math.abs(matrix.m42);

        if (offset < maxOffset / 2) {

            expandDrawer();

        } else {

            collapseDrawer();

        }

    }

    handle.addEventListener("pointerup", finishDrag);
    handle.addEventListener("pointercancel", finishDrag);

    // Tap handle to toggle

    handle.addEventListener("click", (event) => {

        if (event.detail === 0) return;

        if (drawer.classList.contains("is-expanded")) {

            collapseDrawer();

        } else {

            expandDrawer();

        }

    });

}


// ═══════════════════════════════════════════════
// LOCATION SEARCH
// ═══════════════════════════════════════════════

async function searchPlace(query) {

    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error("Location search failed.");

    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {

        throw new Error("Location not found. Try another name.");

    }

    return data.results[0];

}


// ═══════════════════════════════════════════════
// ROUTE DRAWER ELEMENTS
// ═══════════════════════════════════════════════

function updateRouteStatus(message, type = "") {

    const status = document.getElementById("route-status");

    status.textContent = message;

    status.className = "route-status";

    if (type) {

        status.classList.add(type);

    }

}


// ═══════════════════════════════════════════════
// CURRENT LOCATION BUTTON
// ═══════════════════════════════════════════════

function setupCurrentLocationButton() {

    const button = document.getElementById("use-current-location");

    const fromInput = document.getElementById("route-from");

    button.addEventListener("click", async () => {

        try {

            updateRouteStatus("Detecting your current location...");

            currentLocation = await getUserLocation();

            fromInput.value = "Current location";

            if (userMarker) {

                userMarker.setLngLat([
                    currentLocation.longitude,
                    currentLocation.latitude
                ]);

            } else {

                userMarker = new Marker({
                    color: "#557C65"
                })
                    .setLngLat([
                        currentLocation.longitude,
                        currentLocation.latitude
                    ])
                    .addTo(map);

            }

            updateRouteStatus(
                "Current location selected.",
                "success"
            );

        } catch (error) {

            updateRouteStatus(
                "Unable to detect location. Check location permission.",
                "error"
            );

        }

    });

}


// ═══════════════════════════════════════════════
// GO BUTTON — FIND LOCATIONS AND MARKERS
// ═══════════════════════════════════════════════

async function planRoute() {

    const fromInput = document.getElementById("route-from");
    const toInput = document.getElementById("route-to");

    const goButton = document.getElementById("route-go-btn");

    const fromValue = fromInput.value.trim();
    const toValue = toInput.value.trim();

    if (!fromValue || !toValue) {

        updateRouteStatus(
            "Please enter both starting point and destination.",
            "error"
        );

        return;

    }

    goButton.disabled = true;

    updateRouteStatus("Finding your locations...");

    try {

        let origin;

        // Starting location

        if (
            fromValue.toLowerCase() === "current location" &&
            currentLocation
        ) {

            origin = {

                latitude: currentLocation.latitude,
                longitude: currentLocation.longitude,
                name: "Current location"

            };

        } else {

            const result = await searchPlace(fromValue);

            origin = {

                latitude: result.latitude,
                longitude: result.longitude,

                name: result.name

            };

        }


        // Destination

        const destinationResult = await searchPlace(toValue);

        const destination = {

            latitude: destinationResult.latitude,
            longitude: destinationResult.longitude,

            name: destinationResult.name

        };


        // Remove previous markers

        if (originMarker) {

            originMarker.remove();

        }

        if (destinationMarker) {

            destinationMarker.remove();

        }


        // Add origin marker

        originMarker = new Marker({
            color: "#557C65"
        })
            .setLngLat([
                origin.longitude,
                origin.latitude
            ])
            .addTo(map);


        // Add destination marker

        destinationMarker = new Marker({
            color: "#C0796A"
        })
            .setLngLat([
                destination.longitude,
                destination.latitude
            ])
            .addTo(map);


        // Fit both locations inside map

        const bounds = [
            [
                origin.longitude,
                origin.latitude
            ],
            [
                destination.longitude,
                destination.latitude
            ]
        ];

        map.fitBounds(bounds, {

            padding: {

                top: 100,
                bottom: 100,
                left: 70,
                right: 70

            },

            maxZoom: 15.5,

            duration: 1200

        });


        updateRouteStatus(
            `Locations selected: ${origin.name} → ${destination.name}`,
            "success"
        );

        console.log("Origin:", origin);
        console.log("Destination:", destination);

    } catch (error) {

        console.error("Route planning error:", error);

        updateRouteStatus(
            error.message || "Unable to find location.",
            "error"
        );

    } finally {

        goButton.disabled = false;

    }

}


// ═══════════════════════════════════════════════
// INITIALIZE DRAWER EVENTS
// ═══════════════════════════════════════════════

function setupRouteDrawerEvents() {

    setupCurrentLocationButton();

    const goButton = document.getElementById("route-go-btn");

    goButton.addEventListener("click", planRoute);

}


// Setup only once

let routeEventsInitialized = false;

function initializeRouteEvents() {

    if (routeEventsInitialized) return;

    setupRouteDrawerEvents();

    routeEventsInitialized = true;

}


// Initialize drawer and events

const originalInitializeSmartMap = initializeSmartMap;

// Attach events when module loads

document.addEventListener("DOMContentLoaded", () => {

    initializeRouteEvents();

});