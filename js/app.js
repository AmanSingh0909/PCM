(function () {
  "use strict";

  var HANDLER_URL = "Handlers/AssetDashboardHandler.ashx";
  var DEVICE_TYPES = ["PC", "Server", "Scanner", "Printer"];

  var state = {
    data: null,
    selectedFile: null,
    selectedSbu: "",
    selectedCostCenterKey: ""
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
    sbuTableBody: document.getElementById("sbuTableBody"),
    btnClearSbu: document.getElementById("btnClearSbu"),

    costCenterHeading: document.getElementById("costCenterHeading"),
    filterSbu: document.getElementById("filterSbu"),
    filterDeviceType: document.getElementById("filterDeviceType"),
    filterVdi: document.getElementById("filterVdi"),
    filterStatus: document.getElementById("filterStatus"),
    filterSearch: document.getElementById("filterSearch"),
    costCenterTableBody: document.getElementById("costCenterTableBody"),

    deviceDetailSection: document.getElementById("deviceDetailSection"),
    deviceDetailTitle: document.getElementById("deviceDetailTitle"),
    deviceDetailSubtitle: document.getElementById("deviceDetailSubtitle"),
    deviceDetailBody: document.getElementById("deviceDetailBody"),
    btnCloseDetails: document.getElementById("btnCloseDetails")
  };

  function init() {
    bindUploadEvents();
    bindFilterEvents();
    loadCurrentDataset();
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

  function bindFilterEvents() {
    els.btnClearSbu.addEventListener("click", function () {
      selectSbu("");
    });

    els.filterSbu.addEventListener("change", function () {
      selectSbu(els.filterSbu.value);
    });

    [els.filterDeviceType, els.filterVdi, els.filterStatus].forEach(function (el) {
      el.addEventListener("change", function () {
        renderCostCenters();
        renderSelectedCostCenterDevices();
      });
    });

    els.filterSearch.addEventListener("input", function () {
      renderCostCenters();
      renderSelectedCostCenterDevices();
    });

    els.btnCloseDetails.addEventListener("click", function () {
      state.selectedCostCenterKey = "";
      els.deviceDetailSection.classList.add("hidden");
      renderCostCenters();
    });
  }

  function setSelectedFile(file) {
    state.selectedFile = file;
    els.selectedFileLabel.textContent = file.name + " (" + formatBytes(file.size) + ")";
    els.btnUpload.disabled = false;
  }

  function uploadSelectedFile() {
    if (!state.selectedFile) return;

    var formData = new FormData();
    formData.append("file", state.selectedFile);

    setBanner("info", "Uploading and processing " + state.selectedFile.name + "...");
    els.btnUpload.disabled = true;

    fetch(HANDLER_URL + "?action=upload", {
      method: "POST",
      body: formData
    })
      .then(parseJsonResponse)
      .then(function (data) {
        els.btnUpload.disabled = false;
        handleDatasetResponse(data);
      })
      .catch(function (err) {
        els.btnUpload.disabled = false;
        setBanner("error", "Upload failed: " + err.message);
      });
  }

  function loadSampleDataset() {
    setBanner("info", "Loading sample SBU & Cost Center dataset...");
    fetch(HANDLER_URL + "?action=sample")
      .then(parseJsonResponse)
      .then(handleDatasetResponse)
      .catch(function (err) {
        setBanner("error", "Failed to load sample data: " + err.message);
      });
  }

  function loadCurrentDataset() {
    fetch(HANDLER_URL + "?action=current")
      .then(parseJsonResponse)
      .then(function (data) {
        if (data && data.hasData) {
          handleDatasetResponse(data, true);
        }
      })
      .catch(function () {
        // Initial load when backend is not yet hosted or empty is non-fatal
      });
  }

  function parseJsonResponse(res) {
    return res.json().then(function (json) {
      if (!res.ok || (json && json.success === false)) {
        throw new Error((json && json.message) || "HTTP " + res.status);
      }
      return json;
    });
  }

  function handleDatasetResponse(data, isInitialLoad) {
    if (!data || !data.hasData) {
      return;
    }

    state.data = data;
    state.selectedSbu = "";
    state.selectedCostCenterKey = "";

    var msg = (data.fileName ? "Active file: " + data.fileName + " — " : "") + data.message;
    if (data.skippedRows > 0) {
      msg += " (" + data.skippedRows + " row(s) skipped)";
    }
    setBanner(isInitialLoad ? "info" : "success", msg);

    els.emptyState.classList.add("hidden");
    els.dashboardContent.classList.remove("hidden");
    els.deviceDetailSection.classList.add("hidden");

    populateSbuFilter();
    renderGlobalSummary();
    renderDeviceTypeCards();
    renderSbuSection();
    renderCostCenters();
  }

  function populateSbuFilter() {
    var sbus = (state.data && state.data.sbus) || [];
    var html = '<option value="">All SBUs (' + sbus.length + ")</option>";
    sbus.forEach(function (sbu) {
      html += '<option value="' + escapeHtml(sbu.name) + '">' + escapeHtml(sbu.name) + "</option>";
    });
    els.filterSbu.innerHTML = html;
    els.filterSbu.value = state.selectedSbu;
  }

  function renderGlobalSummary() {
    var s = state.data.summary;
    els.kpiTotalDevices.textContent = s.totalDevices;
    els.kpiStatusPills.innerHTML =
      statusPill("Active", s.activeCount, "badge-active") +
      statusPill("Maint", s.maintenanceCount, "badge-maint") +
      statusPill("Inactive", s.inactiveCount, "badge-inactive");

    els.kpiScopeCount.textContent = s.totalSbus + (s.totalSbus === 1 ? " SBU" : " SBUs");
    els.kpiCostCenterCount.textContent = s.totalCostCenters + (s.totalCostCenters === 1 ? " Cost Center" : " Cost Centers");

    els.kpiVdiCount.textContent = s.vdiCount;
    els.kpiNoVdiCount.textContent = s.noVdiCount;

    var vdiPct = s.totalDevices > 0 ? Math.round((s.vdiCount / s.totalDevices) * 100) : 0;
    els.kpiVdiBar.style.width = vdiPct + "%";
    els.kpiVdiPercent.textContent = vdiPct + "% VDI / " + (100 - vdiPct) + "% No VDI";
  }

  function renderDeviceTypeCards() {
    var map = state.data.summary.byDeviceType || {};
    var html = DEVICE_TYPES.map(function (type) {
      var stats = map[type] || { total: 0, vdi: 0, noVdi: 0, active: 0, maintenance: 0, inactive: 0 };
      return (
        '<div class="card device-card">' +
          '<div class="device-card-head">' +
            '<span class="device-card-title">' + escapeHtml(type) + "</span>" +
            '<span class="device-card-total">' + stats.total + "</span>" +
          "</div>" +
          '<div class="kpi-pills">' +
            statusPill("Active", stats.active, "badge-active") +
            statusPill("Maint", stats.maintenance, "badge-maint") +
            statusPill("Inactive", stats.inactive, "badge-inactive") +
          "</div>" +
          '<div class="device-card-meta">' +
            "<span>VDI: <strong>" + stats.vdi + "</strong></span>" +
            "<span>No VDI: <strong>" + stats.noVdi + "</strong></span>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    els.deviceTypeGrid.innerHTML = html;
  }

  function renderSbuSection() {
    var sbus = state.data.sbus || [];

    els.sbuCardsGrid.innerHTML = sbus.map(function (sbu) {
      var isSelected = state.selectedSbu === sbu.name;
      var vdiPct = sbu.totalDevices > 0 ? Math.round((sbu.vdiCount / sbu.totalDevices) * 100) : 0;
      return (
        '<div class="card sbu-card' + (isSelected ? " selected" : "") + '" data-sbu="' + escapeHtml(sbu.name) + '">' +
          '<div class="sbu-card-head">' +
            '<div>' +
              '<div class="sbu-card-name">' + escapeHtml(sbu.name) + "</div>" +
              '<div class="sbu-card-cc">' + sbu.costCenterCount + " Cost Center(s) &bull; " + sbu.totalDevices + " Devices</div>" +
            "</div>" +
            '<span class="badge badge-vdi">' + vdiPct + "% VDI</span>" +
          "</div>" +
          '<div class="progress-bar"><div class="progress-vdi" style="width:' + vdiPct + '%"></div></div>' +
          '<div class="sbu-device-mini">' +
            DEVICE_TYPES.map(function (t) {
              var st = (sbu.byDeviceType && sbu.byDeviceType[t]) || { total: 0 };
              return "<div><span>" + t + "</span><strong>" + st.total + "</strong></div>";
            }).join("") +
          "</div>" +
        "</div>"
      );
    }).join("");

    els.sbuTableBody.innerHTML = sbus.map(function (sbu) {
      var isSelected = state.selectedSbu === sbu.name;
      return (
        '<tr class="clickable' + (isSelected ? " selected-row" : "") + '" data-sbu="' + escapeHtml(sbu.name) + '">' +
          "<td><strong>" + escapeHtml(sbu.name) + "</strong></td>" +
          "<td>" + sbu.costCenterCount + "</td>" +
          "<td><strong>" + sbu.totalDevices + "</strong></td>" +
          "<td>" + formatVdiCell(sbu.vdiCount, sbu.noVdiCount) + "</td>" +
          DEVICE_TYPES.map(function (t) {
            return "<td>" + formatTypeCell(sbu.byDeviceType && sbu.byDeviceType[t]) + "</td>";
          }).join("") +
          "<td>" + formatHealthCell(sbu) + "</td>" +
        "</tr>"
      );
    }).join("");

    Array.prototype.forEach.call(
      document.querySelectorAll("[data-sbu]"),
      function (node) {
        node.addEventListener("click", function () {
          var clickedSbu = node.getAttribute("data-sbu");
          selectSbu(state.selectedSbu === clickedSbu ? "" : clickedSbu);
        });
      }
    );

    els.btnClearSbu.classList.toggle("hidden", !state.selectedSbu);
  }

  function selectSbu(sbuName) {
    state.selectedSbu = sbuName || "";
    els.filterSbu.value = state.selectedSbu;
    state.selectedCostCenterKey = "";
    els.deviceDetailSection.classList.add("hidden");

    els.costCenterHeading.textContent = state.selectedSbu
      ? "Cost Center Level Status — " + state.selectedSbu
      : "Cost Center Level Status";

    renderSbuSection();
    renderCostCenters();
  }

  function getFilteredCostCenters() {
    if (!state.data || !state.data.sbus) return [];

    var sbuFilter = els.filterSbu.value;
    var typeFilter = els.filterDeviceType.value;
    var vdiFilter = els.filterVdi.value;
    var statusFilter = els.filterStatus.value;
    var search = (els.filterSearch.value || "").trim().toLowerCase();

    var rows = [];
    state.data.sbus.forEach(function (sbu) {
      if (sbuFilter && sbu.name !== sbuFilter) return;

      sbu.costCenters.forEach(function (cc) {
        var matchingDevices = (cc.devices || []).filter(function (d) {
          if (typeFilter && d.deviceType !== typeFilter) return false;
          if (vdiFilter && d.vdiStatus !== vdiFilter) return false;
          if (statusFilter && d.status !== statusFilter) return false;
          if (search) {
            var haystack = (cc.name + " " + sbu.name + " " + d.deviceName + " " + d.ipAddress + " " + d.location).toLowerCase();
            if (haystack.indexOf(search) === -1) return false;
          }
          return true;
        });

        if (matchingDevices.length === 0 && (typeFilter || vdiFilter || statusFilter || search)) {
          return;
        }

        rows.push({
          key: sbu.name + "::" + cc.name,
          sbu: sbu.name,
          name: cc.name,
          filteredDevices: matchingDevices,
          stats: aggregateDevices(matchingDevices)
        });
      });
    });

    return rows;
  }

  function renderCostCenters() {
    var list = getFilteredCostCenters();

    if (list.length === 0) {
      els.costCenterTableBody.innerHTML =
        '<tr><td colspan="10" style="text-align:center;color:#64748b;padding:24px;">No Cost Centers match the current filters.</td></tr>';
      return;
    }

    els.costCenterTableBody.innerHTML = list.map(function (cc) {
      var st = cc.stats;
      var isSelected = state.selectedCostCenterKey === cc.key;
      return (
        '<tr class="clickable' + (isSelected ? " selected-row" : "") + '" data-cc-key="' + escapeHtml(cc.key) + '">' +
          "<td>" + escapeHtml(cc.sbu) + "</td>" +
          "<td><strong>" + escapeHtml(cc.name) + "</strong></td>" +
          "<td><strong>" + st.totalDevices + "</strong></td>" +
          "<td>" + formatVdiCell(st.vdiCount, st.noVdiCount) + "</td>" +
          DEVICE_TYPES.map(function (t) {
            return "<td>" + formatTypeCell(st.byDeviceType[t]) + "</td>";
          }).join("") +
          "<td>" + formatHealthCell(st) + "</td>" +
          '<td><button type="button" class="btn btn-sm btn-outline">View (' + st.totalDevices + ")</button></td>" +
        "</tr>"
      );
    }).join("");

    Array.prototype.forEach.call(
      els.costCenterTableBody.querySelectorAll("tr[data-cc-key]"),
      function (row) {
        row.addEventListener("click", function () {
          state.selectedCostCenterKey = row.getAttribute("data-cc-key");
          renderCostCenters();
          renderSelectedCostCenterDevices();
        });
      }
    );
  }

  function renderSelectedCostCenterDevices() {
    if (!state.selectedCostCenterKey) {
      els.deviceDetailSection.classList.add("hidden");
      return;
    }

    var list = getFilteredCostCenters();
    var match = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === state.selectedCostCenterKey) {
        match = list[i];
        break;
      }
    }

    if (!match) {
      els.deviceDetailSection.classList.add("hidden");
      return;
    }

    els.deviceDetailSection.classList.remove("hidden");
    els.deviceDetailTitle.textContent = "Devices in " + match.name;
    els.deviceDetailSubtitle.textContent = "SBU: " + match.sbu + " • Showing " + match.filteredDevices.length + " matching device(s)";

    els.deviceDetailBody.innerHTML = match.filteredDevices.map(function (d) {
      var vdiClass = d.vdiStatus === "VDI" ? "badge-vdi" : "badge-novdi";
      var statusClass = d.status === "Active" ? "badge-active" : (d.status === "Maintenance" ? "badge-maint" : "badge-inactive");
      return (
        "<tr>" +
          "<td><strong>" + escapeHtml(d.deviceName) + "</strong></td>" +
          "<td>" + escapeHtml(d.deviceType) + "</td>" +
          '<td><span class="badge ' + vdiClass + '">' + escapeHtml(d.vdiStatus) + "</span></td>" +
          '<td><span class="badge ' + statusClass + '">' + escapeHtml(d.rawStatus || d.status) + "</span></td>" +
          "<td>" + escapeHtml(d.ipAddress || "—") + "</td>" +
          "<td>" + escapeHtml(d.location || "—") + "</td>" +
        "</tr>"
      );
    }).join("");
  }

  function aggregateDevices(devices) {
    var stats = {
      totalDevices: 0,
      vdiCount: 0,
      noVdiCount: 0,
      activeCount: 0,
      maintenanceCount: 0,
      inactiveCount: 0,
      byDeviceType: {}
    };

    DEVICE_TYPES.forEach(function (t) {
      stats.byDeviceType[t] = { total: 0, active: 0, maintenance: 0, inactive: 0, vdi: 0, noVdi: 0 };
    });

    devices.forEach(function (d) {
      stats.totalDevices++;
      if (d.vdiStatus === "VDI") stats.vdiCount++; else stats.noVdiCount++;
      if (d.status === "Active") stats.activeCount++;
      else if (d.status === "Maintenance") stats.maintenanceCount++;
      else stats.inactiveCount++;

      if (!stats.byDeviceType[d.deviceType]) {
        stats.byDeviceType[d.deviceType] = { total: 0, active: 0, maintenance: 0, inactive: 0, vdi: 0, noVdi: 0 };
      }
      var dt = stats.byDeviceType[d.deviceType];
      dt.total++;
      if (d.vdiStatus === "VDI") dt.vdi++; else dt.noVdi++;
      if (d.status === "Active") dt.active++;
      else if (d.status === "Maintenance") dt.maintenance++;
      else dt.inactive++;
    });

    return stats;
  }

  function formatVdiCell(vdi, noVdi) {
    return (
      '<span class="badge badge-vdi">' + vdi + " VDI</span> " +
      '<span class="badge badge-novdi">' + noVdi + " No VDI</span>"
    );
  }

  function formatTypeCell(dt) {
    if (!dt || dt.total === 0) {
      return '<span style="color:#94a3b8;">0</span>';
    }
    return (
      "<strong>" + dt.total + "</strong>" +
      '<span class="cell-sub">' + dt.active + "A / " + dt.maintenance + "M / " + dt.inactive + "I</span>"
    );
  }

  function formatHealthCell(summary) {
    return (
      statusPill("A", summary.activeCount, "badge-active") + " " +
      statusPill("M", summary.maintenanceCount, "badge-maint") + " " +
      statusPill("I", summary.inactiveCount, "badge-inactive")
    );
  }

  function statusPill(label, count, cls) {
    return '<span class="badge ' + cls + '">' + escapeHtml(label) + ": " + count + "</span>";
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

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  init();
})();
