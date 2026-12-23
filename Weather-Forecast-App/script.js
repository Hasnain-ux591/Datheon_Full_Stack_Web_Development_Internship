
// =====================================
// WEATHER NOW - CONFIGURATION
// =====================================

// Apni NEW OpenWeatherMap API key yahan paste karein.
const API_KEY = "YOUR_API_KEY";

const BASE_URL = "https://api.openweathermap.org/data/2.5";

// HTML elements
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");

const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");
const weatherContent = document.getElementById("weatherContent");
const welcomeMessage = document.getElementById("welcomeMessage");

// =====================================
// SEARCH EVENT
// =====================================

searchForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const city = cityInput.value.trim();

    if (!city) {
        showError("Please enter a city name.");
        return;
    }

    if (API_KEY === "PASTE_YOUR_NEW_API_KEY_HERE" || !API_KEY.trim()) {
        showError("Please add your OpenWeatherMap API key in script.js first.");
        return;
    }

    await getWeather(city);
});

// =====================================
// GET WEATHER DATA
// =====================================

async function getWeather(city) {
    showLoading(true);
    hideError();

    try {
        const encodedCity = encodeURIComponent(city);

        const currentURL =
            `${BASE_URL}/weather?q=${encodedCity}&appid=${API_KEY}&units=metric`;

        const forecastURL =
            `${BASE_URL}/forecast?q=${encodedCity}&appid=${API_KEY}&units=metric`;

        // Fetch both APIs asynchronously
        const [currentResponse, forecastResponse] = await Promise.all([
            fetch(currentURL),
            fetch(forecastURL)
        ]);

        // Handle current weather errors
        if (!currentResponse.ok) {
            if (currentResponse.status === 404) {
                throw new Error("City not found. Please check the spelling and try again.");
            }

            if (currentResponse.status === 401) {
                throw new Error("Invalid API key. Check your OpenWeatherMap API key.");
            }

            if (currentResponse.status === 429) {
                throw new Error("API request limit reached. Please try again later.");
            }

            throw new Error("Unable to retrieve weather information. Please try again.");
        }

        // Handle forecast errors
        if (!forecastResponse.ok) {
            if (forecastResponse.status === 401) {
                throw new Error("API key is not authorized for the forecast service.");
            }

            throw new Error("Unable to retrieve the 5-day forecast. Please try again.");
        }

        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();

        displayCurrentWeather(currentData);
        displayForecast(forecastData, currentData.timezone, currentData.dt);

        weatherContent.hidden = false;
        welcomeMessage.hidden = true;

    } catch (error) {
        console.error("Weather API error:", error);

        weatherContent.hidden = true;
        welcomeMessage.hidden = true;

        if (error instanceof TypeError) {
            showError("Network error. Please check your internet connection.");
        } else {
            showError(error.message || "Something went wrong. Please try again.");
        }

    } finally {
        showLoading(false);
    }
}

// =====================================
// DISPLAY CURRENT WEATHER
// =====================================

function displayCurrentWeather(data) {
    const temperature = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const minTemp = Math.round(data.main.temp_min);
    const maxTemp = Math.round(data.main.temp_max);

    const condition = data.weather[0].description;
    const mainCondition = data.weather[0].main;
    const iconCode = data.weather[0].icon;

    document.getElementById("cityName").textContent =
        `${data.name}, ${data.sys.country}`;

    document.getElementById("currentDate").textContent =
        formatCityDate(data.dt, data.timezone);

    document.getElementById("temperature").textContent = temperature;

    document.getElementById("feelsLike").textContent =
        `Feels like ${feelsLike}°C`;

    document.getElementById("minMax").textContent =
        `H: ${maxTemp}°C    L: ${minTemp}°C`;

    document.getElementById("weatherDescription").textContent =
        capitalizeWords(condition);

    document.getElementById("humidity").textContent =
        `${data.main.humidity}%`;

    document.getElementById("windSpeed").textContent =
        `${data.wind.speed} m/s`;

    document.getElementById("pressure").textContent =
        `${data.main.pressure} hPa`;

    document.getElementById("cloudiness").textContent =
        `${data.clouds.all}%`;

    const weatherIcon = document.getElementById("weatherIcon");

    weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    weatherIcon.alt = capitalizeWords(condition);

    updateBackground(mainCondition, iconCode);
}

// =====================================
// DYNAMIC WEATHER BACKGROUND
// =====================================

function updateBackground(condition, iconCode) {
    const body = document.body;

    body.classList.remove(
        "weather-day",
        "weather-rain",
        "weather-clouds",
        "weather-night",
        "weather-snow"
    );

    const isNight = iconCode.endsWith("n");

    if (isNight) {
        body.classList.add("weather-night");
        return;
    }

    const weather = condition.toLowerCase();

    if (weather.includes("rain") || weather.includes("drizzle") ||
        weather.includes("thunderstorm")) {
        body.classList.add("weather-rain");
    } else if (weather.includes("snow")) {
        body.classList.add("weather-snow");
    } else if (weather.includes("cloud") || weather.includes("mist") ||
        weather.includes("fog") || weather.includes("haze")) {
        body.classList.add("weather-clouds");
    } else {
        body.classList.add("weather-day");
    }
}

// =====================================
// DISPLAY 5-DAY FORECAST
// =====================================

function displayForecast(data, timezoneOffset, currentTimestamp) {
    const forecastList = document.getElementById("forecastList");
    forecastList.innerHTML = "";

    const dailyGroups = {};

    // Convert API timestamps into the city's local date and hour.
    data.list.forEach(item => {
        const localDate = new Date(
            (item.dt + timezoneOffset) * 1000
        );

        const dateKey = localDate.toISOString().slice(0, 10);
        const hour = localDate.getUTCHours();

        // Exclude today's date
        const currentLocalDate = new Date(
            (currentTimestamp + timezoneOffset) * 1000
        ).toISOString().slice(0, 10);

        if (dateKey === currentLocalDate) {
            return;
        }

        if (!dailyGroups[dateKey]) {
            dailyGroups[dateKey] = [];
        }

        dailyGroups[dateKey].push({
            ...item,
            localHour: hour
        });
    });

    const dates = Object.keys(dailyGroups).sort().slice(0, 5);

    dates.forEach(dateKey => {
        const entries = dailyGroups[dateKey];

        // Choose the forecast entry closest to 12 PM
        const middayForecast = [...entries].sort(
            (a, b) => Math.abs(a.localHour - 12) -
                      Math.abs(b.localHour - 12)
        )[0];

        // Calculate daily minimum and maximum
        const temperatures = entries.map(item => item.main.temp);

        const minTemp = Math.round(Math.min(...temperatures));
        const maxTemp = Math.round(Math.max(...temperatures));

        const iconCode = middayForecast.weather[0].icon;
        const condition = middayForecast.weather[0].description;

        const date = new Date(dateKey + "T12:00:00Z");

        const dayName = date.toLocaleDateString("en-US", {
            weekday: "short",
            timeZone: "UTC"
        });

        const card = document.createElement("article");
        card.className = "forecast-card";

        const day = document.createElement("p");
        day.className = "forecast-day";
        day.textContent = dayName;

        const icon = document.createElement("img");
        icon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
        icon.alt = capitalizeWords(condition);
        icon.loading = "lazy";

        const description = document.createElement("p");
        description.className = "forecast-condition";
        description.textContent = capitalizeWords(condition);

        const temperature = document.createElement("p");
        temperature.className = "forecast-temp";

        const high = document.createElement("strong");
        high.textContent = `${maxTemp}°`;

        const low = document.createElement("span");
        low.textContent = `${minTemp}°`;

        temperature.append(high, low);
        card.append(day, icon, description, temperature);

        forecastList.appendChild(card);
    });

    if (dates.length === 0) {
        forecastList.textContent = "Forecast information is currently unavailable.";
    }
}

// =====================================
// DATE FORMATTING
// =====================================

function formatCityDate(timestamp, timezoneOffset) {
    const localDate = new Date(
        (timestamp + timezoneOffset) * 1000
    );

    return localDate.toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC"
    });
}

// =====================================
// HELPER FUNCTIONS
// =====================================

function capitalizeWords(text) {
    return text.replace(/\b\w/g, character => character.toUpperCase());
}

function showLoading(isLoading) {
    loading.hidden = !isLoading;
    searchButton.disabled = isLoading;
    searchButton.textContent = isLoading ? "Searching..." : "Search";
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = "block";
}

function hideError() {
    errorMessage.textContent = "";
    errorMessage.style.display = "none";
}
