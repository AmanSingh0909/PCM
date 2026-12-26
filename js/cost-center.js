(function () {
  "use strict";

  var C = window.AssetCommon;
  var currentSbu = null;
  var currentCc = null;
  var extraColumns = [];

  var els = {
    pageTitle: document.getElementById("pageTitle"),
    pageSubtitle: document.getElementById("pageSubtitle"),
    btnBackToSbu: document.getElementById("btnBackToSbu"),
    breadcrumbSbuLink: document.getElementById("breadcrumbSbuLink"),
    breadcrumbCc: document.getElementById("breadcrumbCc"),
    errorState: document.getElementById("errorState"),
    errorTitle: document.getElementById("errorTitle"),
    errorMessage: document.getElementById("errorMessage"),
    ccContent: document.getElementById("ccContent"),

    kpiTotalDevices: document.getElementById("kpiTotalDevices"),
    kpiStatusPills: document.getElementById("kpiStatusPills"),
    kpiCcName: document.getElementById("kpiCcName"),
    kpiSbuName: document.getElementById("kpiSbuName"),
    kpiVdiCount: document.getElementById("kpiVdiCount"),
    kpiNoVdiCount: document.getElementById("kpiNoVdiCount"),
    kpiVdiBar: document.getElementById("kpiVdiBar"),
    kpiVdiPercent: document.getElementById("kpiVdiPercent"),

    deviceTypeGrid: document.getElementById("deviceTypeGrid"),
    deviceCountHint: document.getElementById("deviceCountHint"),
    filterDeviceType: document.getElementById("filterDeviceType"),
    filterVdi: document.getElementById("filterVdi"),
    filterStatus: document.getElementById("filterStatus"),
    filterSearch: document.getElementById("filterSearch"),
    btnDownloadExcel: document.getElementById("btnDownloadExcel"),
    tableScrollTop: document.getElementById("tableScrollTop"),
    tableScrollTopInner: document.getElementById("tableScrollTopInner"),
    tableScrollBottom: document.getElementById("tableScrollBottom"),
    deviceTableHeadRow: document.getElementById("deviceTableHeadRow"),
    deviceDetailBody: document.getElementById("deviceDetailBody")
  };

  function init() {
    var sbuName = C.getQueryParam("sbu");
    var ccName = C.getQueryParam("cc");

    if (!sbuName || !ccName) {
      showError("Cost Center Not Specified", "Please select an SBU and Cost Center card from the dashboard.");
      return;
    }

    [els.filterDeviceType, els.filterVdi, els.filterStatus].forEach(function (el) {
      el.addEventListener("change", renderDeviceTable);
    });
    els.filterSearch.addEventListener("input", renderDeviceTable);
    if (els.btnDownloadExcel) {
      els.btnDownloadExcel.addEventListener("click", downloadExcel);
    }
    setupTopScrollbar();

    C.loadDataset()
      .then(function (data) {
        if (!data || !data.sbus) {
          showError("No Asset Data Loaded", "Please upload your CSV file or load sample data on the main dashboard first.");
          return;
        }

        for (var i = 0; i < data.sbus.length; i++) {
          if (data.sbus[i].name.toLowerCase() === sbuName.toLowerCase()) {
            currentSbu = data.sbus[i];
            break;
          }
        }

        if (!currentSbu) {
          showError("SBU Not Found", 'Could not find SBU "' + sbuName + '".');
          return;
        }

        var ccs = currentSbu.costCenters || [];
        for (var j = 0; j < ccs.length; j++) {
          if (ccs[j].name.toLowerCase() === ccName.toLowerCase()) {
            currentCc = ccs[j];
            break;
          }
        }

        if (!currentCc) {
          showError("Cost Center Not Found", 'Could not find Cost Center "' + ccName + '" in "' + currentSbu.name + '".');
          return;
        }

        extraColumns = data.extraColumns || [];
        renderPage();
      })
      .catch(function (err) {
        showError("Unable to Load Data", err.message);
      });
  }

  function renderPage() {
    var sbuUrl = "sbu.html?sbu=" + encodeURIComponent(currentSbu.name);
    els.btnBackToSbu.href = sbuUrl;
    els.breadcrumbSbuLink.href = sbuUrl;
    els.breadcrumbSbuLink.textContent = "SBU Code: " + currentSbu.name;
    els.breadcrumbCc.textContent = "CC: " + currentCc.name;

    document.title = "CC " + currentCc.name + " — Device Details";
    els.pageTitle.textContent = "Cost Center: " + currentCc.name;
    els.pageSubtitle.textContent = "SBU Code: " + currentSbu.name + " • " + currentCc.totalDevices + " Device(s)";

    els.kpiTotalDevices.textContent = currentCc.totalDevices;
    els.kpiStatusPills.innerHTML = C.renderStatusSummary(currentCc);
    els.kpiCcName.textContent = currentCc.name;
    els.kpiSbuName.textContent = "SBU Code: " + currentSbu.name;

    els.kpiVdiCount.textContent = currentCc.vdiCount;
    els.kpiNoVdiCount.textContent = currentCc.noVdiCount;

    var vdiPct = currentCc.totalDevices > 0 ? Math.round((currentCc.vdiCount / currentCc.totalDevices) * 100) : 0;
    els.kpiVdiBar.style.width = vdiPct + "%";
    els.kpiVdiPercent.textContent = vdiPct + "% VDI / " + (100 - vdiPct) + "% No VDI";

    C.renderDeviceTypeCards(els.deviceTypeGrid, currentCc.byDeviceType);
    renderTableHeader();
    renderDeviceTable();

    els.ccContent.classList.remove("hidden");
    syncTopScrollbarWidth();
  }

  function renderTableHeader() {
    if (!els.deviceTableHeadRow) return;
    var baseHeaders = [
      "Device Name", "Staff No", "Device Type", "VDI / No VDI", "Status",
      "Make / Model", "OS", "Department", "User", "IP Address", "Location"
    ];
    els.deviceTableHeadRow.innerHTML = baseHeaders.concat(extraColumns).map(function (col) {
      return "<th>" + C.escapeHtml(col) + "</th>";
    }).join("");
  }

  function getFilteredDevices() {
    if (!currentCc) return [];

    var typeFilter = els.filterDeviceType.value;
    var vdiFilter = els.filterVdi.value;
    var statusFilter = els.filterStatus.value;
    var search = (els.filterSearch.value || "").trim().toLowerCase();

    return (currentCc.devices || []).filter(function (d) {
      if (typeFilter && d.deviceType !== typeFilter) return false;
      if (vdiFilter && d.vdiStatus !== vdiFilter) return false;
      if (statusFilter && d.status !== statusFilter) return false;
      if (search) {
        var extraVals = extraColumns.map(function (col) {
          return (d.extra && d.extra[col]) ? d.extra[col] : "";
        }).join(" ");
        var hay = (
          d.deviceName + " " + d.deviceType + " " + (d.subType || "") + " " +
          (d.makeModel || "") + " " + (d.os || "") + " " + (d.dept || "") + " " +
          (d.userName || "") + " " + (d.staffNo || "") + " " + d.ipAddress + " " +
          d.location + " " + d.rawStatus + " " + extraVals
        ).toLowerCase();
        if (hay.indexOf(search) === -1) return false;
      }
      return true;
    });
  }

  function renderDeviceTable() {
    if (!currentCc) return;

    var devices = getFilteredDevices();

    els.deviceCountHint.textContent = "Showing " + devices.length + " of " + currentCc.totalDevices + " device(s)";

    var totalCols = 11 + extraColumns.length;
    if (devices.length === 0) {
      els.deviceDetailBody.innerHTML =
        '<tr><td colspan="' + totalCols + '" style="text-align:center;color:#64748b;padding:24px;">No devices match the selected filters.</td></tr>';
      syncTopScrollbarWidth();
      return;
    }

    els.deviceDetailBody.innerHTML = devices.map(function (d) {
      var vdiClass = d.vdiStatus === "VDI" ? "badge-vdi" : "badge-novdi";
      var statusClass = d.status === "Active" ? "badge-active" : (d.status === "Maintenance" ? "badge-maint" : "badge-inactive");
      var extraCells = extraColumns.map(function (col) {
        var val = (d.extra && d.extra[col]) ? d.extra[col] : "";
        return "<td>" + C.escapeHtml(val || "—") + "</td>";
      }).join("");
      return (
        "<tr>" +
          "<td><strong>" + C.escapeHtml(d.deviceName) + "</strong></td>" +
          "<td>" + C.escapeHtml(d.staffNo || "—") + "</td>" +
          "<td>" + C.escapeHtml(d.deviceType) + "</td>" +
          '<td><span class="badge ' + vdiClass + '">' + C.escapeHtml(d.vdiStatus) + "</span></td>" +
          '<td><span class="badge ' + statusClass + '">' + C.escapeHtml(d.rawStatus || d.status) + "</span></td>" +
          "<td>" + C.escapeHtml(d.makeModel || "—") + "</td>" +
          "<td>" + C.escapeHtml(d.os || "—") + "</td>" +
          "<td>" + C.escapeHtml(d.dept || "—") + "</td>" +
          "<td>" + C.escapeHtml(d.userName || "—") + "</td>" +
          "<td>" + C.escapeHtml(d.ipAddress || "—") + "</td>" +
          "<td>" + C.escapeHtml(d.location || "—") + "</td>" +
          extraCells +
        "</tr>"
      );
    }).join("");

    syncTopScrollbarWidth();
  }

  function setupTopScrollbar() {
    if (!els.tableScrollTop || !els.tableScrollBottom) return;
    var syncing = false;
    els.tableScrollTop.addEventListener("scroll", function () {
      if (syncing) return;
      syncing = true;
      els.tableScrollBottom.scrollLeft = els.tableScrollTop.scrollLeft;
      syncing = false;
    });
    els.tableScrollBottom.addEventListener("scroll", function () {
      if (syncing) return;
      syncing = true;
      els.tableScrollTop.scrollLeft = els.tableScrollBottom.scrollLeft;
      syncing = false;
    });
    window.addEventListener("resize", syncTopScrollbarWidth);
  }

  function syncTopScrollbarWidth() {
    if (!els.tableScrollTop || !els.tableScrollTopInner || !els.tableScrollBottom) return;
    requestAnimationFrame(function () {
      var table = els.tableScrollBottom.querySelector("table");
      if (!table) return;
      var needsScroll = table.scrollWidth > els.tableScrollBottom.clientWidth;
      els.tableScrollTop.style.display = needsScroll ? "block" : "none";
      els.tableScrollTopInner.style.width = table.scrollWidth + "px";
      els.tableScrollTop.scrollLeft = els.tableScrollBottom.scrollLeft;
    });
  }

  function downloadExcel() {
    if (!currentCc || !currentSbu) return;
    var devices = getFilteredDevices();
    var headers = [
      "Device Name", "Staff No", "Device Type", "VDI / No VDI", "Status",
      "Make / Model", "OS", "Department", "User", "IP Address", "Location"
    ].concat(extraColumns);

    var rows = [headers].concat(devices.map(function (d) {
      var base = [
        d.deviceName || "",
        d.staffNo || "",
        d.deviceType || "",
        d.vdiStatus || "",
        d.rawStatus || d.status || "",
        d.makeModel || "",
        d.os || "",
        d.dept || "",
        d.userName || "",
        d.ipAddress || "",
        d.location || ""
      ];
      var extraVals = extraColumns.map(function (col) {
        return (d.extra && d.extra[col]) ? d.extra[col] : "";
      });
      return base.concat(extraVals);
    }));

    var safeName = ("SBU_" + currentSbu.name + "_CC_" + currentCc.name + "_Devices").replace(/[^a-zA-Z0-9_-]/g, "_");
    var btn = els.btnDownloadExcel;
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Preparing Excel...";
    }

    ensureSheetJs()
      .then(function () {
        var ws = window.XLSX.utils.aoa_to_sheet(rows);
        var wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "Devices");
        window.XLSX.writeFile(wb, safeName + ".xlsx");
      })
      .catch(function () {
        var csv = rows.map(function (row) {
          return row.map(function (cell) {
            var s = String(cell == null ? "" : cell);
            if (s.indexOf(",") !== -1 || s.indexOf('"') !== -1 || s.indexOf("\n") !== -1) {
              return '"' + s.replace(/"/g, '""') + '"';
            }
            return s;
          }).join(",");
        }).join("\r\n");
        var blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = safeName + ".csv";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      })
      .finally(function () {
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Download Excel";
        }
      });
  }

  function ensureSheetJs() {
    if (window.XLSX) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (!done) {
          done = true;
          reject(new Error("Timeout loading SheetJS"));
        }
      }, 3500);
      var script = document.createElement("script");
      script.src = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
      script.onload = function () {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve();
        }
      };
      script.onerror = function () {
        if (!done) {
          done = true;
          clearTimeout(timer);
          reject(new Error("Failed to load SheetJS"));
        }
      };
      document.head.appendChild(script);
    });
  }

  function showError(title, message) {
    els.errorTitle.textContent = title;
    els.errorMessage.textContent = message;
    els.errorState.classList.remove("hidden");
  }

  init();
})();
