import type { Lang } from './types'

/**
 * App-level UI strings. Test content lives in src/data (bilingual FR/EN).
 * Add a key here and it is available everywhere through useT().
 */
export const strings = {
  appName: { fr: 'Auto-tests psy', en: 'Psych self-tests' },
  tagline: {
    fr: 'Auto-évaluations validées, résultats enregistrés localement',
    en: 'Validated self-assessments, results stored locally',
  },
  'nav.tests': { fr: 'Tests', en: 'Tests' },
  'nav.results': { fr: 'Résultats', en: 'Results' },
  'nav.profiles': { fr: 'Profils', en: 'Profiles' },
  'nav.about': { fr: 'À propos', en: 'About' },

  'lang.fr': { fr: 'FR', en: 'FR' },
  'lang.en': { fr: 'EN', en: 'EN' },

  'profile.active': { fr: 'Profil actif', en: 'Active profile' },
  'profile.create': { fr: 'Créer un profil', en: 'Create profile' },
  'profile.name': { fr: 'Nom', en: 'Name' },
  'profile.namePlaceholder': { fr: 'Ex. : moi, Camille…', en: 'E.g. me, Camille…' },
  'profile.note': { fr: 'Note (optionnel)', en: 'Note (optional)' },
  'profile.notePlaceholder': { fr: 'Ex. : suivi TDAH, 2026', en: 'E.g. ADHD follow-up, 2026' },
  'profile.save': { fr: 'Enregistrer', en: 'Save' },
  'profile.cancel': { fr: 'Annuler', en: 'Cancel' },
  'profile.rename': { fr: 'Renommer', en: 'Rename' },
  'profile.delete': { fr: 'Supprimer', en: 'Delete' },
  'profile.deleteConfirm': {
    fr: 'Supprimer ce profil et TOUS ses résultats ? Cette action est irréversible.',
    en: 'Delete this profile and ALL its results? This cannot be undone.',
  },
  'profile.setActive': { fr: 'Utiliser ce profil', en: 'Use this profile' },
  'profile.activeBadge': { fr: 'Actif', en: 'Active' },
  'profile.resultsCount': { fr: 'résultat(s) enregistré(s)', en: 'saved result(s)' },
  'profile.manage': { fr: 'Gérer les profils', en: 'Manage profiles' },
  'profile.defaultName': { fr: 'Moi', en: 'Me' },
  'profile.empty': { fr: 'Aucun profil pour le moment.', en: 'No profile yet.' },
  'profile.savedOnDevice': {
    fr: 'Les profils et résultats sont stockés dans ce navigateur, sur cette machine uniquement.',
    en: 'Profiles and results are stored in this browser, on this machine only.',
  },

  'home.title': { fr: 'Quel test voulez-vous explorer ?', en: 'Which test would you like to explore?' },
  'home.subtitle': {
    fr: 'Choisissez un thème ou cherchez un test. Les résultats sont enregistrés dans le profil actif.',
    en: 'Pick a theme or search for a test. Results are saved to the active profile.',
  },
  'home.searchPlaceholder': {
    fr: 'Rechercher (TDAH, autisme, anxiété, sommeil…)',
    en: 'Search (ADHD, autism, anxiety, sleep…)',
  },
  'home.all': { fr: 'Tous', en: 'All' },
  'home.done': { fr: 'Faits', en: 'Done' },
  'home.todo': { fr: 'À faire', en: 'To do' },
  'home.noResults': { fr: 'Aucun test ne correspond à cette recherche.', en: 'No test matches this search.' },
  'home.items': { fr: 'items', en: 'items' },
  'home.start': { fr: 'Commencer', en: 'Start' },
  'home.read': { fr: 'Lire', en: 'Read' },
  'home.doneBadge': { fr: 'Déjà fait', en: 'Done' },
  'home.referenceBadge': { fr: 'Fiche de référence', en: 'Reference sheet' },
  'home.categories': { fr: 'Thèmes', en: 'Themes' },
  'home.showing': { fr: 'test(s) affiché(s)', en: 'test(s) shown' },

  'test.back': { fr: '← Retour aux tests', en: '← Back to tests' },
  'test.answered': { fr: 'répondu', en: 'answered' },
  'test.calculate': { fr: 'Calculer mon score', en: 'Calculate my score' },
  'test.save': { fr: 'Enregistrer ce résultat', en: 'Save this result' },
  'test.saved': { fr: 'Résultat enregistré dans le profil actif.', en: 'Result saved to the active profile.' },
  'test.alreadySaved': {
    fr: 'Ce test a déjà un résultat enregistré pour ce profil. Un nouvel enregistrement s\'y ajoutera.',
    en: 'This test already has a saved result for this profile. A new save adds another one.',
  },
  'test.yourResult': { fr: 'Votre résultat', en: 'Your result' },
  'test.meaning': { fr: 'Ce que ça veut dire', en: 'What this means' },
  'test.score': { fr: 'Score', en: 'Score' },
  'test.disclaimer': { fr: 'Important :', en: 'Important:' },
  'test.links': { fr: 'Sources et liens', en: 'Sources and links' },
  'test.summary': { fr: 'En bref', en: 'In short' },
  'test.furtherReading': { fr: 'Pour aller plus loin', en: 'Further reading' },
  'test.otherLinks': { fr: 'Liens en anglais', en: 'Liens en français' },
  'test.about': { fr: 'À propos du test', en: 'About the test' },
  'test.howItWorks': { fr: 'Comment il fonctionne', en: 'How it works' },
  'test.limits': { fr: 'Limites', en: 'Limits' },
  'test.credits': { fr: 'Mentions et droits', en: 'Credits and permissions' },
  'test.localOnly': { fr: 'Local uniquement', en: 'Local only' },
  'test.restart': { fr: 'Recommencer', en: 'Start over' },
  'test.needAll': { fr: 'Répondez à toutes les questions pour calculer.', en: 'Answer every question to calculate.' },
  'test.savedTo': { fr: 'Enregistré pour', en: 'Saved for' },
  'test.answers': { fr: 'Vos réponses', en: 'Your answers' },
  'test.noScoring': {
    fr: 'Ce test est une fiche d\'information : il n\'y a pas de score à calculer.',
    en: 'This is an information sheet: there is no score to calculate.',
  },
  'test.referenceTitle': {
    fr: 'Fiche de référence : items non reproduits',
    en: 'Reference sheet: items not reproduced',
  },
  'test.notReproduced': {
    fr: 'Les items de ce test sont protégés par le droit d\'auteur ou soumis à autorisation : ils ne sont pas reproduits dans la version publique. Utilisez les liens ci-dessous pour accéder au formulaire officiel. Le questionnaire interactif reste disponible en local avec bun dev.',
    en: 'The items of this test are copyrighted or subject to permission: they are not reproduced in the public build. Use the links below to open the official form. The interactive questionnaire remains available locally with bun dev.',
  },
  'test.officialTitle': {
    fr: 'Passer le test (officiel ou gratuit)',
    en: 'Take the test (official or free)',
  },
  'test.officialHint': {
    fr: 'Liens externes vers l\'auteur ou l\'éditeur ; les items ne sont pas reproduits ici.',
    en: 'External links to the author or publisher; items are not reproduced here.',
  },
  'official.kind.official-online': { fr: 'En ligne, officiel', en: 'Official online' },
  'official.kind.official-pdf': { fr: 'Document officiel', en: 'Official document' },
  'official.kind.free-online': { fr: 'En ligne, gratuit', en: 'Free online' },
  'official.kind.free-pdf': { fr: 'Document gratuit', en: 'Free document' },
  'official.kind.paid-info': { fr: 'Payant / sous licence', en: 'Paid / licensed' },
  'test.option': { fr: 'Réponse', en: 'Answer' },

  'results.title': { fr: 'Mes résultats', en: 'My results' },
  'results.subtitle': {
    fr: 'Tous les résultats enregistrés, filtrables et exportables.',
    en: 'All saved results, filterable and exportable.',
  },
  'results.empty': { fr: 'Aucun résultat enregistré.', en: 'No saved results.' },
  'results.emptyHint': {
    fr: 'Faites un test puis cliquez sur « Enregistrer ce résultat ».',
    en: 'Take a test, then click "Save this result".',
  },
  'results.filterProfile': { fr: 'Profil', en: 'Profile' },
  'results.filterCategory': { fr: 'Thème', en: 'Theme' },
  'results.filterTest': { fr: 'Test', en: 'Test' },
  'results.search': { fr: 'Filtrer…', en: 'Filter…' },
  'results.all': { fr: 'Tous', en: 'All' },
  'results.export': { fr: 'Exporter', en: 'Export' },
  'results.exportCatalog': { fr: 'Tous les tests + questions (JSON)', en: 'All tests + questions (JSON)' },
  'results.exportCatalogCsv': { fr: 'Tous les tests + questions (CSV)', en: 'All tests + questions (CSV)' },
  'results.exportResults': { fr: 'Résultats filtrés (JSON)', en: 'Filtered results (JSON)' },
  'results.exportResultsCsv': { fr: 'Résultats filtrés (CSV)', en: 'Filtered results (CSV)' },
  'results.exportAnswers': { fr: 'Questions + réponses + scores (JSON)', en: 'Questions + answers + scores (JSON)' },
  'results.exportAnswersCsv': { fr: 'Questions + réponses + scores (CSV)', en: 'Questions + answers + scores (CSV)' },
  'results.exportPrint': { fr: 'Imprimer', en: 'Print' },
  'results.date': { fr: 'Date', en: 'Date' },
  'results.test': { fr: 'Test', en: 'Test' },
  'results.profile': { fr: 'Profil', en: 'Profile' },
  'results.score': { fr: 'Score', en: 'Score' },
  'results.interpretation': { fr: 'Interprétation', en: 'Interpretation' },
  'results.actions': { fr: 'Actions', en: 'Actions' },
  'results.view': { fr: 'Voir', en: 'View' },
  'results.delete': { fr: 'Supprimer', en: 'Delete' },
  'results.deleteAll': { fr: 'Tout supprimer', en: 'Delete all' },
  'results.deleteConfirm': { fr: 'Supprimer ce résultat ?', en: 'Delete this result?' },
  'results.deleteAllConfirm': {
    fr: 'Supprimer TOUS les résultats affichés ? Cette action est irréversible.',
    en: 'Delete ALL displayed results? This cannot be undone.',
  },
  'results.count': { fr: 'résultat(s)', en: 'result(s)' },
  'results.dialogTitle': { fr: 'Détail du résultat', en: 'Result details' },
  'results.noAnswer': { fr: 'Sans réponse', en: 'No answer' },
  'results.startTest': { fr: 'Refaire le test', en: 'Retake the test' },

  'about.title': { fr: 'À propos', en: 'About' },
  'about.body': {
    fr: 'Cette application regroupe des auto-évaluations de dépistage psychologique. Ce ne sont pas des diagnostics : un score indique seulement que quelque chose mérite d\'être exploré avec un professionnel. Vos données restent sur cette machine, dans le stockage local du navigateur, et ne sont jamais envoyées sur internet.',
    en: 'This app collects psychological self-screening questionnaires. They are not diagnoses: a score only means something is worth exploring with a professional. Your data stays on this machine, in the browser\'s local storage, and is never uploaded.',
  },
  'about.data': { fr: 'Vos données', en: 'Your data' },
  'about.dataBody': {
    fr: 'Profils et résultats sont enregistrés dans le navigateur (localStorage). Vider le cache les efface : exportez avant si vous y tenez. Rien n\'est transmis à un serveur.',
    en: 'Profiles and results are stored in the browser (localStorage). Clearing site data erases them: export first if you care. Nothing is sent to a server.',
  },
  'about.credit': {
    fr: 'Les questionnaires sont cités avec leurs auteurs et des sources dans chaque test. Plusieurs sont protégés par copyright : voir les conditions dans chaque fiche.',
    en: 'Questionnaires are credited with their authors and sources in each test. Several are copyrighted: see the conditions in each entry.',
  },
  'about.import': { fr: 'Importer des résultats', en: 'Import results' },
  'about.importHint': {
    fr: 'Importez un export JSON de résultats (même depuis une autre machine).',
    en: 'Import a JSON results export (even from another machine).',
  },
  'about.importError': { fr: 'Fichier invalide : aucun résultat importé.', en: 'Invalid file: no results imported.' },
  'about.imported': { fr: 'résultat(s) importé(s).', en: 'result(s) imported.' },

  'common.cancel': { fr: 'Annuler', en: 'Cancel' },
  'common.delete': { fr: 'Supprimer', en: 'Delete' },
  'common.close': { fr: 'Fermer', en: 'Close' },
  'common.filters': { fr: 'Filtres', en: 'Filters' },
  'common.clear': { fr: 'Réinitialiser', en: 'Reset' },
  'common.save': { fr: 'Enregistrer', en: 'Save' },
  'common.yes': { fr: 'Oui', en: 'Yes' },
  'common.no': { fr: 'Non', en: 'No' },
  'common.of': { fr: 'sur', en: 'of' },
  'common.min': { fr: 'min', en: 'min' },
  'common.info': { fr: 'Fiche', en: 'Information' },

  'footer.notice': {
    fr: 'Page non médicale · données locales uniquement · les disponibilités et tarifs des professionnels changent, vérifiez avant de vous déplacer.',
    en: 'Not a medical page · local data only · professional availability and prices change, verify before travelling.',
  },
} satisfies Record<string, { fr: string; en: string }>

export type StringKey = keyof typeof strings

export function t(lang: Lang, key: StringKey): string {
  return strings[key][lang]
}
