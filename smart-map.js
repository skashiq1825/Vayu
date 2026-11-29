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
    setupDestinationAutocomplete();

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
    const url = new URL("https://photon.komoot.io/api/");

    url.searchParams.set("q", query);
    url.searchParams.set("limit", "8");
    url.searchParams.set("lang", "en");
    url.searchParams.set("lat", "20.5");
    url.searchParams.set("lon", "85.5");

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search location.");
    }

    const data = await response.json();

    if (!data.features || !data.features.length) {
        throw new Error("Location not found.");
    }

    return data.features.map(feature => {
        const properties = feature.properties;
        const coordinates = feature.geometry.coordinates;

        return {
            name: properties.name || properties.city || "Unknown place",
            city: properties.city || properties.name || "",
            state: properties.state || "",
            country: properties.country || "",
            latitude: coordinates[1],
            longitude: coordinates[0]
        };
    });
}
let destinationSearchTimer;
let destinationController;

function setupDestinationAutocomplete() {
    const input = document.getElementById("route-to");

    if (!input || input.dataset.autocompleteReady) return;

    input.dataset.autocompleteReady = "true";

    const wrapper = input.parentElement;

    wrapper.style.position = "relative";

    const suggestions = document.createElement("div");
    suggestions.className = "destination-suggestions";

    wrapper.appendChild(suggestions);

    function closeSuggestions() {
        suggestions.innerHTML = "";
        suggestions.classList.remove("active");
    }

    input.addEventListener("input", () => {
        clearTimeout(destinationSearchTimer);

        if (destinationController) {
            destinationController.abort();
        }

        const query = input.value.trim();

        if (query.length < 2) {
            closeSuggestions();
            return;
        }

        destinationSearchTimer = setTimeout(async () => {
            try {
                destinationController = new AbortController();

                const url = new URL("https://photon.komoot.io/api/");

                url.searchParams.set("q", query);
                url.searchParams.set("limit", "8");
                url.searchParams.set("lang", "en");
                url.searchParams.set("lat", "20.5");
                url.searchParams.set("lon", "85.5");

                const response = await fetch(url, {
                    signal: destinationController.signal
                });

                const data = await response.json();

                suggestions.innerHTML = "";

                if (!data.features || !data.features.length) {
                    suggestions.innerHTML =
                        `<div class="suggestion-empty">No locations found</div>`;

                    suggestions.classList.add("active");
                    return;
                }

                data.features.forEach(feature => {
                    const p = feature.properties;

                    const name = p.name || p.city || "Unknown place";

                    const details = [
                        p.city,
                        p.state,
                        p.country
                    ]
                        .filter(Boolean)
                        .filter((value, index, array) =>
                            array.indexOf(value) === index
                        )
                        .filter(value => value !== name)
                        .join(", ");

                    const item = document.createElement("button");

                    item.type = "button";
                    item.className = "destination-suggestion";

                    item.innerHTML = `
                        <span class="suggestion-icon">
                            <i class="ri-map-pin-line"></i>
                        </span>
                        <span class="suggestion-text">
                            <strong></strong>
                            <small></small>
                        </span>
                    `;

                    item.querySelector("strong").textContent = name;
                    item.querySelector("small").textContent = details;

                    item.addEventListener("click", () => {
                        input.value = name +
                            (details ? ", " + details : "");

                        closeSuggestions();
                    });

                    suggestions.appendChild(item);
                });

                suggestions.classList.add("active");

            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("Autocomplete error:", error);
                }
            }
        }, 350);
    });

    document.addEventListener("click", event => {
        if (!wrapper.contains(event.target)) {
            closeSuggestions();
        }
    });

    input.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeSuggestions();
        }
    });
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

async function getRouteAQI(coordinates) {

    // Route ke 5 points select karo
    const positions = [0, 0.25, 0.5, 0.75, 1];

    const points = positions.map(position => {
        const index = Math.round(
            position * (coordinates.length - 1)
        );

        return coordinates[index];
    });

    const url = new URL(
        "https://air-quality-api.open-meteo.com/v1/air-quality"
    );

    url.searchParams.set(
        "latitude",
        points.map(point => point[1]).join(",")
    );

    url.searchParams.set(
        "longitude",
        points.map(point => point[0]).join(",")
    );

    url.searchParams.set("current", "us_aqi");
    url.searchParams.set("timezone", "auto");

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to fetch route air quality.");
    }

    const data = await response.json();

    const locations = Array.isArray(data) ? data : [data];

    const values = locations
        .map(location => location.current?.us_aqi)
        .filter(value => Number.isFinite(value));

    if (!values.length) {
        throw new Error("Route AQI data unavailable.");
    }

    const average = Math.round(
        values.reduce((sum, value) => sum + value, 0) /
        values.length
    );

    const maximum = Math.max(...values);

    return {
        average,
        maximum,
        samples: values
    };
}

function renderRouteRecommendations(routeResults, bestRoute) {

    const drawer = document.getElementById("route-drawer");

    if (!drawer) return;

    let panel = document.getElementById("vayu-route-recommendations");

    if (!panel) {
        panel = document.createElement("div");
        panel.id = "vayu-route-recommendations";
        panel.className = "vayu-route-recommendations";
        drawer.appendChild(panel);
    }

    const fastest = routeResults.reduce((a, b) =>
        a.route.duration < b.route.duration ? a : b
    );

    const shortest = routeResults.reduce((a, b) =>
        a.route.distance < b.route.distance ? a : b
    );

    const getAQILabel = (aqi) => {

        if (aqi === null) return "Unavailable";
        if (aqi <= 50) return "Good";
        if (aqi <= 100) return "Moderate";
        if (aqi <= 150) return "Unhealthy for sensitive groups";
        if (aqi <= 200) return "Unhealthy";
        if (aqi <= 300) return "Very unhealthy";

        return "Hazardous";
    };

    const formatRoute = (item, label, description) => {

        const distance = (item.route.distance / 1000).toFixed(1);
        const duration = Math.round(item.route.duration / 60);

        const aqi = item.aqi
            ? item.aqi.average
            : null;

        const isCleanest = item.index === bestRoute.index;

        return `
            <button
                class="vayu-route-option ${isCleanest ? "recommended" : ""}"
                data-route-index="${item.index}"
                type="button"
            >

                <div class="vayu-route-option-top">

                    <div>
                        <span class="vayu-route-label">
                            ${label}
                        </span>

                        <span class="vayu-route-description">
                            ${description}
                        </span>
                    </div>

                    ${isCleanest
                        ? `<span class="vayu-route-badge">RECOMMENDED</span>`
                        : ""}
                </div>

                <div class="vayu-route-metrics">

                    <div>
                        <strong>${distance} km</strong>
                        <small>Distance</small>
                    </div>

                    <div>
                        <strong>${duration} min</strong>
                        <small>Travel time</small>
                    </div>

                    <div>
                        <strong>${aqi ?? "--"}</strong>
                        <small>US AQI</small>
                    </div>

                </div>

                <div class="vayu-route-quality">
                    ${aqi !== null
                        ? getAQILabel(aqi)
                        : "AQI data unavailable"}
                </div>

            </button>
        `;
    };

    const uniqueRoutes = [];

    [bestRoute, fastest, shortest].forEach(item => {

        if (!uniqueRoutes.some(route => route.index === item.index)) {
            uniqueRoutes.push(item);
        }

    });

    const options = uniqueRoutes.map(item => {

        if (item.index === bestRoute.index) {
            return formatRoute(
                item,
                "Cleanest route",
                "Lowest estimated pollution exposure"
            );
        }

        if (item.index === fastest.index) {
            return formatRoute(
                item,
                "Fastest route",
                "Least estimated travel time"
            );
        }

        return formatRoute(
            item,
            "Shortest route",
            "Least road distance"
        );

    }).join("");

    panel.innerHTML = `
        <div class="vayu-route-heading">

            <div>
                <span class="vayu-route-eyebrow">VAYU SMART ROUTING</span>
                <h3>Choose your route</h3>
            </div>

            <span class="vayu-route-leaf">🌿</span>

        </div>

        <div class="vayu-route-list">
            ${options}
        </div>

        <p class="vayu-route-disclaimer">
            AQI values are regional model estimates, not
            street-level pollution measurements.
        </p>
    `;

    // ROUTE SELECTION

    panel.querySelectorAll(".vayu-route-option").forEach(button => {

        button.addEventListener("click", () => {

            const index = Number(button.dataset.routeIndex);

            const selected = routeResults.find(
                item => item.index === index
            );

            if (!selected) return;

            // Highlight selected route

            routeResults.forEach(item => {

                const layerId = `vayu-route-line-${item.index}`;

                if (map.getLayer(layerId)) {

                    map.setPaintProperty(
                        layerId,
                        "line-color",
                        item.index === index ? "#557C65" : "#999999"
                    );

                    map.setPaintProperty(
                        layerId,
                        "line-width",
                        item.index === index ? 6 : 3
                    );

                    map.setPaintProperty(
                        layerId,
                        "line-opacity",
                        item.index === index ? 1 : 0.45
                    );

                }

            });

            panel.querySelectorAll(".vayu-route-option")
                .forEach(option => {
                    option.classList.toggle(
                        "selected",
                        Number(option.dataset.routeIndex) === index
                    );
                });

            // Zoom to selected route

            const coordinates = selected.route.geometry.coordinates;

            const bounds = coordinates.reduce(
                (bounds, coordinate) => bounds.extend(coordinate),
                new maplibregl.LngLatBounds(
                    coordinates[0],
                    coordinates[0]
                )
            );

            map.fitBounds(bounds, {
                padding: 100,
                maxZoom: 15.5,
                duration: 1000
            });

            const distance = (
                selected.route.distance / 1000
            ).toFixed(1);

            const duration = Math.round(
                selected.route.duration / 60
            );

            updateRouteStatus(
                `${distance} km | ${duration} min | US AQI: ${
                    selected.aqi
                        ? selected.aqi.average
                        : "Unavailable"
                }`,
                "success"
            );

        });

    });

    // Initially select cleanest route

    const recommendedButton = panel.querySelector(
        `[data-route-index="${bestRoute.index}"]`
    );

    if (recommendedButton) {
        recommendedButton.classList.add("selected");
    }

}

// ======================================
// VAYU — ROAD CONSTRUCTION DETECTION
// ======================================

async function getRouteConstruction(coordinates) {

    // Route ke maximum 10 points sample karenge
    const sampleCount = Math.min(10, coordinates.length);

    const points = [];

    for (let i = 0; i < sampleCount; i++) {

        const index = Math.round(
            i * (coordinates.length - 1) /
            Math.max(1, sampleCount - 1)
        );

        points.push(coordinates[index]);

    }

    // Build Overpass query
    const queries = points.map(([lng, lat]) => {

        return `
            nwr(around:300,${lat},${lng})["highway"="construction"];
            nwr(around:300,${lat},${lng})["highway"]["construction"];
            nwr(around:300,${lat},${lng})["hazard"="roadworks"];
        `;

    }).join("\n");

    const query = `
        [out:json][timeout:30];
        (
            ${queries}
        );
        out center tags;
    `;

    const response = await fetch(
        "https://overpass-api.de/api/interpreter",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: "data=" + encodeURIComponent(query)
        }
    );

    if (!response.ok) {
        throw new Error("Construction data unavailable.");
    }

    const data = await response.json();

    // Remove duplicate OSM elements
    const unique = new Map();

    data.elements.forEach(element => {

        const lat = element.lat ?? element.center?.lat;
        const lon = element.lon ?? element.center?.lon;

        if (lat == null || lon == null) return;

        unique.set(`${element.type}-${element.id}`, {

            id: element.id,
            type: element.type,

            latitude: lat,
            longitude: lon,

            tags: element.tags || {}

        });

    });

    return [...unique.values()];

}


// ======================================
// RENDER CONSTRUCTION ALERTS
// ======================================

function renderConstructionAlerts(constructions) {

    const drawer = document.getElementById("route-drawer");

    if (!drawer) return;

    // Remove previous construction markers
    window.vayuConstructionMarkers ||= [];

    window.vayuConstructionMarkers.forEach(marker => {
        marker.remove();
    });

    window.vayuConstructionMarkers = [];

    // Create map markers
    constructions.forEach(site => {

        const markerElement = document.createElement("div");

        markerElement.className = "vayu-construction-marker";
        markerElement.textContent = "🚧";

        const marker = new Marker({
            element: markerElement
        })
            .setLngLat([
                site.longitude,
                site.latitude
            ])
            .addTo(map);

        window.vayuConstructionMarkers.push(marker);

    });


    // Create alert panel
    let panel = document.getElementById(
        "vayu-construction-alerts"
    );

    if (!panel) {

        panel = document.createElement("div");

        panel.id = "vayu-construction-alerts";

        panel.className = "vayu-construction-alerts";

        drawer.appendChild(panel);

    }

    if (!constructions.length) {

        panel.innerHTML = `
            <div class="vayu-construction-heading">
                <span>🚧</span>
                <div>
                    <strong>Construction Updates</strong>
                    <small>No mapped roadworks found along sampled route areas.</small>
                </div>
            </div>
        `;

        return;

    }


    panel.innerHTML = `
        <div class="vayu-construction-heading">

            <span class="construction-icon">🚧</span>

            <div>
                <strong>Construction Alerts</strong>
                <small>${constructions.length} mapped construction location(s) found</small>
            </div>

        </div>

        <div class="vayu-construction-list"></div>

        <p class="vayu-construction-note">
            Based on OpenStreetMap data. Information may not be live.
        </p>
    `;

    const list = panel.querySelector(
        ".vayu-construction-list"
    );

    constructions.forEach(site => {

        const tags = site.tags;

        const name =
            tags.name ||
            tags.ref ||
            "Unnamed construction area";

        const type =
            tags.highway === "construction"
                ? "Road under construction"
                : tags.hazard === "roadworks"
                    ? "Roadworks reported"
                    : "Road construction mapped";

        const endDate =
            tags.end_date ||
            tags.construction_end_date ||
            "";

        const card = document.createElement("div");

        card.className = "vayu-construction-item";

        const title = document.createElement("strong");
        title.textContent = name;

        const description = document.createElement("span");
        description.textContent = type;

        card.appendChild(title);
        card.appendChild(description);

        if (endDate) {

            const date = document.createElement("small");

            date.textContent = `Expected completion: ${endDate}`;

            card.appendChild(date);

        }

        list.appendChild(card);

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

    updateRouteStatus("Finding locations...");

    try {

        let origin;

        // ORIGIN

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

            const originResults = await searchPlace(fromValue);

            if (!originResults.length) {
                throw new Error("Starting location not found.");
            }

            const result = originResults[0];

            origin = {
                latitude: result.latitude,
                longitude: result.longitude,
                name: result.name
            };

        }


        // DESTINATION

        const destinationResults = await searchPlace(toValue);

        if (!destinationResults.length) {
            throw new Error("Destination not found.");
        }

        const destinationResult = destinationResults[0];

        const destination = {
            latitude: destinationResult.latitude,
            longitude: destinationResult.longitude,
            name: destinationResult.name
        };


        // FETCH ALTERNATIVE ROUTES

        updateRouteStatus("Finding alternative road routes...");

        const routeURL =
            `https://router.project-osrm.org/route/v1/driving/` +
            `${origin.longitude},${origin.latitude};` +
            `${destination.longitude},${destination.latitude}` +
            `?overview=full&geometries=geojson&alternatives=true`;

        const response = await fetch(routeURL);

        if (!response.ok) {
            throw new Error("Routing service unavailable.");
        }

        const routeData = await response.json();

        if (
            routeData.code !== "Ok" ||
            !routeData.routes.length
        ) {
            throw new Error("No road route found.");
        }

        const routes = routeData.routes;


        // REMOVE PREVIOUS ROUTE LAYERS

        for (let i = 0; i < 5; i++) {

            const layerId = `vayu-route-line-${i}`;
            const sourceId = `vayu-route-${i}`;

            if (map.getLayer(layerId)) {
                map.removeLayer(layerId);
            }

            if (map.getSource(sourceId)) {
                map.removeSource(sourceId);
            }

        }

        // Remove old single-route implementation if present

        if (map.getLayer("vayu-route-line")) {
            map.removeLayer("vayu-route-line");
        }

        if (map.getSource("vayu-route")) {
            map.removeSource("vayu-route");
        }


        // REMOVE OLD MARKERS

        if (originMarker) {
            originMarker.remove();
        }

        if (destinationMarker) {
            destinationMarker.remove();
        }


        // ADD MARKERS

        originMarker = new Marker({
            color: "#557C65"
        })
            .setLngLat([
                origin.longitude,
                origin.latitude
            ])
            .addTo(map);

        destinationMarker = new Marker({
            color: "#C0796A"
        })
            .setLngLat([
                destination.longitude,
                destination.latitude
            ])
            .addTo(map);


        // CHECK AQI FOR EVERY ROUTE

        updateRouteStatus("Comparing air quality across routes...");

        const routeResults = await Promise.all(
            routes.map(async (route, index) => {

                try {

                    const aqi = await getRouteAQI(
                        route.geometry.coordinates
                    );

                    return {
                        index,
                        route,
                        aqi
                    };

                } catch (error) {

                    console.warn(
                        `AQI unavailable for route ${index + 1}:`,
                        error
                    );

                    return {
                        index,
                        route,
                        aqi: null
                    };

                }

            })
        );


        // SELECT CLEANEST ROUTE

        const routesWithAQI = routeResults.filter(
            item => item.aqi !== null
        );

        let bestRoute;

        if (routesWithAQI.length) {

            bestRoute = routesWithAQI.reduce(
                (best, current) =>
                    current.aqi.average < best.aqi.average
                        ? current
                        : best
            );

        } else {

            // If AQI unavailable, use shortest route

            bestRoute = routeResults.reduce(
                (best, current) =>
                    current.route.distance < best.route.distance
                        ? current
                        : best
            );

        }


        // DRAW ALL ROUTES

        routeResults.forEach((item, index) => {

            const sourceId = `vayu-route-${index}`;
            const layerId = `vayu-route-line-${index}`;

            const isBest = item.index === bestRoute.index;

            map.addSource(sourceId, {

                type: "geojson",

                data: {
                    type: "Feature",
                    properties: {},
                    geometry: item.route.geometry
                }

            });

            map.addLayer({

                id: layerId,

                type: "line",

                source: sourceId,

                layout: {
                    "line-join": "round",
                    "line-cap": "round"
                },

                paint: {

                    "line-color": isBest
                        ? "#557C65"
                        : "#999999",

                    "line-width": isBest ? 6 : 3,

                    "line-opacity": isBest ? 1 : 0.55

                }

            });

        });

// SHOW ROUTE RECOMMENDATIONS

renderRouteRecommendations(routeResults, bestRoute);
// CONSTRUCTION DETECTION

updateRouteStatus("Checking road construction...");

try {

    const constructionSites = await getRouteConstruction(
        bestRoute.route.geometry.coordinates
    );

    renderConstructionAlerts(constructionSites);

    console.log(
        "Construction locations:",
        constructionSites
    );

} catch (error) {

    console.error("Construction detection error:", error);

    renderConstructionAlerts([]);

}
        // FIT SELECTED ROUTE

        const coordinates = bestRoute.route.geometry.coordinates;

        let west = Infinity;
        let south = Infinity;
        let east = -Infinity;
        let north = -Infinity;

        coordinates.forEach(([lng, lat]) => {

            west = Math.min(west, lng);
            south = Math.min(south, lat);
            east = Math.max(east, lng);
            north = Math.max(north, lat);

        });

        map.fitBounds(
            [
                [west, south],
                [east, north]
            ],
            {
                padding: {
                    top: 100,
                    bottom: 100,
                    left: 70,
                    right: 70
                },
                maxZoom: 15.5,
                duration: 1200
            }
        );


        // ROUTE COMPARISON DETAILS

        console.table(
            routeResults.map(item => ({

                route: item.index + 1,

                distance: (
                    item.route.distance / 1000
                ).toFixed(1) + " km",

                duration: Math.round(
                    item.route.duration / 60
                ) + " min",

                averageAQI: item.aqi
                    ? item.aqi.average
                    : "Unavailable",

                maximumAQI: item.aqi
                    ? item.aqi.maximum
                    : "Unavailable",

                recommended: item.index === bestRoute.index

            }))
        );


        const distanceKm = (
            bestRoute.route.distance / 1000
        ).toFixed(1);

        const durationMinutes = Math.round(
            bestRoute.route.duration / 60
        );

        const aqiText = bestRoute.aqi
            ? `Average US AQI: ${bestRoute.aqi.average}`
            : "AQI unavailable";

        updateRouteStatus(
            `Cleanest available route: ${distanceKm} km | ${durationMinutes} min | ${aqiText}`,
            "success"
        );

        console.log("Origin:", origin);
        console.log("Destination:", destination);
        console.log("All routes:", routeResults);
        console.log("Recommended route:", bestRoute);


    } catch (error) {

        console.error("Route planning error:", error);

        updateRouteStatus(
            error.message || "Unable to calculate route.",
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