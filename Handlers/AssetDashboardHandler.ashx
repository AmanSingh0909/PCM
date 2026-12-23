<%@ WebHandler Language="C#" Class="AssetDashboard.AssetDashboardHandler" %>

using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Web;
using System.Web.Script.Serialization;
using System.Xml;

namespace AssetDashboard
{
    public class AssetDashboardHandler : IHttpHandler
    {
        private static readonly object SyncLock = new object();
        private const string AppStateKey = "PCM_LastAssetDashboardResponse";
        private static readonly string[] KnownDeviceTypes = new[] { "DeskTop PC", "Thin Client", "Work Station", "LapTop", "Server", "Scanner", "Printer" };

        public bool IsReusable
        {
            get { return false; }
        }

        public void ProcessRequest(HttpContext context)
        {
            context.Response.ContentType = "application/json; charset=utf-8";
            context.Response.Cache.SetCacheability(HttpCacheability.NoCache);

            string action = (context.Request["action"] ?? string.Empty).Trim().ToLowerInvariant();
            string method = context.Request.HttpMethod.ToUpperInvariant();

            try
            {
                if (method == "POST" && (action == "upload" || string.IsNullOrEmpty(action)))
                {
                    HandleUpload(context);
                    return;
                }

                if (action == "sample")
                {
                    HandleSample(context);
                    return;
                }

                if (action == "current")
                {
                    HandleCurrent(context);
                    return;
                }

                if (action == "template")
                {
                    HandleTemplateDownload(context);
                    return;
                }

                WriteJson(context, 400, new
                {
                    success = false,
                    message = "Unsupported request. Use POST ?action=upload, GET ?action=sample, GET ?action=current, or GET ?action=template."
                });
            }
            catch (Exception ex)
            {
                WriteJson(context, 500, new
                {
                    success = false,
                    message = "Server error while processing request: " + ex.Message
                });
            }
        }

        private void HandleUpload(HttpContext context)
        {
            if (context.Request.Files == null || context.Request.Files.Count == 0)
            {
                WriteJson(context, 400, new
                {
                    success = false,
                    message = "No file was uploaded. Please select a CSV file."
                });
                return;
            }

            HttpPostedFile file = context.Request.Files[0];
            if (file == null || file.ContentLength == 0)
            {
                WriteJson(context, 400, new
                {
                    success = false,
                    message = "The uploaded file is empty."
                });
                return;
            }

            string fileName = Path.GetFileName(file.FileName ?? "upload.csv");
            string ext = Path.GetExtension(fileName).ToLowerInvariant();
            if (ext != ".csv" && ext != ".txt" && ext != ".tsv" && ext != ".xlsx")
            {
                WriteJson(context, 400, new
                {
                    success = false,
                    message = "Unsupported file format '" + ext + "'. Please upload a .xlsx, .csv, .tsv, or .txt file."
                });
                return;
            }

            string content;
            if (ext == ".xlsx")
            {
                content = ExtractCsvFromXlsx(file.InputStream);
            }
            else
            {
                using (var reader = new StreamReader(file.InputStream, Encoding.UTF8, true))
                {
                    content = reader.ReadToEnd();
                }
            }

            DashboardResponse result = ParseAndAggregate(content, fileName);
            if (!result.success)
            {
                WriteJson(context, 400, result);
                return;
            }

            SaveLatestResult(context, result);
            WriteJson(context, 200, result);
        }

        private void HandleSample(HttpContext context)
        {
            string samplePath = context.Server.MapPath("~/SampleData/sample_assets.csv");
            if (!File.Exists(samplePath))
            {
                WriteJson(context, 404, new
                {
                    success = false,
                    message = "Sample data file not found at ~/SampleData/sample_assets.csv."
                });
                return;
            }

            string content = File.ReadAllText(samplePath, Encoding.UTF8);
            DashboardResponse result = ParseAndAggregate(content, "sample_assets.csv");
            SaveLatestResult(context, result);
            WriteJson(context, 200, result);
        }

        private void HandleCurrent(HttpContext context)
        {
            DashboardResponse cached = null;
            lock (SyncLock)
            {
                cached = context.Application[AppStateKey] as DashboardResponse;
            }

            if (cached != null)
            {
                WriteJson(context, 200, cached);
                return;
            }

            string persistedPath = context.Server.MapPath("~/App_Data/latest_upload.json");
            if (File.Exists(persistedPath))
            {
                context.Response.StatusCode = 200;
                context.Response.Write(File.ReadAllText(persistedPath, Encoding.UTF8));
                return;
            }

            WriteJson(context, 200, new
            {
                success = true,
                hasData = false,
                message = "No dataset uploaded yet."
            });
        }

        private void HandleTemplateDownload(HttpContext context)
        {
            string samplePath = context.Server.MapPath("~/SampleData/sample_assets.csv");
            if (!File.Exists(samplePath))
            {
                WriteJson(context, 404, new
                {
                    success = false,
                    message = "Template file not found."
                });
                return;
            }

            context.Response.ContentType = "text/csv; charset=utf-8";
            context.Response.AddHeader("Content-Disposition", "attachment; filename=\"asset_inventory_template.csv\"");
            context.Response.WriteFile(samplePath);
        }

        private void SaveLatestResult(HttpContext context, DashboardResponse result)
        {
            lock (SyncLock)
            {
                context.Application[AppStateKey] = result;
                try
                {
                    string appDataDir = context.Server.MapPath("~/App_Data");
                    if (!Directory.Exists(appDataDir))
                    {
                        Directory.CreateDirectory(appDataDir);
                    }
                    string persistedPath = Path.Combine(appDataDir, "latest_upload.json");
                    var serializer = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
                    File.WriteAllText(persistedPath, serializer.Serialize(result), Encoding.UTF8);
                }
                catch
                {
                    // Persistence to App_Data is best-effort; in-memory Application state remains available.
                }
            }
        }

        private DashboardResponse ParseAndAggregate(string rawContent, string fileName)
        {
            var response = new DashboardResponse
            {
                success = false,
                hasData = false,
                fileName = fileName,
                uploadedAt = DateTime.UtcNow.ToString("o"),
                warnings = new List<string>()
            };

            if (string.IsNullOrWhiteSpace(rawContent))
            {
                response.message = "File contains no data.";
                return response;
            }

            List<string> lines = SplitLines(rawContent);
            if (lines.Count < 2)
            {
                response.message = "File must contain a header row and at least one data row.";
                return response;
            }

            char delimiter = DetectDelimiter(lines[0]);
            List<string> headers = ParseDelimitedLine(lines[0], delimiter);
            ColumnMap cols = MapColumns(headers);

            if (cols.SbuIndex < 0 || cols.CostCenterIndex < 0 || cols.DeviceTypeIndex < 0)
            {
                response.message = "Missing required columns. Expected headers for SBU, Cost Center, and Device Type (plus VDI/No VDI and Status).";
                return response;
            }

            var usedPrimaryIndices = new HashSet<int>(new[]
            {
                cols.SbuIndex, cols.CostCenterIndex, cols.DeviceTypeIndex, cols.DeviceTypeAltIndex,
                cols.VdiIndex, cols.StatusIndex, cols.DeviceNameIndex, cols.IpIndex, cols.LocationIndex,
                cols.DeptIndex, cols.UserNameIndex, cols.StaffNoIndex, cols.OsIndex, cols.OsAltIndex,
                cols.MakeIndex, cols.ModelIndex
            });

            var extraColumns = new List<string>();
            var extraColIndices = new List<int>();
            var seenExtraNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            for (int c = 0; c < headers.Count; c++)
            {
                if (usedPrimaryIndices.Contains(c)) continue;
                string colName = (headers[c] ?? string.Empty).Trim();
                if (string.IsNullOrWhiteSpace(colName) || !seenExtraNames.Add(colName)) continue;
                extraColumns.Add(colName);
                extraColIndices.Add(c);
            }

            var records = new List<DeviceRecord>();
            int skipped = 0;

            for (int i = 1; i < lines.Count; i++)
            {
                string line = lines[i];
                if (string.IsNullOrWhiteSpace(line))
                {
                    continue;
                }

                List<string> fields = ParseDelimitedLine(line, delimiter);
                string sbu = GetField(fields, cols.SbuIndex);
                string costCenter = GetField(fields, cols.CostCenterIndex);
                string rawDeviceType = GetField(fields, cols.DeviceTypeIndex);
                string rawDeviceTypeAlt = GetField(fields, cols.DeviceTypeAltIndex);
                string make = GetField(fields, cols.MakeIndex).Trim();
                string model = GetField(fields, cols.ModelIndex).Trim();

                if (string.IsNullOrWhiteSpace(sbu) || string.IsNullOrWhiteSpace(costCenter))
                {
                    skipped++;
                    if (response.warnings.Count < 10)
                    {
                        response.warnings.Add("Row " + (i + 1) + " skipped: missing BusinessArea/SBU Code or CostCnt/Cost Center Code.");
                    }
                    continue;
                }

                string effectiveType = !string.IsNullOrWhiteSpace(rawDeviceTypeAlt) ? rawDeviceTypeAlt : rawDeviceType;
                if (string.IsNullOrWhiteSpace(effectiveType))
                {
                    effectiveType = make.IndexOf("THIN", StringComparison.OrdinalIgnoreCase) >= 0 ? "Thin Client" : "DeskTop PC";
                }

                string deviceType = NormalizeDeviceType(effectiveType);
                string subType = !string.IsNullOrWhiteSpace(rawDeviceTypeAlt)
                    ? rawDeviceTypeAlt.Trim()
                    : (!string.IsNullOrWhiteSpace(rawDeviceType) ? rawDeviceType.Trim() : effectiveType);
                string rawVdi = GetField(fields, cols.VdiIndex);
                string vdiStatus = NormalizeVdiStatus(rawVdi, deviceType);
                string rawStatus = GetField(fields, cols.StatusIndex);
                string status = NormalizeOperationalStatus(rawStatus);

                string deviceName = GetField(fields, cols.DeviceNameIndex);
                if (string.IsNullOrWhiteSpace(deviceName) || deviceName.Trim().Equals("NA", StringComparison.OrdinalIgnoreCase))
                {
                    deviceName = GetField(fields, cols.AssetNoIndex);
                }
                if (string.IsNullOrWhiteSpace(deviceName) || deviceName.Trim().Equals("NA", StringComparison.OrdinalIgnoreCase))
                {
                    deviceName = deviceType + "-" + (records.Count + 1).ToString("D4");
                }

                string os = GetField(fields, cols.OsAltIndex).Trim();
                if (string.IsNullOrWhiteSpace(os))
                {
                    os = GetField(fields, cols.OsIndex).Trim();
                }

                string makeModel = (make + " " + model).Trim();

                var extra = new Dictionary<string, string>();
                for (int e = 0; e < extraColIndices.Count; e++)
                {
                    extra[extraColumns[e]] = GetField(fields, extraColIndices[e]).Trim();
                }

                records.Add(new DeviceRecord
                {
                    sbu = sbu.Trim(),
                    costCenter = costCenter.Trim(),
                    deviceType = deviceType,
                    subType = subType,
                    vdiStatus = vdiStatus,
                    status = status,
                    rawStatus = string.IsNullOrWhiteSpace(rawStatus) ? status : rawStatus.Trim(),
                    deviceName = deviceName.Trim(),
                    ipAddress = GetField(fields, cols.IpIndex).Trim(),
                    location = GetField(fields, cols.LocationIndex).Trim(),
                    dept = GetField(fields, cols.DeptIndex).Trim(),
                    userName = GetField(fields, cols.UserNameIndex).Trim(),
                    staffNo = GetField(fields, cols.StaffNoIndex).Trim(),
                    os = os,
                    makeModel = makeModel,
                    extra = extra
                });
            }

            if (records.Count == 0)
            {
                response.message = "No valid device rows were found in the uploaded file.";
                return response;
            }

            BuildAggregations(response, records, skipped);
            response.extraColumns = extraColumns;
            response.success = true;
            response.hasData = true;
            response.message = string.Format("Processed {0} devices across {1} SBUs and {2} Cost Centers.",
                response.totalRows, response.summary.totalSbus, response.summary.totalCostCenters);

            return response;
        }

        private void BuildAggregations(DashboardResponse response, List<DeviceRecord> records, int skipped)
        {
            response.totalRows = records.Count;
            response.skippedRows = skipped;

            var globalSummary = CreateEmptySummary();
            var sbuGroups = records
                .GroupBy(r => r.sbu, StringComparer.OrdinalIgnoreCase)
                .OrderBy(g => g.Key, StringComparer.OrdinalIgnoreCase);

            var sbuList = new List<SbuSummary>();
            int totalCostCenters = 0;

            foreach (var sbuGroup in sbuGroups)
            {
                var sbuObj = new SbuSummary
                {
                    name = sbuGroup.First().sbu,
                    byDeviceType = CreateDeviceTypeMap(),
                    costCenters = new List<CostCenterSummary>()
                };

                var ccGroups = sbuGroup
                    .GroupBy(r => r.costCenter, StringComparer.OrdinalIgnoreCase)
                    .OrderBy(g => g.Key, StringComparer.OrdinalIgnoreCase);

                foreach (var ccGroup in ccGroups)
                {
                    totalCostCenters++;
                    var ccObj = new CostCenterSummary
                    {
                        sbu = sbuObj.name,
                        name = ccGroup.First().costCenter,
                        byDeviceType = CreateDeviceTypeMap(),
                        devices = ccGroup.ToList()
                    };

                    foreach (var rec in ccGroup)
                    {
                        AccumulateRecord(ccObj, ccObj.byDeviceType, rec);
                        AccumulateRecord(sbuObj, sbuObj.byDeviceType, rec);
                        AccumulateRecord(globalSummary, globalSummary.byDeviceType, rec);
                    }

                    sbuObj.costCenters.Add(ccObj);
                }

                sbuObj.costCenterCount = sbuObj.costCenters.Count;
                sbuList.Add(sbuObj);
            }

            globalSummary.totalSbus = sbuList.Count;
            globalSummary.totalCostCenters = totalCostCenters;

            response.summary = globalSummary;
            response.sbus = sbuList;
        }

        private void AccumulateRecord(CountSummary target, Dictionary<string, DeviceTypeStats> typeMap, DeviceRecord rec)
        {
            target.totalDevices++;
            if (rec.vdiStatus == "VDI")
            {
                target.vdiCount++;
            }
            else
            {
                target.noVdiCount++;
            }

            if (rec.status == "Active")
            {
                target.activeCount++;
            }
            else if (rec.status == "Maintenance")
            {
                target.maintenanceCount++;
            }
            else
            {
                target.inactiveCount++;
            }

            DeviceTypeStats stats;
            if (!typeMap.TryGetValue(rec.deviceType, out stats))
            {
                stats = new DeviceTypeStats();
                typeMap[rec.deviceType] = stats;
            }

            stats.total++;
            if (rec.vdiStatus == "VDI") stats.vdi++; else stats.noVdi++;
            if (rec.status == "Active") stats.active++;
            else if (rec.status == "Maintenance") stats.maintenance++;
            else stats.inactive++;
        }

        private GlobalSummary CreateEmptySummary()
        {
            return new GlobalSummary
            {
                byDeviceType = CreateDeviceTypeMap()
            };
        }

        private Dictionary<string, DeviceTypeStats> CreateDeviceTypeMap()
        {
            var map = new Dictionary<string, DeviceTypeStats>(StringComparer.OrdinalIgnoreCase);
            foreach (string t in KnownDeviceTypes)
            {
                map[t] = new DeviceTypeStats();
            }
            return map;
        }

        private static string ExtractCsvFromXlsx(Stream stream)
        {
            using (var archive = new ZipArchive(stream, ZipArchiveMode.Read, true))
            {
                var sharedStrings = new List<string>();
                ZipArchiveEntry sstEntry = archive.GetEntry("xl/sharedStrings.xml");
                if (sstEntry != null)
                {
                    var sstDoc = new XmlDocument();
                    using (var s = sstEntry.Open())
                    {
                        sstDoc.Load(s);
                    }
                    XmlNodeList siNodes = sstDoc.GetElementsByTagName("si");
                    foreach (XmlNode si in siNodes)
                    {
                        sharedStrings.Add(si.InnerText ?? string.Empty);
                    }
                }

                ZipArchiveEntry sheetEntry = archive.GetEntry("xl/worksheets/sheet1.xml");
                if (sheetEntry == null)
                {
                    foreach (var entry in archive.Entries)
                    {
                        if (entry.FullName.StartsWith("xl/worksheets/sheet", StringComparison.OrdinalIgnoreCase) &&
                            entry.FullName.EndsWith(".xml", StringComparison.OrdinalIgnoreCase))
                        {
                            sheetEntry = entry;
                            break;
                        }
                    }
                }

                if (sheetEntry == null)
                {
                    throw new InvalidOperationException("No worksheet found inside the .xlsx file.");
                }

                var sheetDoc = new XmlDocument();
                using (var s = sheetEntry.Open())
                {
                    sheetDoc.Load(s);
                }

                var sb = new StringBuilder();
                XmlNodeList rows = sheetDoc.GetElementsByTagName("row");
                foreach (XmlNode row in rows)
                {
                    var rowCells = new List<string>();
                    int currentCol = 0;
                    foreach (XmlNode cell in row.ChildNodes)
                    {
                        if (cell.LocalName != "c") continue;
                        string cellRef = cell.Attributes["r"] != null ? cell.Attributes["r"].Value : null;
                        int colIndex = string.IsNullOrEmpty(cellRef) ? currentCol : ColumnNameToIndex(cellRef);
                        while (currentCol < colIndex)
                        {
                            rowCells.Add(string.Empty);
                            currentCol++;
                        }

                        string type = cell.Attributes["t"] != null ? cell.Attributes["t"].Value : string.Empty;
                        string val = string.Empty;
                        foreach (XmlNode child in cell.ChildNodes)
                        {
                            if (child.LocalName == "v" || child.LocalName == "is")
                            {
                                val = child.InnerText ?? string.Empty;
                                break;
                            }
                        }

                        if (type == "s")
                        {
                            int idx;
                            if (int.TryParse(val, out idx) && idx >= 0 && idx < sharedStrings.Count)
                            {
                                val = sharedStrings[idx];
                            }
                        }

                        rowCells.Add(EscapeCsvField(val));
                        currentCol++;
                    }
                    sb.AppendLine(string.Join(",", rowCells));
                }
                return sb.ToString();
            }
        }

        private static int ColumnNameToIndex(string cellRef)
        {
            int col = 0;
            foreach (char c in cellRef)
            {
                if (!char.IsLetter(c)) break;
                col = col * 26 + (char.ToUpperInvariant(c) - 'A' + 1);
            }
            return col > 0 ? col - 1 : 0;
        }

        private static string EscapeCsvField(string value)
        {
            if (string.IsNullOrEmpty(value)) return string.Empty;
            if (value.Contains(",") || value.Contains("\"") || value.Contains("\n") || value.Contains("\r"))
            {
                return "\"" + value.Replace("\"", "\"\"") + "\"";
            }
            return value;
        }

        private static ColumnMap MapColumns(List<string> headers)
        {
            var map = new ColumnMap();
            for (int i = 0; i < headers.Count; i++)
            {
                string key = NormalizeHeader(headers[i]);
                if (map.SbuIndex < 0 && (key == "businessarea" || key == "busarea" || key == "sbucode" || key == "sbu" || key == "sbuname" || key == "businessunit" || key == "strategicbusinessunit"))
                {
                    map.SbuIndex = i;
                }
                else if (map.CostCenterIndex < 0 && (key == "costcnt" || key == "costcentercode" || key == "costcentrecode" || key == "costcenter" || key == "cc" || key == "costcentername" || key == "costcentre"))
                {
                    map.CostCenterIndex = i;
                }
                else if (key == "devicetype" || key == "assettype" || key == "type" || key == "category" || key == "device")
                {
                    if (map.DeviceTypeIndex < 0) map.DeviceTypeIndex = i;
                    else if (map.DeviceTypeAltIndex < 0) map.DeviceTypeAltIndex = i;
                }
                else if (map.VdiIndex < 0 && (key == "vdi" || key == "vdistatus" || key == "vdinovdi" || key == "isvdi" || key == "vdimode" || key == "vditype"))
                {
                    map.VdiIndex = i;
                }
                else if (map.StatusIndex < 0 && (key == "status" || key == "devicestatus" || key == "operationalstatus" || key == "state"))
                {
                    map.StatusIndex = i;
                }
                else if (map.DeviceNameIndex < 0 && (key == "hostname" || key == "devicename" || key == "assetname" || key == "assetid" || key == "deviceid"))
                {
                    map.DeviceNameIndex = i;
                }
                else if (map.AssetNoIndex < 0 && key == "assetno")
                {
                    map.AssetNoIndex = i;
                }
                else if (map.IpIndex < 0 && (key == "ip" || key == "ipaddress"))
                {
                    map.IpIndex = i;
                }
                else if (map.LocationIndex < 0 && (key == "location" || key == "site" || key == "floor"))
                {
                    map.LocationIndex = i;
                }
                else if (map.DeptIndex < 0 && (key == "dept" || key == "department"))
                {
                    map.DeptIndex = i;
                }
                else if (map.UserNameIndex < 0 && (key == "name" || key == "astusedby" || key == "username" || key == "user"))
                {
                    map.UserNameIndex = i;
                }
                else if (map.StaffNoIndex < 0 && (key == "employeeid" || key == "employeeno" || key == "empno" || key == "empid" || key == "staffno"))
                {
                    map.StaffNoIndex = i;
                }
                else if (key == "os" || key == "operatingsystem")
                {
                    if (map.OsIndex < 0) map.OsIndex = i;
                    else if (map.OsAltIndex < 0) map.OsAltIndex = i;
                }
                else if (map.MakeIndex < 0 && (key == "make" || key == "manufacturer" || key == "brand"))
                {
                    map.MakeIndex = i;
                }
                else if (map.ModelIndex < 0 && (key == "modelno" || key == "model"))
                {
                    map.ModelIndex = i;
                }
            }
            return map;
        }

        private static string NormalizeHeader(string header)
        {
            if (string.IsNullOrEmpty(header)) return string.Empty;
            var sb = new StringBuilder(header.Length);
            foreach (char c in header)
            {
                if (char.IsLetterOrDigit(c))
                {
                    sb.Append(char.ToLowerInvariant(c));
                }
            }
            return sb.ToString();
        }

        private static string NormalizeDeviceType(string raw)
        {
            string val = raw.Trim().ToLowerInvariant();
            if (val == "thin" || val.Contains("thin client") || val.Contains("thinclient"))
            {
                return "Thin Client";
            }
            if (val == "wrks" || val.Contains("workstation") || val.Contains("work station"))
            {
                return "Work Station";
            }
            if (val == "lapt" || val.Contains("laptop"))
            {
                return "LapTop";
            }
            if (val == "pc" || val == "pcom" || val.Contains("desktop"))
            {
                return "DeskTop PC";
            }
            if (val.Contains("server") || val == "serv" || val == "srv" || val == "vmhost")
            {
                return "Server";
            }
            if (val.Contains("scanner") || val == "scan")
            {
                return "Scanner";
            }
            if (val.Contains("printer") || val == "prin" || val == "print" || val == "mfp")
            {
                return "Printer";
            }
            return raw.Trim();
        }

        private static string NormalizeVdiStatus(string raw, string deviceType)
        {
            if (string.IsNullOrWhiteSpace(raw))
            {
                return "No VDI";
            }
            string val = raw.Trim().ToLowerInvariant();
            if (val == "vdi" || val == "yes" || val == "true" || val == "1" || val == "y" || val == "enabled")
            {
                return "VDI";
            }
            if (val == "no vdi" || val == "novdi" || val == "non-vdi" || val == "non vdi" || val == "no" || val == "false" || val == "0" || val == "n" || val == "none" || val == "na" || val == "n/a")
            {
                return "No VDI";
            }
            return val.Contains("no") || val.Contains("non") ? "No VDI" : "VDI";
        }

        private static string NormalizeOperationalStatus(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw))
            {
                return "Active";
            }
            string val = raw.Trim().ToLowerInvariant();
            if (val == "actv" || val == "active" || val == "online" || val == "up" || val == "running" || val == "working" || val == "healthy" || val == "ok")
            {
                return "Active";
            }
            if (val == "maint" || val == "maintenance" || val == "repair" || val == "warning" || val == "degraded" || val == "pending")
            {
                return "Maintenance";
            }
            return "Inactive";
        }

        private static string GetField(List<string> fields, int index)
        {
            if (index < 0 || index >= fields.Count) return string.Empty;
            return fields[index] ?? string.Empty;
        }

        private static List<string> SplitLines(string content)
        {
            var lines = new List<string>();
            using (var reader = new StringReader(content))
            {
                string line;
                while ((line = reader.ReadLine()) != null)
                {
                    lines.Add(line);
                }
            }
            return lines;
        }

        private static char DetectDelimiter(string headerLine)
        {
            int commas = headerLine.Count(c => c == ',');
            int tabs = headerLine.Count(c => c == '\t');
            int semis = headerLine.Count(c => c == ';');

            if (tabs > commas && tabs >= semis) return '\t';
            if (semis > commas && semis > tabs) return ';';
            return ',';
        }

        private static List<string> ParseDelimitedLine(string line, char delimiter)
        {
            var result = new List<string>();
            if (line == null) return result;

            var current = new StringBuilder();
            bool inQuotes = false;

            for (int i = 0; i < line.Length; i++)
            {
                char c = line[i];
                if (c == '"')
                {
                    if (inQuotes && i + 1 < line.Length && line[i + 1] == '"')
                    {
                        current.Append('"');
                        i++;
                    }
                    else
                    {
                        inQuotes = !inQuotes;
                    }
                }
                else if (c == delimiter && !inQuotes)
                {
                    result.Add(current.ToString().Trim());
                    current.Clear();
                }
                else
                {
                    current.Append(c);
                }
            }

            result.Add(current.ToString().Trim());
            return result;
        }

        private static void WriteJson(HttpContext context, int statusCode, object payload)
        {
            context.Response.StatusCode = statusCode;
            var serializer = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
            context.Response.Write(serializer.Serialize(payload));
        }

        private class ColumnMap
        {
            public int SbuIndex = -1;
            public int CostCenterIndex = -1;
            public int DeviceTypeIndex = -1;
            public int DeviceTypeAltIndex = -1;
            public int VdiIndex = -1;
            public int StatusIndex = -1;
            public int DeviceNameIndex = -1;
            public int AssetNoIndex = -1;
            public int IpIndex = -1;
            public int LocationIndex = -1;
            public int DeptIndex = -1;
            public int UserNameIndex = -1;
            public int StaffNoIndex = -1;
            public int OsIndex = -1;
            public int OsAltIndex = -1;
            public int MakeIndex = -1;
            public int ModelIndex = -1;
        }

        public class DashboardResponse
        {
            public bool success { get; set; }
            public bool hasData { get; set; }
            public string message { get; set; }
            public string fileName { get; set; }
            public string uploadedAt { get; set; }
            public int totalRows { get; set; }
            public int skippedRows { get; set; }
            public List<string> warnings { get; set; }
            public GlobalSummary summary { get; set; }
            public List<string> extraColumns { get; set; }
            public List<SbuSummary> sbus { get; set; }
        }

        public class CountSummary
        {
            public int totalDevices { get; set; }
            public int vdiCount { get; set; }
            public int noVdiCount { get; set; }
            public int activeCount { get; set; }
            public int inactiveCount { get; set; }
            public int maintenanceCount { get; set; }
            public Dictionary<string, DeviceTypeStats> byDeviceType { get; set; }
        }

        public class GlobalSummary : CountSummary
        {
            public int totalSbus { get; set; }
            public int totalCostCenters { get; set; }
        }

        public class SbuSummary : CountSummary
        {
            public string name { get; set; }
            public int costCenterCount { get; set; }
            public List<CostCenterSummary> costCenters { get; set; }
        }

        public class CostCenterSummary : CountSummary
        {
            public string sbu { get; set; }
            public string name { get; set; }
            public List<DeviceRecord> devices { get; set; }
        }

        public class DeviceTypeStats
        {
            public int total { get; set; }
            public int vdi { get; set; }
            public int noVdi { get; set; }
            public int active { get; set; }
            public int inactive { get; set; }
            public int maintenance { get; set; }
        }

        public class DeviceRecord
        {
            public string sbu { get; set; }
            public string costCenter { get; set; }
            public string deviceType { get; set; }
            public string subType { get; set; }
            public string vdiStatus { get; set; }
            public string status { get; set; }
            public string rawStatus { get; set; }
            public string deviceName { get; set; }
            public string ipAddress { get; set; }
            public string location { get; set; }
            public string dept { get; set; }
            public string userName { get; set; }
            public string staffNo { get; set; }
            public string os { get; set; }
            public string makeModel { get; set; }
            public Dictionary<string, string> extra { get; set; }
        }
    }
}
