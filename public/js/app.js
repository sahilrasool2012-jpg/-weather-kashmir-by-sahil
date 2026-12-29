const places = [
  {name:"Srinagar",lat:34.0837,lon:74.7973},
  {name:"Jammu",lat:32.7266,lon:74.8570},
  {name:"Gulmarg",lat:34.0484,lon:74.3805},
  {name:"Pahalgam",lat:34.0161,lon:75.3150},
  {name:"Sonamarg",lat:34.3042,lon:75.2931},
  {name:"Kupwara",lat:34.5262,lon:74.2550}
];

const $ = id => document.getElementById(id);

function weatherInfo(code){
  if(code===0) return ["Clear sky","☀️"];
  if([1,2].includes(code)) return ["Partly cloudy","🌤️"];
  if(code===3) return ["Overcast","☁️"];
  if([45,48].includes(code)) return ["Foggy","🌫️"];
  if([51,53,55,56,57].includes(code)) return ["Drizzle","🌦️"];
  if([61,63,65,66,67,80,81,82].includes(code)) return ["Rain","🌧️"];
  if([71,73,75,77,85,86].includes(code)) return ["Snowfall","❄️"];
  if([95,96,99].includes(code)) return ["Thunderstorm","⛈️"];
  return ["Weather conditions","🌡️"];
}

async function loadWeather(place){
  $("cityName").textContent=place.name;
  $("updated").textContent="Fetching live weather...";
  $("condition").textContent="Loading...";
  try{
    const url=`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure&models=gfs_seamless&timezone=auto`;
    const response=await fetch(url);
    if(!response.ok) throw new Error("Weather service unavailable");
    const data=await response.json();
    const w=data.current;
    const [condition,icon]=weatherInfo(w.weather_code);
    $("temperature").textContent=Math.round(w.temperature_2m)+"°";
    $("feelsLike").textContent=Math.round(w.apparent_temperature)+"°";
    $("condition").textContent=condition;
    $("weatherIcon").textContent=icon;
    $("humidity").textContent=w.relative_humidity_2m+"%";
    $("wind").textContent=w.wind_speed_10m+" km/h";
    $("rain").textContent=w.precipitation+" mm";
    $("pressure").textContent=Math.round(w.surface_pressure)+" hPa";
    $("updated").textContent="Updated: "+new Date(w.time).toLocaleString();
    loadForecast(place);
    loadHourly(place);
    loadAirQuality(place);
    loadModelConsensus(place);
  }catch(error){
    $("updated").textContent="Unable to load weather. Check your internet connection.";
    $("condition").textContent="Data unavailable";
    console.error(error);
  }
}


async function loadHourly(place){
  const grid=$("hourlyGrid");
  if(!grid) return;
  grid.innerHTML="<p>Loading hourly forecast...</p>";
  try{
    const url=`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&hourly=temperature_2m,precipitation_probability,weather_code&models=gfs_seamless&timezone=auto&forecast_days=2`;
    const response=await fetch(url);
    if(!response.ok) throw new Error("Hourly forecast unavailable");
    const data=await response.json();
    const times=data.hourly.time;
    const now=Date.now();
    let start=times.findIndex(t=>new Date(t).getTime()>=now);
    if(start<0) start=0;
    grid.innerHTML=times.slice(start,start+24).map((time,j)=>{
      const i=start+j;
      const [condition,icon]=weatherInfo(data.hourly.weather_code[i]);
      const hour=new Date(time).toLocaleTimeString("en",{hour:"numeric"});
      return `<article class="hour-card"><b>${hour}</b><span>${icon}</span><strong>${Math.round(data.hourly.temperature_2m[i])}°</strong><small>${data.hourly.precipitation_probability[i] ?? 0}% rain</small></article>`;
    }).join("");
  }catch(error){
    grid.innerHTML="<p>Hourly forecast is temporarily unavailable.</p>";
    console.error(error);
  }
}

async function loadForecast(place){
  const grid = $("forecastGrid");
  grid.innerHTML = "<p>Loading 7-day forecast...</p>";
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&models=gfs_seamless&timezone=auto&forecast_days=7`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Forecast unavailable");
    const data = await response.json();
    grid.innerHTML = data.daily.time.map((day, i) => {
      const [condition, icon] = weatherInfo(data.daily.weather_code[i]);
      const date = new Date(day + "T12:00:00").toLocaleDateString("en", {weekday:"short", day:"numeric"});
      return `<div class="forecast-day">
        <b>${date}</b><span class="forecast-icon">${icon}</span>
        <strong>${Math.round(data.daily.temperature_2m_max[i])}°</strong>
        <span class="forecast-low">${Math.round(data.daily.temperature_2m_min[i])}°</span>
        <small>${condition}</small>
        <small>Rain: ${data.daily.precipitation_sum[i]} mm</small>
      </div>`;
    }).join("");
  } catch(error) {
    grid.innerHTML = "<p>Forecast could not load. Please try again.</p>";
    console.error(error);
  }
}

function renderLocations(){
  $("locations").innerHTML=places.map((p,i)=>`
    <div class="location-card" data-place="${i}">
      <b>${p.name}</b>
      <span>View live weather →</span>
    </div>`).join("");
}

$("locations").addEventListener("click",event=>{
  const card=event.target.closest("[data-place]");
  if(card) loadWeather(places[Number(card.dataset.place)]);
});

async function searchCity(){
  const query=$("citySearch").value.trim();
  if(!query) return;
  $("updated").textContent="Searching for "+query+"...";
  try{
    const url=`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
    const response=await fetch(url);
    const data=await response.json();
    if(!data.results?.length) throw new Error("Location not found");
    const city=data.results[0];
    loadWeather({name:city.name,lat:city.latitude,lon:city.longitude});
  }catch(error){
    $("updated").textContent=error.message;
  }
}

$("searchBtn").addEventListener("click",searchCity);
$("citySearch").addEventListener("keydown",event=>{
  if(event.key==="Enter") searchCity();
});

$("themeToggle").addEventListener("click",()=>{
  document.body.classList.toggle("light");
  $("themeToggle").textContent=document.body.classList.contains("light")?"🌙":"☀";
});

renderLocations();


function initializeWeatherMap(){
  const mapElement = $("weatherMap");
  if (!mapElement || typeof L === "undefined") return;

  const map = window.wkMap = L.map("weatherMap").setView([34.05, 74.85], 8);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  places.forEach(place => {
    L.marker([place.lat, place.lon])
      .addTo(map)
      .bindPopup("<b>" + place.name + "</b><br>Tap its location card to view live weather.");
  });
}

initializeWeatherMap();


async function loadAirQuality(place){
  const grid = $("airGrid");
  if (!grid) return;

  grid.innerHTML = "<p>Loading air quality...</p>";

  try {
    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${place.lat}&longitude=${place.lon}&current=pm10,pm2_5,us_aqi,european_aqi&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Air quality service unavailable");

    const data = await response.json();
    const air = data.current;

    if (!air) throw new Error("No current air-quality data");

    const aqi = air.us_aqi;
    let status = "Good";
    if (aqi > 50) status = "Moderate";
    if (aqi > 100) status = "Unhealthy for sensitive groups";
    if (aqi > 150) status = "Unhealthy";
    if (aqi > 200) status = "Very unhealthy";
    if (aqi > 300) status = "Hazardous";

    grid.innerHTML = `
      <article class="air-card">
        <span>US AQI</span>
        <strong>${aqi ?? "—"}</strong>
        <small>${status}</small>
      </article>
      <article class="air-card">
        <span>PM2.5</span>
        <strong>${air.pm2_5 ?? "—"}</strong>
        <small>µg/m³</small>
      </article>
      <article class="air-card">
        <span>PM10</span>
        <strong>${air.pm10 ?? "—"}</strong>
        <small>µg/m³</small>
      </article>
      <p class="air-updated">Updated: ${new Date(data.current.time).toLocaleString()}</p>
    `;
  } catch (error) {
    grid.innerHTML = "<p>Live air-quality data is temporarily unavailable.</p>";
    console.error("Air quality error:", error);
  }
}

// Automatic weather, forecast and air-quality updates
setInterval(() => {
  const currentPlace = places.find(p => p.name === $("cityName").textContent);
  if (currentPlace) loadWeather(currentPlace);
}, 10 * 60 * 1000);

setInterval(() => {
  const currentPlace = places.find(p => p.name === $("cityName").textContent);
  if (currentPlace) loadForecast(currentPlace);
}, 30 * 60 * 1000);

setInterval(() => {
  const currentPlace = places.find(p => p.name === $("cityName").textContent);
  if (currentPlace) loadAirQuality(currentPlace);
}, 30 * 60 * 1000);


// Three-model hourly consensus forecast
async function loadModelConsensus(place){
  const grid = $("consensusGrid");
  const status = $("consensusStatus");
  if (!grid || !status) return;

  grid.innerHTML = "<p>Loading model forecasts...</p>";
  status.textContent = "Fetching ECMWF, GFS and ICON forecasts...";

  const models = [
    {id:"ecmwf_ifs", name:"ECMWF IFS"},
    {id:"gfs_seamless", name:"GFS"},
    {id:"icon_seamless", name:"ICON"},
    {id:"gem_global", name:"GEM"},
    {id:"jma_seamless", name:"JMA"},
    {id:"ukmo_seamless", name:"UKMO"},
    {id:"meteofrance_seamless", name:"Meteo-France"},
    {id:"cma_grapes_global", name:"CMA GRAPES"}
  ];

  const results = await Promise.allSettled(models.map(async model => {
    const params = new URLSearchParams({
      latitude: place.lat,
      longitude: place.lon,
      hourly: "temperature_2m,precipitation,wind_speed_10m",
      forecast_days: "3",
      timezone: "Asia/Kolkata",
      models: model.id
    });

    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?" + params
    );
    if (!response.ok) throw new Error(model.name + " unavailable");

    const data = await response.json();
    if (!data.hourly?.time?.length) throw new Error("Missing hourly data");

    return {model, hourly:data.hourly};
  }));

  const available = results
    .filter(result => result.status === "fulfilled")
    .map(result => result.value);

  const failed = results.length - available.length;

  if (!available.length) {
    status.textContent = "Weather model services are temporarily unavailable.";
    grid.innerHTML = "<p>Consensus forecast could not load. Please try again later.</p>";
    return;
  }

  const commonTimes = available[0].hourly.time.filter(time =>
    available.every(item => item.hourly.time.includes(time))
  );

  const now = Date.now();
  const start = commonTimes.findIndex(time =>
    new Date(time + "+05:30").getTime() >= now
  );

  if (start < 0 || !commonTimes.length) {
    status.textContent = "No matching future forecast hours are available.";
    grid.innerHTML = "<p>Future consensus data is unavailable.</p>";
    return;
  }

  const average = values => {
    const valid = values.filter(value =>
      typeof value === "number" && Number.isFinite(value)
    );
    return valid.length
      ? valid.reduce((sum, value) => sum + value, 0) / valid.length
      : null;
  };

  const hours = commonTimes.slice(start, start + 8);

  const cards = hours.map(time => {
    const entries = available.map(item => {
      const i = item.hourly.time.indexOf(time);
      return {
        temp: item.hourly.temperature_2m[i],
        rain: item.hourly.precipitation[i],
        wind: item.hourly.wind_speed_10m[i]
      };
    });

    const temp = average(entries.map(x => x.temp));
    const rain = average(entries.map(x => x.rain));
    const wind = average(entries.map(x => x.wind));

    const label = new Date(time + "+05:30").toLocaleTimeString("en", {
      hour:"numeric", minute:"2-digit",
      timeZone:"Asia/Kolkata"
    });

    return `<article class="consensus-card">
      <small>${label} IST</small>
      <strong>${temp === null ? "—" : temp.toFixed(1) + "°C"}</strong>
      <span>Average temperature</span>
      <div class="consensus-models">
        🌧 Rain: ${rain === null ? "—" : rain.toFixed(1) + " mm"}<br>
        💨 Wind: ${wind === null ? "—" : wind.toFixed(1) + " km/h"}
      </div>
    </article>`;
  }).join("");

  status.textContent =
    `${available.length}/${models.length} model feeds contributing` +
    (failed ? ` · ${failed} model(s) unavailable` : " · All models online") +
    " · Hourly averages";

  grid.innerHTML = cards ||
    "<p>No matching forecast hours available.</p>";
}
