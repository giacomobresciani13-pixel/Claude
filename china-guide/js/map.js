// Optional map. The map library is self-hosted (vendor/) and only loaded when the
// user opens the map. Map tiles come from OpenFreeMap and need internet: if they
// don't load (slow or blocked network), the place list still works.
(function () {
  let loading = null, map = null, markers = [];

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

  function fit(city, places) {
    const pts = places.map((p) => p.ll).filter(Boolean);
    if (pts.length > 1) {
      const b = new maplibregl.LngLatBounds(pts[0], pts[0]);
      pts.forEach((p) => b.extend(p));
      map.fitBounds(b, { padding: 50, maxZoom: 14, duration: 0 });
    } else {
      map.jumpTo({ center: city.center, zoom: city.zoom });
    }
  }

  window.CityMap = {
    async show(el, city, places, categories, onSelect, onFail) {
      try { await loadLib(); } catch { onFail(); return; }
      if (map) { map.remove(); map = null; }
      map = new maplibregl.Map({
        container: el,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: city.center, zoom: city.zoom, attributionControl: { compact: true }
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }), "top-right");
      const failTimer = setTimeout(() => { if (map && !map.loaded()) onFail(); }, 12000);
      map.on("load", () => clearTimeout(failTimer));
      fit(city, places);
      markers = places.map((p) => {
        const c = categories[p.cat] || { icon: "📍", color: "#888" };
        const m = document.createElement("button");
        m.className = "marker"; m.style.background = c.color;
        m.setAttribute("aria-label", p.name);
        m.innerHTML = `<span>${c.icon}</span>`;
        m.addEventListener("click", (ev) => { ev.stopPropagation(); onSelect(p); });
        return new maplibregl.Marker({ element: m, anchor: "bottom" }).setLngLat(p.ll).addTo(map);
      });
    },
    hide() {
      markers.forEach((m) => m.remove()); markers = [];
      if (map) { map.remove(); map = null; }
    }
  };
})();
