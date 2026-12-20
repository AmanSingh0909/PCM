# SBU & Cost Center IT Asset Status Dashboard

An HTML/CSS/JavaScript dashboard backed by an ASP.NET HTTP Handler (`AssetDashboardHandler.ashx`) for monitoring **VDI / No VDI**, **PC**, **Server**, **Scanner**, and **Printer** statuses across **SBUs** and **Cost Centers** after uploading an inventory file.

## Navigation Flow

1. **SBU Dashboard (`index.html`)** — Full-page card grid displaying all **SBUs** (preloaded with all **16 SBUs at BEL Bangalore Complex**; updates dynamically when you upload your own CSV/TSV file).
2. **Cost Centers Page (`sbu.html?sbu=...`)** — Clicking an SBU card opens a new page showing SBU-level metrics and all **Cost Centers in card form**.
3. **Cost Center Details Page (`cost-center.html?sbu=...&cc=...`)** — Clicking a Cost Center card opens a new page showing Cost Center metrics, PC / Server / Scanner / Printer & VDI / No VDI breakdowns, and a filterable device table.

## Project Structure

- `index.html` — SBU cards dashboard & CSV upload page
- `sbu.html` — SBU overview & Cost Center cards page
- `cost-center.html` — Cost Center device details & filterable inventory page
- `css/styles.css` — Responsive styling, 3-column card grid, breadcrumbs, and status badges
- `js/common.js` — Shared dataset caching (`sessionStorage` + backend `action=current`) and card rendering helpers
- `js/app.js` — File upload (`FormData`), sample data loading, and SBU card rendering
- `js/sbu.js` — SBU KPIs and Cost Center card rendering
- `js/cost-center.js` — Cost Center KPIs and filterable device table
- `Handlers/AssetDashboardHandler.ashx` — ASP.NET `IHttpHandler` supporting:
  - `POST ?action=upload` — Parses uploaded `.csv`, `.tsv`, or `.txt` files, aggregates by SBU and Cost Center, persists the latest dataset in `App_Data/latest_upload.json` and `Application` state, and returns JSON
  - `GET ?action=sample` — Loads and aggregates `SampleData/sample_assets.csv`
  - `GET ?action=current` — Returns the last uploaded dataset
  - `GET ?action=template` — Downloads `SampleData/sample_assets.csv` as a CSV template
- `SampleData/sample_assets.csv` — Sample 9-SBU, multi-Cost Center inventory dataset
- `Web.config` — ASP.NET 4.5 configuration with 50 MB upload limit and `index.html` default document

## Running Locally (IIS / IIS Express / Visual Studio)

1. Open the folder in **Visual Studio** as a **Web Site** (or host it in **IIS** / **IIS Express** pointing to `c:\Users\munju\OneDrive\Desktop\PCM` with an ASP.NET v4.0+ Application Pool).
2. Browse to `index.html` (or the site root).
3. Click **Load Sample Data** to preview all 9 SBUs immediately, or upload your own `.csv` file.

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
