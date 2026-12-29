(() => {
  // background follows the current weather
  const icon = document.getElementById("weatherIcon");
  let kind = "";
  const setSky = () => {
    const i = icon.textContent, hour = +new Date().toLocaleString("en-GB", {hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata"});
    kind = /❄/.test(i) ? "snow" : /🌧|🌦|⛈/.test(i) ? "rain" : /☁|🌫/.test(i) ? "cloud" : (hour >= 19 || hour < 6) ? "night" : "clear";
    document.body.dataset.sky = kind;
  };
  new MutationObserver(setSky).observe(icon, {childList: true, characterData: true, subtree: true});
  setSky();

  // light snow or rain
  const canvas = document.createElement("canvas");
  canvas.id = "wkSky";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  addEventListener("resize", size);
  size();
  const drops = Array.from({length: 70}, () => ({x: Math.random(), y: Math.random(), s: Math.random() + .5}));
  (function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (kind === "snow" || kind === "rain") {
      ctx.fillStyle = kind === "snow" ? "rgba(255,255,255,.7)" : "rgba(150,200,255,.45)";
      for (const d of drops) {
        d.y = (d.y + d.s * (kind === "snow" ? .0012 : .012)) % 1;
        if (kind === "snow") { ctx.beginPath(); ctx.arc(d.x * canvas.width + Math.sin(d.y * 20) * 8, d.y * canvas.height, d.s * 2, 0, 7); ctx.fill(); }
        else ctx.fillRect(d.x * canvas.width, d.y * canvas.height, 1.3, d.s * 14);
      }
    }
    requestAnimationFrame(frame);
  })();

  // bottom menu with share
  const nav = document.createElement("nav");
  nav.className = "wk-nav";
  const go = (id) => () => { const el = document.getElementById(id); (el.closest("section") || el).scrollIntoView({behavior: "smooth"}); };
  const items = [["🏠", "Now", () => scrollTo({top: 0, behavior: "smooth"})], ["🕒", "Hourly", go("hourlyGrid")], ["📅", "7 days", go("forecastGrid")], ["🗺️", "Map", go("weatherMap")], ["📤", "Share", share]];
  for (const [i, label, action] of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<i>${i}</i>${label}`;
    b.onclick = action;
    nav.appendChild(b);
  }
  document.body.appendChild(nav);

  function share() {
    const text = `${document.getElementById("cityName").textContent}: ${document.getElementById("temperature").textContent}C, ${document.getElementById("condition").textContent}. Weather Kashmir`;
    const url = "https://weather-kashmir-by-sahil.vercel.app/";
    if (window.WKApp) WKApp.share(text + " " + url);
    else if (navigator.share) navigator.share({text, url}).catch(() => {});
    else open("https://wa.me/?text=" + encodeURIComponent(text + " " + url));
  }
})();
