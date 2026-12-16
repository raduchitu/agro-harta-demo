export default {
  editor: 'Editor contur',
  edit: 'Modifică conturul',
  notEditable:
    'Conturul acestei parcele nu poate fi modificat, pentru că are mai multe părți sau un gol în interior.',
  hint: {
    move: 'Mută un punct: trage-l cu mouse-ul.',
    add: 'Adaugă un punct: clic pe un punct mic, la mijlocul unei laturi.',
    remove: 'Șterge un punct: clic dreapta pe el. Rămân cel puțin trei.',
    moveParcel: 'Mută toată parcela: trage-o din interior.',
  },
  reset: {
    action: 'Resetează conturul',
    title: 'Resetezi conturul?',
    text: 'Conturul modificat se pierde și revine conturul importat.',
    textWithDraft:
      'Conturul modificat și modificările nesalvate se pierd și revine conturul importat.',
    confirm: 'Resetează',
  },
  comparison: {
    switch: 'Compară cu conturul importat',
    original: 'Contur importat',
    added: 'Teren adăugat',
    removed: 'Teren eliminat',
  },
  figures: {
    title: 'Contur importat și modificat',
    original: 'Suprafață importată',
    modified: 'Suprafață modificată',
    difference: 'Diferență',
    area: '{{area}} ha',
    notEdited: 'Parcela nu are un contur modificat.',
  },
  problem: {
    tooFewPoints:
      'Conturul are mai puțin de trei puncte diferite. Îndepărtează punctele unul de altul ca să poți salva.',
    crossing: 'Conturul se intersectează cu el însuși. Mută sau șterge un punct ca să poți salva.',
    noArea: 'Conturul nu are suprafață (0,00 ha). Mută un punct ca să poți salva.',
  },
  larger: {
    title: 'Suprafața parcelei, de {{area}} ha, este mai mică decât:',
    crop: 'cultura {{crop}}, cu {{area}} ha',
    policy: 'polița {{number}}, cu {{area}} ha',
  },
} as const;
