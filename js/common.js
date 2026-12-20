(function (global) {
  "use strict";

  var HANDLER_URL = "Handlers/AssetDashboardHandler.ashx";
  var STORAGE_KEY = "PCM_AssetDashboardData";
  var DEVICE_TYPES = ["PC", "Server", "Scanner", "Printer"];

  var SAMPLE_CSV_FALLBACK = [
    "SBU,Cost Center,Device Name,Device Type,VDI Status,Status,IP Address,Location",
    "Manufacturing,CC-101 Assembly Line,MFG-PC-001,PC,VDI,Active,10.10.1.11,Plant A - Floor 1",
    "Manufacturing,CC-101 Assembly Line,MFG-PC-002,PC,No VDI,Inactive,10.10.1.12,Plant A - Floor 1",
    "Manufacturing,CC-101 Assembly Line,MFG-SRV-001,Server,No VDI,Active,10.10.1.50,Plant A - Rack 1",
    "Manufacturing,CC-101 Assembly Line,MFG-SCN-001,Scanner,No VDI,Active,10.10.1.71,Plant A - Gate 1",
    "Manufacturing,CC-101 Assembly Line,MFG-PRT-001,Printer,No VDI,Maintenance,10.10.1.81,Plant A - Office",
    "Manufacturing,CC-102 Quality Control,MFG-PC-003,PC,VDI,Active,10.10.2.11,Plant A - Lab",
    "Manufacturing,CC-102 Quality Control,MFG-SRV-002,Server,VDI,Active,10.10.2.50,Plant A - Rack 2",
    "Manufacturing,CC-102 Quality Control,MFG-SCN-002,Scanner,No VDI,Inactive,10.10.2.72,Plant A - Lab",
    "Manufacturing,CC-102 Quality Control,MFG-PRT-002,Printer,No VDI,Active,10.10.2.81,Plant A - Lab",
    "Finance & Corporate,CC-201 Accounts Payable,FIN-PC-001,PC,VDI,Active,10.20.1.11,HQ - Floor 4",
    "Finance & Corporate,CC-201 Accounts Payable,FIN-PC-002,PC,VDI,Maintenance,10.20.1.12,HQ - Floor 4",
    "Finance & Corporate,CC-201 Accounts Payable,FIN-SCN-001,Scanner,No VDI,Active,10.20.1.71,HQ - Floor 4",
    "Finance & Corporate,CC-201 Accounts Payable,FIN-PRT-001,Printer,No VDI,Active,10.20.1.81,HQ - Floor 4",
    "Finance & Corporate,CC-202 Treasury & Audit,FIN-PC-003,PC,No VDI,Active,10.20.2.11,HQ - Floor 5",
    "Finance & Corporate,CC-202 Treasury & Audit,FIN-SRV-001,Server,No VDI,Active,10.20.2.50,HQ - Data Center",
    "Finance & Corporate,CC-202 Treasury & Audit,FIN-PRT-002,Printer,No VDI,Inactive,10.20.2.81,HQ - Floor 5",
    "IT & Shared Services,CC-301 Infrastructure Ops,IT-PC-001,PC,VDI,Active,10.30.1.11,HQ - Floor 2",
    "IT & Shared Services,CC-301 Infrastructure Ops,IT-SRV-001,Server,VDI,Active,10.30.1.50,HQ - Data Center",
    "IT & Shared Services,CC-301 Infrastructure Ops,IT-SRV-002,Server,No VDI,Maintenance,10.30.1.52,HQ - Data Center",
    "IT & Shared Services,CC-301 Infrastructure Ops,IT-PRT-001,Printer,No VDI,Active,10.30.1.81,HQ - Floor 2",
    "IT & Shared Services,CC-302 Service Desk,IT-PC-002,PC,VDI,Active,10.30.2.11,HQ - Floor 1",
    "IT & Shared Services,CC-302 Service Desk,IT-PC-003,PC,VDI,Inactive,10.30.2.13,HQ - Floor 1",
    "IT & Shared Services,CC-302 Service Desk,IT-SCN-001,Scanner,No VDI,Active,10.30.2.71,HQ - Floor 1",
    "Sales & Distribution,CC-401 Regional Sales,SLS-PC-001,PC,VDI,Active,10.40.1.11,Branch North",
    "Sales & Distribution,CC-401 Regional Sales,SLS-SCN-001,Scanner,No VDI,Maintenance,10.40.1.71,Branch North",
    "Sales & Distribution,CC-401 Regional Sales,SLS-PRT-001,Printer,No VDI,Active,10.40.1.81,Branch North",
    "Sales & Distribution,CC-402 Customer Fulfillment,SLS-PC-002,PC,No VDI,Active,10.40.2.11,Branch South",
    "Sales & Distribution,CC-402 Customer Fulfillment,SLS-SRV-001,Server,No VDI,Active,10.40.2.50,Branch South",
    "Sales & Distribution,CC-402 Customer Fulfillment,SLS-PRT-002,Printer,No VDI,Inactive,10.40.2.81,Branch South",
    "Human Resources,CC-501 Talent Acquisition,HR-PC-001,PC,VDI,Active,10.50.1.11,HQ - Floor 3",
    "Human Resources,CC-501 Talent Acquisition,HR-SCN-001,Scanner,No VDI,Active,10.50.1.71,HQ - Floor 3",
    "Human Resources,CC-501 Talent Acquisition,HR-PRT-001,Printer,No VDI,Active,10.50.1.81,HQ - Floor 3",
    "Human Resources,CC-502 Payroll & Benefits,HR-PC-002,PC,VDI,Active,10.50.2.11,HQ - Floor 3",
    "Human Resources,CC-502 Payroll & Benefits,HR-SRV-001,Server,VDI,Active,10.50.2.50,HQ - Data Center",
    "Supply Chain & Logistics,CC-601 Warehouse Ops,SCL-PC-001,PC,No VDI,Active,10.60.1.11,Hub Central",
    "Supply Chain & Logistics,CC-601 Warehouse Ops,SCL-SCN-001,Scanner,No VDI,Active,10.60.1.71,Hub Central",
    "Supply Chain & Logistics,CC-601 Warehouse Ops,SCL-SCN-002,Scanner,No VDI,Maintenance,10.60.1.72,Hub Central",
    "Supply Chain & Logistics,CC-602 Fleet Dispatch,SCL-PC-002,PC,VDI,Active,10.60.2.11,Hub East",
    "Supply Chain & Logistics,CC-602 Fleet Dispatch,SCL-PRT-001,Printer,No VDI,Active,10.60.2.81,Hub East",
    "Research & Development,CC-701 Product Engineering,RND-PC-001,PC,No VDI,Active,10.70.1.11,Tech Park - Wing A",
    "Research & Development,CC-701 Product Engineering,RND-SRV-001,Server,No VDI,Active,10.70.1.50,Tech Park - Lab",
    "Research & Development,CC-701 Product Engineering,RND-PRT-001,Printer,No VDI,Active,10.70.1.81,Tech Park - Wing A",
    "Research & Development,CC-702 QA Automation Lab,RND-PC-002,PC,VDI,Active,10.70.2.11,Tech Park - Wing B",
    "Research & Development,CC-702 QA Automation Lab,RND-SRV-002,Server,VDI,Inactive,10.70.2.50,Tech Park - Lab",
    "Customer Support,CC-801 Inbound Contact Center,CS-PC-001,PC,VDI,Active,10.80.1.11,Support Center - F1",
    "Customer Support,CC-801 Inbound Contact Center,CS-PC-002,PC,VDI,Active,10.80.1.12,Support Center - F1",
    "Customer Support,CC-801 Inbound Contact Center,CS-PRT-001,Printer,No VDI,Active,10.80.1.81,Support Center - F1",
    "Customer Support,CC-802 Escalation Desk,CS-PC-003,PC,VDI,Maintenance,10.80.2.11,Support Center - F2",
    "Customer Support,CC-802 Escalation Desk,CS-SCN-001,Scanner,No VDI,Active,10.80.2.71,Support Center - F2",
    "Legal & Compliance,CC-901 Regulatory Affairs,LGL-PC-001,PC,VDI,Active,10.90.1.11,HQ - Floor 6",
    "Legal & Compliance,CC-901 Regulatory Affairs,LGL-SCN-001,Scanner,No VDI,Active,10.90.1.71,HQ - Floor 6",
    "Legal & Compliance,CC-901 Regulatory Affairs,LGL-PRT-001,Printer,No VDI,Active,10.90.1.81,HQ - Floor 6",
    "Legal & Compliance,CC-902 Contract Management,LGL-PC-002,PC,No VDI,Active,10.90.2.11,HQ - Floor 6",
    "Legal & Compliance,CC-902 Contract Management,LGL-SRV-001,Server,No VDI,Active,10.90.2.50,HQ - Data Center"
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
      sbu: -1, costCenter: -1, deviceType: -1, vdi: -1,
      status: -1, deviceName: -1, ip: -1, location: -1
    };
    for (var i = 0; i < headers.length; i++) {
      var key = normalizeHeader(headers[i]);
      if (map.sbu < 0 && (key === "sbu" || key === "sbuname" || key === "businessunit" || key === "strategicbusinessunit")) {
        map.sbu = i;
      } else if (map.costCenter < 0 && (key === "costcenter" || key === "cc" || key === "costcentercode" || key === "costcentername" || key === "costcentre")) {
        map.costCenter = i;
      } else if (map.deviceType < 0 && (key === "devicetype" || key === "assettype" || key === "type" || key === "category" || key === "device")) {
        map.deviceType = i;
      } else if (map.vdi < 0 && (key === "vdi" || key === "vdistatus" || key === "vdinovdi" || key === "isvdi" || key === "vdimode" || key === "vditype")) {
        map.vdi = i;
      } else if (map.status < 0 && (key === "status" || key === "devicestatus" || key === "operationalstatus" || key === "state")) {
        map.status = i;
      } else if (map.deviceName < 0 && (key === "devicename" || key === "hostname" || key === "assetname" || key === "assetid" || key === "name" || key === "deviceid")) {
        map.deviceName = i;
      } else if (map.ip < 0 && (key === "ip" || key === "ipaddress")) {
        map.ip = i;
      } else if (map.location < 0 && (key === "location" || key === "site" || key === "floor")) {
        map.location = i;
      }
    }
    return map;
  }

  function normalizeDeviceType(raw) {
    var val = String(raw || "").trim().toLowerCase();
    if (val === "pc" || val.indexOf("desktop") !== -1 || val.indexOf("laptop") !== -1 || val.indexOf("workstation") !== -1 || val.indexOf("thin client") !== -1) return "PC";
    if (val.indexOf("server") !== -1 || val === "srv" || val === "vmhost") return "Server";
    if (val.indexOf("scanner") !== -1 || val === "scan") return "Scanner";
    if (val.indexOf("printer") !== -1 || val === "print" || val === "mfp") return "Printer";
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
    if (val === "active" || val === "online" || val === "up" || val === "running" || val === "working" || val === "healthy" || val === "ok") return "Active";
    if (val === "maintenance" || val === "repair" || val === "warning" || val === "degraded" || val === "pending") return "Maintenance";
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
      if (!sbu.trim() || !cc.trim() || !rawType.trim()) {
        skipped++;
        continue;
      }
      var deviceType = normalizeDeviceType(rawType);
      var rawStatus = cols.status >= 0 ? (fields[cols.status] || "") : "";
      var status = normalizeOperationalStatus(rawStatus);
      var devName = cols.deviceName >= 0 ? (fields[cols.deviceName] || "") : "";
      if (!devName.trim()) {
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
