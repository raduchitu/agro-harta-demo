export default {
  title: 'Clienți',
  treeTitle: 'Ierarhie clienți',
  treeToggle: 'Conținut: {{name}}',
  treeNode_one: '{{name}}, {{count}} parcelă',
  treeNode_few: '{{name}}, {{count}} parcele',
  treeNode_other: '{{name}}, {{count}} de parcele',
  clearFilter: 'Șterge filtrul',
  parcelCount_one: '{{count}} parcelă',
  parcelCount_few: '{{count}} parcele',
  parcelCount_other: '{{count}} de parcele',
  companyDetails: 'CUI {{taxId}}, {{county}}',
  farmerDetails: 'CNP {{cnp}}, {{county}}',
  editLabel: 'Modifică: {{name}}',
  assignedUsers: 'Utilizatori asociați: {{names}}',
  noClients: {
    title: 'Niciun client asociat',
    text: 'Contul nu are acces la niciun client. Un administrator poate modifica accesul.',
  },
  add: {
    holding: 'Adaugă holding',
    company: 'Adaugă companie',
    farmer: 'Adaugă fermier',
  },
  form: {
    editTitle: {
      holding: 'Modifică holdingul',
      company: 'Modifică compania',
      farmer: 'Modifică fermierul',
    },
    personalData:
      'Nu introduce CNP-ul unei persoane reale. Folosește un cod inventat, de exemplu DEMO-2001.',
    fields: {
      name: 'Nume',
      taxId: 'CUI',
      cnp: 'CNP',
      county: 'Județ',
      holding: 'Holding',
    },
    noHolding: 'Fără holding',
    errors: {
      nameMissing: 'Scrie numele.',
      nameTaken: 'Alt client de același tip are deja acest nume.',
      taxIdMissing: 'Scrie CUI-ul.',
      taxIdTaken: 'Altă companie are deja acest CUI.',
      cnpMissing: 'Scrie CNP-ul.',
      cnpTaken: 'Alt fermier are deja acest CNP.',
      countyMissing: 'Alege județul.',
    },
  },
  ro: {
    add: 'Adaugă cod APIA (RO)',
    addLabel: 'Adaugă cod APIA (RO): {{name}}',
    correct: 'Corectează',
    correctLabel: 'Corectează codul APIA (RO): {{code}}',
    code: 'Cod APIA (RO)',
    explanation:
      'Codul unic de identificare atribuit de APIA, format din RO urmat de cel puțin 9 cifre.',
    errors: {
      invalid: 'Scrie RO urmat de cel puțin 9 cifre, de exemplu RO900000099.',
      taken: 'Codul APIA (RO) este deja înregistrat.',
    },
  },
  users: {
    title: 'Utilizatori',
    edit: 'Modifică accesul',
    editLabel: 'Modifică accesul: {{name}}',
  },
  access: {
    clients: 'Clienți',
    allClients: 'Toți clienții',
    farmer: '{{name}}, CNP {{cnp}}',
    permissionsTitle: 'Permisiuni',
    // The keys are the permissions of `domain/types.ts`: i18next reads the dot as a level.
    permissions: {
      clients: { manage: 'Administrează clienții și codurile APIA (RO)' },
      users: { manage: 'Administrează accesul utilizatorilor' },
      shp: { import: 'Importă fișiere SHP' },
      parcels: {
        editBoundary: 'Modifică contururile parcelelor',
        editRecords: 'Modifică culturi, tratamente și observații',
      },
      insurance: { edit: 'Modifică polițele de asigurare' },
    },
    errors: {
      needsAllClients:
        'Cine administrează clienții sau accesul utilizatorilor are nevoie de acces la toți clienții.',
      lastAdministrator:
        'Cel puțin un utilizator trebuie să poată administra accesul utilizatorilor.',
    },
  },
} as const;
