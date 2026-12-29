(() => {
  const card = document.querySelector(".weather-card");
  const add = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };

  const alerts = add('<div id="wkAlerts"></div>');
  const today = add('<section class="section"><div class="section-heading"><span class="eyebrow">TODAY</span><h2>Sun, UV and snow</h2></div><div class="wk-grid" id="wkToday"></div></section>');
  const chart = add('<section class="section"><div class="section-heading"><span class="eyebrow">TEMPERATURE TREND</span><h2>Next 24 hours</h2></div><div class="wk-chart" id="wkChart"></div></section>');
  card.after(alerts, today, chart);

  let turn = 0;
  async function extras(place) {
    const mine = ++turn;
    alerts.innerHTML = "";
    $("wkToday").innerHTML = "<p>Loading...</p>";
    $("wkChart").innerHTML = "<p>Loading...</p>";
    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&hourly=temperature_2m&daily=sunrise,sunset,uv_index_max,snowfall_sum,precipitation_sum,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max&models=gfs_seamless&timezone=auto&forecast_days=3`);
      if (!res.ok) throw new Error("Unavailable");
      const data = await res.json();
      if (mine !== turn) return;
      const d = data.daily;
      const clock = s => new Date(s).toLocaleTimeString("en", {hour: "numeric", minute: "2-digit"});
      const tile = (label, value) => `<article class="wk-tile"><span>${label}</span><b>${value}</b></article>`;
      $("wkToday").innerHTML =
        tile("🌅 Sunrise", clock(d.sunrise[0])) + tile("🌇 Sunset", clock(d.sunset[0])) +
        tile("☀️ UV index (max)", Math.round(d.uv_index_max[0])) + tile("❄️ Snow today", d.snowfall_sum[0] + " cm");

      const notes = [];
      ["Today", "Tomorrow"].forEach((day, i) => {
        if (d.snowfall_sum[i] >= 5) notes.push(`❄️ ${day}: about ${d.snowfall_sum[i]} cm of snow. Check road status before travelling.`);
        else if (d.precipitation_sum[i] >= 30) notes.push(`🌧 ${day}: heavy rain expected (${d.precipitation_sum[i]} mm).`);
        if (d.wind_gusts_10m_max[i] >= 50) notes.push(`💨 ${day}: wind gusts up to ${Math.round(d.wind_gusts_10m_max[i])} km/h.`);
        if (d.temperature_2m_min[i] <= -5) notes.push(`🥶 ${day}: very cold, down to ${Math.round(d.temperature_2m_min[i])}°C.`);
        if (d.temperature_2m_max[i] >= 40) notes.push(`🔥 ${day}: very hot, up to ${Math.round(d.temperature_2m_max[i])}°C.`);
      });
      alerts.innerHTML = notes.length
        ? `<div class="wk-alert">${notes.map(n => `<p>${n}</p>`).join("")}<small>Automatic notes from forecast data, not official warnings. Follow IMD for alerts.</small></div>`
        : "";

      const now = Date.now();
      let start = data.hourly.time.findIndex(t => new Date(t).getTime() >= now);
      if (start < 0) start = 0;
      draw(data.hourly.time.slice(start, start + 24), data.hourly.temperature_2m.slice(start, start + 24));
    } catch (e) {
      if (mine !== turn) return;
      $("wkToday").innerHTML = "<p>Temporarily unavailable.</p>";
      $("wkChart").innerHTML = "<p>Temporarily unavailable.</p>";
    }
  }

  function draw(times, temps) {
    const lo = Math.min(...temps), span = (Math.max(...temps) - lo) || 1;
    const x = i => 18 + i * (324 / Math.max(temps.length - 1, 1));
    const y = v => 130 - (v - lo) / span * 95;
    const line = temps.map((v, i) => `${x(i)},${y(v)}`).join(" ");
    const marks = temps.map((v, i) => i % 4 ? "" :
      `<circle cx="${x(i)}" cy="${y(v)}" r="3.5"/><text x="${x(i)}" y="${y(v) - 10}">${Math.round(v)}°</text><text class="t" x="${x(i)}" y="158">${new Date(times[i]).toLocaleTimeString("en", {hour: "numeric"})}</text>`).join("");
    $("wkChart").innerHTML = `<svg viewBox="0 0 360 168" role="img" aria-label="Temperature for the next 24 hours"><polyline points="${line}"/>${marks}</svg>`;
  }

  const base = loadWeather;
  loadWeather = place => {
    try { localStorage.setItem("wkPlace", JSON.stringify(place)); } catch (e) {}
    if (window.wkMap) window.wkMap.setView([place.lat, place.lon], 9);
    extras(place);
    return base(place);
  };

  if (navigator.geolocation && (window.WKApp || !/; wv\)/.test(navigator.userAgent))) {
    const button = add('<button class="wk-locate" type="button">📍 Use my location</button>');
    document.querySelector(".searchbar").after(button);
    button.onclick = () => {
      button.textContent = "Finding you...";
      navigator.geolocation.getCurrentPosition(
        p => { button.textContent = "📍 Use my location"; loadWeather({name: "My location", lat: p.coords.latitude, lon: p.coords.longitude}); },
        () => { button.textContent = "Location not allowed. Search instead."; },
        {timeout: 10000});
    };
  }

  if (window.wkMap) window.wkMap.on("click", e => loadWeather({name: "Selected point", lat: +e.latlng.lat.toFixed(4), lon: +e.latlng.lng.toFixed(4)}));

  let saved;
  try { saved = JSON.parse(localStorage.getItem("wkPlace")); } catch (e) {}
  loadWeather(saved && typeof saved.lat === "number" ? saved : places[0]);
})();
