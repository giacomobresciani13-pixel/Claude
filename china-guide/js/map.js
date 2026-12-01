// Optional map. The map library is self-hosted (vendor/) and only loaded when the
// user opens the map.
//
// Base maps:
// - Mainland China: Amap (Gaode) tiles with English labels. Much more detailed than
//   OpenStreetMap in China, and fast from inside China. Amap tiles use GCJ-02
//   coordinates, so our WGS-84 points (places, GPS position) are converted with
//   Geo.wgsToGcj before drawing. These tiles are used without an official API key:
//   if they stop loading, the map switches automatically to OpenFreeMap.
// - Hong Kong (and fallback): OpenFreeMap (OpenStreetMap data), WGS-84, no conversion.
// The place list never depends on the map.
(function () {
  const AMAP_TILES = [1, 2, 3, 4].map((i) =>
    `https://webrd0${i}.is.autonavi.com/appmaptile?lang=en&size=1&scale=1&style=8&x={x}&y={y}&z={z}`);
  const AMAP_STYLE = {
    version: 8,
    sources: { amap: { type: "raster", tiles: AMAP_TILES, tileSize: 256, minzoom: 3, maxzoom: 18, attribution: "© AutoNavi (Amap)" } },
    layers: [{ id: "bg", type: "background", paint: { "background-color": "#f3f1ec" } }, { id: "amap", type: "raster", source: "amap" }]
  };
  const OSM_STYLE = "https://tiles.openfreemap.org/styles/liberty";

  let loading = null, map = null, markers = [], watchId = null, meMarker = null;

  function loadLib() {
    if (window.maplibregl) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet"; css.href = "vendor/maplibre-gl/maplibre-gl.css";
      document.head.appendChild(css);
      const s = document.createElement("script");
      s.src = "vendor/maplibre-gl/maplibre-gl.js";
      s.onload = () => resolve();
      s.onerror = () => { loading = null; reject(new Error("map library failed")); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function stopLocate() {
    if (watchId !== null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    if (meMarker) { meMarker.remove(); meMarker = null; }
  }

  function clear() {
    stopLocate();
    markers.forEach((m) => m.remove()); markers = [];
    if (map) { map.remove(); map = null; }
  }

  // "Where am I" button. Built by hand (not MapLibre's GeolocateControl) because the
  // GPS position must be converted to GCJ-02 when the base map is Amap.
  function locateControl(conv) {
    const box = document.createElement("div");
    box.className = "maplibregl-ctrl maplibregl-ctrl-group";
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "locate-btn"; btn.setAttribute("aria-label", "Show my location");
    btn.textContent = "◎";
    box.appendChild(btn);
    btn.addEventListener("click", () => {
      if (!("geolocation" in navigator)) return;
      if (watchId !== null) { stopLocate(); btn.classList.remove("on"); return; }
      btn.classList.add("on");
      let first = true;
      watchId = navigator.geolocation.watchPosition((pos) => {
        if (!map) return;
        const ll = conv([pos.coords.longitude, pos.coords.latitude]);
        if (!meMarker) {
          const el = document.createElement("div"); el.className = "me-dot";
          meMarker = new maplibregl.Marker({ element: el }).setLngLat(ll).addTo(map);
        } else meMarker.setLngLat(ll);
        if (first) { map.easeTo({ center: ll, zoom: Math.max(map.getZoom(), 15) }); first = false; }
      }, () => { stopLocate(); btn.classList.remove("on"); }, { enableHighAccuracy: true });
    });
    return { onAdd: () => box, onRemove: () => box.remove() };
  }

  function draw(el, city, places, categories, onSelect, useAmap, onTilesFail) {
    clear();
    const conv = useAmap ? Geo.wgsToGcj : (ll) => ll;
    map = new maplibregl.Map({
      container: el, style: useAmap ? AMAP_STYLE : OSM_STYLE,
      center: conv(city.center), zoom: city.zoom, maxZoom: 18, attributionControl: { compact: true }
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(locateControl(conv), "top-right");

    const pts = places.map((p) => conv(p.ll));
    if (pts.length > 1) {
      const b = new maplibregl.LngLatBounds(pts[0], pts[0]);
      pts.forEach((p) => b.extend(p));
      map.fitBounds(b, { padding: 50, maxZoom: 15, duration: 0 });
    }
    markers = places.map((p, i) => {
      const c = categories[p.cat] || { icon: "📍", color: "#888" };
      const m = document.createElement("button");
      m.className = "marker"; m.style.background = c.color;
      m.setAttribute("aria-label", p.name);
      m.innerHTML = `<span>${c.icon}</span>`;
      m.addEventListener("click", (ev) => { ev.stopPropagation(); onSelect(p); });
      return new maplibregl.Marker({ element: m, anchor: "bottom" }).setLngLat(pts[i]).addTo(map);
    });

    // If no map tile arrives within 10 seconds, tell the caller.
    let gotTile = false;
    map.on("sourcedata", (e) => { if (e.tile) gotTile = true; });
    const current = map;
    setTimeout(() => { if (map === current && !gotTile) onTilesFail(); }, 10000);
  }

  window.CityMap = {
    async show(el, city, places, categories, onSelect, onFail) {
      try { await loadLib(); } catch { onFail(); return; }
      if (city.mainland) {
        // Amap first; if its tiles don't load, fall back to OpenFreeMap.
        draw(el, city, places, categories, onSelect, true, () =>
          draw(el, city, places, categories, onSelect, false, onFail));
      } else {
        draw(el, city, places, categories, onSelect, false, onFail);
      }
    },
    hide: clear
  };
})();
