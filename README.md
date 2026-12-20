# BEL Bangalore Complex — SBU & Cost Center IT Asset Dashboard

An HTML/CSS/JavaScript dashboard backed by an ASP.NET HTTP Handler (`Handlers/AssetDashboardHandler.ashx`) for monitoring **VDI / No VDI**, **PC**, **Server**, **Scanner**, and **Printer** statuses across **SBUs** and **Cost Centers**.

## Navigation Flow

1. **Page 1 — SBU Cards (`index.html`)**: Full-page 4×4 card grid of all **16 BEL Bangalore Complex SBUs** (updates dynamically when you upload your own CSV/TSV file).
2. **Page 2 — Cost Center Cards (`sbu.html?sbu=...`)**: Clicking an SBU card opens its Cost Centers in card form.
3. **Page 3 — Cost Center Details (`cost-center.html?sbu=...&cc=...`)**: Clicking a Cost Center card opens its VDI/No VDI, PC, Server, Scanner, and Printer breakdown plus a filterable device inventory table.

## Project Structure

- `index.html` — Full-page SBU cards dashboard & top-bar CSV upload
- `sbu.html` — Full-page Cost Center cards view for a selected SBU
- `cost-center.html` — Cost Center device details & filterable inventory page
- `css/styles.css` — Responsive styling, 4×4 card grid, breadcrumbs, and status badges
- `js/common.js` — Shared dataset caching (`sessionStorage` + backend `action=current`), client-side CSV fallback parser, and card helpers
- `js/app.js`, `js/sbu.js`, `js/cost-center.js` — Page controllers
- `Handlers/AssetDashboardHandler.ashx` — ASP.NET `IHttpHandler` supporting:
  - `POST ?action=upload` — Parses uploaded `.csv`, `.tsv`, or `.txt` files, aggregates by SBU and Cost Center, persists the latest dataset in `App_Data/latest_upload.json` and `Application` state, and returns JSON
  - `GET ?action=sample` — Loads and aggregates `SampleData/sample_assets.csv`
  - `GET ?action=current` — Returns the last uploaded dataset
  - `GET ?action=template` — Downloads `SampleData/sample_assets.csv` as a CSV template
- `SampleData/sample_assets.csv` — Sample dataset with all 16 BEL Bangalore Complex SBUs
- `Web.config` — ASP.NET 4.5 configuration with 50 MB upload limit and `index.html` default document

---

## Step-by-Step Guide: How to Run This Website Using IIS on Windows

### Step 1: Enable IIS and ASP.NET 4.x in Windows Features
1. Press **Win + R**, type `optionalfeatures`, and press **Enter**.
2. In **Turn Windows features on or off**, expand **Internet Information Services**.
3. Expand **World Wide Web Services** → **Application Development Features**, and check:
   - **ASP.NET 4.8** (or **ASP.NET 4.x**) — this automatically selects `.NET Extensibility 4.x`, `ISAPI Extensions`, and `ISAPI Filters`.
4. Expand **Common HTTP Features** and verify **Default Document** and **Static Content** are checked.
5. Click **OK** and wait for Windows to install the features (restart if prompted).

### Step 2: Create the Website in IIS Manager
1. Press **Win + R**, type `inetmgr`, and press **Enter** to open **IIS Manager**.
2. In the left **Connections** pane, expand your computer name, right-click **Sites**, and click **Add Website...**.
3. Fill in the details:
   - **Site name:** `PCM-Dashboard`
   - **Application pool:** Click **Select...** and choose **DefaultAppPool** (verify below that it uses **.NET CLR Version v4.0**).
   - **Physical path:** `C:\Users\munju\OneDrive\Desktop\PCM` (or the folder where you cloned/copied this repo — recommended: `C:\inetpub\wwwroot\PCM` if OneDrive permissions block IIS).
   - **Binding:** Type `http`, IP address `All Unassigned`, Port `8080` (use `8080` so it does not conflict with Default Web Site on port `80`).
4. Click **OK**.

### Step 3: Verify the Application Pool (.NET v4.0)
1. In IIS Manager, click **Application Pools** in the left pane.
2. Select **DefaultAppPool** (or the pool assigned to `PCM-Dashboard`) and click **Basic Settings...** on the right.
3. Ensure:
   - **.NET CLR version:** `v4.0.30319` (`.NET CLR Version v4.0`)
   - **Managed pipeline mode:** `Integrated`
4. Click **OK**.

### Step 4: Grant Folder Permissions to IIS (`IIS_IUSRS`)
Because the project may be inside your `OneDrive\Desktop` folder and writes uploaded cache data to `App_Data/`:
1. Right-click the project folder (`PCM`) → **Properties** → **Security** tab → **Edit...** → **Add...**.
2. Type `IIS_IUSRS`, click **Check Names**, then **OK**.
3. Give `IIS_IUSRS` **Read & execute**, **List folder contents**, and **Read** permissions (and **Modify** if you want `App_Data/latest_upload.json` persistence on the server).
4. Click **Apply** and **OK**.

### Step 5: Start and Browse the Website
1. In IIS Manager, click **PCM-Dashboard** under **Sites**.
2. In the right **Actions** pane, click **Restart** (if needed) and then click **Browse *:8080 (http)** — or open your browser to:
   - `http://localhost:8080/`
3. Test the ASP.NET HTTP Handler directly by visiting:
   - `http://localhost:8080/Handlers/AssetDashboardHandler.ashx?action=sample` (should return JSON).
4. On `http://localhost:8080/`, click **Upload CSV** to upload your own inventory file, or click any of the **16 SBU cards** to drill down into **Cost Centers** and **Device Details**.

### Troubleshooting Common IIS Issues
- **HTTP Error 500.19 / Config Error:** Ensure **ASP.NET 4.8** is enabled in `optionalfeatures` and `IIS_IUSRS` has read access to `Web.config`.
- **Handler returns 404.3 or raw C# code:** `.ashx` handler mapping is missing — enable **ASP.NET 4.8** under *Application Development Features* in Step 1.
- **OneDrive path permission issues:** If IIS cannot read from `OneDrive\Desktop\PCM`, copy the folder to `C:\inetpub\wwwroot\PCM` and point the IIS site's **Physical path** there.

---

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
