(function () {
  "use strict";

  var C = window.AssetCommon;

  var els = {
    dropZone: document.getElementById("dropZone"),
    fileInput: document.getElementById("fileInput"),
    btnChooseFile: document.getElementById("btnChooseFile"),
    btnLoadSample: document.getElementById("btnLoadSample"),
    btnViewExisting: document.getElementById("btnViewExisting"),
    statusBanner: document.getElementById("statusBanner")
  };

  function init() {
    els.btnChooseFile.addEventListener("click", function (e) {
      e.stopPropagation();
      els.fileInput.click();
    });

    els.dropZone.addEventListener("click", function () {
      els.fileInput.click();
    });

    els.dropZone.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        els.fileInput.click();
      }
    });

    els.dropZone.addEventListener("dragover", function (e) {
      e.preventDefault();
      els.dropZone.classList.add("drag-over");
    });

    els.dropZone.addEventListener("dragleave", function () {
      els.dropZone.classList.remove("drag-over");
    });

    els.dropZone.addEventListener("drop", function (e) {
      e.preventDefault();
      els.dropZone.classList.remove("drag-over");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        uploadFile(e.dataTransfer.files[0]);
      }
    });

    els.fileInput.addEventListener("change", function () {
      if (els.fileInput.files && els.fileInput.files.length > 0) {
        uploadFile(els.fileInput.files[0]);
      }
    });

    els.btnLoadSample.addEventListener("click", function () {
      loadSampleDataset();
    });

    C.loadDataset()
      .then(function (data) {
        if (data && data.hasData) {
          els.btnViewExisting.classList.remove("hidden");
        }
      })
      .catch(function () {
        // Ignore when no existing dataset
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
        proceedToDashboard(data);
      })
      .catch(function () {
        if (isExcel) {
          ensureSheetJs()
            .then(function () {
              var excelReader = new FileReader();
              excelReader.onload = function (e) {
                try {
                  var wb = window.XLSX.read(new Uint8Array(e.target.result), { type: "array" });
                  var firstSheet = wb.SheetNames[0];
                  var csvText = window.XLSX.utils.sheet_to_csv(wb.Sheets[firstSheet]);
                  var parsed = C.parseCsvToDashboard(csvText, file.name);
                  proceedToDashboard(parsed);
                } catch (excelErr) {
                  setBanner("error", "Excel upload failed: " + excelErr.message);
                }
              };
              excelReader.onerror = function () {
                setBanner("error", "Could not read the selected Excel file.");
              };
              excelReader.readAsArrayBuffer(file);
            })
            .catch(function () {
              setBanner("error", "Cannot parse Excel (.xlsx/.xls) offline without IIS. Please run via IIS or save as .csv in Excel.");
            });
          return;
        }

        var reader = new FileReader();
        reader.onload = function (e) {
          try {
            var parsed = C.parseCsvToDashboard(e.target.result, file.name);
            proceedToDashboard(parsed);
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

  function loadSampleDataset() {
    setBanner("info", "Loading sample dataset...");
    fetch(C.HANDLER_URL + "?action=sample")
      .then(C.parseJsonResponse)
      .then(function (data) {
        proceedToDashboard(data);
      })
      .catch(function () {
        try {
          var parsed = C.parseCsvToDashboard(C.SAMPLE_CSV_FALLBACK, "sample_assets.csv");
          proceedToDashboard(parsed);
        } catch (err) {
          setBanner("error", "Failed to load sample data: " + err.message);
        }
      });
  }

  function proceedToDashboard(data) {
    if (!data || !data.hasData) {
      setBanner("error", "No valid device records were found in the file.");
      return;
    }
    C.saveDataset(data);
    setBanner("success", "Loaded " + (data.fileName || "file") + ". Redirecting to SBU Dashboard...");
    window.location.href = "sbus.html";
  }

  function ensureSheetJs() {
    if (window.XLSX) {
      return Promise.resolve();
    }
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  function setBanner(type, message) {
    els.statusBanner.className = "status-banner " + type;
    els.statusBanner.textContent = message;
    els.statusBanner.classList.remove("hidden");
  }

  init();
})();
