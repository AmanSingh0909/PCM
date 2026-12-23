(function () {
  "use strict";

  var C = window.AssetCommon;
  var state = {
    data: null
  };

  var els = {
    emptyPrompt: document.getElementById("emptyPrompt"),
    totalDevicesPill: document.getElementById("totalDevicesPill"),
    totalDevicesCount: document.getElementById("totalDevicesCount"),
    sbuCardsGrid: document.getElementById("sbuCardsGrid"),
    sbuSearch: document.getElementById("sbuSearch")
  };

  function init() {
    els.sbuSearch.addEventListener("input", renderSbuCards);

    C.loadDataset()
      .then(function (data) {
        if (data && data.hasData) {
          handleDatasetResponse(data);
        } else {
          showEmptyPrompt();
        }
      })
      .catch(function () {
        showEmptyPrompt();
      });
  }

  function showEmptyPrompt() {
    els.emptyPrompt.classList.remove("hidden");
    els.sbuCardsGrid.innerHTML = "";
  }

  function handleDatasetResponse(data) {
    state.data = data;
    els.emptyPrompt.classList.add("hidden");

    if (data.summary && typeof data.summary.totalDevices === "number") {
      els.totalDevicesCount.textContent = data.summary.totalDevices;
      els.totalDevicesPill.classList.remove("hidden");
    }

    renderSbuCards();
  }

  function renderSbuCards() {
    if (!state.data || !state.data.sbus) return;

    var query = (els.sbuSearch.value || "").trim().toLowerCase();
    var sbus = state.data.sbus.filter(function (sbu) {
      return !query || sbu.name.toLowerCase().indexOf(query) !== -1;
    });

    if (sbus.length === 0) {
      els.sbuCardsGrid.innerHTML = '<div class="card empty-state" style="grid-column:1/-1;"><p>No SBUs match "' + C.escapeHtml(query) + '".</p></div>';
      return;
    }

    els.sbuCardsGrid.innerHTML = sbus.map(function (sbu) {
      var href = "sbu.html?sbu=" + encodeURIComponent(sbu.name);

      return (
        '<a class="card sbu-card" href="' + href + '">' +
          '<div>' +
            '<div class="sbu-card-head">' +
              '<div>' +
                '<div class="sbu-card-name">SBU Code: ' + C.escapeHtml(sbu.name) + "</div>" +
                '<div class="sbu-card-cc">' + sbu.costCenterCount + " Cost Center(s)</div>" +
              "</div>" +
            "</div>" +
            '<div class="sbu-total-box">' +
              '<span class="sbu-total-label">Total Devices</span>' +
              '<strong class="sbu-total-value">' + sbu.totalDevices + "</strong>" +
            "</div>" +
          "</div>" +
          '<div class="sbu-card-footer">' +
            '<span>Click to view Cost Centers</span>' +
            '<span class="sbu-card-link">Cost Centers &rarr;</span>' +
          "</div>" +
        "</a>"
      );
    }).join("");
  }

  init();
})();
