window.DashboardUI = (() => {
  const Utils = window.DashboardUtils;

  function renderStaticContent(content) {
    document.title = content.meta.title;

    const hero = document.getElementById("hero");
    hero.style.backgroundImage = `url('${content.hero.backgroundImage}')`;
    document.getElementById("hero-label").textContent = content.hero.label;
    document.getElementById("hero-title").innerHTML = content.hero.title.replace(/\n/g, "<br>");
    document.getElementById("hero-text").textContent = content.hero.text;
    document.getElementById("hero-button").textContent = content.hero.buttonText;

    const storySection = document.getElementById("story-section");
    storySection.style.backgroundImage = `url('${content.story.backgroundImage}')`;
    document.getElementById("story-text").textContent = content.story.text;

    document.getElementById("quotes-title").textContent = content.sections.quotes;
    document.getElementById("kpi-title").textContent = content.sections.kpis;
    document.getElementById("map-title").textContent = content.sections.map;
    document.getElementById("filter-title").textContent = content.sections.filters;
    document.getElementById("charts-title").textContent = content.sections.charts;

    renderQuotes(content.quotes);
    renderSourceBadge(content.meta);
    renderFooter(content.meta);
  }

  function renderQuotes(quotes) {
    const container = document.getElementById("quotes-grid");
    Utils.clearElement(container);

    quotes.forEach((quote) => {
      const card = Utils.createElement("article", { className: "quote-card" });
      const image = Utils.createElement("img", {
        className: "quote-avatar",
        attributes: {
          src: quote.image,
          alt: quote.name,
          loading: "lazy"
        }
      });
      const text = Utils.createElement("p", { className: "quote-text", text: `„${quote.text}“` });
      const author = Utils.createElement("p", {
        className: "quote-author",
        text: `— ${quote.name}, ${quote.location} · ${quote.role}`
      });

      card.append(image, text, author);
      container.appendChild(card);
    });
  }

  function renderSourceBadge(meta) {
    const container = document.getElementById("source-badge");
    container.innerHTML = `
      <div class="datenquelle-badge">
        <span aria-hidden="true"></span>
        Daten geladen aus: <strong>${meta.processedDataLabel}</strong>
        <span class="separator">·</span>
        Quelldokument: <strong>${meta.rawDataLabel}</strong>
      </div>
    `;
  }

  function renderFooter(meta) {
    const footer = document.getElementById("footer");
    footer.innerHTML = `
      Datenquellen: ${meta.dataSources.join(" · ")}<br>
      <span>Rohdaten: ${meta.rawDataLabel} · Verarbeitet als: ${meta.processedDataLabel}</span>
    `;
  }

  function renderKPIs(data, content) {
    const container = document.getElementById("kpi-grid");
    Utils.clearElement(container);

    const latestYear = content.meta.latestYear || Math.max(...Utils.getYears(data));
    const previousYear = latestYear - 1;
    const focusCountry = content.meta.focusCountry;
    const latestData = data.filter((entry) => entry.jahr === latestYear);
    const focusLatest = latestData.find((entry) => entry.land === focusCountry);
    const focusPrevious = data.find((entry) => entry.land === focusCountry && entry.jahr === previousYear);
    const leader = [...latestData].sort((a, b) => b.anteil_ev_prozent - a.anteil_ev_prozent)[0];

    const registrationsDelta = calculatePercentDelta(focusLatest?.neuzulassungen_ev, focusPrevious?.neuzulassungen_ev);
    const chargingDelta = calculatePercentDelta(focusLatest?.ladepunkte, focusPrevious?.ladepunkte);

    const kpis = [
      {
        label: `Neuzulassungen ${countryShortName(focusCountry)} ${latestYear}`,
        value: Utils.formatNumber(focusLatest?.neuzulassungen_ev),
        delta: formatDelta(registrationsDelta, previousYear),
        deltaClass: "positive"
      },
      {
        label: `Ladepunkte ${countryShortName(focusCountry)} ${latestYear}`,
        value: Utils.formatNumber(focusLatest?.ladepunkte),
        delta: formatDelta(chargingDelta, previousYear),
        deltaClass: "positive"
      },
      {
        label: `EV-Vorreiter ${latestYear}`,
        value: leader?.land || "-",
        delta: leader ? `${Utils.formatNumber(leader.anteil_ev_prozent, "%")} EV-Anteil` : "-",
        deltaClass: "highlight"
      }
    ];

    kpis.forEach((kpi) => {
      const card = Utils.createElement("article", { className: "kpi-card" });
      card.innerHTML = `
        <div class="kpi-label">${kpi.label}</div>
        <div class="kpi-value">${kpi.value}</div>
        <div class="kpi-delta ${kpi.deltaClass}">${kpi.delta}</div>
      `;
      container.appendChild(card);
    });
  }

  function renderYearSlider(years, selectedYear, onChange) {
    const slider = document.getElementById("year-slider");
    const yearLabel = document.getElementById("year-label");
    const labels = document.getElementById("year-labels");

    slider.min = Math.min(...years);
    slider.max = Math.max(...years);
    slider.value = selectedYear;
    yearLabel.textContent = selectedYear;

    labels.innerHTML = years.map((year) => `<span>${year}</span>`).join("");
    slider.addEventListener("input", () => {
      yearLabel.textContent = slider.value;
      onChange(Number(slider.value));
    });
  }

  function renderMetricButtons(metrics, activeMetricKey, onChange) {
    const container = document.getElementById("metric-buttons");
    Utils.clearElement(container);

    metrics.forEach((metric) => {
      const button = Utils.createElement("button", {
        className: `metrik-btn${metric.key === activeMetricKey ? " active" : ""}`,
        text: metric.label,
        attributes: { type: "button", "data-key": metric.key }
      });

      button.addEventListener("click", () => {
        document.querySelectorAll(".metrik-btn").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        onChange(metric.key);
      });

      container.appendChild(button);
    });
  }

  function renderCountryCheckboxes(countries, activeCountries, content, onChange) {
    const container = document.getElementById("country-checkboxes");
    Utils.clearElement(container);

    document.getElementById("country-filter-label").textContent = content.filters.countriesLabel;

    countries.forEach((country) => {
      const id = `country-${country.toLowerCase().replace(/[^a-z0-9äöüß-]/gi, "-")}`;
      const label = Utils.createElement("label", { className: "checkbox-item", attributes: { for: id } });
      const input = Utils.createElement("input", {
        attributes: {
          type: "checkbox",
          id,
          value: country
        }
      });
      input.checked = activeCountries.includes(country);
      input.addEventListener("change", () => onChange(country, input.checked));

      const labelText = Utils.createElement("span", {
        text: country,
        attributes: { style: `color:${Utils.getCountryColor(content, country)}` }
      });
      labelText.classList.add("country-label");

      label.append(input, labelText);
      container.appendChild(label);
    });
  }

  function renderDisplayOptions(options, activeOption, onChange) {
    const container = document.getElementById("display-options");
    Utils.clearElement(container);
    document.getElementById("display-filter-label").textContent = "Anzeige";

    options.forEach((option) => {
      const id = `display-${option.value}`;
      const label = Utils.createElement("label", { className: "radio-item", attributes: { for: id } });
      const input = Utils.createElement("input", {
        attributes: {
          type: "radio",
          name: "display-option",
          id,
          value: option.value
        }
      });
      input.checked = option.value === activeOption;
      input.addEventListener("change", () => onChange(option.value));
      label.append(input, document.createTextNode(option.label));
      container.appendChild(label);
    });
  }

  function renderChartShells(charts) {
    const container = document.getElementById("charts-grid");
    Utils.clearElement(container);

    charts.forEach((chart) => {
      const wrapper = Utils.createElement("article", { className: "chart-wrapper" });
      wrapper.innerHTML = `
        <div class="chart-title-box">${chart.title}</div>
        <div class="chart-inner"><canvas id="chart-${chart.id}"></canvas></div>
      `;
      container.appendChild(wrapper);
    });
  }

  function showContent() {
    document.getElementById("loading").classList.add("hidden");
    document.getElementById("content").classList.remove("hidden");
  }

  function showError(error) {
    const loading = document.getElementById("loading");
    loading.innerHTML = `
      <div class="error-box">
        <div class="error-icon">⚠️</div>
        <div class="error-title">Daten konnten nicht geladen werden</div>
        <div class="error-text">Starte das Projekt über einen lokalen Server und prüfe, ob die Dateien im Ordner <strong>data/</strong> liegen.</div>
        <div class="error-detail">Fehler: ${error.message}</div>
      </div>
    `;
  }

  function calculatePercentDelta(current, previous) {
    if (!current || !previous) return null;
    return Math.round(((current - previous) / previous) * 100);
  }

  function formatDelta(delta, previousYear) {
    if (delta === null) return "Keine Vergleichsdaten";
    return `${delta > 0 ? "+" : ""}${delta}% vs. ${previousYear}`;
  }

  function countryShortName(country) {
    return country === "Deutschland" ? "DE" : country;
  }

  return {
    renderStaticContent,
    renderKPIs,
    renderYearSlider,
    renderMetricButtons,
    renderCountryCheckboxes,
    renderDisplayOptions,
    renderChartShells,
    showContent,
    showError
  };
})();
