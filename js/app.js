(function () {
  "use strict";

  var C = window.AssetCommon;
  var state = {
    data: null
  };

  var els = {
    fileInput: document.getElementById("fileInput"),
    btnChooseFile: document.getElementById("btnChooseFile"),
    btnLoadSample: document.getElementById("btnLoadSample"),
    statusBanner: document.getElementById("statusBanner"),
    globalSubtitle: document.getElementById("globalSubtitle"),
    sbuCardsGrid: document.getElementById("sbuCardsGrid"),
    sbuSearch: document.getElementById("sbuSearch")
  };

  function init() {
    els.btnChooseFile.addEventListener("click", function () {
      els.fileInput.click();
    });

    els.fileInput.addEventListener("change", function () {
      if (els.fileInput.files && els.fileInput.files.length > 0) {
        uploadFile(els.fileInput.files[0]);
      }
    });

    els.btnLoadSample.addEventListener("click", function () {
      loadSampleDataset(false);
    });

    els.sbuSearch.addEventListener("input", renderSbuCards);

    C.loadDataset()
      .then(function (data) {
        if (data && data.hasData) {
          handleDatasetResponse(data, true);
        } else {
          loadSampleDataset(true);
        }
      })
      .catch(function () {
        loadSampleDataset(true);
      });
  }

  function uploadFile(file) {
    var isExcel = /\.(xlsx|xls)$/i.test(file.name);
    var formData = new FormData();
    formData.append("file", file);

    setBanner("info", "Processing " + file.name + "...");

    fetch(C.HANDLER_URL + "?action=upload", {
      method: "POST",
      body: formData
    })
      .then(C.parseJsonResponse)
      .then(function (data) {
        handleDatasetResponse(data, false);
      })
      .catch(function () {
        if (isExcel) {
          if (!window.XLSX) {
            setBanner("error", "Cannot parse Excel (.xlsx/.xls) offline without IIS. Please save as .csv in Excel or connect to internet/IIS.");
            return;
          }
          var excelReader = new FileReader();
          excelReader.onload = function (e) {
            try {
              var wb = window.XLSX.read(new Uint8Array(e.target.result), { type: "array" });
              var firstSheet = wb.SheetNames[0];
              var csvText = window.XLSX.utils.sheet_to_csv(wb.Sheets[firstSheet]);
              var parsed = C.parseCsvToDashboard(csvText, file.name);
              handleDatasetResponse(parsed, false);
            } catch (excelErr) {
              setBanner("error", "Excel upload failed: " + excelErr.message);
            }
          };
          excelReader.onerror = function () {
            setBanner("error", "Could not read the selected Excel file.");
          };
          excelReader.readAsArrayBuffer(file);
          return;
        }

        var reader = new FileReader();
        reader.onload = function (e) {
          try {
            var parsed = C.parseCsvToDashboard(e.target.result, file.name);
            handleDatasetResponse(parsed, false);
          } catch (parseErr) {
            setBanner("error", "Upload failed: " + parseErr.message);
          }
        };
        reader.onerror = function () {
          setBanner("error", "Could not read the selected file.");
        };
        reader.readAsText(file);
      });
  }

  function loadSampleDataset(isInitialLoad) {
    if (!isInitialLoad) {
      setBanner("info", "Loading all 16 BEL Bangalore Complex SBUs...");
    }
    fetch(C.HANDLER_URL + "?action=sample")
      .then(C.parseJsonResponse)
      .then(function (data) {
        handleDatasetResponse(data, isInitialLoad);
      })
      .catch(function () {
        try {
          var parsed = C.parseCsvToDashboard(C.SAMPLE_CSV_FALLBACK, "sample_assets.csv");
          handleDatasetResponse(parsed, isInitialLoad);
        } catch (err) {
          setBanner("error", "Failed to load sample data: " + err.message);
        }
      });
  }

  function handleDatasetResponse(data, isInitialLoad) {
    if (!data || !data.hasData) return;

    state.data = data;
    C.saveDataset(data);

    var s = data.summary;
    els.globalSubtitle.textContent =
      s.totalSbus + " SBU Code(s) • " +
      s.totalCostCenters + " Cost Center Code(s) • " +
      s.totalDevices + " Devices (" +
      s.vdiCount + " VDI / " + s.noVdiCount + " No VDI)";

    if (!isInitialLoad) {
      var msg = (data.fileName ? "Loaded " + data.fileName + " — " : "") + data.message;
      if (data.skippedRows > 0) {
        msg += " (" + data.skippedRows + " row(s) skipped)";
      }
      setBanner("success", msg);
    } else {
      els.statusBanner.classList.add("hidden");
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
      var vdiPct = sbu.totalDevices > 0 ? Math.round((sbu.vdiCount / sbu.totalDevices) * 100) : 0;
      var href = "sbu.html?sbu=" + encodeURIComponent(sbu.name);

      return (
        '<a class="card sbu-card" href="' + href + '">' +
          '<div>' +
            '<div class="sbu-card-head">' +
              '<div>' +
                '<div class="sbu-card-name">SBU Code: ' + C.escapeHtml(sbu.name) + "</div>" +
                '<div class="sbu-card-cc">' + sbu.costCenterCount + " Cost Center(s) &bull; " + sbu.totalDevices + " Devices</div>" +
              "</div>" +
              '<span class="badge badge-vdi">' + vdiPct + "% VDI</span>" +
            "</div>" +
            '<div class="progress-bar"><div class="progress-vdi" style="width:' + vdiPct + '%"></div></div>' +
            '<div class="kpi-pills" style="margin-top:10px;">' +
              C.renderStatusSummary(sbu) +
            "</div>" +
            C.renderMiniDeviceGrid(sbu.byDeviceType) +
          "</div>" +
          '<div class="sbu-card-footer">' +
            '<span>VDI: <strong>' + sbu.vdiCount + '</strong> &bull; No VDI: <strong>' + sbu.noVdiCount + "</strong></span>" +
            '<span class="sbu-card-link">Cost Centers &rarr;</span>' +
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

  init();
})();
