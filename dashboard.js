/* ═══════════════════════════════════════════════════════
   YU DASHBOARD — dashboard.js
   Single-screen interactive dashboard logic
═══════════════════════════════════════════════════════ */
import { observeAuthState, logoutUser } from "./auth.js";
import { getAirQuality } from "./air-quality.js";
import { getUserLocation } from "./location.js";
import { initializeSmartMap } from "./smart-map.js";

document.addEventListener("DOMContentLoaded", () => {
// ── LOCATION / AQI STATE ──────────────────────

let activeAqiRequest = 0;

function getAQIStatus(aqi) {
    if (aqi <= 50) return "Good";
    if (aqi <= 100) return "Moderate";
    if (aqi <= 150) return "Unhealthy for Sensitive Groups";
    if (aqi <= 200) return "Unhealthy";
    if (aqi <= 300) return "Very Unhealthy";
    return "Hazardous";
}
const AQI_THEMES = [
    { m: 50,  n: "Good",         t1: "#d4e6d2", t2: "#aecbae", rim: "#8fd07a", d1: "#0f2018", d2: "#1b3427" },
    { m: 100, n: "Satisfactory", t1: "#e4e6bd", t2: "#cfd493", rim: "#d6df4a", d1: "#1c1e0c", d2: "#353a17" },
    { m: 200, n: "Moderate",     t1: "#ecd6b4", t2: "#e3b784", rim: "#f0a24b", d1: "#221208", d2: "#422510" },
    { m: 300, n: "Poor",         t1: "#ebc3b0", t2: "#dd9680", rim: "#ea6a45", d1: "#240d09", d2: "#461a11" },
    { m: 400, n: "Very Poor",    t1: "#dcb4bd", t2: "#bb7f93", rim: "#c94764", d1: "#1d0a12", d2: "#3a1426" },
    { m: 999, n: "Severe",       t1: "#c9a7c4", t2: "#9a6a9a", rim: "#8e3a8a", d1: "#160a1a", d2: "#2d1233" }
];

function applyAQITheme(aqi) {
    const theme = AQI_THEMES.find(item => aqi <= item.m);

    if (!theme) return;

    const screen = document.querySelector(".yu-screen");

    if (!screen) return;

    ["t1", "t2", "rim", "d1", "d2"].forEach(key => {
        screen.style.setProperty(`--${key}`, theme[key]);
    });
}

function formatValue(value) {
    return value != null ? Number(value).toFixed(1) : "--";
}
// ==========================================
// VAYU — LIVE PERSONALIZED ADVICE ENGINE
// Uses US AQI scale from Open-Meteo
// ==========================================

function renderAdvice(aqi) {

    const cards = {
        outdoor: {
            title: document.getElementById("advice-outdoor-title"),
            text: document.getElementById("advice-outdoor-text"),
            status: document.getElementById("advice-outdoor-status")
        },

        protection: {
            title: document.getElementById("advice-protection-title"),
            text: document.getElementById("advice-protection-text"),
            status: document.getElementById("advice-protection-status")
        },

        sensitive: {
            title: document.getElementById("advice-sensitive-title"),
            text: document.getElementById("advice-sensitive-text"),
            status: document.getElementById("advice-sensitive-status")
        }
    };

    // Handle unavailable data
    if (aqi == null || !Number.isFinite(Number(aqi))) {

        Object.values(cards).forEach(card => {
            card.text.textContent = "Live air quality data is currently unavailable.";
            card.status.textContent = "UNAVAILABLE";
            card.status.dataset.level = "waiting";
        });

        return;
    }

    aqi = Number(aqi);

    let advice;

    if (aqi <= 50) {

        advice = {
            outdoor: {
                title: "Outdoor Activity",
                text: "Air quality is good. Enjoy your usual outdoor activities and exercise.",
                status: "GOOD",
                level: "good"
            },

            protection: {
                title: "Protection Advice",
                text: "No special precautions are generally needed. Continue your normal outdoor routine.",
                status: "LOW RISK",
                level: "good"
            },

            sensitive: {
                title: "Sensitive Groups",
                text: "Air quality is satisfactory. Children, elderly and sensitive individuals can follow normal routines.",
                status: "LOW RISK",
                level: "good"
            }
        };

    } else if (aqi <= 100) {

        advice = {
            outdoor: {
                title: "Outdoor Activity",
                text: "Most people can enjoy outdoor activities. Unusually sensitive individuals should consider reducing prolonged exertion.",
                status: "MODERATE",
                level: "moderate"
            },

            protection: {
                title: "Protection Advice",
                text: "Avoid spending too much time near busy roads and heavy traffic if you are sensitive to pollution.",
                status: "TAKE CARE",
                level: "moderate"
            },

            sensitive: {
                title: "Sensitive Groups",
                text: "Unusually sensitive individuals should monitor symptoms and reduce outdoor activity if discomfort occurs.",
                status: "CAUTION",
                level: "moderate"
            }
        };

    } else if (aqi <= 150) {

        advice = {
            outdoor: {
                title: "Outdoor Activity",
                text: "Sensitive individuals should reduce prolonged or heavy outdoor exertion. Others can generally continue activities while monitoring symptoms.",
                status: "SENSITIVE CAUTION",
                level: "caution"
            },

            protection: {
                title: "Protection Advice",
                text: "Limit exposure near traffic and polluted areas. If sensitive, consider a well-fitting particulate respirator when exposure cannot be avoided.",
                status: "TAKE PRECAUTIONS",
                level: "caution"
            },

            sensitive: {
                title: "Sensitive Groups",
                text: "Children, elderly and people with respiratory or heart conditions should reduce prolonged outdoor exertion.",
                status: "HIGH CAUTION",
                level: "caution"
            }
        };

    } else if (aqi <= 200) {

        advice = {
            outdoor: {
                title: "Outdoor Activity",
                text: "Everyone should reduce prolonged or heavy outdoor exertion. Consider moving exercise indoors.",
                status: "UNHEALTHY",
                level: "unhealthy"
            },

            protection: {
                title: "Protection Advice",
                text: "Limit outdoor exposure. If going outside is necessary, consider a well-fitting N95 or equivalent particulate respirator.",
                status: "HIGH RISK",
                level: "unhealthy"
            },

            sensitive: {
                title: "Sensitive Groups",
                text: "Sensitive individuals should avoid prolonged outdoor exertion and follow local health guidance.",
                status: "AVOID EXPOSURE",
                level: "unhealthy"
            }
        };

    } else if (aqi <= 300) {

        advice = {
            outdoor: {
                title: "Outdoor Activity",
                text: "Avoid outdoor physical activity. Move exercise indoors and reduce unnecessary outdoor exposure.",
                status: "VERY UNHEALTHY",
                level: "very-unhealthy"
            },

            protection: {
                title: "Protection Advice",
                text: "Stay indoors where possible. Keep windows closed when outdoor pollution is high and use effective indoor filtration if available.",
                status: "STAY PROTECTED",
                level: "very-unhealthy"
            },

            sensitive: {
                title: "Sensitive Groups",
                text: "Children, elderly and people with existing health conditions should avoid outdoor exposure.",
                status: "AVOID OUTDOORS",
                level: "very-unhealthy"
            }
        };

    } else {

        advice = {
            outdoor: {
                title: "Outdoor Activity",
                text: "Avoid all outdoor physical activity. Remain indoors and follow local public health advisories.",
                status: "HAZARDOUS",
                level: "hazardous"
            },

            protection: {
                title: "Protection Advice",
                text: "Stay indoors with windows and doors closed. Use indoor air filtration if available and follow official guidance.",
                status: "MAXIMUM CAUTION",
                level: "hazardous"
            },

            sensitive: {
                title: "Sensitive Groups",
                text: "Everyone should avoid outdoor exposure. Sensitive individuals should take extra precautions and follow health advice.",
                status: "VERY HIGH RISK",
                level: "hazardous"
            }
        };
    }

    // Update all three cards
    Object.keys(advice).forEach(key => {

        const item = advice[key];
        const card = cards[key];

        card.title.textContent = item.title;
        card.text.textContent = item.text;
        card.status.textContent = item.status;
        card.status.dataset.level = item.level;

    });
}

function renderAirQuality(airQuality, locationName) {

  const current = airQuality.current;
const aqi = current.us_aqi == null
    ? NaN
    : Number(current.us_aqi);

// Apply full dashboard AQI theme
if (Number.isFinite(aqi)) {
    applyAQITheme(aqi);
}
    

    document.getElementById("aqi-value").textContent =
        current.us_aqi ?? "--";

    document.getElementById("aqi-status").textContent =
        current.us_aqi != null
            ? getAQIStatus(current.us_aqi)
            : "Data unavailable";

    document.getElementById("m-pm25").textContent =
        formatValue(current.pm2_5);

    document.getElementById("m-pm10").textContent =
        formatValue(current.pm10);

    const tempEl = document.getElementById("m-temp");

    if (tempEl) {
        tempEl.textContent =
            current.temperature_2m != null
                ? `${Number(current.temperature_2m).toFixed(1)}°`
                : "--";
    }

    document.getElementById("current-location-label").textContent =
        locationName;

    document.getElementById("gauge-location-text").textContent =
        locationName;

    document.getElementById("gauge-updated-text").textContent =
        `Updated at ${new Date(current.time).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        })}`;

    document.getElementById("data-state-badge").textContent =
        "Live Data";

    if (current.us_aqi != null) {
        setGaugeProgress((Number(current.us_aqi) / 300) * 100);
    }
renderAdvice(current.us_aqi);
    renderSmartWindow(airQuality);
}

async function fetchAndRenderAirQuality(latitude, longitude, locationName) {

    const requestId = ++activeAqiRequest;

    const statusEl = document.getElementById("city-search-status");

    if (statusEl) {
        statusEl.textContent = `Fetching AQI for ${locationName}...`;
    }

    try {
        const airQuality = await getAirQuality(latitude, longitude);

        // Ignore an older request if a newer location was selected.
        if (requestId !== activeAqiRequest) return;

        renderAirQuality(airQuality, locationName);

        if (statusEl) statusEl.textContent = "";

        closeAllPopovers();

    } catch (error) {

        if (requestId !== activeAqiRequest) return;

        console.error("Air Quality Error:", error);

        if (statusEl) {
            statusEl.textContent =
                "Unable to fetch air quality. Please try again.";
        }
    }
}

async function loadCurrentLocation() {

    const statusEl = document.getElementById("city-search-status");

    if (statusEl) {
        statusEl.textContent = "Detecting your location...";
    }

    try {
        const location = await getUserLocation();

        await fetchAndRenderAirQuality(
            location.latitude,
            location.longitude,
            "Current Location"
        );

    } catch (error) {

        console.error("Location Error:", error);

        if (statusEl) {
            statusEl.textContent =
                "Unable to detect location. Check location permission.";
        }
    }
}
  // ── AUTHENTICATION GUARD ──────────────────────
observeAuthState((user) => {
    if (!user) {
        window.location.replace("./login.html");
        return;
    }
    // ── LIVE AIR QUALITY DATA ──────────────────

loadCurrentLocation();

    // Get user's name
    const fullName = user.displayName?.trim() || user.email?.split("@")[0] || "User";

    // Generate initials
    const initials = fullName
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0].toUpperCase())
        .join("");

    // Update avatar
    const avatarInitials = document.querySelector(".avatar-initials");

    if (avatarInitials) {
        avatarInitials.textContent = initials;
    }
});

  // ── Element refs ──────────────────────────────────────
  const greetingTimeEl       = document.getElementById("greeting-time");
  const locationBtn          = document.getElementById("btn-location");
  const locationPopover      = document.getElementById("location-popover");
  const locationLabel        = document.getElementById("current-location-label");
  const locationOptions      = document.querySelectorAll(".popover-option");
  // ── CITY SEARCH ──────────────────────────────

const citySearchInput = document.getElementById("city-search-input");
const citySearchResults = document.getElementById("city-search-results");
const citySearchStatus = document.getElementById("city-search-status");
const useCurrentLocationBtn =
    document.getElementById("use-current-location");

let searchTimeout = null;
let searchController = null;

async function searchCities(query) {

    if (!query || query.trim().length < 2) {
        citySearchResults.hidden = true;
        citySearchResults.innerHTML = "";
        return;
    }

    if (searchController) {
        searchController.abort();
    }

    searchController = new AbortController();

    try {

        citySearchStatus.textContent = "Searching cities...";

        const params = new URLSearchParams({
            name: query.trim(),
            count: "7",
            language: "en",
            format: "json"
        });

        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?${params}`,
            { signal: searchController.signal }
        );

        if (!response.ok) {
            throw new Error("City search failed.");
        }

        const data = await response.json();

        citySearchResults.innerHTML = "";

        if (!data.results?.length) {
            citySearchResults.hidden = false;
            citySearchStatus.textContent = "No cities found.";
            return;
        }

        data.results.forEach(city => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "city-result";
            button.setAttribute("role", "option");

            const cityName = document.createElement("span");
            cityName.className = "city-result-name";
            cityName.textContent = city.name;

            const details = document.createElement("span");
            details.className = "city-result-details";

            details.textContent = [
                city.admin1,
                city.country
            ].filter(Boolean).join(", ");

            button.append(cityName, details);

            button.addEventListener("click", () => {

                const locationName = city.name;

                citySearchInput.value = locationName;

                fetchAndRenderAirQuality(
                    city.latitude,
                    city.longitude,
                    locationName
                );
            });

            citySearchResults.appendChild(button);
        });

        citySearchResults.hidden = false;
        citySearchStatus.textContent = "";

    } catch (error) {

        if (error.name === "AbortError") return;

        console.error("City Search Error:", error);

        citySearchStatus.textContent =
            "Unable to search cities. Try again.";
    }
}


// Search input with debounce
citySearchInput?.addEventListener("input", () => {

    clearTimeout(searchTimeout);

    const query = citySearchInput.value.trim();

    if (query.length < 2) {
        citySearchResults.hidden = true;
        citySearchResults.innerHTML = "";
        citySearchStatus.textContent = "";
        return;
    }

    searchTimeout = setTimeout(() => {
        searchCities(query);
    }, 300);

});


// Popular city buttons
document.querySelectorAll(".city-chip").forEach(button => {

    button.addEventListener("click", async () => {

        const cityName = button.dataset.city;

        citySearchInput.value = cityName;

        citySearchResults.hidden = true;

        try {

            citySearchStatus.textContent =
                `Finding ${cityName}...`;

            const params = new URLSearchParams({
                name: cityName,
                count: "1",
                language: "en",
                format: "json"
            });

            const response = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?${params}`
            );

            if (!response.ok) {
                throw new Error("Unable to find city.");
            }

            const data = await response.json();
            const city = data.results?.[0];

            if (!city) {
                throw new Error("City not found.");
            }

            await fetchAndRenderAirQuality(
                city.latitude,
                city.longitude,
                city.name
            );

        } catch (error) {

            console.error(error);

            citySearchStatus.textContent =
                `Unable to load ${cityName}.`;
        }
    });

});


// Restore GPS location
useCurrentLocationBtn?.addEventListener("click", () => {

    citySearchInput.value = "";
    citySearchResults.hidden = true;

    loadCurrentLocation();

});
  const notificationsBtn     = document.getElementById("btn-notifications");
  const notificationsPopover = document.getElementById("notifications-popover");
  const profileAvatarBtn     = document.getElementById("btn-profile");
  const profilePopover       = document.getElementById("profile-popover");
  const logoutBtn            = document.getElementById("btn-logout");

  

  const progressRing         = document.getElementById("aqi-progress-ring");
  const gaugeNeedle          = document.getElementById("gauge-needle");
  const aqiValueEl           = document.getElementById("aqi-value");
  const aqiStatusEl          = document.getElementById("aqi-status");
  const gaugeLocationEl      = document.getElementById("gauge-location-text");
  const gaugeUpdatedEl       = document.getElementById("gauge-updated-text");

  const timelineSlots        = document.querySelectorAll(".timeline-slot");
  const timelineNoteEl       = document.getElementById("timeline-selection-note");
// Radial navigation
const dock = document.getElementById("dock");
const mainDockButton = document.getElementById("main");
const dockButtons = document.querySelectorAll(".dock-btn");

// Scroll container
const contentStage = document.getElementById("content-stage");
  // Smart Map references
const smartMapOverlay = document.getElementById("smart-map-overlay");
const closeSmartMapBtn = document.getElementById("close-smart-map");

  // Selector / tab refs
  const arcContainer         = document.getElementById("arc");
  const contentPanels        = document.querySelectorAll(".content-panel");

  const RING_RADIUS          = 116;
  const RING_CIRCUMFERENCE   = 2 * Math.PI * RING_RADIUS; // ≈ 729.0
  const hasGsap              = typeof window.gsap !== "undefined";

 

  // ── 1. Greeting ───────────────────────────────────────
  function updateGreeting() {
    if (!greetingTimeEl) return;
    const h = new Date().getHours();
    greetingTimeEl.textContent =
      h < 12 ? "Good morning" :
      h < 17 ? "Good afternoon" :
               "Good evening";
  }
  updateGreeting();

  // ── 2. Popovers ───────────────────────────────────────
  function closeAllPopovers() {
    [locationPopover, notificationsPopover, profilePopover].forEach(pop => {
      if (pop) { pop.hidden = true; }
    });
    locationBtn?.setAttribute("aria-expanded", "false");
    notificationsBtn?.setAttribute("aria-expanded", "false");
    profileAvatarBtn?.setAttribute("aria-expanded", "false");
  }

  function togglePopover(btn, popover) {
    if (!btn || !popover) return;
    const isOpen = !popover.hidden;
    closeAllPopovers();
    if (!isOpen) {
      popover.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    }
  }

  locationBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePopover(locationBtn, locationPopover);
  });

  notificationsBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePopover(notificationsBtn, notificationsPopover);
  });

  profileAvatarBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePopover(profileAvatarBtn, profilePopover);
  });

  // Popover ke andar click karne par wo turant band na ho
  [locationPopover, notificationsPopover, profilePopover].forEach(pop => {
    pop?.addEventListener("click", (e) => e.stopPropagation());
  });

  // Logout click handler (using imported logoutUser)
  logoutBtn?.addEventListener("click", async () => {
    closeAllPopovers();
    try {
      await logoutUser();
      window.location.replace("./login.html");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  });

  locationOptions.forEach(opt => {
    opt.addEventListener("click", () => {
      const val = opt.getAttribute("data-value");
      if (locationLabel) locationLabel.textContent = val;
      if (gaugeLocationEl) gaugeLocationEl.textContent = val;
      closeAllPopovers();
    });
  });

  document.addEventListener("click", () => closeAllPopovers());

  // ── 3. CURVED ARC SELECTOR / TAB SWITCHING ────────────
  let activeTabKey = "aqi";
  let arcGlider    = null;
  let arcSegs      = [];
  const ARC_ANGLES = [-40 / 3 * 2, 0, 40 / 3 * 2];

  function initArcSelector() {
    if (!arcContainer) return;

    const C   = [170, 265];
    const R2  = 261;
    const R1  = 199;
    const K   = 57.2958;
    const TOT = 40;
    const h   = TOT / 3;

    function pt(r, a) {
      a = a / K;
      return (
        (C[0] + r * Math.sin(a)).toFixed(1) +
        " " +
        (C[1] - r * Math.cos(a)).toFixed(1)
      );
    }

    function sector(c, hh, rc) {
      const a1 = c - hh;
      const a2 = c + hh;
      const d2 = rc / R2 * K;
      const d1 = rc / R1 * K;

      return (
        "M" + pt(R2, a1 + d2) +
        " A" + R2 + " " + R2 + " 0 0 1 " + pt(R2, a2 - d2) +
        " Q" + pt(R2, a2) + " " + pt(R2 - rc, a2) +
        " L" + pt(R1 + rc, a2) +
        " Q" + pt(R1, a2) + " " + pt(R1, a2 - d1) +
        " A" + R1 + " " + R1 + " 0 0 0 " + pt(R1, a1 + d1) +
        " Q" + pt(R1, a1) + " " + pt(R1 + rc, a1) +
        " L" + pt(R2 - rc, a1) +
        " Q" + pt(R2, a1) + " " + pt(R2, a1 + d2) +
        "Z"
      );
    }

    const svg = `
      <svg class="arcsvg" viewBox="0 0 340 120" width="340" height="120" aria-hidden="true">
        <defs>
         <linearGradient id="dA" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#FFFFFF" stop-opacity=".38"/>
  <stop offset=".5" stop-color="#FFFFFF" stop-opacity=".42"/>
  <stop offset="1" stop-color="#FFFFFF" stop-opacity=".25"/>
</linearGradient>

          <linearGradient id="dG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#F7F5F1" stop-opacity=".88"/>
            <stop offset=".55" stop-color="#F7F5F1" stop-opacity=".42"/>
            <stop offset="1" stop-color="#F7F5F1" stop-opacity=".72"/>
          </linearGradient>

          <filter id="dS" x="-20%" y="-20%" width="140%" height="170%">
            <feDropShadow dx="0" dy="6" stdDeviation="6"
              flood-color="#344945" flood-opacity=".18"/>
          </filter>
        </defs>

        <path d="${sector(0, TOT, 10)}" fill="url(#dA)" filter="url(#dS)" />

        <path
          id="gs5"
          d="${sector(0, h - 0.5, 10)}"
          fill="url(#dG)"
          stroke="rgba(255,255,255,.95)"
          stroke-width="1.6"
          filter="url(#dS)"
          style="
            transform-origin:170px 265px;
            transition:transform .55s cubic-bezier(.3,1.25,.5,1);
          "
        />
      </svg>
    `;

    arcContainer.insertAdjacentHTML("afterbegin", svg);

    arcSegs   = Array.from(arcContainer.querySelectorAll(".seg"));
    arcGlider = document.getElementById("gs5");

    arcSegs.forEach((button, i) => {
      const a = ARC_ANGLES[i] / K;
      const r = (R1 + R2) / 2;
      const x = 170 + r * Math.sin(a);
      const y = 265 - r * Math.cos(a);

      button.style.left = (x - 28) + "px";
      button.style.top  = (y - 28) + "px";

      button.addEventListener("click", () => {
        switchTab(button.getAttribute("data-tab"));
      });
    });

    if (arcGlider) {
      arcGlider.style.transition = "none";
      arcGlider.style.transform  = "rotate(" + ARC_ANGLES[1] + "deg)";
      arcGlider.getBoundingClientRect();
      arcGlider.style.transition = "transform .55s cubic-bezier(.3,1.25,.5,1)";
    }
  }

  function switchTab(tabKey) {
    if (!tabKey || tabKey === activeTabKey) return;
    activeTabKey = tabKey;

    arcSegs.forEach((btn, idx) => {
      const isMatch = btn.getAttribute("data-tab") === tabKey;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
      if (isMatch && arcGlider) {
        const segIndex = Number(btn.getAttribute("data-i") ?? idx);
        arcGlider.style.transform = "rotate(" + ARC_ANGLES[segIndex] + "deg)";
      }
    });

    contentPanels.forEach(panel => {
      const isTarget = panel.id === `panel-${tabKey}`;
      if (isTarget) {
        panel.hidden = false;
        panel.classList.remove("is-active");
        void panel.offsetHeight;
        panel.classList.add("is-active");
        panel.setAttribute("aria-hidden", "false");
      } else {
        panel.classList.remove("is-active");
        panel.setAttribute("aria-hidden", "true");
        setTimeout(() => {
          if (!panel.classList.contains("is-active")) {
            panel.hidden = true;
          }
        }, 380);
      }
    });
  }

  initArcSelector();

  // ── 4. AQI Gauge Ring ─────────────────────────────────
  function setGaugeProgress(percent) {
    if (!progressRing) return;
    const clamped = Math.max(0, Math.min(100, percent));
    const offset  = RING_CIRCUMFERENCE * (1 - clamped / 100);

    progressRing.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;

    if (gaugeNeedle) {
      const angle = clamped * 3.6;
      if (hasGsap) {
        window.gsap.to(gaugeNeedle, {
          attr: { transform: `rotate(${angle} 130 130)` },
          duration: 1,
          ease: "power2.out"
        });
      } else {
        gaugeNeedle.setAttribute("transform", `rotate(${angle} 130 130)`);
      }
    }

    if (hasGsap) {
      window.gsap.to(progressRing, {
        strokeDashoffset: offset,
        duration: 1,
        ease: "power2.out"
      });
    } else {
      progressRing.style.strokeDashoffset = `${offset}`;
    }
  }

 

   // ── 6. SMART WINDOW — LIVE AQI FORECAST ──────────────

  let smartWindowData = {};
  let recommendedWindowTime = null;

  function renderSmartWindow(airQuality) {
    const hourly = airQuality.hourly;

    if (!hourly || !hourly.time || !hourly.us_aqi) {
      console.error("Hourly AQI forecast unavailable.");
      return;
    }

    const now = new Date();

    const todayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0")
    ].join("-");

    const currentHour = now.getHours();

    // AQI category
    function getWindowQuality(aqi) {
      if (aqi <= 50) return "good";
      if (aqi <= 100) return "moderate";
      return "poor";
    }

    // Get AQI for each timeline slot
    const slotsData = Array.from(timelineSlots).map(slot => {
      const time = slot.dataset.slot;

      const forecastTime = `${todayKey}T${time}`;

      const index = hourly.time.indexOf(forecastTime);

      const aqi = index !== -1 && Number.isFinite(hourly.us_aqi[index])
    ? hourly.us_aqi[index]
    : null;

      return {
        slot,
        time,
        aqi,
        quality: aqi !== null ? getWindowQuality(aqi) : null
      };
    });

    // Compare all available upcoming slots.
// Lowest AQI wins, regardless of whether it is above 100.

const suitableSlots = slotsData.filter(item => {
    const hour = Number(item.time.split(":")[0]);
    const forecastTime = `${todayKey}T${item.time}`;

    return (
        Number.isFinite(item.aqi) &&
        forecastTime >= `${todayKey}T${String(currentHour).padStart(2, "0")}:00`
    );
});

const bestSlot = suitableSlots.length
    ? suitableSlots.reduce((best, item) =>
        item.aqi < best.aqi ? item : best
      )
    : null;
   

    // Update timeline cards
    slotsData.forEach(item => {
      const { slot, time, aqi, quality } = item;

      const tag = slot.querySelector(".slot-tag");
      const fill = slot.querySelector(".slot-fill");

      slot.classList.remove("is-recommended", "is-selected");

      if (aqi === null) {
        slot.dataset.quality = "unavailable";

        if (tag) tag.textContent = "--";
        if (fill) fill.style.height = "0%";

        return;
      }

      slot.dataset.quality = quality;
      slot.dataset.aqi = aqi;

      // Visual bar based on AQI (0–300 scale)
      if (fill) {
        const height = Math.max(8, Math.min(100, (aqi / 300) * 100));
        fill.style.height = `${height}%`;
      }

      // Update quality label
     if (tag) {
    tag.className = "slot-tag";

    if (bestSlot && bestSlot.time === time) {
        tag.textContent = "Best";
        tag.classList.add("best-tag");
    } else {
        const rank = [...suitableSlots]
            .sort((a, b) => a.aqi - b.aqi)
            .findIndex(slotData => slotData.time === time) + 1;

        tag.textContent = rank > 0
            ? `${rank}${rank === 2 ? "nd" : rank === 3 ? "rd" : "th"} lowest`
            : "Unavailable";

        tag.classList.add("mod-tag");
    }
}

      // Mark best upcoming hour
      if (bestSlot && bestSlot.time === time) {
        slot.classList.add("is-recommended");

        if (tag) {
          tag.textContent = "Best ✦";
          tag.className = "slot-tag best-tag";
        }
      }
    });

    // Save forecast data for click recommendations
    smartWindowData = {};

    slotsData.forEach(item => {
      smartWindowData[item.time] = item;
    });

    // Initial recommendation
    if (bestSlot) {
      showWindowRecommendation(bestSlot.time);
    } else if (timelineNoteEl) {
      const noteText = timelineNoteEl.querySelector(".note-text");
      const noteIcon = timelineNoteEl.querySelector(".note-icon");

      if (noteText) {
        noteText.textContent =
          "No suitable window-opening time found for the remaining hours today. Outdoor AQI is above 100.";
      }

      if (noteIcon) noteIcon.textContent = "⚠️";
    }

    console.log("Smart Window Forecast:", slotsData);
    console.log("Recommended Window:", bestSlot);
  }

  // Show recommendation for selected hour
  function showWindowRecommendation(time) {
    if (!timelineNoteEl) return;

    const item = smartWindowData[time];

    const noteText = timelineNoteEl.querySelector(".note-text");
    const noteIcon = timelineNoteEl.querySelector(".note-icon");

    if (!item || item.aqi === null) {
      if (noteText) noteText.textContent =
        "Forecast data is unavailable for this time.";

      if (noteIcon) noteIcon.textContent = "⚠️";
      return;
    }

   const { aqi, quality } = item;
let recommendation = "";

if (time === recommendedWindowTime) {
    recommendation =
        `AQI is ${aqi}. This is the cleanest available time today. Consider opening your windows during this hour for ventilation.`;
} else if (quality === "good") {
    recommendation =
        `AQI is ${aqi} (Good). Outdoor air quality is good at this time.`;
} else if (quality === "moderate") {
    recommendation =
        `AQI is ${aqi} (Moderate). Consider brief ventilation if needed.`;
} else {
    recommendation =
        `AQI is ${aqi} (Poor). This is not the preferred time for ventilation.`;
}

    if (noteText) noteText.textContent = recommendation;

    if (noteIcon) {
      noteIcon.textContent =
        quality === "good" ? "✦" :
        quality === "moderate" ? "🕐" : "⚠️";
    }
  }

  // Timeline click events
  timelineSlots.forEach(slot => {
    slot.addEventListener("click", () => {
      timelineSlots.forEach(s => s.classList.remove("is-selected"));

      slot.classList.add("is-selected");

      const time = slot.dataset.slot;

      showWindowRecommendation(time);
    });
  });

  // ── 7. RADIAL BOTTOM NAVIGATION ─────────────────

let isDockOpen = false;

function setDockOpen(open) {

    isDockOpen = open;

    dock?.classList.toggle("open", open);

    mainDockButton?.setAttribute(
        "aria-expanded",
        String(open)
    );

    mainDockButton?.setAttribute(
        "aria-label",
        open ? "Close navigation" : "Open navigation"
    );

    dockButtons.forEach(button => {
        button.setAttribute("tabindex", open ? "0" : "-1");
    });
}


// Main button: open / close
mainDockButton?.addEventListener("click", () => {

    dock.classList.remove("hide");

    setDockOpen(!isDockOpen);

});


// ── SMART MAP ─────────────────────────

function openSmartMap() {

    if (!smartMapOverlay) return;

    closeAllPopovers();

    setDockOpen(false);

    smartMapOverlay.hidden = false;

    document.body.classList.add("smart-map-active");

    requestAnimationFrame(() => {

        smartMapOverlay.classList.add("is-open");

        initializeSmartMap();

    });

    setActiveNav("map");
}


function closeSmartMap() {

    if (!smartMapOverlay || smartMapOverlay.hidden) return;

    smartMapOverlay.classList.remove("is-open");

    document.body.classList.remove("smart-map-active");

    setTimeout(() => {

        smartMapOverlay.hidden = true;

    }, 350);

    setActiveNav("home");
}


closeSmartMapBtn?.addEventListener("click", closeSmartMap);


// ── ACTIVE NAVIGATION ─────────────────

function setActiveNav(navKey) {

    dockButtons.forEach(button => {

        const isMatch = button.dataset.nav === navKey;

        button.classList.toggle("is-active", isMatch);

        if (isMatch) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }

    });

}


// ── NAV BUTTON ACTIONS ─────────────────

dockButtons.forEach(button => {

    button.addEventListener("click", () => {

        const navKey = button.dataset.nav;

        if (!navKey) return;

        setDockOpen(false);

        // SMART MAP
        if (navKey === "map") {

            openSmartMap();

            return;
        }

        // Other navigation
        closeSmartMap();

        setActiveNav(navKey);

        const navToTab = {
            home: "aqi",
            explore: "advice"
        };

        if (navToTab[navKey]) {

            switchTab(navToTab[navKey]);

        }

        // PROFILE
        if (navKey === "profile") {

            togglePopover(profileAvatarBtn, profilePopover);

        }

    });

});


// ── SCROLL: HIDE DOWN / SHOW UP ─────────────

let lastScrollPosition = 0;

contentStage?.addEventListener("scroll", () => {

    const currentPosition = contentStage.scrollTop;

    const difference = currentPosition - lastScrollPosition;

    if (Math.abs(difference) < 6) return;

    if (difference > 0 && currentPosition > 20) {

        dock.classList.add("hide");

        setDockOpen(false);

    } else {

        dock.classList.remove("hide");

    }

    lastScrollPosition = currentPosition;

}, { passive: true });


// ── ESCAPE KEY ─────────────────────────────

document.addEventListener("keydown", (e) => {

    if (e.key !== "Escape") return;

    if (smartMapOverlay && !smartMapOverlay.hidden) {

        closeSmartMap();

        return;

    }

    if (isDockOpen) {

        setDockOpen(false);

    }

});

  // ── 9. Initialise ─────────────────────────────────────
  if (progressRing) {
    progressRing.style.strokeDasharray  = `${RING_CIRCUMFERENCE}`;
    progressRing.style.strokeDashoffset = `${RING_CIRCUMFERENCE}`;
  }

  setDockOpen(false);



});