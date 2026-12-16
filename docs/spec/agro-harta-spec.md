# Agro harta — Interactive Application Prototype

## 1. Project Overview

Build a modern, interactive web application prototype called **Agro harta**.

Agro harta is a GIS-based agricultural land management platform designed for insurance brokers, agricultural companies, holdings, and individual farmers.

The platform allows users to:

- Manage agricultural clients and their organizational structures.
- Import and visualize agricultural parcels from SHP (Shapefile) files.
- View agricultural land boundaries on Google Maps.
- Manage parcel attributes, crops, treatments, and observations.
- Compare original imported parcel boundaries with user-modified boundaries.
- Visualize Romania's official agricultural physical blocks.
- Manage agricultural insurance information geographically.
- Identify insured and uninsured agricultural parcels.
- Provide secure, role-based access to farmers and their own land.

**Prototype objective:** Create a realistic, clickable, functional mock application that demonstrates the primary workflows using representative mock data. A production backend is not required.

---

## 2. User Roles and Permissions

### 2.1 Administrator

The administrator can:

- Create and manage client entities.
- Manage holdings, companies, and individual farmers.
- Upload SHP files on behalf of clients.
- View and modify all clients' agricultural parcels.
- Manage agricultural parcel information.
- Visualize official Romanian agricultural physical blocks.
- View insurance information for all managed clients.
- Assign permissions to users.

### 2.2 Company User

A company user can:

- Access their own company and associated parcels.
- Upload SHP files.
- View and modify their agricultural parcels.
- Manage parcel attributes, crops, treatments, and observations.
- View insurance coverage for their parcels.

### 2.3 Individual Farmer

An individual farmer can:

- Securely log into the application.
- Access only their own agricultural parcels.
- View and edit the boundaries of authorized parcels.
- Manage crops, treatments, and observations.
- View insurance coverage associated with their land.

**Security requirement:** Access must be restricted by user role and ownership. Farmers must not be able to access or modify parcels belonging to other clients.

For the prototype, simulate authentication and role-based permissions with selectable demo accounts.

---

## 3. Use Case 1 — Client and Agricultural Parcel Management

### 3.1 Client Organizational Hierarchy

Administrators must be able to create and manage client entities with the following supported structures:

**Holding (group of companies)**

- A holding represents a parent organization.
- A holding may contain multiple agricultural companies.
- Each company can own or manage multiple agricultural parcels.

**Agricultural Company**

- A company may belong to a holding or operate independently.
- A company can have multiple agricultural parcels.
- A company has at most one RO identifier, with any number of associated SHP files.

**Individual Farmer**

- A farmer can be registered as an independent natural person.
- The farmer can own or manage multiple agricultural parcels.
- A farmer has at most one RO identifier, with any number of associated SHP files.

**RO Identifier**

- The RO identifier is the unique code that APIA assigns in the Registrul unic de identificare (RUI). The interface calls it "Cod APIA (RO)".
- It is `RO` followed by at least nine digits.
- APIA allocates it once per CNP for a natural person, and once per CUI for any other form of organization. It is never derived from the CUI or the CNP.
- A client can exist without an RO identifier until one is entered.
- A sole trader or a family business (PFA, II, IF) has its own CUI, so it is registered as a company.

The interface should present the hierarchy using an expandable organization tree.

Example:

    Holding: Agro Group Romania
      ├── Company: Agro Farm SRL
      │     └── RO Identifier 001
      │           ├── Parcel A
      │           ├── Parcel B
      │           └── Parcel C
      └── Company: Green Fields SRL
            └── RO Identifier 002
                  ├── Parcel D
                  └── Parcel E

    Individual Farmer: Ion Popescu
      └── RO Identifier 003
            ├── Parcel F
            └── Parcel G

### 3.2 SHP File Import

The application must support manual import of SHP (ESRI Shapefile) geographic data originating from Romanian government or agricultural data sources.

Both administrators and authorized users can import files.

Required behavior:

1. Select the client or company.
2. Select or enter the corresponding RO identifier.
3. Upload the SHP file (including its required supporting files).
4. Parse the geographic parcel boundaries.
5. Extract the associated attributes.
6. Display an import preview.
7. Confirm the import.
8. Visualize the imported parcels on the map.
9. Make the imported information available in a table.

Support multiple SHP imports per company.

Each imported SHP dataset should be associated with the relevant RO identifier.

One RO identifier can have many SHP datasets, for example for several campaigns or locations.

The prototype should include:

- A drag-and-drop upload interface.
- An import progress indicator.
- Import validation messages.
- A preview of detected parcels.
- A successful-import state.
- Sample SHP data already loaded.

### 3.3 Geographic and Tabular Data

Every imported parcel must have:

- Its geographic boundaries.
- Its RO identifier.
- Its original imported attributes.
- Its associated client or company.
- Its corresponding record in a structured table.

The system must provide two synchronized views:

**Map View**

- Show agricultural parcels as polygons.
- Clicking a polygon selects the corresponding parcel.
- Display detailed parcel information.

**Table View**

- Display parcel records and associated attributes.
- Support sorting, searching, and filtering.
- Selecting a table row highlights the corresponding polygon on the map.

Support exporting the parcel information into an Excel file (.xlsx).

The prototype should provide a functional Excel export containing representative parcel data.

### 3.4 Parcel Boundary Editing

Authorized users must be able to modify imported parcel boundaries.

Required map interactions:

- Select a parcel.
- Activate edit mode.
- Drag boundary vertices.
- Add or remove vertices.
- Move the entire parcel polygon.
- Save or cancel changes.
- Reset to the original imported geometry.

**Original vs. Modified Geometry**

The application must retain both:

1. Original boundaries imported from the SHP file.
2. Modified boundaries created by the user.

Provide a comparison mode showing both geometries simultaneously, using different line styles or colors.

Users should be able to identify geographic differences between the original and modified boundaries.

Where feasible, show:

- Original surface area (hectares).
- Modified surface area (hectares).
- Difference in hectares.
- Added and removed geographic areas as distinct overlays.

The original SHP geometry must remain available as a reference.

### 3.5 Agricultural Parcel Attributes

Users must be able to enrich parcel information with additional agricultural data.

**Current Crop**

- Crop type (wheat, corn, sunflower, rapeseed, etc.).
- Crop season/year.
- Cultivated area.
- Optional crop notes.

Current crops should be visible both:

- On the map, using crop-specific colors or labels.
- In the parcel data table.

**Agricultural Treatments**

- Treatment name.
- Treatment category.
- Application date.
- Quantity or dosage.
- Optional notes.

Allow multiple treatment records per parcel.

**Observations / Notes**

- Free-text observations.
- Date recorded.
- Author.
- Optional labels or categories.

Provide a parcel details panel with tabs for:

- General Information
- Crops
- Treatments
- Observations
- Geometry Changes
- Insurance

---

## 4. Use Case 2 — Romanian Physical Agricultural Blocks

### 4.1 Physical Blocks Geographic Layer

The application must provide an additional GIS layer representing Romania's agricultural physical blocks.

This is a distinct layer from the imported client parcel boundaries.

The map must allow users to independently toggle:

- Google Maps base map.
- Official agricultural physical blocks.
- Client agricultural parcels.

For the prototype, load representative physical block geometries from mock GeoJSON data.

A production implementation should allow this layer to be populated from an official nationwide dataset.

### 4.2 Physical Block Selection

When the physical blocks layer is active, users must be able to click a physical block and display:

- Physical Block ID
- Locality
- County (Județ)

The selected physical block should be highlighted on the map.

Display its details in a side panel or information popup.

### 4.3 Combining Physical Blocks with Client Parcels

When clients' SHP files are imported, their parcels must be displayed on top of the physical blocks layer.

This allows users to visualize the relationship between:

- Official physical blocks.
- Client parcel geometry.
- Client or company ownership/management records.

The layers must have visually distinguishable styles.

The user must be able to toggle each layer independently.

---

## 5. Use Case 3 — Agricultural Insurance Visualization

### 5.1 Insurance Coverage per Parcel

Users must be able to see which agricultural parcels are insured and which are not.

Create an **Insurance Coverage** map layer.

Example visualization:

- Green polygons: insured parcels.
- Red polygons: uninsured parcels.
- Orange polygons: partially insured or with coverage requiring attention.

Include a legend explaining the color coding.

### 5.2 Insurance Information

Selecting a parcel should display its associated insurance information.

Suggested prototype fields:

- Insurance status.
- Insurance policy number.
- Insurance provider.
- Insurance product/type.
- Insured area (hectares).
- Insured crop.
- Insured amount.
- Coverage start date.
- Coverage end date.
- Policy expiration status.

These should be editable in the prototype, using mock data.

### 5.3 Insurance Filters and Analytics

Provide the following filters:

- Client or holding.
- Company.
- Individual farmer.
- County.
- Crop type.
- Insurance status.
- Insurance provider.

Provide a summary of insurance coverage:

- Total agricultural area.
- Total insured area.
- Total uninsured area.
- Percentage of agricultural land insured.
- Number of insured parcels.
- Number of uninsured parcels.

The figures should update when users change filters.

---

## 6. Mandatory Technical Requirements

### 6.1 Google Maps Integration

Use **Google Maps JavaScript API** as the primary map interface.

The application should support:

- Satellite view.
- Standard map view.
- Zoom and pan.
- Interactive polygon overlays.
- Geographic parcel selection.
- Geographic drawing and editing tools.
- Multiple independently configurable GIS layers.

Use Google Maps for the base map and GPS/geographic reference.

If a Google Maps API key is unavailable for the prototype, provide a clearly identified demo fallback that still allows the user to experience the primary GIS interactions.

### 6.2 Geographic File Handling

Support SHP file import.

For the functional prototype, prioritize:

- SHP uploaded as a ZIP containing its associated files.
- Conversion of SHP geometries to GeoJSON.
- Rendering GeoJSON polygons on the map.
- Extraction of associated attribute data.

Use standard GIS coordinate transformations where necessary to display the parcels correctly in Google Maps.

### 6.3 Access Control

Implement simulated authentication with role-based access.

Demo roles:

- Administrator.
- Agricultural company user.
- Individual farmer.

Include a user-switching mechanism to demonstrate differences in accessible clients, parcels, and actions.

### 6.4 Data Persistence

For the mock prototype, use:

- In-memory data or browser local storage.
- Representative Romanian agricultural data.
- Simulated import and save operations where necessary.

Real databases, production authentication, and backend infrastructure are out of scope.

The prototype should nevertheless feel functional: changes to parcels and attributes should be reflected throughout the interface.

---

## 7. Required Application Screens

### Screen 1 — Dashboard

Build a landing dashboard showing:

- Total holdings.
- Total agricultural companies.
- Total individual farmers.
- Total parcels.
- Total managed area (hectares).
- Insured vs. uninsured area.
- Recent SHP imports.

Include simple charts and quick navigation to the map and client management sections.

### Screen 2 — Client Management

Provide a hierarchical client management interface.

Include:

- Holding list.
- Companies within holdings.
- Independent companies.
- Individual farmers.
- Add/Edit client.
- Associated RO identifiers.
- Associated parcel counts.
- Assigned users.

Use a hierarchical expandable tree.

### Screen 3 — GIS Map Explorer (Main Screen)

This should be the central screen of the application.

**Layout**

Left sidebar:

- Client hierarchy.
- Client and RO identifier filters.
- Layer controls.

Central area:

- Large interactive Google Maps view.
- Parcel polygons.
- Physical blocks.
- Insurance overlays.
- Boundary editing tools.

Right sidebar:

- Selected parcel information.
- Parcel editing controls.
- Crops and treatments.
- Insurance details.

Bottom expandable panel:

- Tabular parcel data.
- Search, sorting, filtering.
- Excel export.

Allow the user to expand or collapse panels to maximize the map area.

### Screen 4 — SHP Import

Include:

- Client selection.
- RO identifier selection.
- SHP upload.
- Validation and preview.
- Imported attribute preview.
- Confirm Import action.
- Import history.

### Screen 5 — Parcel Details and Editing

Provide a comprehensive parcel details screen or side panel.

Include:

- Parcel ID.
- Client.
- RO identifier.
- Geographic area.
- Crop details.
- Treatments.
- Observations.
- Insurance information.
- Boundary comparison.
- Edit and save controls.

### Screen 6 — Insurance Overview

Include:

- Insurance coverage statistics.
- Insured/uninsured parcel filters.
- Coverage map.
- Insurance information table.
- Coverage distribution by company and crop.

---

## 8. Suggested Prototype Data

Include at least:

- 2 agricultural holdings.
- 4 agricultural companies.
- 3 individual farmers.
- 6 distinct RO identifiers.
- 30–50 agricultural parcels.
- 15–20 representative physical blocks.
- Multiple crop categories.
- Mixed insured/uninsured parcels.
- Several insurance providers.
- Sample agricultural treatments and observations.

Use representative geographic locations from Romania, such as:

- Ilfov
- Călărași
- Ialomița
- Teleorman
- Constanța

Generate realistic mock parcel polygons located within plausible agricultural areas.

All mock locations, insurance policies, client names, and agricultural identifiers should be clearly identified as demonstration data rather than official records.

---

## 9. Design and User Experience

Design the application as a professional B2B SaaS platform.

Style requirements:

- Modern, minimal interface.
- Clean typography.
- Light theme by default.
- Agricultural green accents.
- Responsive layout, optimized primarily for desktop.
- High information density without clutter.
- Smooth panel transitions.
- Interactive tables.
- Clear map legends.
- Distinct polygon styles for different GIS layers.
- Intuitive boundary editing controls.

The map should be the dominant interface element, since geographic visualization and parcel editing are the main product capabilities.

---

## 10. Critical Interactive Demo Scenarios

The prototype should support the following end-to-end demonstrations.

**Scenario A — Register and Import**

1. Log in as administrator.
2. Create a holding.
3. Add a company to the holding.
4. Add an RO identifier.
5. Import an SHP file.
6. Preview the imported records.
7. Confirm the import.
8. See the parcels appear on the map and in the table.

**Scenario B — Edit Parcel Boundaries**

1. Select an agricultural parcel.
2. Enter boundary editing mode.
3. Move one or more vertices.
4. Compare the edited polygon with the original geometry.
5. View area differences.
6. Save the changes.

**Scenario C — Agricultural Data Management**

1. Select a parcel.
2. Assign a current crop.
3. Add an agricultural treatment.
4. Add an observation.
5. Save.
6. See the updated information in the map details and data table.

**Scenario D — Physical Blocks**

1. Activate the Physical Blocks layer.
2. Click a block.
3. View the block ID, locality, and county.
4. Activate the Client Parcels layer.
5. See both datasets on the same map.

**Scenario E — Insurance Coverage**

1. Activate the Insurance Coverage layer.
2. See insured and uninsured parcels in different colors.
3. Select an uninsured parcel.
4. Add insurance information.
5. Save.
6. See the parcel's insurance status and dashboard metrics update.

**Scenario F — Farmer Access**

1. Switch to an individual farmer account.
2. Verify that only authorized parcels are visible.
3. Edit an owned parcel.
4. Save the changes.
5. Verify the farmer cannot access another client's parcels.

---

## 11. Deliverables

Build an actual interactive web prototype, not simply static mockup images.

Expected deliverables:

1. A working browser-based application.
2. Navigable dashboard and management screens.
3. Interactive geographic map.
4. Simulated SHP import workflow.
5. Realistic parcel polygons with selectable attributes.
6. Parcel boundary editing functionality.
7. Physical blocks map layer.
8. Insurance coverage visualization.
9. Role-based demo accounts.
10. Functional tables, filters, and Excel export.
11. Mock data and state persistence where feasible.

The code should be modular and structured to allow the prototype to evolve into a production application.

## 12. Implementation Priorities

Prioritize implementation in this order:

**P0 — Essential**

- Client hierarchy.
- Google Maps integration or functional map fallback.
- Parcel visualization.
- Physical blocks layer.
- Layer visibility controls.
- Interactive parcel selection.
- Role-based demo access.

**P1 — Core Workflows**

- SHP import and preview.
- Parcel boundary editing.
- Original vs. modified geometry comparison.
- Crop and treatment editing.
- Insurance layer.
- Synchronized map and table.

**P2 — Additional Capabilities**

- Excel export.
- Insurance analytics.
- Import history.
- Detailed observations.
- Advanced filtering.
- Visual refinements.

## 13. Definition of Done

The prototype is complete when a reviewer can interactively demonstrate all six critical scenarios without encountering dead-end buttons or nonfunctional navigation.

Use mock data where necessary, but prioritize genuine interactions and consistent state updates over decorative interface elements.

**Important:** Do not build only a landing page or a collection of static screens. Agro harta must behave like a real agricultural GIS management application, even if its data and backend are simulated.

## 14. Amendments

**2026-12-16, owner: one RO identifier per fiscal identity.** Changes sections 3.1 and 3.2.

- Replaced: "A company may have multiple RO identifiers and associated SHP files."
- Replaced: "For a company operating multiple agricultural registrations, allow multiple RO identifiers, each with its own SHP datasets."
- Added: the meaning, the format and the allocation of the RO identifier. The example tree now has one RO identifier per client.
- Reason: Ordinul MADR nr. 102/2024, Art. 3 alin. (1) and Art. 4 alin. (3), in force since 25 March 2024, https://legislatie.just.ro/Public/DetaliiDocument/280442. Art. 3 alin. (4) gives no separate code to branches and work points.
- Not settled by the order: succession, merger, transfer, deregistration and duplicate codes. Clients that already have several codes therefore keep them.
