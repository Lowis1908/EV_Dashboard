window.DashboardApp = (() => {
  const Utils = window.DashboardUtils;
  const UI = window.DashboardUI;
  const Charts = window.DashboardCharts;
  const Map = window.DashboardMap;

  const state = {
    data: [],
    content: null,
    countries: [],
    activeCountries: [],
    selectedYear: null,
    activeMetricKey: null,
    displayMode: "actual"
  };

  async function init() {
    try {
      ensureLibrariesAreLoaded();

      const [data, content] = await Promise.all([
        loadJson(window.DashboardConfig.dataUrl),
        loadJson(window.DashboardConfig.contentUrl)
      ]);

      state.data = data;
      state.content = content;
      state.countries = Utils.getCountries(data);
      state.activeCountries = [...state.countries];
      state.selectedYear = content.meta.latestYear || Math.max(...Utils.getYears(data));
      state.activeMetricKey = content.metrics[0].key;
      state.displayMode = getDefaultDisplayMode(content);

      renderApplication();
    } catch (error) {
      UI.showError(error);
    }
  }

  async function loadJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`${url} konnte nicht geladen werden`);
    }
    return response.json();
  }

  function ensureLibrariesAreLoaded() {
    if (!window.Chart) throw new Error("Chart.js wurde nicht geladen");
    if (!window.L) throw new Error("Leaflet wurde nicht geladen");
  }

  function renderApplication() {
    UI.renderStaticContent(state.content);
    UI.renderKPIs(state.data, state.content);
    UI.renderYearSlider(Utils.getYears(state.data), state.selectedYear, handleYearChange);
    UI.renderMetricButtons(state.content.metrics, state.activeMetricKey, handleMetricChange);
    UI.renderCountryCheckboxes(state.countries, state.activeCountries, state.content, handleCountryChange);
    UI.renderDisplayOptions(state.content.filters.displayOptions, state.displayMode, handleDisplayModeChange);
    UI.renderChartShells(state.content.charts);

    document.getElementById("hero-button").addEventListener("click", () => {
      document.getElementById("dashboard").scrollIntoView({ behavior: "smooth" });
    });

    UI.showContent();
    Charts.updateCharts(state.data, state.content, state);
    Map.initMap(state.data, state.content, state);
  }

  function handleYearChange(year) {
    state.selectedYear = year;
    Map.updateMap(state.data, state.content, state);
  }

  function handleMetricChange(metricKey) {
    state.activeMetricKey = metricKey;
    Map.updateMap(state.data, state.content, state);
  }

  function handleCountryChange(country, isActive) {
    if (isActive && !state.activeCountries.includes(country)) {
      state.activeCountries.push(country);
    }

    if (!isActive) {
      state.activeCountries = state.activeCountries.filter((item) => item !== country);
    }

    Charts.updateCharts(state.data, state.content, state);
    Map.updateMap(state.data, state.content, state);
  }

  function handleDisplayModeChange(displayMode) {
    state.displayMode = displayMode;
    Charts.updateCharts(state.data, state.content, state);
  }

  function getDefaultDisplayMode(content) {
    return content.filters.displayOptions.find((option) => option.default)?.value || content.filters.displayOptions[0].value;
  }

  document.addEventListener("DOMContentLoaded", init);

  return { init };
})();
