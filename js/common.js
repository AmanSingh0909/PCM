(function (global) {
  "use strict";

  var HANDLER_URL = "Handlers/AssetDashboardHandler.ashx";
  var STORAGE_KEY = "PCM_AssetDashboardData";
  var DEVICE_TYPES = ["PC", "Server", "Scanner", "Printer"];

  function parseJsonResponse(res) {
    return res.json().then(function (json) {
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
      // Ignore storage quota errors; backend retains Application/App_Data state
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
    parseJsonResponse: parseJsonResponse,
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
