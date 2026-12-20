(function () {
  "use strict";

  var C = window.AssetCommon;
  var currentSbu = null;

  var els = {
    pageTitle: document.getElementById("pageTitle"),
    pageSubtitle: document.getElementById("pageSubtitle"),
    breadcrumbSbu: document.getElementById("breadcrumbSbu"),
    errorState: document.getElementById("errorState"),
    errorTitle: document.getElementById("errorTitle"),
    errorMessage: document.getElementById("errorMessage"),
    sbuContent: document.getElementById("sbuContent"),

    kpiTotalDevices: document.getElementById("kpiTotalDevices"),
    kpiStatusPills: document.getElementById("kpiStatusPills"),
    kpiCostCenterCount: document.getElementById("kpiCostCenterCount"),
    kpiSbuNameSub: document.getElementById("kpiSbuNameSub"),
    kpiVdiCount: document.getElementById("kpiVdiCount"),
    kpiNoVdiCount: document.getElementById("kpiNoVdiCount"),
    kpiVdiBar: document.getElementById("kpiVdiBar"),
    kpiVdiPercent: document.getElementById("kpiVdiPercent"),

    deviceTypeGrid: document.getElementById("deviceTypeGrid"),
    ccCardsGrid: document.getElementById("ccCardsGrid"),
    ccSearch: document.getElementById("ccSearch")
  };

  function init() {
    var sbuName = C.getQueryParam("sbu");
    if (!sbuName) {
      showError("No SBU Selected", "Please select an SBU card from the main dashboard.");
      return;
    }

    els.ccSearch.addEventListener("input", renderCostCenterCards);

    C.loadDataset()
      .then(function (data) {
        if (!data || !data.sbus) {
          showError("No Asset Data Loaded", "Please upload your CSV file or load sample data on the main dashboard first.");
          return;
        }

        var match = null;
        for (var i = 0; i < data.sbus.length; i++) {
          if (data.sbus[i].name.toLowerCase() === sbuName.toLowerCase()) {
            match = data.sbus[i];
            break;
          }
        }

        if (!match) {
          showError("SBU Not Found", 'Could not find SBU "' + sbuName + '" in the current dataset.');
          return;
        }

        currentSbu = match;
        renderSbuPage();
      })
      .catch(function (err) {
        showError("Unable to Load Data", err.message);
      });
  }

  function renderSbuPage() {
    document.title = currentSbu.name + " — Cost Centers";
    els.pageTitle.textContent = currentSbu.name;
    els.pageSubtitle.textContent = currentSbu.costCenterCount + " Cost Center(s) • " + currentSbu.totalDevices + " Total Devices";
    els.breadcrumbSbu.textContent = currentSbu.name;

    els.kpiTotalDevices.textContent = currentSbu.totalDevices;
    els.kpiStatusPills.innerHTML = C.renderStatusSummary(currentSbu);
    els.kpiCostCenterCount.textContent = currentSbu.costCenterCount;
    els.kpiSbuNameSub.textContent = "Active Cost Centers in " + currentSbu.name;

    els.kpiVdiCount.textContent = currentSbu.vdiCount;
    els.kpiNoVdiCount.textContent = currentSbu.noVdiCount;

    var vdiPct = currentSbu.totalDevices > 0 ? Math.round((currentSbu.vdiCount / currentSbu.totalDevices) * 100) : 0;
    els.kpiVdiBar.style.width = vdiPct + "%";
    els.kpiVdiPercent.textContent = vdiPct + "% VDI / " + (100 - vdiPct) + "% No VDI";

    C.renderDeviceTypeCards(els.deviceTypeGrid, currentSbu.byDeviceType);
    renderCostCenterCards();

    els.sbuContent.classList.remove("hidden");
  }

  function renderCostCenterCards() {
    if (!currentSbu) return;

    var query = (els.ccSearch.value || "").trim().toLowerCase();
    var list = (currentSbu.costCenters || []).filter(function (cc) {
      return !query || cc.name.toLowerCase().indexOf(query) !== -1;
    });

    if (list.length === 0) {
      els.ccCardsGrid.innerHTML = '<div class="card empty-state" style="grid-column:1/-1;"><p>No Cost Centers match "' + C.escapeHtml(query) + '".</p></div>';
      return;
    }

    els.ccCardsGrid.innerHTML = list.map(function (cc) {
      var vdiPct = cc.totalDevices > 0 ? Math.round((cc.vdiCount / cc.totalDevices) * 100) : 0;
      var href = "cost-center.html?sbu=" + encodeURIComponent(currentSbu.name) + "&cc=" + encodeURIComponent(cc.name);

      return (
        '<a class="card sbu-card" href="' + href + '">' +
          '<div class="sbu-card-head">' +
            '<div>' +
              '<div class="sbu-card-name">' + C.escapeHtml(cc.name) + "</div>" +
              '<div class="sbu-card-cc">' + cc.totalDevices + " Device(s)</div>" +
            "</div>" +
            '<span class="badge badge-vdi">' + vdiPct + "% VDI</span>" +
          "</div>" +
          '<div class="progress-bar"><div class="progress-vdi" style="width:' + vdiPct + '%"></div></div>' +
          '<div class="kpi-pills" style="margin-top:8px;">' +
            C.renderStatusSummary(cc) +
          "</div>" +
          C.renderMiniDeviceGrid(cc.byDeviceType) +
          '<div class="sbu-card-footer">' +
            '<span>VDI: <strong>' + cc.vdiCount + '</strong> &bull; No VDI: <strong>' + cc.noVdiCount + "</strong></span>" +
            '<span class="sbu-card-link">View Details &rarr;</span>' +
          "</div>" +
        "</a>"
      );
    }).join("");
  }

  function showError(title, message) {
    els.errorTitle.textContent = title;
    els.errorMessage.textContent = message;
    els.errorState.classList.remove("hidden");
  }

  init();
})();
