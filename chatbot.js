const chatToggle = document.getElementById("vayu-chat-toggle");
const chatBox = document.getElementById("vayu-chat");
const chatClose = document.getElementById("vayu-chat-close");
const chatForm = document.getElementById("vayu-chat-form");
const chatInput = document.getElementById("vayu-chat-input");
const chatMessages = document.getElementById("vayu-chat-messages");

chatToggle.addEventListener("click", () => {
    chatBox.classList.toggle("open");
});

chatClose.addEventListener("click", () => {
    chatBox.classList.remove("open");
});

function addMessage(message, type) {
    const div = document.createElement("div");
    div.className = type === "user" ? "user-message" : "bot-message";
    div.textContent = message;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getVayuResponse(question) {
    const q = question.toLowerCase();

    const aqi = Number(
        document.getElementById("aqi-value")?.textContent
    );

    const pm25 = document.getElementById("m-pm25")?.textContent || "--";
    const pm10 = document.getElementById("m-pm10")?.textContent || "--";
    const temp = document.getElementById("m-temp")?.textContent || "--";

    const validAQI = Number.isFinite(aqi) && aqi >= 0;

    let category = "unavailable";
    if (validAQI) {
        if (aqi <= 50) category = "Good";
        else if (aqi <= 100) category = "Satisfactory";
        else if (aqi <= 200) category = "Moderate";
        else if (aqi <= 300) category = "Poor";
        else if (aqi <= 400) category = "Very Poor";
        else category = "Severe";
    }

    if (/hello|hi|hey|namaste/.test(q)) {
        return "Hey! 🌿 I'm VAYU, your air quality companion. Ask me about AQI, pollution or outdoor safety.";
    }

    if (/aqi|air quality|pollution|current/.test(q)) {
        if (!validAQI) {
            return "Your air quality data isn't available yet. Please wait for the dashboard to load live data.";
        }

        return `Your current AQI is ${aqi} (${category}). PM2.5: ${pm25} µg/m³. PM10: ${pm10} µg/m³. Temperature: ${temp}°C.`;
    }

    if (/outside|outdoor|go out|walk|exercise/.test(q)) {
        if (!validAQI) return "I don't have your current AQI yet. Please wait for live data before deciding.";

        if (aqi <= 50) return "Air quality is good. Outdoor activities are generally fine! 🌿";
        if (aqi <= 100) return "Air quality is satisfactory. Most people can enjoy outdoor activities, but sensitive individuals should take care.";
        if (aqi <= 200) return "Consider reducing prolonged or intense outdoor activity, especially if you are sensitive to pollution.";
        return "Avoid strenuous outdoor activity. Consider staying indoors and keeping windows closed if outdoor air is polluted.";
    }

    if (/health|protect|mask|precaution|safe/.test(q)) {
        if (!validAQI) return "Live AQI isn't available yet. General tip: avoid heavy traffic areas and check local air quality before outdoor activity.";

        if (aqi <= 50) return "Air quality is good. Maintain normal outdoor routines. Keep checking updates.";
        if (aqi <= 100) return "If you're sensitive to pollution, limit prolonged outdoor exposure near traffic.";
        if (aqi <= 200) return "Reduce prolonged outdoor exertion. Sensitive groups should take extra care.";
        return "Limit outdoor exposure, avoid strenuous activity and follow local health advisories. An appropriately fitted particulate respirator can help reduce particle exposure.";
    }

    if (/pm2.5|pm 2.5/.test(q)) {
        return `Your current PM2.5 reading is ${pm25} µg/m³.`;
    }

    if (/pm10|pm 10/.test(q)) {
        return `Your current PM10 reading is ${pm10} µg/m³.`;
    }

    if (/temperature|weather|hot|cold/.test(q)) {
        return `The current dashboard temperature reading is ${temp}°C.`;
    }

    if (/window|ventilation|open window/.test(q)) {
        return "Check the Smart Window section for the recommended ventilation times. Prefer ventilating when outdoor air quality is better.";
    }

    return "I can help with AQI, PM2.5, PM10, temperature, outdoor activity and pollution precautions. What would you like to know?";
}

function sendMessage(message) {
    const question = message.trim();
    if (!question) return;

    addMessage(question, "user");
    chatInput.value = "";

    setTimeout(() => {
        addMessage(getVayuResponse(question), "bot");
    }, 350);
}

chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(chatInput.value);
});

document.querySelectorAll(".vayu-quick-prompts button").forEach(button => {
    button.addEventListener("click", () => {
        sendMessage(button.dataset.prompt);
    });
});