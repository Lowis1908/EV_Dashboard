window.DashboardUtils = (() => {
  function unique(values) {
    return [...new Set(values)];
  }

  function sortNumbers(values) {
    return [...values].sort((a, b) => a - b);
  }

  function formatNumber(value, unit = "") {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
    const formatted = Number(value).toLocaleString("de-DE");
    return unit ? `${formatted}${unit}` : formatted;
  }

  function getYears(data) {
    return sortNumbers(unique(data.map((entry) => entry.jahr)));
  }

  function getCountries(data) {
    return unique(data.map((entry) => entry.land));
  }

  function getSeries(data, country, key) {
    return data
      .filter((entry) => entry.land === country)
      .sort((a, b) => a.jahr - b.jahr)
      .map((entry) => entry[key]);
  }

  function getCountryMeta(content, country) {
    return content.countries?.[country] || {};
  }

  function getCountryColor(content, country) {
    return getCountryMeta(content, country).color || window.DashboardConfig.fallbackCountryColor;
  }

  function hexToAlpha(hexColor, alphaHex) {
    if (!hexColor || !hexColor.startsWith("#")) return hexColor;
    return `${hexColor}${alphaHex}`;
  }

  function linearRegression(years, values) {
    const n = years.length;
    const sumX = years.reduce((sum, x) => sum + x, 0);
    const sumY = values.reduce((sum, y) => sum + y, 0);
    const sumXY = years.reduce((sum, x, index) => sum + x * values[index], 0);
    const sumX2 = years.reduce((sum, x) => sum + x * x, 0);
    const denominator = n * sumX2 - sumX * sumX;

    if (denominator === 0) {
      return () => values[values.length - 1] || 0;
    }

    const slope = (n * sumXY - sumX * sumY) / denominator;
    const intercept = (sumY - slope * sumX) / n;

    return (year) => Math.max(0, Math.round(slope * year + intercept));
  }

  function clearElement(element) {
    while (element.firstChild) element.removeChild(element.firstChild);
  }

  function createElement(tag, options = {}) {
    const element = document.createElement(tag);

    if (options.className) element.className = options.className;
    if (options.text !== undefined) element.textContent = options.text;
    if (options.html !== undefined) element.innerHTML = options.html;
    if (options.attributes) {
      Object.entries(options.attributes).forEach(([key, value]) => {
        element.setAttribute(key, value);
      });
    }

    return element;
  }

  return {
    unique,
    sortNumbers,
    formatNumber,
    getYears,
    getCountries,
    getSeries,
    getCountryMeta,
    getCountryColor,
    hexToAlpha,
    linearRegression,
    clearElement,
    createElement
  };
})();
