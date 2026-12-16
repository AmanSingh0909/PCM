# SBU & Cost Center IT Asset Status Dashboard

An HTML/CSS/JavaScript dashboard backed by an ASP.NET HTTP Handler (`AssetDashboardHandler.ashx`) for monitoring **VDI / No VDI**, **PC**, **Server**, **Scanner**, and **Printer** statuses at both the **SBU** and **Cost Center** levels after uploading an inventory file.

## Project Structure

- `index.html` — Dashboard UI (file upload, global KPIs, device-type overview, SBU level cards & table, Cost Center level table & filters, device drilldown)
- `css/styles.css` — Responsive styling and status badges
- `js/app.js` — File upload (`FormData`), SBU/Cost Center filtering, and drilldown rendering
- `Handlers/AssetDashboardHandler.ashx` — ASP.NET `IHttpHandler` supporting:
  - `POST ?action=upload` — Parses uploaded `.csv`, `.tsv`, or `.txt` files, aggregates by SBU and Cost Center, persists the latest dataset in `App_Data/latest_upload.json` and `Application` state, and returns JSON
  - `GET ?action=sample` — Loads and aggregates `SampleData/sample_assets.csv`
  - `GET ?action=current` — Returns the last uploaded dataset
  - `GET ?action=template` — Downloads `SampleData/sample_assets.csv` as a CSV template
- `SampleData/sample_assets.csv` — Sample multi-SBU, multi-Cost Center inventory dataset
- `Web.config` — ASP.NET 4.5 configuration with 50 MB upload limit and `index.html` default document

## Running Locally (IIS / IIS Express / Visual Studio)

1. Open the folder in **Visual Studio** as a **Web Site** (or host it in **IIS** / **IIS Express** pointing to `c:\Users\munju\OneDrive\Desktop\PCM` with an ASP.NET v4.0+ Application Pool).
2. Browse to `index.html` (or the site root).
3. Click **Load Sample Data** to preview immediately, or upload your own `.csv` file.

## Supported CSV Columns

Column matching is case-insensitive and ignores spaces/underscores/hyphens:

- **SBU** (`SBU`, `SBU Name`, `Business Unit`) — *required*
- **Cost Center** (`Cost Center`, `CostCenter`, `CC`) — *required*
- **Device Type** (`Device Type`, `Asset Type`, `Type`) — *required* (`PC`, `Server`, `Scanner`, `Printer`)
- **VDI Status** (`VDI Status`, `VDI`, `VDI/No VDI`, `IsVDI`) — `VDI` or `No VDI`
- **Status** (`Status`, `Device Status`, `Operational Status`) — `Active`/`Online`, `Maintenance`, `Inactive`/`Offline`
- **Device Name** (`Device Name`, `Hostname`, `Asset ID`) — *optional*
- **IP Address** (`IP Address`, `IP`) — *optional*
- **Location** (`Location`, `Site`) — *optional*
