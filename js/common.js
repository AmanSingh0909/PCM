(function (global) {
  "use strict";

  var HANDLER_URL = "Handlers/AssetDashboardHandler.ashx";
  var STORAGE_KEY = "PCM_AssetDashboardData_v5";
  var DEVICE_TYPES = ["DeskTop PC", "Thin Client", "Work Station", "LapTop", "Server", "Scanner", "Printer"];

  var SAMPLE_CSV_FALLBACK = [
    "BusinessArea,CostCnt,Asset No,Asset Type,Hostname,IP Address,Location,Status,vdi",
    "9170,0011016030,001101095093,THIN,23060-88-AE-DD-26-EC-ED-ISD-BG-PAYROLLS,172.193.15.188,PAYROLLS ISD-BG,ACTV,Y",
    "9170,0011016030,000180009365,THIN,24975-ISBGPCM,172.193.15.178,ISD-BG,ACTV,N",
    "9170,0011016030,001101140254,PCOM,21078-210342-ISDBG-OFFICE,172.193.15.101,ISBG,ACTV,N",
    "9170,0011016030,001101116848,SCAN,SCAN-ISBG-01,,ISBG,ACTV,N",
    "9170,0011016030,001101078480,PRIN,PRT-ISBG-01,172.193.15.131,ISBG,ACTV,N",
    "9170,0011821013,000180009431,PCOM,21034BGMRSALES/MKTG209798,172.193.107.228,MR FRIST FLOOR SALES AND MARKETING,ACTV,N",
    "9170,0011821013,001001143638,THIN,00E026140A4D,172.193.107.169,MR FRIST FLOOR SALES AND MARKETING,ACTV,Y",
    "9170,0011847075,000190010089,PRIN,PRT-MRPE-01,172.193.104.104,MR GROUND FLOOR PE,ACTV,N",
    "9170,0011812040,000180007033,PCOM,21617BGMRMC/STORES3212292,172.193.104.175,MR GROUND FLOOR MC STORES,ACTV,Y",
    "9110,0011104040,001101143754,THIN,2725500E026140A81CSGMR,172.193.106.36,MR GROUND FLOOR,ACTV,Y",
    "9110,0011104040,000200022944,PCOM,27255-3417EBC96E2A-MR-CSG,172.193.107.77,MR GROUND FLOOR,ACTV,Y",
    "9110,0011104040,011010963801,PRIN,PRT-CSG-01,172.193.104.160,MR GROUND FLOOR CSG,ACTV,N",
    "9110,0011102080,001101143766,THIN,00E0261D9050-TEST/MR,172.193.104.130,MR GROUND FLOOR CSG,ACTV,Y",
    "9110,0011102080,000101111753,SCAN,SCN-CSG-01,,MR GROUND FLOOR CSG,ACTV,N",
    "9110,0011102080,000190009237,PRIN,PRT-CSG-02,172.193.106.233,MR GROUND FLOOR CSG,ACTV,N",
    "9110,0011103010,001101108979,PCOM,242366C3C8C36CA76210244,172.193.104.183,MR-IED FIRST FLOOR,ACTV,N",
    "9110,0011103010,001101108978,SERV,24236F04EA486FBB9MRIED,172.193.104.55,MR-IED FIRST FLOOR,ACTV,N",
    "9110,0011103052,000180009417,PCOM,21144-E454E8C91425-SUBCONTRACT,172.193.106.182,MR GROUND FLOOR SUB-CONTRACT,ACTV,Y",
    "9110,0011103052,000190011334,SCAN,SCN-SUBC-01,,MR GROUND FLOOR SUB-CONTRACT,ACTV,N",
    "9110,0011106050,000181098287,PCOM,28290CO1803C178A3MRHR,172.193.107.235,MR FRIST FLOOR HR,ACTV,Y",
    "9130,0011301010,001101139839,THIN,00E04CA18FA31721636105,172.16.36.105,NCS BULIDING GROUND FLOOR,ACTV,Y",
    "9130,0011301010,001101095849,PRIN,NPI60D277,172.193.35.187,NCS BULIDING GROUND FLOOR,ACTV,N",
    "9130,0011302080,001101109074,PCOM,CJRBSBL,,MCE GROUND FLOOR,ACTV,N",
    "9130,0011302080,001101147087,LAPT,200934450A1,,MCE GROUND FLOOR,ACTV,N",
    "9130,0011303051,001101155680,WRKS,KAQUJ09,200.0.0.104,MCE GROUND FLOOR,ACTV,N",
    "9130,0011303051,001101149274,PRIN,KM38978D,172.193.28.202,MCE GROUND FLOOR,ACTV,N",
    "9130,0011323030,001101097817,PCOM,2508713800MI,172.193.35.115,NCS BULIDING GROUND FLOOR,ACTV,Y",
    "9130,0011026050,001101139832,THIN,00E04CA18DB8,172.16.6.185,MILCON 1ST FLOOR,ACTV,Y",
    "9134,0011343030,001101127964,THIN,THIN-NWCS-01,172.16.36.94,NCS BUILDING 2ND FLOOR,ACTV,Y",
    "9134,0011343030,001101128318,PCOM,220326240PRIYANKA,172.193.98.120,NCS BUILDING 2ED FLOOR,ACTV,N",
    "9134,0011341010,001101122820,THIN,THIN-NWCS-02,172.193.103.56,NCS BUILDING 2ED FLOOR,ACTV,Y",
    "9142,0011423050,000180009421,PCOM,27365BGMRQA210579,172.193.107.112,MR GROUND FLOOR CSG,ACTV,Y",
    "9142,0011423050,000180009422,PRIN,PRT-MRQA-01,,MR GROUND FLOOR CSG,ACTV,N",
    "9140,0011407060,000180008986,PCOM,DESKTOP-B2GV4LL,172.193.105.28,MR FRIST FLOOR SALES AND MARKETING,ACTV,Y",
    "9140,0011407060,000180003894,THIN,2477500E0261D9025-MARKETING,172.193.106.178,MR FRIST FLOOR SALES AND MARKETING,ACTV,Y",
    "9111,0011113053,001101143673,THIN,2112200E0260A922AQMMR,172.193.106.166,MR GROUND FLOOR QM,ACTV,Y",
    "9111,0011113053,000101119621,SCAN,SCN-MRQM-01,,MR GROUND FLOOR QM,ACTV,N",
    "9150,0011712060,000101098305,PCOM,DESKTOP-22TNI55,172.193.105.205,MR GROUND FLOOR QM,ACTV,N",
    "9150,0011712060,001101097599,PRIN,PRT-MRQM-02,,MR GROUND FLOOR QM,ACTV,N",
    "9135,0011351010,000180007824,PCOM,21136BGMRQA3212139,172.193.105.190,MR GROUND FLOOR QM,ACTV,Y",
    "9010,0010037016,000200006676,PCOM,PCM-1000002082,172.193.160.132,PDIC IT DEPARTMENT F4 BLOCK 4TH FLOOR,ACTV,N",
    "9010,0010037016,001000048308,PCOM,PCM-1000048308,172.193.167.208,PDIC IT DEPARTMENT F BLOCK 4TH FLOOR,ACTV,N",
    "9180,0011313052,001101106851,PCOM,DESKTOP-01GQ01E,172.193.28.5,MCE GROUND FLOOR,ACTV,N",
    "9171,0011838014,000180009434,PCOM,21002BGMRSC211663,172.193.105.11,MR FRIST FLOOR SUB-CONTRACT,ACTV,Y",
    "9000,0010105030,000180007824,PCOM,210759,172.193.105.169,MR GROUND FLOOR SUB-CONTRACT,ACTV,Y",
    "9000,0010105030,000190010076,PRIN,PRT-SUBC-01,172.193.106.50,MR GROUND FLOOR SUB-CONTRACT,ACTV,N"
  ].join("\n");
  function parseJsonResponse(res) {
    return res.text().then(function (txt) {
      var json;
      try {
        json = JSON.parse(txt);
      } catch (e) {
        throw new Error("Backend handler did not return JSON.");
      }
      if (!res.ok || (json && json.success === false)) {
        throw new Error((json && json.message) || "HTTP " + res.status);
      }
      return json;
    });
  }

  function saveDataset(data) {
    var serialized = JSON.stringify(data);
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch (e) {
      // Ignore storage quota errors
    }
    try {
      sessionStorage.setItem(STORAGE_KEY, serialized);
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function getCachedDataset() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.hasData ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function loadDataset() {
    var cached = getCachedDataset();
    if (cached) {
      return Promise.resolve(cached);
    }
    return fetch(HANDLER_URL + "?action=current")
      .then(parseJsonResponse)
      .then(function (data) {
        if (data && data.hasData) {
          saveDataset(data);
          return data;
        }
        return null;
      });
  }

  function normalizeHeader(h) {
    return String(h || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  }

  function detectDelimiter(headerLine) {
    var commas = (headerLine.match(/,/g) || []).length;
    var tabs = (headerLine.match(/\t/g) || []).length;
    var semis = (headerLine.match(/;/g) || []).length;
    if (tabs > commas && tabs >= semis) return "\t";
    if (semis > commas && semis > tabs) return ";";
    return ",";
  }

  function parseDelimitedLine(line, delimiter) {
    var result = [];
    var current = "";
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      var c = line.charAt(i);
      if (c === '"') {
        if (inQuotes && i + 1 < line.length && line.charAt(i + 1) === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === delimiter && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += c;
      }
    }
    result.push(current.trim());
    return result;
  }

  function mapColumns(headers) {
    var map = {
      sbu: -1, costCenter: -1, deviceType: -1, deviceTypeAlt: -1, vdi: -1,
      status: -1, deviceName: -1, assetNo: -1, ip: -1, location: -1,
      dept: -1, userName: -1, staffNo: -1, os: -1, osAlt: -1, make: -1, model: -1
    };
    for (var i = 0; i < headers.length; i++) {
      var key = normalizeHeader(headers[i]);
      if (map.sbu < 0 && (key === "businessarea" || key === "busarea" || key === "sbucode" || key === "sbu" || key === "sbuname" || key === "businessunit" || key === "strategicbusinessunit")) {
        map.sbu = i;
      } else if (map.costCenter < 0 && (key === "costcnt" || key === "costcentercode" || key === "costcentrecode" || key === "costcenter" || key === "cc" || key === "costcentername" || key === "costcentre")) {
        map.costCenter = i;
      } else if (key === "devicetype" || key === "assettype" || key === "type" || key === "category" || key === "device") {
        if (map.deviceType < 0) map.deviceType = i;
        else if (map.deviceTypeAlt < 0) map.deviceTypeAlt = i;
      } else if (map.vdi < 0 && (key === "vdi" || key === "vdistatus" || key === "vdinovdi" || key === "isvdi" || key === "vdimode" || key === "vditype")) {
        map.vdi = i;
      } else if (map.status < 0 && (key === "status" || key === "devicestatus" || key === "operationalstatus" || key === "state")) {
        map.status = i;
      } else if (map.deviceName < 0 && (key === "hostname" || key === "devicename" || key === "assetname" || key === "assetid" || key === "deviceid")) {
        map.deviceName = i;
      } else if (map.assetNo < 0 && key === "assetno") {
        map.assetNo = i;
      } else if (map.ip < 0 && (key === "ip" || key === "ipaddress")) {
        map.ip = i;
      } else if (map.location < 0 && (key === "location" || key === "site" || key === "floor")) {
        map.location = i;
      } else if (map.dept < 0 && (key === "dept" || key === "department")) {
        map.dept = i;
      } else if (map.userName < 0 && (key === "name" || key === "astusedby" || key === "username" || key === "user")) {
        map.userName = i;
      } else if (map.staffNo < 0 && (key === "employeeid" || key === "employeeno" || key === "empno" || key === "empid" || key === "staffno")) {
        map.staffNo = i;
      } else if (key === "os" || key === "operatingsystem") {
        if (map.os < 0) map.os = i;
        else if (map.osAlt < 0) map.osAlt = i;
      } else if (map.make < 0 && (key === "make" || key === "manufacturer" || key === "brand")) {
        map.make = i;
      } else if (map.model < 0 && (key === "modelno" || key === "model")) {
        map.model = i;
      }
    }
    return map;
  }

  function normalizeDeviceType(raw) {
    var val = String(raw || "").trim().toLowerCase();
    if (val === "thin" || val.indexOf("thin client") !== -1 || val.indexOf("thinclient") !== -1) return "Thin Client";
    if (val === "wrks" || val.indexOf("workstation") !== -1 || val.indexOf("work station") !== -1) return "Work Station";
    if (val === "lapt" || val.indexOf("laptop") !== -1) return "LapTop";
    if (val === "pc" || val === "pcom" || val.indexOf("desktop") !== -1) return "DeskTop PC";
    if (val.indexOf("server") !== -1 || val === "serv" || val === "srv" || val === "vmhost") return "Server";
    if (val.indexOf("scanner") !== -1 || val === "scan") return "Scanner";
    if (val.indexOf("printer") !== -1 || val === "prin" || val === "print" || val === "mfp") return "Printer";
    return String(raw || "").trim();
  }

  function normalizeVdiStatus(raw) {
    if (!raw || !String(raw).trim()) return "No VDI";
    var val = String(raw).trim().toLowerCase();
    if (val === "vdi" || val === "yes" || val === "true" || val === "1" || val === "y" || val === "enabled") return "VDI";
    if (val === "no vdi" || val === "novdi" || val === "non-vdi" || val === "non vdi" || val === "no" || val === "false" || val === "0" || val === "n" || val === "none" || val === "na" || val === "n/a") return "No VDI";
    return val.indexOf("no") !== -1 || val.indexOf("non") !== -1 ? "No VDI" : "VDI";
  }

  function normalizeOperationalStatus(raw) {
    if (!raw || !String(raw).trim()) return "Active";
    var val = String(raw).trim().toLowerCase();
    if (val === "actv" || val === "active" || val === "online" || val === "up" || val === "running" || val === "working" || val === "healthy" || val === "ok") return "Active";
    if (val === "maint" || val === "maintenance" || val === "repair" || val === "warning" || val === "degraded" || val === "pending") return "Maintenance";
    return "Inactive";
  }

  function createDeviceTypeMap() {
    var map = {};
    DEVICE_TYPES.forEach(function (t) {
      map[t] = { total: 0, vdi: 0, noVdi: 0, active: 0, maintenance: 0, inactive: 0 };
    });
    return map;
  }

  function accumulate(target, rec) {
    target.totalDevices++;
    if (rec.vdiStatus === "VDI") target.vdiCount++; else target.noVdiCount++;
    if (rec.status === "Active") target.activeCount++;
    else if (rec.status === "Maintenance") target.maintenanceCount++;
    else target.inactiveCount++;

    if (!target.byDeviceType[rec.deviceType]) {
      target.byDeviceType[rec.deviceType] = { total: 0, vdi: 0, noVdi: 0, active: 0, maintenance: 0, inactive: 0 };
    }
    var dt = target.byDeviceType[rec.deviceType];
    dt.total++;
    if (rec.vdiStatus === "VDI") dt.vdi++; else dt.noVdi++;
    if (rec.status === "Active") dt.active++;
    else if (rec.status === "Maintenance") dt.maintenance++;
    else dt.inactive++;
  }

  function parseCsvToDashboard(rawContent, fileName) {
    var lines = String(rawContent || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
    if (lines.length < 2) {
      throw new Error("File must contain a header row and at least one data row.");
    }

    var delimiter = detectDelimiter(lines[0]);
    var headers = parseDelimitedLine(lines[0], delimiter);
    var cols = mapColumns(headers);

    if (cols.sbu < 0 || cols.costCenter < 0 || cols.deviceType < 0) {
      throw new Error("Missing required columns: SBU, Cost Center, and Device Type.");
    }

    var usedPrimary = {};
    [
      cols.sbu, cols.costCenter, cols.deviceType, cols.deviceTypeAlt,
      cols.vdi, cols.status, cols.deviceName, cols.ip, cols.location,
      cols.dept, cols.userName, cols.staffNo, cols.os, cols.osAlt,
      cols.make, cols.model
    ].forEach(function (idx) {
      if (idx >= 0) usedPrimary[idx] = true;
    });

    var extraColumns = [];
    var extraColIndices = [];
    var seenExtra = {};
    for (var c = 0; c < headers.length; c++) {
      if (usedPrimary[c]) continue;
      var colName = String(headers[c] || "").trim();
      var lowerCol = colName.toLowerCase();
      if (!colName || seenExtra[lowerCol]) continue;
      seenExtra[lowerCol] = true;
      extraColumns.push(colName);
      extraColIndices.push(c);
    }

    var records = [];
    var skipped = 0;

    for (var i = 1; i < lines.length; i++) {
      var line = lines[i];
      if (!line || !line.trim()) continue;
      var fields = parseDelimitedLine(line, delimiter);
      var sbu = fields[cols.sbu] || "";
      var cc = fields[cols.costCenter] || "";
      var rawType = fields[cols.deviceType] || "";
      var rawTypeAlt = cols.deviceTypeAlt >= 0 ? (fields[cols.deviceTypeAlt] || "") : "";
      var make = cols.make >= 0 ? (fields[cols.make] || "").trim() : "";
      var model = cols.model >= 0 ? (fields[cols.model] || "").trim() : "";
      if (!sbu.trim() || !cc.trim()) {
        skipped++;
        continue;
      }
      var effectiveType = rawTypeAlt.trim() ? rawTypeAlt : rawType;
      if (!effectiveType.trim()) {
        effectiveType = make.toUpperCase().indexOf("THIN") !== -1 ? "Thin Client" : "DeskTop PC";
      }
      var deviceType = normalizeDeviceType(effectiveType);
      var subType = rawTypeAlt.trim() || rawType.trim() || effectiveType;
      var rawStatus = cols.status >= 0 ? (fields[cols.status] || "") : "";
      var status = normalizeOperationalStatus(rawStatus);
      var devName = cols.deviceName >= 0 ? (fields[cols.deviceName] || "") : "";
      if ((!devName.trim() || devName.trim().toUpperCase() === "NA") && cols.assetNo >= 0) {
        devName = fields[cols.assetNo] || "";
      }
      if (!devName.trim() || devName.trim().toUpperCase() === "NA") {
        devName = deviceType + "-" + String(records.length + 1);
      }
      var osVal = cols.osAlt >= 0 ? (fields[cols.osAlt] || "").trim() : "";
      if (!osVal && cols.os >= 0) {
        osVal = (fields[cols.os] || "").trim();
      }
      var makeModel = (make + " " + model).trim();
      var extra = {};
      for (var e = 0; e < extraColIndices.length; e++) {
        extra[extraColumns[e]] = (fields[extraColIndices[e]] || "").trim();
      }
      records.push({
        sbu: sbu.trim(),
        costCenter: cc.trim(),
        deviceType: deviceType,
        subType: subType,
        vdiStatus: normalizeVdiStatus(cols.vdi >= 0 ? fields[cols.vdi] : ""),
        status: status,
        rawStatus: rawStatus.trim() || status,
        deviceName: devName.trim(),
        ipAddress: cols.ip >= 0 ? (fields[cols.ip] || "").trim() : "",
        location: cols.location >= 0 ? (fields[cols.location] || "").trim() : "",
        dept: cols.dept >= 0 ? (fields[cols.dept] || "").trim() : "",
        userName: cols.userName >= 0 ? (fields[cols.userName] || "").trim() : "",
        staffNo: cols.staffNo >= 0 ? (fields[cols.staffNo] || "").trim() : "",
        os: osVal,
        makeModel: makeModel,
        extra: extra
      });
    }

    if (records.length === 0) {
      throw new Error("No valid device rows were found in the uploaded file.");
    }

    var globalSummary = {
      totalDevices: 0, vdiCount: 0, noVdiCount: 0,
      activeCount: 0, maintenanceCount: 0, inactiveCount: 0,
      totalSbus: 0, totalCostCenters: 0,
      byDeviceType: createDeviceTypeMap()
    };

    var sbuMap = {};
    records.forEach(function (rec) {
      var sbuKey = rec.sbu.toLowerCase();
      if (!sbuMap[sbuKey]) {
        sbuMap[sbuKey] = {
          name: rec.sbu, costCenterCount: 0,
          totalDevices: 0, vdiCount: 0, noVdiCount: 0,
          activeCount: 0, maintenanceCount: 0, inactiveCount: 0,
          byDeviceType: createDeviceTypeMap(),
          _ccMap: {}
        };
      }
      var sbuObj = sbuMap[sbuKey];
      var ccKey = rec.costCenter.toLowerCase();
      if (!sbuObj._ccMap[ccKey]) {
        sbuObj._ccMap[ccKey] = {
          sbu: sbuObj.name, name: rec.costCenter,
          totalDevices: 0, vdiCount: 0, noVdiCount: 0,
          activeCount: 0, maintenanceCount: 0, inactiveCount: 0,
          byDeviceType: createDeviceTypeMap(),
          devices: []
        };
      }
      var ccObj = sbuObj._ccMap[ccKey];
      ccObj.devices.push(rec);
      accumulate(ccObj, rec);
      accumulate(sbuObj, rec);
      accumulate(globalSummary, rec);
    });

    var sbus = Object.keys(sbuMap).sort().map(function (sk) {
      var sbuObj = sbuMap[sk];
      var costCenters = Object.keys(sbuObj._ccMap).sort().map(function (ck) {
        return sbuObj._ccMap[ck];
      });
      delete sbuObj._ccMap;
      sbuObj.costCenters = costCenters;
      sbuObj.costCenterCount = costCenters.length;
      globalSummary.totalCostCenters += costCenters.length;
      return sbuObj;
    });
    globalSummary.totalSbus = sbus.length;

    return {
      success: true,
      hasData: true,
      fileName: fileName,
      totalRows: records.length,
      skippedRows: skipped,
      message: "Processed " + records.length + " devices across " + globalSummary.totalSbus + " SBUs and " + globalSummary.totalCostCenters + " Cost Centers.",
      extraColumns: extraColumns,
      summary: globalSummary,
      sbus: sbus
    };
  }

  function getQueryParam(name) {
    var params = new URLSearchParams(window.location.search);
    return params.get(name) || "";
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function statusPill(label, count, cls) {
    return '<span class="badge ' + cls + '">' + escapeHtml(label) + ": " + count + "</span>";
  }

  function renderDeviceTypeCards(container, byDeviceType) {
    var map = byDeviceType || {};
    container.innerHTML = DEVICE_TYPES.map(function (type) {
      var stats = map[type] || { total: 0, vdi: 0, noVdi: 0, active: 0, maintenance: 0, inactive: 0 };
      return (
        '<div class="card device-card">' +
          '<div class="device-card-head">' +
            '<span class="device-card-title">' + escapeHtml(type) + "</span>" +
            '<span class="device-card-total">' + stats.total + "</span>" +
          "</div>" +
          '<div class="kpi-pills">' +
            statusPill("Active", stats.active, "badge-active") +
          "</div>" +
          '<div class="device-card-meta">' +
            "<span>VDI: <strong>" + stats.vdi + "</strong></span>" +
            "<span>No VDI: <strong>" + stats.noVdi + "</strong></span>" +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderStatusSummary(summary) {
    return (
      statusPill("Active", summary.activeCount, "badge-active") + " " +
      statusPill("Maint", summary.maintenanceCount, "badge-maint") + " " +
      statusPill("Inactive", summary.inactiveCount, "badge-inactive")
    );
  }

  function renderMiniDeviceGrid(byDeviceType) {
    var map = byDeviceType || {};
    return (
      '<div class="sbu-device-mini">' +
        DEVICE_TYPES.map(function (t) {
          var st = map[t] || { total: 0 };
          return "<div><span>" + t + "</span><strong>" + st.total + "</strong></div>";
        }).join("") +
      "</div>"
    );
  }

  global.AssetCommon = {
    HANDLER_URL: HANDLER_URL,
    DEVICE_TYPES: DEVICE_TYPES,
    SAMPLE_CSV_FALLBACK: SAMPLE_CSV_FALLBACK,
    parseJsonResponse: parseJsonResponse,
    parseCsvToDashboard: parseCsvToDashboard,
    saveDataset: saveDataset,
    loadDataset: loadDataset,
    getQueryParam: getQueryParam,
    escapeHtml: escapeHtml,
    statusPill: statusPill,
    renderDeviceTypeCards: renderDeviceTypeCards,
    renderStatusSummary: renderStatusSummary,
    renderMiniDeviceGrid: renderMiniDeviceGrid
  };
})(window);
