window.DashboardMap = (() => {
  const Utils = window.DashboardUtils;

  let map;
  let geoJsonLayer;
  let legendControl;

  function initMap(data, content, state) {
    map = L.map("map", {
      zoomControl: true,
      scrollWheelZoom: true
    }).setView(window.DashboardConfig.mapCenter, window.DashboardConfig.mapZoom);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap · Länderflächen: Natural Earth",
      maxZoom: 10
    }).addTo(map);

    loadCountryShapes(data, content, state);
  }

  async function loadCountryShapes(data, content, state) {
    try {
      const response = await fetch(window.DashboardConfig.geoJsonUrl);
      if (!response.ok) throw new Error("GeoJSON konnte nicht geladen werden");

      const geoJson = await response.json();

      geoJsonLayer = L.geoJSON(geoJson, {
        style: (feature) => createCountryStyle(feature, data, content, state),
        onEachFeature: (feature, layer) => bindCountryInteraction(feature, layer, data, content, state)
      }).addTo(map);

      map.fitBounds(geoJsonLayer.getBounds(), { padding: [24, 24] });
      updateLegend(data, content, state);
    } catch (error) {
      showMapError(error);
    }
  }

  function updateMap(data, content, state) {
    if (!map || !geoJsonLayer) return;

    geoJsonLayer.eachLayer((layer) => {
      layer.setStyle(createCountryStyle(layer.feature, data, content, state));
      bindCountryInteraction(layer.feature, layer, data, content, state);
    });

    updateLegend(data, content, state);
  }

  function createCountryStyle(feature, data, content, state) {
    const country = getFeatureCountry(feature);
    const isActive = state.activeCountries.includes(country);
    const countryColor = Utils.getCountryColor(content, country);
    const metric = getActiveMetric(content, state);
    const value = getMetricValue(data, country, state.selectedYear, metric.key);
    const opacity = calculateOpacity(data, metric.key, value);

    if (!isActive || value === null) {
      return {
        color: "#cfcfcf",
        weight: 1,
        opacity: 0.5,
        fillColor: "#eeeeee",
        fillOpacity: 0.14
      };
    }

    return {
      color: countryColor,
      weight: 1.8,
      opacity: 0.95,
      fillColor: countryColor,
      fillOpacity: opacity
    };
  }

  function bindCountryInteraction(feature, layer, data, content, state) {
    const country = getFeatureCountry(feature);
    const metric = getActiveMetric(content, state);
    const value = getMetricValue(data, country, state.selectedYear, metric.key);
    const countryColor = Utils.getCountryColor(content, country);

    layer.unbindPopup();
    layer.unbindTooltip();

    if (!state.activeCountries.includes(country) || value === null) return;

    layer.bindPopup(createPopup(country, metric, value, state.selectedYear, countryColor));
    layer.bindTooltip(country, {
      permanent: false,
      direction: "center",
      className: "country-tooltip"
    });

    layer.off("mouseover");
    layer.off("mouseout");
    layer.on("mouseover", () => {
      layer.setStyle({ weight: 3, fillOpacity: Math.min(calculateOpacity(data, metric.key, value) + 0.12, 0.95) });
      layer.bringToFront();
    });
    layer.on("mouseout", () => {
      layer.setStyle(createCountryStyle(feature, data, content, state));
    });
  }

  function createPopup(country, metric, value, year, color) {
    return `
      <div class="map-popup">
        <strong style="color:${color};">${country}</strong><br>
        <span>${metric.label}:</span>
        <strong> ${Utils.formatNumber(value, metric.unit)}</strong><br>
        <small>Jahr: ${year}</small>
      </div>
    `;
  }

  function updateLegend(data, content, state) {
    if (!map) return;

    if (legendControl) {
      map.removeControl(legendControl);
    }

    const metric = getActiveMetric(content, state);
    const max = getMetricMax(data, metric.key);
    const steps = [0, 0.25, 0.5, 0.75, 1].map((factor) => Math.round(max * factor));

    legendControl = L.control({ position: "bottomright" });
    legendControl.onAdd = () => {
      const div = L.DomUtil.create("div", "map-legend");
      div.innerHTML = `
        <div class="legend-title">Legende</div>
        <div class="legend-subtitle">${metric.label} · ${state.selectedYear}</div>
        <div class="legend-scale">
          ${steps.map((step, index) => `
            <div class="legend-row">
              <span class="legend-swatch" style="opacity:${0.14 + index * 0.18};"></span>
              <span>${Utils.formatNumber(step, metric.unit)}</span>
            </div>
          `).join("")}
        </div>
        <div class="legend-note">Je kräftiger die Landesfarbe, desto höher der Wert.</div>
      `;
      L.DomEvent.disableClickPropagation(div);
      return div;
    };
    legendControl.addTo(map);
  }

  function getFeatureCountry(feature) {
    return feature.properties.land || feature.properties.name || "";
  }

  function getActiveMetric(content, state) {
    return content.metrics.find((item) => item.key === state.activeMetricKey) || content.metrics[0];
  }

  function getMetricValue(data, country, year, metricKey) {
    const entry = data.find((item) => item.land === country && item.jahr === year);
    if (!entry || entry[metricKey] === undefined || entry[metricKey] === null) return null;
    return Number(entry[metricKey]);
  }

  function getMetricMax(data, metricKey) {
    const values = data
      .map((entry) => Number(entry[metricKey]))
      .filter((value) => Number.isFinite(value));

    return Math.max(...values, 1);
  }

  function calculateOpacity(data, metricKey, value) {
    if (value === null || !Number.isFinite(Number(value))) return 0.14;
    const max = getMetricMax(data, metricKey);
    const normalized = Math.max(0, Math.min(Number(value) / max, 1));
    return 0.16 + normalized * 0.74;
  }

  function showMapError(error) {
    const container = document.getElementById("map");
    container.innerHTML = `
      <div class="map-error">
        <strong>Karte konnte nicht vollständig geladen werden.</strong><br>
        Prüfe, ob <code>data/europe_countries.geojson</code> vorhanden ist.<br>
        <small>${error.message}</small>
      </div>
    `;
  }

  return { initMap, updateMap };
})();
