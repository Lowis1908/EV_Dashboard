window.DashboardCharts = (() => {
  const Utils = window.DashboardUtils;
  const chartInstances = {};

  function updateCharts(data, content, state) {
    const years = Utils.getYears(data);
    const forecastYears = content.forecast.years;

    content.charts.forEach((chartConfig) => {
      const labels = getLabels(chartConfig, years, forecastYears, state.displayMode);
      const datasets = buildDatasets(chartConfig, data, content, state, years, forecastYears);
      createOrReplaceChart(chartConfig, labels, datasets);
    });
  }

  function getLabels(chartConfig, years, forecastYears, displayMode) {
    if (chartConfig.alwaysForecast || (chartConfig.forecastToggle && displayMode === "forecast")) {
      return [...years, ...forecastYears];
    }
    return years;
  }

  function buildDatasets(chartConfig, data, content, state, years, forecastYears) {
    const baseDatasets = state.activeCountries.map((country) => createActualDataset(chartConfig, data, content, country));

    if (chartConfig.alwaysForecast) {
      return state.activeCountries.map((country) => createCombinedForecastDataset(chartConfig, data, content, country, years, forecastYears));
    }

    if (chartConfig.forecastToggle && state.displayMode === "forecast") {
      const forecastDatasets = state.activeCountries.map((country) => createForecastOnlyDataset(chartConfig, data, content, country, years, forecastYears));
      return [...baseDatasets, ...forecastDatasets];
    }

    return baseDatasets;
  }

  function createActualDataset(chartConfig, data, content, country) {
    const color = Utils.getCountryColor(content, country);
    const dataset = {
      label: country,
      data: Utils.getSeries(data, country, chartConfig.dataKey),
      borderColor: color,
      backgroundColor: chartConfig.type === "bar" ? Utils.hexToAlpha(color, "cc") : Utils.hexToAlpha(color, chartConfig.fill ? "33" : "22"),
      borderWidth: 2
    };

    if (chartConfig.type === "line") {
      Object.assign(dataset, {
        pointRadius: 4,
        tension: 0.3,
        fill: Boolean(chartConfig.fill)
      });
    }

    if (chartConfig.type === "bar") {
      Object.assign(dataset, {
        borderRadius: 4,
        borderWidth: 1
      });
    }

    return dataset;
  }

  function createForecastOnlyDataset(chartConfig, data, content, country, years, forecastYears) {
    const color = Utils.getCountryColor(content, country);
    const values = Utils.getSeries(data, country, chartConfig.dataKey);
    const regression = Utils.linearRegression(years, values);

    return {
      label: `${country} (Prognose)`,
      data: [...Array(years.length).fill(null), ...forecastYears.map(regression)],
      borderColor: color,
      borderDash: [6, 4],
      borderWidth: 2,
      pointRadius: 3,
      tension: 0.3,
      fill: false
    };
  }

  function createCombinedForecastDataset(chartConfig, data, content, country, years, forecastYears) {
    const color = Utils.getCountryColor(content, country);
    const values = Utils.getSeries(data, country, chartConfig.dataKey);
    const regression = Utils.linearRegression(years, values);

    return {
      label: country,
      data: [...values, ...forecastYears.map(regression)],
      borderColor: color,
      backgroundColor: Utils.hexToAlpha(color, "22"),
      borderWidth: 2,
      pointRadius: 3,
      tension: 0.3,
      fill: Boolean(chartConfig.fill)
    };
  }

  function createOrReplaceChart(chartConfig, labels, datasets) {
    const canvas = document.getElementById(`chart-${chartConfig.id}`);
    if (!canvas) return;

    if (chartInstances[chartConfig.id]) {
      chartInstances[chartConfig.id].destroy();
    }

    chartInstances[chartConfig.id] = new Chart(canvas.getContext("2d"), {
      type: chartConfig.type,
      data: { labels, datasets },
      options: {
        responsive: true,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              font: { family: "Montserrat", size: 11 },
              padding: 16,
              boxWidth: 12
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => `${context.dataset.label}: ${Number(context.parsed.y).toLocaleString("de-DE")}`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: "Montserrat", size: 11 } }
          },
          y: {
            grid: { color: "#f0f0f0" },
            ticks: { font: { family: "Montserrat", size: 11 } },
            title: {
              display: true,
              text: chartConfig.yLabel,
              font: { family: "Montserrat", size: 11 }
            }
          }
        }
      }
    });
  }

  return { updateCharts };
})();
