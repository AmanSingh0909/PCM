(function () {
  "use strict";

  var C = window.AssetCommon;
  var state = {
    data: null,
    selectedFile: null
  };

  var els = {
    dropZone: document.getElementById("dropZone"),
    fileInput: document.getElementById("fileInput"),
    selectedFileLabel: document.getElementById("selectedFileLabel"),
    btnUpload: document.getElementById("btnUpload"),
    btnLoadSample: document.getElementById("btnLoadSample"),
    statusBanner: document.getElementById("statusBanner"),
    emptyState: document.getElementById("emptyState"),
    dashboardContent: document.getElementById("dashboardContent"),

    kpiTotalDevices: document.getElementById("kpiTotalDevices"),
    kpiStatusPills: document.getElementById("kpiStatusPills"),
    kpiScopeCount: document.getElementById("kpiScopeCount"),
    kpiCostCenterCount: document.getElementById("kpiCostCenterCount"),
    kpiVdiCount: document.getElementById("kpiVdiCount"),
    kpiNoVdiCount: document.getElementById("kpiNoVdiCount"),
    kpiVdiBar: document.getElementById("kpiVdiBar"),
    kpiVdiPercent: document.getElementById("kpiVdiPercent"),

    deviceTypeGrid: document.getElementById("deviceTypeGrid"),
    sbuCardsGrid: document.getElementById("sbuCardsGrid"),
    sbuSearch: document.getElementById("sbuSearch")
  };

  function init() {
    bindUploadEvents();
    els.sbuSearch.addEventListener("input", renderSbuCards);

    C.loadDataset()
      .then(function (data) {
        if (data && data.hasData) {
          handleDatasetResponse(data, true);
        }
      })
      .catch(function () {
        // Non-fatal on initial load
      });
  }

  function bindUploadEvents() {
    els.dropZone.addEventListener("click", function () {
      els.fileInput.click();
    });

    els.dropZone.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        els.fileInput.click();
      }
    });

    els.fileInput.addEventListener("change", function () {
      if (els.fileInput.files && els.fileInput.files.length > 0) {
        setSelectedFile(els.fileInput.files[0]);
      }
    });

    els.dropZone.addEventListener("dragover", function (e) {
      e.preventDefault();
      els.dropZone.classList.add("dragover");
    });

    els.dropZone.addEventListener("dragleave", function () {
      els.dropZone.classList.remove("dragover");
    });

    els.dropZone.addEventListener("drop", function (e) {
      e.preventDefault();
      els.dropZone.classList.remove("dragover");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        setSelectedFile(e.dataTransfer.files[0]);
      }
    });

    els.btnUpload.addEventListener("click", uploadSelectedFile);
    els.btnLoadSample.addEventListener("click", loadSampleDataset);
  }

  function setSelectedFile(file) {
    state.selectedFile = file;
    els.selectedFileLabel.textContent = file.name + " (" + formatBytes(file.size) + ")";
    els.btnUpload.disabled = false;
  }

  function uploadSelectedFile() {
    if (!state.selectedFile) return;

    var file = state.selectedFile;
    var formData = new FormData();
    formData.append("file", file);

    setBanner("info", "Uploading and processing " + file.name + "...");
    els.btnUpload.disabled = true;

    fetch(C.HANDLER_URL + "?action=upload", {
      method: "POST",
      body: formData
    })
      .then(C.parseJsonResponse)
      .then(function (data) {
        els.btnUpload.disabled = false;
        handleDatasetResponse(data, false);
      })
      .catch(function () {
        // Fallback: parse CSV directly in browser when ASP.NET IIS handler is not running
        var reader = new FileReader();
        reader.onload = function (e) {
          els.btnUpload.disabled = false;
          try {
            var parsed = C.parseCsvToDashboard(e.target.result, file.name);
            handleDatasetResponse(parsed, false);
          } catch (parseErr) {
            setBanner("error", "Upload failed: " + parseErr.message);
          }
        };
        reader.onerror = function () {
          els.btnUpload.disabled = false;
          setBanner("error", "Could not read the selected file.");
        };
        reader.readAsText(file);
      });
  }

  function loadSampleDataset() {
    setBanner("info", "Loading sample 9-SBU & Cost Center dataset...");
    fetch(C.HANDLER_URL + "?action=sample")
      .then(C.parseJsonResponse)
      .then(function (data) {
        handleDatasetResponse(data, false);
      })
      .catch(function () {
        // Fallback: load sample CSV directly in browser when ASP.NET IIS handler is not running
        try {
          var parsed = C.parseCsvToDashboard(C.SAMPLE_CSV_FALLBACK, "sample_assets.csv");
          handleDatasetResponse(parsed, false);
        } catch (err) {
          setBanner("error", "Failed to load sample data: " + err.message);
        }
      });
  }

  function handleDatasetResponse(data, isInitialLoad) {
    if (!data || !data.hasData) return;

    state.data = data;
    C.saveDataset(data);

    var msg = (data.fileName ? "Active file: " + data.fileName + " — " : "") + data.message;
    if (data.skippedRows > 0) {
      msg += " (" + data.skippedRows + " row(s) skipped)";
    }
    setBanner(isInitialLoad ? "info" : "success", msg);

    els.emptyState.classList.add("hidden");
    els.dashboardContent.classList.remove("hidden");

    renderGlobalSummary();
    C.renderDeviceTypeCards(els.deviceTypeGrid, data.summary.byDeviceType);
    renderSbuCards();
  }

  function renderGlobalSummary() {
    var s = state.data.summary;
    els.kpiTotalDevices.textContent = s.totalDevices;
    els.kpiStatusPills.innerHTML = C.renderStatusSummary(s);

    els.kpiScopeCount.textContent = s.totalSbus + (s.totalSbus === 1 ? " SBU" : " SBUs");
    els.kpiCostCenterCount.textContent = s.totalCostCenters + (s.totalCostCenters === 1 ? " Cost Center" : " Cost Centers");

    els.kpiVdiCount.textContent = s.vdiCount;
    els.kpiNoVdiCount.textContent = s.noVdiCount;

    var vdiPct = s.totalDevices > 0 ? Math.round((s.vdiCount / s.totalDevices) * 100) : 0;
    els.kpiVdiBar.style.width = vdiPct + "%";
    els.kpiVdiPercent.textContent = vdiPct + "% VDI / " + (100 - vdiPct) + "% No VDI";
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
      var vdiPct = sbu.totalDevices > 0 ? Math.round((sbu.vdiCount / sbu.totalDevices) * 100) : 0;
      var href = "sbu.html?sbu=" + encodeURIComponent(sbu.name);

      return (
        '<a class="card sbu-card" href="' + href + '">' +
          '<div class="sbu-card-head">' +
            '<div>' +
              '<div class="sbu-card-name">' + C.escapeHtml(sbu.name) + "</div>" +
              '<div class="sbu-card-cc">' + sbu.costCenterCount + " Cost Center(s) &bull; " + sbu.totalDevices + " Devices</div>" +
            "</div>" +
            '<span class="badge badge-vdi">' + vdiPct + "% VDI</span>" +
          "</div>" +
          '<div class="progress-bar"><div class="progress-vdi" style="width:' + vdiPct + '%"></div></div>' +
          '<div class="kpi-pills" style="margin-top:8px;">' +
            C.renderStatusSummary(sbu) +
          "</div>" +
          C.renderMiniDeviceGrid(sbu.byDeviceType) +
          '<div class="sbu-card-footer">' +
            '<span>VDI: <strong>' + sbu.vdiCount + '</strong> &bull; No VDI: <strong>' + sbu.noVdiCount + "</strong></span>" +
            '<span class="sbu-card-link">View Cost Centers &rarr;</span>' +
          "</div>" +
        "</a>"
      );
    }).join("");
  }

  function setBanner(type, message) {
    els.statusBanner.className = "status-banner " + type;
    els.statusBanner.textContent = message;
    els.statusBanner.classList.remove("hidden");
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(1) + " MB";
  }

  init();
})();
