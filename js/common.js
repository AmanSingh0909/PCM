(function (global) {
  "use strict";

  var HANDLER_URL = "Handlers/AssetDashboardHandler.ashx";
  var STORAGE_KEY = "PCM_AssetDashboardData";
  var DEVICE_TYPES = ["PC", "Server", "Scanner", "Printer"];

  var SAMPLE_CSV_FALLBACK = [
    "SBU,Cost Center,Device Name,Device Type,VDI Status,Status,IP Address,Location",
    "Software (BEL Software SBU Centre - BSTC),CC-101 Core Dev Lab,BSTC-PC-001,PC,VDI,Active,10.11.1.11,BSTC - Floor 2",
    "Software (BEL Software SBU Centre - BSTC),CC-101 Core Dev Lab,BSTC-SRV-001,Server,VDI,Active,10.11.1.50,BSTC - Server Room",
    "Software (BEL Software SBU Centre - BSTC),CC-102 QA & Testing,BSTC-PC-002,PC,VDI,Active,10.11.2.11,BSTC - Floor 3",
    "Software (BEL Software SBU Centre - BSTC),CC-102 QA & Testing,BSTC-PRT-001,Printer,No VDI,Active,10.11.2.81,BSTC - Floor 3",
    "Export Manufacturing,CC-201 Assembly & Integration,EXP-PC-001,PC,No VDI,Active,10.12.1.11,Export Hangar 1",
    "Export Manufacturing,CC-201 Assembly & Integration,EXP-SCN-001,Scanner,No VDI,Active,10.12.1.71,Export Hangar 1",
    "Export Manufacturing,CC-202 Export Dispatch,EXP-PC-002,PC,VDI,Maintenance,10.12.2.11,Export Bay 2",
    "Export Manufacturing,CC-202 Export Dispatch,EXP-PRT-001,Printer,No VDI,Active,10.12.2.81,Export Bay 2",
    "Seeker (RF & IR),CC-301 RF Seeker Lab,SKR-PC-001,PC,VDI,Active,10.13.1.11,Seeker Wing A",
    "Seeker (RF & IR),CC-301 RF Seeker Lab,SKR-SRV-001,Server,No VDI,Active,10.13.1.50,Seeker Lab Rack",
    "Seeker (RF & IR),CC-302 IR Calibration,SKR-PC-002,PC,No VDI,Active,10.13.2.11,Seeker Wing B",
    "Seeker (RF & IR),CC-302 IR Calibration,SKR-SCN-001,Scanner,No VDI,Inactive,10.13.2.71,Seeker Wing B",
    "Naval Systems - Sonar & Communications Systems,CC-401 Sonar Engineering,NSC-PC-001,PC,VDI,Active,10.14.1.11,Naval Block 1",
    "Naval Systems - Sonar & Communications Systems,CC-401 Sonar Engineering,NSC-SRV-001,Server,VDI,Active,10.14.1.50,Naval DC",
    "Naval Systems - Sonar & Communications Systems,CC-402 Acoustic Testing,NSC-PC-002,PC,No VDI,Active,10.14.2.11,Naval Tank Lab",
    "Naval Systems - Sonar & Communications Systems,CC-402 Acoustic Testing,NSC-PRT-001,Printer,No VDI,Maintenance,10.14.2.81,Naval Tank Lab",
    "Naval Systems - Radar & Fire Control Systems,CC-501 Naval Radar Ops,NRF-PC-001,PC,VDI,Active,10.15.1.11,Radar Block A",
    "Naval Systems - Radar & Fire Control Systems,CC-501 Naval Radar Ops,NRF-SRV-001,Server,No VDI,Active,10.15.1.50,Radar DC",
    "Naval Systems - Radar & Fire Control Systems,CC-502 Fire Control Sim,NRF-PC-002,PC,VDI,Inactive,10.15.2.11,Radar Block B",
    "Naval Systems - Radar & Fire Control Systems,CC-502 Fire Control Sim,NRF-SCN-001,Scanner,No VDI,Active,10.15.2.71,Radar Block B",
    "Advanced Defence Systems Navy,CC-601 Combat Systems,ADN-PC-001,PC,VDI,Active,10.16.1.11,ADSN Wing 1",
    "Advanced Defence Systems Navy,CC-601 Combat Systems,ADN-SRV-001,Server,VDI,Active,10.16.1.50,ADSN DC",
    "Advanced Defence Systems Navy,CC-602 Integration Bay,ADN-PC-002,PC,No VDI,Active,10.16.2.11,ADSN Bay 2",
    "Advanced Defence Systems Navy,CC-602 Integration Bay,ADN-PRT-001,Printer,No VDI,Active,10.16.2.81,ADSN Bay 2",
    "Electronic Warfare & Avionics,CC-701 EW Systems Lab,EWA-PC-001,PC,VDI,Active,10.17.1.11,EW Building 1",
    "Electronic Warfare & Avionics,CC-701 EW Systems Lab,EWA-SRV-001,Server,No VDI,Maintenance,10.17.1.50,EW Server Room",
    "Electronic Warfare & Avionics,CC-702 Avionics Test Bench,EWA-PC-002,PC,No VDI,Active,10.17.2.11,EW Building 2",
    "Electronic Warfare & Avionics,CC-702 Avionics Test Bench,EWA-SCN-001,Scanner,No VDI,Active,10.17.2.71,EW Building 2",
    "Components,CC-801 Semiconductor Fab,CMP-PC-001,PC,No VDI,Active,10.18.1.11,Components Fab 1",
    "Components,CC-801 Semiconductor Fab,CMP-SCN-001,Scanner,No VDI,Active,10.18.1.71,Components Fab 1",
    "Components,CC-802 PCB & Microelectronics,CMP-PC-002,PC,VDI,Active,10.18.2.11,Components Fab 2",
    "Components,CC-802 PCB & Microelectronics,CMP-PRT-001,Printer,No VDI,Inactive,10.18.2.81,Components Fab 2",
    "Missile Systems,CC-901 Guidance & Control,MSL-PC-001,PC,VDI,Active,10.19.1.11,Missile Complex A",
    "Missile Systems,CC-901 Guidance & Control,MSL-SRV-001,Server,VDI,Active,10.19.1.50,Missile DC",
    "Missile Systems,CC-902 Propulsion Testing,MSL-PC-002,PC,No VDI,Active,10.19.2.11,Missile Complex B",
    "Missile Systems,CC-902 Propulsion Testing,MSL-PRT-001,Printer,No VDI,Active,10.19.2.81,Missile Complex B",
    "Military Communication,CC-1001 Tactical Radio,MCM-PC-001,PC,VDI,Active,10.20.1.11,MilCom Wing 1",
    "Military Communication,CC-1001 Tactical Radio,MCM-SRV-001,Server,No VDI,Active,10.20.1.50,MilCom DC",
    "Military Communication,CC-1002 Field Comms QA,MCM-PC-002,PC,VDI,Maintenance,10.20.2.11,MilCom Wing 2",
    "Military Communication,CC-1002 Field Comms QA,MCM-SCN-001,Scanner,No VDI,Active,10.20.2.71,MilCom Wing 2",
    "Strategic Communication,CC-1101 SatCom Ops,STC-PC-001,PC,VDI,Active,10.21.1.11,StratCom Block 1",
    "Strategic Communication,CC-1101 SatCom Ops,STC-SRV-001,Server,VDI,Active,10.21.1.50,StratCom DC",
    "Strategic Communication,CC-1102 Encryption & Link,STC-PC-002,PC,No VDI,Active,10.21.2.11,StratCom Block 2",
    "Strategic Communication,CC-1102 Encryption & Link,STC-PRT-001,Printer,No VDI,Active,10.21.2.81,StratCom Block 2",
    "Network & Cyber Security System,CC-1201 SOC & Monitoring,NCS-PC-001,PC,VDI,Active,10.22.1.11,Cyber Center F1",
    "Network & Cyber Security System,CC-1201 SOC & Monitoring,NCS-SRV-001,Server,VDI,Active,10.22.1.50,Cyber Center DC",
    "Network & Cyber Security System,CC-1202 Vulnerability Lab,NCS-PC-002,PC,VDI,Active,10.22.2.11,Cyber Center F2",
    "Network & Cyber Security System,CC-1202 Vulnerability Lab,NCS-SCN-001,Scanner,No VDI,Active,10.22.2.71,Cyber Center F2",
    "Arms & Ammunition,CC-1301 Ordnance Electronics,ARM-PC-001,PC,No VDI,Active,10.23.1.11,Ordnance Unit 1",
    "Arms & Ammunition,CC-1301 Ordnance Electronics,ARM-SCN-001,Scanner,No VDI,Active,10.23.1.71,Ordnance Unit 1",
    "Arms & Ammunition,CC-1302 Ballistics Test,ARM-PC-002,PC,VDI,Inactive,10.23.2.11,Ordnance Unit 2",
    "Arms & Ammunition,CC-1302 Ballistics Test,ARM-PRT-001,Printer,No VDI,Active,10.23.2.81,Ordnance Unit 2",
    "Military Radars,CC-1401 Surveillance Radar,MRD-PC-001,PC,VDI,Active,10.24.1.11,Radar Hangar 1",
    "Military Radars,CC-1401 Surveillance Radar,MRD-SRV-001,Server,No VDI,Active,10.24.1.50,Radar Hangar DC",
    "Military Radars,CC-1402 Antenna Array Test,MRD-PC-002,PC,No VDI,Active,10.24.2.11,Radar Range 2",
    "Military Radars,CC-1402 Antenna Array Test,MRD-PRT-001,Printer,No VDI,Maintenance,10.24.2.81,Radar Range 2",
    "Unmanned Systems,CC-1501 UAV Flight Control,UMS-PC-001,PC,VDI,Active,10.25.1.11,UAV Lab 1",
    "Unmanned Systems,CC-1501 UAV Flight Control,UMS-SRV-001,Server,VDI,Active,10.25.1.50,UAV DC",
    "Unmanned Systems,CC-1502 Autonomous Payload,UMS-PC-002,PC,No VDI,Active,10.25.2.11,UAV Lab 2",
    "Unmanned Systems,CC-1502 Autonomous Payload,UMS-SCN-001,Scanner,No VDI,Active,10.25.2.71,UAV Lab 2",
    "Homeland Security & Smart City Business,CC-1601 Smart City Command,HLS-PC-001,PC,VDI,Active,10.26.1.11,HLS Command Ctr",
    "Homeland Security & Smart City Business,CC-1601 Smart City Command,HLS-SRV-001,Server,VDI,Active,10.26.1.50,HLS Cloud Rack",
    "Homeland Security & Smart City Business,CC-1602 Surveillance Grid,HLS-PC-002,PC,No VDI,Active,10.26.2.11,HLS Integration",
    "Homeland Security & Smart City Business,CC-1602 Surveillance Grid,HLS-PRT-001,Printer,No VDI,Active,10.26.2.81,HLS Integration"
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
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function getCachedDataset() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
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
      status: -1, deviceName: -1, assetNo: -1, ip: -1, location: -1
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
      } else if (map.assetNo < 0 && (key === "assetno" || key === "name")) {
        map.assetNo = i;
      } else if (map.ip < 0 && (key === "ip" || key === "ipaddress")) {
        map.ip = i;
      } else if (map.location < 0 && (key === "location" || key === "site" || key === "floor" || key === "dept")) {
        map.location = i;
      }
    }
    return map;
  }

  function normalizeDeviceType(raw) {
    var val = String(raw || "").trim().toLowerCase();
    if (val === "pc" || val === "pcom" || val === "thin" || val === "wrks" || val === "lapt" ||
        val.indexOf("desktop") !== -1 || val.indexOf("laptop") !== -1 || val.indexOf("workstation") !== -1 || val.indexOf("work station") !== -1 || val.indexOf("thin client") !== -1) return "PC";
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

    var records = [];
    var skipped = 0;

    for (var i = 1; i < lines.length; i++) {
      var line = lines[i];
      if (!line || !line.trim()) continue;
      var fields = parseDelimitedLine(line, delimiter);
      var sbu = fields[cols.sbu] || "";
      var cc = fields[cols.costCenter] || "";
      var rawType = fields[cols.deviceType] || "";
      if (!rawType.trim() && cols.deviceTypeAlt >= 0) {
        rawType = fields[cols.deviceTypeAlt] || "";
      }
      if (!sbu.trim() || !cc.trim() || !rawType.trim()) {
        skipped++;
        continue;
      }
      var deviceType = normalizeDeviceType(rawType);
      var rawStatus = cols.status >= 0 ? (fields[cols.status] || "") : "";
      var status = normalizeOperationalStatus(rawStatus);
      var devName = cols.deviceName >= 0 ? (fields[cols.deviceName] || "") : "";
      if ((!devName.trim() || devName.trim().toUpperCase() === "NA") && cols.assetNo >= 0) {
        devName = fields[cols.assetNo] || "";
      }
      if (!devName.trim() || devName.trim().toUpperCase() === "NA") {
        devName = deviceType + "-" + String(records.length + 1);
      }
      records.push({
        sbu: sbu.trim(),
        costCenter: cc.trim(),
        deviceType: deviceType,
        vdiStatus: normalizeVdiStatus(cols.vdi >= 0 ? fields[cols.vdi] : ""),
        status: status,
        rawStatus: rawStatus.trim() || status,
        deviceName: devName.trim(),
        ipAddress: cols.ip >= 0 ? (fields[cols.ip] || "").trim() : "",
        location: cols.location >= 0 ? (fields[cols.location] || "").trim() : ""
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
