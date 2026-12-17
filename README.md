# Agro harta (demo)

A clickable prototype of a GIS platform for agricultural land and insurance in Romania. It runs in
the browser only: there is no backend, and all data is generated and invented.

**Status: Phases 1 to 4 done, Phase 5 started.** The shell, the demo accounts, the data reset, the
client tree, the map, the parcel table and the dashboard work. The map has layer, base map
and panel controls, colours each parcel by its current crop and, on request, by its insurance
coverage, and shows physical block details and the details of the selected parcel. Users can record
crops, treatments and observations, and administrators the insurance policy. Users can also correct
or reset the boundary of a parcel on the map, and compare it with the imported one. The import
screen reads an SHP file, previews its parcels with their location and crop, and stores them after a
confirmation. Administrators add and edit holdings, companies and farmers, enter the APIA code of
each company and farmer, and set what each user may see and do. The insurance screen filters the
coverage, shows its figures and lists every parcel with its policy. The parcel table and the
insurance table export their rows to Excel.

## Quick start

Needs Node 22.22 or later and an internet connection for the base map.

```bash
npm install
npm run dev
```

Open http://localhost:5173/harta, open the account menu at the top right and change "Cont demo". The
menu shows the role and the clients it can access, and the visible parcels change with the account.

| Account | Sees |
| --- | --- |
| Administrator | All 40 parcels |
| Utilizator companie (Agro Farm SRL) | 10 parcels |
| Fermier (Ion Popescu) | 4 parcels, and no "Import SHP" screen |

An administrator can change this on the clients screen. A data reset brings it back.

The client tree to the left of the map lists the account's holdings, companies, farmers and APIA
codes with their parcel counts. Select a name to show only its parcels on the map and in the
table, and "Șterge filtrul" to show all of them again. An account switch, a data reset and a page
reload also clear the filter.

Below the tree, "Straturi" turns the physical blocks, the parcels and the insurance coverage on and
off, and "Hartă de bază" switches between satellite images, the street map and a plain background.
Each crop type has its own colour on the map, and so has a parcel without a crop. The legend lists
the visible blocks and the current crops of the parcels under the selected client, also those
outside the view. The narrow bars beside the map collapse and expand the three panels. Leaving the
map screen resets the base map and the panels; only a page reload resets the layers.

"Asigurări" is off at the start. It colours the parcels under the selected client by the insurance
status that the table shows: green for "Asigurată", red for "Neasigurată" and orange for "Necesită
atenție". The legend then always explains all three. The layer lies over the crop colours, which
show through and change its shades a little; turn "Parcele" off to see the coverage alone. A click
on a parcel selects it in this layer too, and turning the layer off keeps the selection.

Click a physical block to highlight it and see its id, locality and county in the "Detalii" panel,
which opens if it is collapsed. At the opening zoom a block is only a few pixels wide, so select a
client in the tree first. Where a visible parcel covers the block, the click goes to the parcel. A
click outside all polygons clears the selection, and so does turning the blocks off, an account
switch, a data reset or a page reload.

The table below the map lists the same parcels as the map. Click a column name to sort, and again to
reverse the order. The search finds text in the number, owner, APIA code and locality, and
ignores case and diacritics; county, crop, insurance provider and insurance status have their own
filters. The search and filters do not change the map. County, crop and provider are the same filters
as on the dashboard and the insurance screen; the search and the status narrow the table only.
Leaving the map screen keeps them; an account switch, a data reset and a page reload clear them. For a
client without parcels, the table says that there are none.

"Exportă în Excel" at the end of the filter bar downloads the rows that the table shows, in its sort
order, as `parcele-demo-<yyyy-mm-dd>.xlsx` with today's date. It is disabled while the table shows no
row. The insurance screen has the same button above its table, with the rows of that table in its
order; it is absent when no parcel matches. Both files have the same layout. Row 1 reads "Date
demonstrative — exportat la <dd.mm.yyyy>", row 2 holds the column names in Romanian, and each parcel
follows on its own row: the 8 columns of the parcel table, the 8 policy fields of the insurance
table, "Valabilitate" as the "Asigurare" tab names the term, then one column per imported attribute,
in the order the names first appear. Hectares and the insured amount are numbers rounded to two
decimals, so the sum of the cells can differ by 0,01 from the totals on screen. Policy dates are
date cells shown as `dd.mm.yyyy`, and so is an imported `YYYY-MM-DD` text that names a real day.
Imported numbers keep their value, true and false read "Da" and "Nu", and a missing value or a
parcel without a policy or a crop leaves its cells empty. Text that starts with `=`, `+`, `-` or `@`
stays text. An export changes nothing on screen.

Select a parcel on the map or in the table: both highlight it, and "Detalii" shows its data in six
tabs. A click on a row also turns the parcel layer on and shows the parcel in the middle of the map,
at the scale where the scale bar reads "500 m", so that its surroundings stay visible. A parcel too
large for that view gets a smaller scale, and one under 300 m long is enlarged to about half of the
map. A click on the map does not move the map; it scrolls the table to the row, and clears a search
or filter that hides it. Turning the parcels off clears the selected parcel, and so does a client in
the tree that does not have it.

With a parcel selected, "Modifică conturul" on the map opens the boundary editor. It turns the
parcel layer on and shows the parcel in the view of a row click. Drag a point to move it, click a
small point in the middle of a side to add one, and right-click a point to remove it; three points
always stay. Drag the inside of the parcel to move all of it: the map stays still. A drag beside the
parcel moves the map. The draft is orange-red, and the saved boundary stays visible under it.
"Salvează" needs a change and a valid shape: a boundary that crosses itself, has fewer than three
different points or has an area of 0,00 ha cannot be saved, and a message says why. Points less than
1 mm apart count as one. "Renunță" discards the draft without a question. While the editor is open,
the table, the client tree, the layers and the account menu are locked, and another screen opens
only after a question.

A save keeps the imported boundary and stores the edited one beside it. The map, the table, "General"
and the dashboard then use the edited boundary. If the parcel is now smaller than its current crop or
its unexpired policy, a warning on the map names them until the areas fit again. A parcel with several
parts or a hole cannot be edited, and the map says so. A user without the permission to edit
boundaries sees no editor and no reset.

"Resetează conturul", under "Modifică conturul" and in the open editor, brings the imported boundary
back after a question. It is disabled while the parcel has no saved change. During an edit, the
question says that the draft is lost too, and a confirmed reset ends the edit.

"Compară cu conturul importat", below these buttons, compares the edited boundary of the selected
parcel with the imported one. The map then shows the imported boundary as a white line with a dark
edge, the added land in green and the removed land in dark blue, and the legend explains them. The
switch is off when the map screen opens, keeps its position for the next parcel, and is disabled
while the parcel has no edited boundary. A user without the permission to edit boundaries can use it
too. During an edit the comparison is always on, without the switch, and follows the draft after
each change. While the shape of the draft cannot be saved, only the imported boundary shows.

The tabs are "General", "Culturi", "Tratamente", "Observații", "Modificări contur" and "Asigurare".
"General" shows the owner, area, crop and insurance status, then every attribute of the imported file
under its original name. Numbers have a decimal comma, yes or no values read "Da" or "Nu", and an
empty value is a dash. Another parcel opens "General" again. The screen "Detalii parcelă" shows the
same tabs for the selected parcel.

"Culturi" lists every recorded crop of the parcel, newest season first. A season is the harvest
year, from 2000 to next year, and can have a main crop and a second crop. "Adaugă" records a crop;
for a season and kind that already have one, it replaces that crop without a question. "Modifică"
changes the type, area and notes of a crop, but not its season or kind. The area must be above zero
and not larger than the parcel, both at two decimals. The second crop of the latest season, or its
main crop, is the current crop: "General", the table and the map show it. A crop cannot be deleted.
Input that is not saved is lost only after a question. A user without the permission to edit records
sees the crops without the buttons.

"Tratamente" lists the treatments of the parcel, newest date first; of two treatments with the same
date, the one added last comes first. "Adaugă" and "Modifică" open one form. The name, category, date
and dosage are required. The date can be in the future, but not before 1 January 2000. "Șterge"
removes a treatment after a question. Unsaved input and the permission work as for the crops.

"Observații" lists the notes about the parcel with their date, author and labels, newest first; of
two notes of the same day, the one added last comes first. "Adaugă" opens a form with a required text
and nine fixed labels, of which any number can be selected. The application adds the date of today
and the current user. An observation cannot be changed or deleted. Unsaved input and the permission
work as for the crops.

"Modificări contur" shows the imported area, the edited area and the difference in hectares, with a
plus sign for a larger parcel and a minus sign for a smaller one. During an edit the figures follow
the draft; for a shape that cannot be saved, the last two are a dash. For a parcel without an edited
boundary, the tab shows the imported area and says so.

"Asigurare" shows the insurance status of the parcel and its policy, or says that there is none.
Beside the status, "Valabilitate" tells whether the policy is active, ends within 30 days, has
expired or has not started. A parcel has at most one policy, so a renewal replaces the old dates.
Every field is required. The area and the amount must be above zero at two decimals, and the area not
larger than the parcel. The policy cannot start before 1 January 2000 or end before its start, and the
insured crop cannot be uncultivated land. "Șterge" removes the policy after a question. The status is
calculated, so it changes with the policy in the tab, "General", the table, the map and the dashboard.
By default only an administrator can change policies; other users see them without the buttons.
Unsaved input works as for the crops.

The dashboard, "Panou general", shows the insured and uninsured hectares of the account's parcels. A
policy counts from its start date to its end date, both included, and for at most the area of its
parcel. A parcel with "Necesită atenție" can therefore count in full, in part or not at all. With a
client selected in the tree, both figures cover only that client; the dashboard names it, and has its
own "Șterge filtrul" button.

Below the two figures, the dashboard counts the holdings, companies, farmers and parcels, with their
hectares; a farmer sees no holding or company count. Two bar charts give the hectares per current
crop and per coverage status, in the colours of the map and with each value as text. Users who may
import see the five newest imports, each opening the import screen. Links open the map and the
clients screen. With a client selected, all of this covers that client and the clients under it.

The parcels, hectares, area figures and charts also follow the county, crop and provider filters,
and the insured-or-uninsured filter of the insurance screen. The client counts and the imports follow
the client alone. While one of these filters is set, the dashboard lists it, and "Șterge filtrele"
clears them together with the selected client.

The insurance screen, "Asigurări", has seven filters: holding, company, farmer, county, crop,
insured or uninsured, and insurance provider. The three client lists show and change the client
selected in the tree: a selected company shows its holding, a selected APIA code its owner, and a
holding narrows the company list to its companies. "Toate companiile" then goes back to the holding.
A list without a client in the account is hidden, so a farmer sees only the farmer list. A parcel is
insured when a policy insures part of it today; a policy that has not started or has expired does not
count. The provider filter matches the policy of the parcel, also an expired one. Six figures follow
the filters: the total, insured and uninsured hectares, the insured share with one decimal, and the
insured and uninsured parcels. The table below lists each parcel in the order of the numbers, with its
owner, county, crop, hectares and the status of the map, then every field of its policy; the policy
cells are empty for a parcel without one. A click on a row opens the "Asigurare" tab of the parcel on
"Detalii parcelă". If no parcel matches, the screen says so and offers "Șterge filtrele", and shows no
map and no chart.

Between the figures and the table, a map shows the parcels of the table in their
coverage colours on the satellite map, with a legend of the three statuses beside it. It has no base
map choice, and it fits the parcels again after each filter change. A click on a parcel opens its
"Asigurare" tab, as a click on a row does; a click outside a parcel does nothing. Two charts below the
map show the insured hectares in green and the uninsured hectares in red, as bars with both values as
text: one bar per company and farmer that owns a parcel of the table (none per holding), and one per
current crop, with "Fără cultură" last for parcels without a crop. The bars run from the largest
total down, and equal totals by name. A click on a client bar, or Enter on it, selects that client as
the tree does; a crop bar sets the crop filter. "Fără cultură" sets nothing, because the crop filter
has no such value. The map, the charts, the figures and the table always hold the same parcels.

The clients screen, "Clienți", shows the account's holdings, companies, farmers and APIA codes as
a tree with parcel counts. Each company has its CUI and county, and each farmer the CNP and county.
"Utilizatori asociați" names the users who have this company or farmer in their access. It leaves out
users with access to all clients. The client filter of the map does not narrow this screen. An
account without clients gets a message instead of the tree.

An administrator adds a client with "Adaugă holding", "Adaugă companie" or "Adaugă fermier", and
changes one with "Modifică" in its row. Other users see their own clients without these buttons. The
rules of the form:

- Every field is required, except the holding of a company: "Fără holding" makes it independent.
- Two holdings cannot have the same name, and neither can two companies. Two farmers can.
- The CUI of a company and the CNP of a farmer are unique. Their format is not checked.
- Capital letters and outer spaces make no difference in these comparisons, and neither does "RO" in
  front of a CUI.

Do not enter the CNP of a real person: the browser stores it as plain text. A changed client keeps its
place in the tree, and a company that gets another holding moves there with its parcels. If it thereby
leaves the holding that filters the map, its selected parcel is no longer selected. The county of a
client does not change the county of its parcels. Clients cannot be deleted.

A company or a farmer has at most one APIA code, "Cod APIA (RO)": the unique code that APIA assigns
per CUI or CNP. The documents and the source code call it the RO identifier. "Adaugă cod APIA (RO)",
in the row of a client without a code, adds it; the import screen can add it too. The rules:

- The code is `RO` and at least nine digits. Small letters and outer spaces are corrected.
- Each code can exist only once. It is never derived from the CUI or the CNP, or compared with them.
- "Corectează", in the row of the code, replaces a wrong code. It is there only while the code has no
  import and no parcel.
- A code cannot be deleted or moved to another client.

In the demo data, every client has one code, and RO900000001 has two imports. A browser with older
data keeps it until a data reset: "Agro Farm SRL (demo)" then has two codes and keeps both, with all
their imports and parcels.

Beside the tree, "Utilizatori" lists every user, with "Modifică accesul" for the clients and the
permissions of each. Only a user who may manage the access of users sees this list. The rules:

- "Toți clienții" gives access to every client, also to those added later. Without it, the user sees
  only the ticked companies and farmers, or nothing if none is ticked.
- A user who manages clients or the access of users needs access to all clients.
- At least one user must be able to manage the access of users.

The new access of another user applies at the next switch to that account, and a change of the own
access at once. If it hides the client that filters the map or the selected parcel, these are cleared.
Users cannot be added or deleted, and their role cannot be changed.

"Import SHP" previews a zipped shapefile and imports its parcels. Choose the client, then
drop a ZIP file on the dashed area or use "Alege fișierul". The APIA code of the client is chosen at
once and shown beside it; only a client with two codes from older data has a list. The screen offers
only the clients of the account, farmers with their CNP. It takes no file while another one is read,
without a client, or for a client with two codes and none chosen. For a client without a code, only
an administrator can open a file. The preview shows the parcels on a satellite map and in a
table with every column of the file. Dates read `15.03.2026`, and an empty value is a dash, also for
a date before 1 January 1900. "Număr" is the column `parcel_nr`, in small or capital letters, or the
number of the row when the file has no such value. Nothing is stored before the confirmation. An
account switch, a data reset or another screen discards the preview.

For a client without a code, an administrator can add it here: type it in "Cod APIA (RO)" and press
"Adaugă cod APIA (RO)". The rules are those of the clients screen. The code is stored at once, also
without an import, and is then chosen. Other users do not see this field.

The code can also come from the file. If the column `farm_id` has exactly one valid code, it fills the
field, and the screen asks the administrator to check it and add it with the same button. Until then,
nothing is stored and the import stays disabled. Blank and invalid values do not count, and a file
never replaces a typed text. If the code belongs to another client, the field stays empty and the
screen names that client. With several valid codes, the field stays empty without a message.

The next three columns show what the parcel gets from the import:

- **"Județ" and "Localitate"** come from the columns `judet`, a county code such as `BR`, and
  `commune`. A missing or unknown value comes from the physical block that contains the whole parcel.
- **"Cultură"** shows the crop, the season and the declared area, from `crop_code`, `year` and
  `area_dec`. A parcel with an unknown code, or without one, has a dash. The codes are in AD-13 of the
  architecture document.

These column names count in small or capital letters. If neither the file nor a block gives a county
or a locality, the preview asks for it once and fills every parcel that misses it. These values have
a field in the table, so each parcel can get its own. A new common answer keeps the parcels that
have their own value. Values from the file or a block cannot be changed. Another file discards the
answers.

A warning does not stop the import. The preview warns about:

- an APIA code in the column `farm_id` that differs from the chosen one;
- parcel numbers that the chosen APIA code already has;
- a known crop code without a usable season, from 2000 to next year, or without an area above zero:
  the parcel gets no crop;
- a declared area larger than the parcel, both at two decimals: the crop is kept.

"Importă parcelele", below the table, stores the import with the file name, the time, the user and
the warnings, and all its parcels, each with the boundary of the file and its crop. The button is
disabled while no APIA code is chosen or a parcel misses its county or locality. Directly above it,
the screen shows the client, the code and the number of parcels. Another client can be chosen with
an open preview: the preview and the answers stay, and the import then needs a tick that confirms
the new client and code. A further change removes the tick. No tick is needed for the client for
which the file was chosen.

After the import, the preview is replaced by the number of imported parcels, which stays until the
next file. "Arată parcelele pe hartă" opens the map with the APIA code of the import as the client
filter and turns "Parcele" on; parcels of earlier imports for this code show too. The same file can
be imported twice, and its parcels are then stored twice. If the storage of the browser is full, a
message says so, nothing is stored, and the preview stays with its answers.

"Istoricul importurilor", always visible at the bottom of the screen, lists every import for the
clients of the account, newest first: the file, the client, the APIA code, the user, the date with
the time, the number of parcels and the full text of each warning. A dash means no warnings. A
farmer has no CNP there, and a renamed client has its new name in older rows too. An import cannot
be opened, repeated or deleted.

The file needs one layer with polygons, in a `.shp` and a `.dbf` file. The `.prj` file decides the
position:

| `.prj` | Result |
| --- | --- |
| Stereo 70 or WGS84 | The parcels, without a warning |
| Missing | Stereo 70 is assumed, with a warning |
| Another system that can be read | The parcels are converted, with a warning |
| Not readable | No preview |

The `.cpg` file decides how text is read. Without one, or with an unknown name in it, valid UTF-8 is
read as UTF-8 and any other text as Windows-1250. Rows that are marked as deleted in the `.dbf` are
shown like any other row.

Rows without a boundary are left out, with a warning. A file that is damaged or incomplete, or that
has a parcel outside Romania, gives a message that names the problem, and no preview.

The screen links four invented sample files: `demo-ialomita-stereo70.zip` and
`demo-constanta-stereo70.zip`, `demo-teleorman-fara-prj.zip` without a `.prj`, and
`demo-braila-apia.zip` with the columns of an official export and two more.

The page http://localhost:5173/componente shows every shared component: buttons, fields, tabs, dialogs
and messages. It is for developers, so the navigation has no link to it.

Data is kept in the browser's `localStorage`. To start again, choose "Resetează datele demo" in the
account menu and confirm. The reset restores the data of every account and keeps you signed in.
If the app does not open, delete the `localStorage` key `agro-harta-demo` in the browser's developer
tools and reload the page.

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Lint, typecheck, unit tests with coverage, build |
| `npm run test:e2e` | Browser tests. Run `npx playwright install chromium` once before |
| `npm run data:shp` | Rewrites the sample SHP files in `public/samples/` |
| `npm run data:dump` | Writes the mock data to `demo-data/`, for example to open in QGIS |
| `npm run format` | Formats the code |

## Where things are

| Path | Holds |
| --- | --- |
| `docs/spec/agro-harta-spec.md` | Product spec, the source of truth |
| `_bmad-output/initiative-agro-harta/arch-spine-agro-harta/` | Architecture, decisions and file ownership per epic |
| `_bmad-output/initiative-agro-harta/tickets/` | Epics and stories |
| `tests/e2e/features/` | Demo scenarios A to F, the Definition of Done |
| `src/app/` | Shell, routes, composition of screens |
| `src/components/ui/`, `src/lib/` | Shared components; formats, errors, paths and common texts |
| `src/domain/` | Types and pure rules |
| `src/data/` | Mock data generator |
| `src/store/`, `src/auth/` | State, guarded actions, access rules |
| `src/map/` | Map adapter interface, Google map, demo map, layers |
| `src/gis/` | Stereo 70 projection, area, difference of two boundaries, SHP import |
| `src/features/` | One folder per capability |
| `scripts/` | Data and sample file generators |
| `private-data/` | A real parcel file from the owner. Never use its RO code, names or shapes in code, tests or documents |

`TODO(2.3)` in the code means epic 2, story 3.

## Configuration

The maps run on Google Maps when the build has a key, and on the labelled "Hartă demo" map
otherwise (MapLibre with Esri and OpenStreetMap images).

| File | Default | Meaning |
| --- | --- | --- |
| `google_apy_key_demo` | the committed Maps Demo Key | Google Maps JavaScript API key. Empty or missing: the demo map |

The build reads the key from this file, trimmed, so every clone and the Vercel demo get Google
Maps. The committed key is a Google Maps Demo Key on purpose: it has no billing and no address
restriction, and it allows 100 requests a day to each API. Google then pauses it until the next
day. The development server opens each map twice, so it spends two requests per map. Vite puts
the key in the public bundle.

When the Google script does not load, or Google rejects the key, every map turns into the
labelled demo map, with its layers, until the page reloads. The browser console then has one
warning. A wrong key does this (checked); Google reports a restricted key the same way. A spent
daily quota is expected to do the same, but that is not checked. The browser tests build in mode `e2e`, which has no key, so
they always run on the demo map.

## Tests

- Unit tests (Vitest) in `tests/unit/` cover the data generator, access rules, coverage status, the
  projection, the map selection, the view of a parcel, the map legend, the crop colours, the
  coverage layer, the saving of a crop, the saving and deletion of a treatment, the adding of an
  observation, the saving and deletion of a policy, the saving of a holding, a company and a farmer,
  the adding and correction of an APIA code, older data with two codes, the change of the access of
  a user, the import of parcels with a full storage, the saving and reset of a boundary, the shape
  check of a boundary, the difference of two boundaries and its layers, the records larger than
  their parcel, the checks of the seven forms, the parcel summary, the insured area, the dashboard
  figures, totals, charts and recent imports, the filter and order of the parcel table, the shared filters of the three screens, the figures, rows and client lists of the insurance screen, the
  client and crop bars of its charts, the cells of the Excel export, the question before unsaved form input is lost,
  the sample SHP files, the SHP import with damaged files and other projections, the texts of its
  preview, the location, crop and warnings of the previewed parcels, the county codes, the policy
  term, the area check, the date and decimal formats, the edit session rules of the demo map, the
  choice between Google Maps and the demo map, and the layers, clicks, fit, base maps and edit
  session rules of the Google map on a fake `google.maps`.
- Browser tests (Playwright) in `tests/e2e/` run on the demo map, built without the Google key.
  They cover the skeleton, the demo accounts, the client tree,
  the map controls, the coverage layer, the physical blocks, the parcel table, the parcel details,
  the crops with the question before unsaved input is lost, the treatments, the observations, the
  policy, the boundary editor with the move of a parcel, the reset, its lock and its questions, the
  comparison with the imported boundary, the clients screen with its form, the APIA codes and the
  access of users, the import preview with its question about missing locations, the confirmed
  import with its link to the map, a full storage, a new APIA code, typed or from the file, the
  destination and its confirmation, the import history, the dashboard figures, totals, charts,
  recent imports and links, the insurance screen with its filters, figures and table, its coverage
  map and distribution charts (`coverage-distribution.spec.ts`), the Excel export of both tables for
  every role (`excel-export.spec.ts`), the filters
  shared by the parcel table, the dashboard and the insurance screen, and the shared components. Scenarios A to F also run. A scenario tagged `@pending` is reported as skipped until a
  story implements it; none has the tag now.

## Running a demo

```bash
npm run build
npm run preview
```

This serves the production build on http://localhost:4173. The result in `dist/` is static. Before
hosting it publicly, configure the host to send unknown paths to `index.html`, and check the terms
of the Esri and OpenStreetMap tiles.
