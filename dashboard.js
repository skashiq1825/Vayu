/* ═══════════════════════════════════════════════════════
   YU DASHBOARD — dashboard.js
   Single-screen interactive dashboard logic
═══════════════════════════════════════════════════════ */
import { observeAuthState, logoutUser } from "./auth.js";
import { getAirQuality } from "./air-quality.js";
import { getUserLocation } from "./location.js";
import { initializeSmartMap } from "./smart-map.js";

document.addEventListener("DOMContentLoaded", () => {

  // ── AUTHENTICATION GUARD ──────────────────────
observeAuthState((user) => {
    if (!user) {
        window.location.replace("./login.html");
        return;
    }
    // ── LIVE AIR QUALITY DATA ──────────────────

async function loadAirQuality() {
    try {
        // 1. Get user's location
        const location = await getUserLocation();

        console.log("User Location:", location);

        // 2. Fetch air quality data
        const airQuality = await getAirQuality(
            location.latitude,
            location.longitude
        );

      // 3. Display API response
console.log("Air Quality Data:", airQuality);

const current = airQuality.current;
renderSmartWindow(airQuality);

// AQI category
function getAQIStatus(aqi) {
    if (aqi <= 50) return "Good";
    if (aqi <= 100) return "Moderate";
    if (aqi <= 150) return "Unhealthy for Sensitive Groups";
    if (aqi <= 200) return "Unhealthy";
    if (aqi <= 300) return "Very Unhealthy";
    return "Hazardous";
}

// Format pollutant values
function formatValue(value) {
    return value != null ? Number(value).toFixed(1) : "--";
}

// Update main AQI
document.getElementById("aqi-value").textContent =
    current.us_aqi ?? "--";

document.getElementById("aqi-status").textContent =
    current.us_aqi != null
        ? getAQIStatus(current.us_aqi)
        : "Data unavailable";

// Update pollutant metrics
document.getElementById("m-pm25").textContent =
    formatValue(current.pm2_5);

document.getElementById("m-pm10").textContent =
    formatValue(current.pm10);

// Update location labels
document.getElementById("current-location-label").textContent =
    "Current Location";

document.getElementById("gauge-location-text").textContent =
    "Current Location";

// Update timestamp
document.getElementById("gauge-updated-text").textContent =
    `Updated at ${new Date(current.time).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    })}`;

// Update API status badge
document.getElementById("data-state-badge").textContent =
    "Live Data";

console.table({
    "US AQI": current.us_aqi,
    "PM2.5": current.pm2_5,
    "PM10": current.pm10
});

    } catch (error) {
        console.error("Air Quality Error:", error);
    }
}

loadAirQuality();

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

  const navDrawer            = document.getElementById("nav-drawer");
  const navDragHandle        = document.getElementById("nav-drag-handle");
  const circularDock         = document.getElementById("circular-dock");
  const dockButtons          = document.querySelectorAll(".dock-btn");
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
            <stop offset="0" stop-color="#D5E3E8"/>
            <stop offset="1" stop-color="#E4E3BC"/>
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

  // ── 7. Hidden Draggable Bottom Navigation ─────────────
  let isDockExpanded      = false;
  let isDraggingDock      = false;
  let activePointerId     = null;
  let dragStartY          = 0;
  let dragStartX          = 0;
  let dragStartProgress   = 0;
  let currentDragProgress = 0;
  let didDragMove         = false;

  function getDockTravel() {
    if (!circularDock) return 92;
    return Math.max(76, circularDock.offsetHeight + 16);
  }

  function applyDrawerProgress(progress, animate = false) {
    if (!navDrawer) return;
    const clamped  = Math.max(0, Math.min(1, progress));
    const travel   = getDockTravel();
    const offsetPx = (1 - clamped) * travel;
    currentDragProgress = clamped;

    if (animate && hasGsap) {
      window.gsap.to(navDrawer, {
        "--drawer-offset": `${offsetPx}px`,
        "--dock-progress": clamped,
        duration: 0.36,
        ease: "power3.out"
      });
    } else {
      navDrawer.style.setProperty("--drawer-offset", `${offsetPx}px`);
      navDrawer.style.setProperty("--dock-progress", `${clamped}`);
    }
  }

  function setDockExpanded(expanded, animate = true) {
    isDockExpanded = expanded;
    if (!navDrawer || !navDragHandle || !circularDock) return;

    navDrawer.setAttribute("data-expanded", String(expanded));
    navDragHandle.setAttribute("aria-expanded", String(expanded));
    navDragHandle.setAttribute(
      "aria-label",
      expanded ? "Pull down or tap to hide navigation" : "Pull up or tap to open navigation"
    );
    circularDock.setAttribute("aria-hidden", String(!expanded));

    dockButtons.forEach(btn => {
      btn.setAttribute("tabindex", expanded ? "0" : "-1");
    });

    applyDrawerProgress(expanded ? 1 : 0, animate);
  }

  navDragHandle?.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    isDraggingDock      = true;
    activePointerId     = e.pointerId;
    dragStartY          = e.clientY;
    dragStartX          = e.clientX;
    dragStartProgress   = isDockExpanded ? 1 : 0;
    currentDragProgress = dragStartProgress;
    didDragMove         = false;

    navDrawer?.classList.add("is-dragging");
    if (hasGsap && navDrawer) window.gsap.killTweensOf(navDrawer);
    if (typeof navDragHandle.setPointerCapture === "function") {
      navDragHandle.setPointerCapture(e.pointerId);
    }
  });

  navDragHandle?.addEventListener("pointermove", (e) => {
    if (!isDraggingDock || e.pointerId !== activePointerId) return;
    const dY = e.clientY - dragStartY;
    const dX = e.clientX - dragStartX;

    if (Math.abs(dY) > 5 || Math.abs(dX) > 5) didDragMove = true;
    if (didDragMove) e.preventDefault();

    const travel      = getDockTravel();
    const nextProgress = dragStartProgress + (-dY / travel);
    applyDrawerProgress(nextProgress, false);
  });

  function finishDockPointer(e) {
    if (!isDraggingDock || e.pointerId !== activePointerId) return;
    isDraggingDock  = false;
    activePointerId = null;
    navDrawer?.classList.remove("is-dragging");

    try { navDragHandle?.releasePointerCapture(e.pointerId); } catch (_) {}

    if (!didDragMove) {
      setDockExpanded(!isDockExpanded, true);
      return;
    }

    const dY = e.clientY - dragStartY;
    let shouldExpand = currentDragProgress >= 0.4;
    if (!isDockExpanded && dY < -24) shouldExpand = true;
    else if (isDockExpanded && dY > 24) shouldExpand = false;

    setDockExpanded(shouldExpand, true);
  }

  navDragHandle?.addEventListener("pointerup",     finishDockPointer);
  navDragHandle?.addEventListener("pointercancel", finishDockPointer);

  navDragHandle?.addEventListener("click", (e) => {
    if (e.detail === 0) setDockExpanded(!isDockExpanded, true);
  });

  navDragHandle?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setDockExpanded(!isDockExpanded, true);
    }
  });

  document.addEventListener("keydown", (e) => {

    if (e.key === "Escape") {

        if (smartMapOverlay && !smartMapOverlay.hidden) {
            closeSmartMap();
            return;
        }

        if (isDockExpanded) {
            setDockExpanded(false, true);
        }
    }

});

  window.addEventListener("resize", () => {
    if (!isDraggingDock) applyDrawerProgress(isDockExpanded ? 1 : 0, false);
  });
// ── SMART MAP OVERLAY ─────────────────────────

function openSmartMap() {
    if (!smartMapOverlay) return;

    closeAllPopovers();

    smartMapOverlay.hidden = false;
    document.body.classList.add("smart-map-active");

    requestAnimationFrame(() => {
        smartMapOverlay.classList.add("is-open");

        // Initialize interactive map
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

  // ── 8. Dock Navigation ────────────────────────────────
  function setActiveNav(navKey) {
    dockButtons.forEach(btn => {
      const isMatch = btn.getAttribute("data-nav") === navKey;
      btn.classList.toggle("is-active", isMatch && !btn.classList.contains("dock-btn--center"));
      if (isMatch) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });
  }

dockButtons.forEach(btn => {
    btn.addEventListener("click", () => {

        const navKey = btn.getAttribute("data-nav");

        if (!navKey) return;

        // Smart Map
        if (navKey === "map") {
            openSmartMap();
            return;
        }

        // Normal dashboard navigation
        closeSmartMap();

        setActiveNav(navKey);

        const navToTab = {
            home: "aqi",
            routine: "advice",
            explore: "advice"
        };

        if (navToTab[navKey]) {
            switchTab(navToTab[navKey]);
        }
    });
});
  profileAvatarBtn?.addEventListener("click", () => setActiveNav("profile"));

  // ── 9. Initialise ─────────────────────────────────────
  if (progressRing) {
    progressRing.style.strokeDasharray  = `${RING_CIRCUMFERENCE}`;
    progressRing.style.strokeDashoffset = `${RING_CIRCUMFERENCE}`;
  }

  setDockExpanded(false, false);



});