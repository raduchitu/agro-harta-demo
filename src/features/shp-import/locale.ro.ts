export default {
  title: 'Import SHP',
  client: 'Client',
  roIdentifier: 'Identificator RO',
  noRoIdentifier:
    'Clientul ales nu are niciun identificator RO, deci nu se poate importa un fișier pentru el.',
  chooseFile: 'Alege fișierul',
  dropZone: 'Zona pentru fișier',
  dropHint: 'Trage aici un fișier ZIP cu un singur strat SHP sau alege-l de pe calculator.',
  chooseFirst: 'Alege întâi clientul și identificatorul RO.',
  samples: 'Fișiere de probă:',
  reading: 'Se citește fișierul {{name}}…',
  problems: {
    severalFiles: 'Alege un singur fișier ZIP.',
    zipUnreadable: 'Fișierul nu poate fi citit ca arhivă ZIP.',
    shpMissing: 'Arhiva nu conține un fișier .shp.',
    dbfMissing: 'Arhiva nu conține fișierul .dbf al stratului.',
    severalLayers: 'Arhiva conține mai multe straturi SHP. Păstrează unul singur.',
    noPolygons: 'Fișierul .shp nu conține poligoane.',
    shpUnreadable: 'Fișierul .shp nu poate fi citit.',
    dbfUnreadable: 'Fișierul .dbf nu poate fi citit.',
    prjUnreadable: 'Fișierul .prj nu poate fi citit.',
    rowCountMismatch:
      'Fișierele .shp și .dbf nu au același număr de rânduri. Unul dintre ele este incomplet.',
    outsideRomania:
      'Fișierul are parcele în afara României. Verifică sistemul de coordonate al fișierului.',
  },
  warnings: {
    assumedStereo70:
      'Arhiva nu conține un fișier .prj. S-a presupus sistemul Stereo 70. Verifică pe hartă poziția parcelelor.',
    unverifiedSystem:
      'Fișierul .prj indică un sistem de coordonate neverificat. Coordonatele au fost convertite. Verifică pe hartă poziția parcelelor.',
    skippedRows_one: '{{count}} rând fără contur a fost omis.',
    skippedRows_few: '{{count}} rânduri fără contur au fost omise.',
    skippedRows_other: '{{count}} de rânduri fără contur au fost omise.',
  },
  preview: 'Previzualizare',
  previewSummary_one: '{{name}}: {{count}} parcelă',
  previewSummary_few: '{{name}}: {{count}} parcele',
  previewSummary_other: '{{name}}: {{count}} de parcele',
  mapLabel: 'Harta parcelelor din fișier',
  demoMap: 'Hartă demo',
  demoMapHint: 'Fără cheie Google Maps: imagini Esri și OpenStreetMap.',
  tableLabel: 'Parcelele din fișier',
  number: 'Număr',
  yes: 'Da',
  no: 'Nu',
} as const;
