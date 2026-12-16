export default {
  title: 'Import SHP',
  client: 'Client',
  farmer: '{{name}}, CNP {{cnp}}',
  roIdentifier: 'Cod APIA (RO)',
  noRoIdentifier:
    'Clientul ales nu are un cod APIA (RO), deci nu se poate importa un fișier pentru el.',
  // Both texts start with the same words.
  noRoIdentifierManage:
    'Clientul ales nu are un cod APIA (RO). Adaugă-l mai jos, ca să poți importa un fișier pentru el.',
  newRoIdentifier: {
    add: 'Adaugă cod APIA (RO)',
    explanation:
      'Codul unic de identificare atribuit de APIA, format din RO urmat de cel puțin 9 cifre.',
    // The keys are the reasons of the store.
    errors: {
      invalidRoCode: 'Scrie RO urmat de cel puțin 9 cifre, de exemplu RO900000099.',
      duplicate: 'Codul APIA (RO) este deja înregistrat.',
    },
    fromFile: 'Codul APIA (RO) a fost completat din fișier. Verifică-l, apoi adaugă-l.',
    foreignCode:
      'Codul APIA (RO) din fișier ({{code}}) aparține clientului {{name}}, deci nu a fost completat.',
  },
  chooseFile: 'Alege fișierul',
  dropZone: 'Zona pentru fișier',
  dropHint: 'Trage aici un fișier ZIP cu un singur strat SHP sau alege-l de pe calculator.',
  chooseFirst: 'Alege întâi un client cu cod APIA (RO).',
  /** For administrators, who can open a file for a client without a code. */
  chooseClientFirst: 'Alege întâi un client.',
  /** For a client with several codes from earlier data. */
  chooseCodeFirst: 'Alege întâi un cod APIA (RO) din listă.',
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
    otherRoCode: 'Codul APIA (RO) din fișier ({{codes}}) diferă de cel ales ({{chosen}}).',
    knownNumbers_one:
      '{{count}} parcelă din fișier are un număr care există deja la acest cod APIA (RO).',
    knownNumbers_few:
      '{{count}} parcele din fișier au numere care există deja la acest cod APIA (RO).',
    knownNumbers_other:
      '{{count}} de parcele din fișier au numere care există deja la acest cod APIA (RO).',
    unusableCrops_one:
      '{{count}} parcelă are un cod de cultură cunoscut, dar anul sau suprafața declarată lipsește sau nu este validă. Parcela rămâne fără cultură.',
    unusableCrops_few:
      '{{count}} parcele au un cod de cultură cunoscut, dar anul sau suprafața declarată lipsește sau nu este validă. Parcelele rămân fără cultură.',
    unusableCrops_other:
      '{{count}} de parcele au un cod de cultură cunoscut, dar anul sau suprafața declarată lipsește sau nu este validă. Parcelele rămân fără cultură.',
    largerCropAreas_one:
      '{{count}} parcelă are o suprafață cultivată declarată mai mare decât suprafața ei.',
    largerCropAreas_few:
      '{{count}} parcele au o suprafață cultivată declarată mai mare decât suprafața lor.',
    largerCropAreas_other:
      '{{count}} de parcele au o suprafață cultivată declarată mai mare decât suprafața lor.',
  },
  missingLocation: {
    title: 'Completează localizarea',
    text: 'Nici fișierul, nici blocurile fizice nu dau localizarea tuturor parcelelor. Valoarea de aici se aplică fiecărei parcele căreia îi lipsește. O poți schimba apoi în tabel, parcelă cu parcelă.',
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
  county: 'Județ',
  locality: 'Localitate',
  crop: 'Cultură',
  countyOf: 'Județ, parcela {{number}}',
  localityOf: 'Localitate, parcela {{number}}',
  cropValue: '{{name}}, {{season}}, {{area}} ha',
  destination: {
    parcels: 'Parcele',
    noClient: 'Niciun client ales',
    noCode: 'Clientul nu are un cod',
    noCodeChosen: 'Niciun cod ales',
  },
  acknowledgment:
    'Confirm că parcelele se importă pentru clientul {{name}}, cod APIA (RO) {{code}}.',
  confirm: 'Importă parcelele',
  storageFull:
    'Nu s-a salvat nimic din acest import, pentru că spațiul de stocare al browserului este plin. Datele anterioare au rămas neschimbate. Încearcă un fișier mai mic sau resetează datele demo din meniul contului. Resetarea șterge toate modificările.',
  result_one: 'A fost importată {{count}} parcelă din {{name}} pentru {{code}}.',
  result_few: 'Au fost importate {{count}} parcele din {{name}} pentru {{code}}.',
  result_other: 'Au fost importate {{count}} de parcele din {{name}} pentru {{code}}.',
  showOnMap: 'Arată parcelele pe hartă',
  history: {
    title: 'Istoricul importurilor',
    none: 'Nu există niciun import pentru clienții tăi.',
    file: 'Fișier',
    user: 'Utilizator',
    date: 'Data',
    warnings: 'Avertismente',
  },
  yes: 'Da',
  no: 'Nu',
} as const;
