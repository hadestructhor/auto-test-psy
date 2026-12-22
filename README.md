# Auto-tests psy

Application web de **90 auto-évaluations psychologiques** bilingues (FR/EN),
pensée pour **donner accès aux tests**, **suivre leur historique par profil** et
**partager facilement les résultats avec un professionnel** : lien compact,
export PDF côté client et sauvegarde complète (profils + résultats). Filtres,
recherche et exports sont intégrés. Entièrement côté navigateur : aucune donnée
n'est envoyée à un serveur.

> Ces questionnaires sont des outils de **dépistage**, pas des diagnostics. Les
> scores indiquent ce qui mérite d'être exploré avec un professionnel.

## Stack

- **[Bun](https://bun.sh)** (gestionnaire de paquets et exécuteur)
- **Vite 8** + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **[shadcn/ui](https://ui.shadcn.com)** (style `radix-nova`, icônes Lucide)
- **pdfmake** pour l’export PDF côté client (mobile compris)
- **Playwright** pour le test de fumée de bout en bout

## Démarrage

```bash
bun install
bun run dev        # serveur de développement
bun run build      # vérifie les types puis construit dist/
bun run preview    # sert le build
```

## Scripts

| Commande | Rôle |
| --- | --- |
| `bun run dev` | Serveur Vite avec rechargement |
| `bun run build` | `tsc -b` puis `vite build` → `dist/` |
| `bun run preview` | Sert `dist/` localement |
| `bun run check` | Valide le catalogue (ids, catégories, options/clé de score, bandes, liens, scoring, résumés/liens FR/EN, `credit`, liens officiels des fiches de référence) puis lance les tests du codec de partage et de la sauvegarde |
| `bun run docs` | Régénère `docs/test-summaries.md` depuis les données |
| `bun run smoke` | Test de bout en bout Playwright : questionnaire, 2 tentatives + historique, résultats groupés, partage par URL, fiche de référence NSS, sauvegarde complète (nécessite `bun run build` avant et Chrome) |
| `bun run lint` | oxlint |

`CHROME_PATH` permet d'indiquer un autre exécutable Chrome que `/usr/bin/google-chrome`.

## Structure

```
src/
  data/                 Catalogue extrait, en JSON
    tests.json          90 tests : items bilingues, options, clés de score, bandes, liens
    categories.json     32 thèmes (fr/en)
    meanings.json       « Ce que ça veut dire » par test
    summaries.json      Résumé FR/EN + liens « pour aller plus loin » FR/EN par test
    nss-guide.json      Explication du spectre narcissique (ND / HN / EN, degrés 0–10)
    official-links.json Liens officiels FR/EN pour passer les tests restreints (sans items)
    time.json           Durée estimée par test
    ui.json             Textes de la page d'origine (avertissement, crise…)
  lib/
    types.ts            Modèle de données
    data.ts             Chargement typé + helpers (txt, optionsForLang, itemText…)
    scoring.ts          Portage fidèle du calcul des scores (branches spécifiques incluses)
    storage.ts          localStorage (profils, résultats, langue)
    app-context.tsx     État global React (profils, résultats, langue)
    export.ts           Exports JSON/CSV (catalogue, résultats, questions+réponses)
    pdf.ts              Export PDF côté client (pdfmake, import dynamique)
    share-codec.ts      Codec binaire réversible des résultats pour URL (v2)
    share-url.ts        Construction / lecture des liens `#/r/...`
    history.ts          Regroupement et tri des tentatives (dernier par test)
    backup.ts           Sauvegarde profils + résultats, validation et fusion/conflits
    strings.ts          Textes de l'interface (fr/en)
  components/
    AppHeader.tsx       Navigation, sélecteur de profil, langue
    TestCard.tsx        Carte d'un test sur l'accueil
    ProfileDialog.tsx   Création / renommage d'un profil
    ShareDialog.tsx     Modale de partage (nom et dates optionnels, lien)
    ImportBackupDialog.tsx  Conflits de profils à l'import d'une sauvegarde
    ui/                 Composants shadcn/ui
  views/                Home, Test, Results, Profiles, About, SharedResult
scripts/
  validate-catalog.ts   `bun run check`
  test-share-codec.ts   tests round-trip du codec de partage
  test-backup.ts        tests de la sauvegarde et des conflits
  build-summaries-doc.ts `bun run docs`
  smoke.ts              `bun run smoke`
docs/
  test-summaries.md     Résumés FR/EN des 90 tests + liens + guide NSS
```

## Données

Les 90 questionnaires et leurs textes bilingues sont embarqués dans
`src/data/tests.json`, source de vérité de l'application. `scoring.ts` est un
portage fidèle de la fonction de score d'origine, vérifié par comparaison
automatique (1280 cas aléatoires sur les 90 tests, en français et en anglais :
0 écart).

### Modèle d'un test

```ts
{
  id: "phq9",                       // identifiant unique
  name: { fr, en } | "string",
  cat: "dep",                       // doit exister dans categories.json
  items: [{ text, textFr, section?, group? }],
  options: string[] | string[][],    // une liste, ou une liste par question
  optionsFr?: idem,
  values: number[][],               // clé de score, une ligne par item
  max: number,                      // valeur affichée à côté du score
  bands?: [{ u, labelFr?, labelEn?, tFr, tEn }],
  desc / what / limit: { fr, en } | "string",
  restricted?: true,                // copyrighté : fiche de référence publique + interactif local
  publicAllowed?: true,             // autorisé publiquement (après accord écrit) : interactif dans le build public
  credit?: { fr, en },              // mention de droits / attribution (affichée)
  links: [["Libellé", "https://…"]]
}
```

## Ajouter un test

1. Ajoutez l'entrée dans `src/data/tests.json` (voir le modèle ci-dessus), avec
   `optionsFr`, `textFr` et une clé `values` de la même longueur que les options.
   Ajoutez `credit` si le test a une mention de droits et `restricted: true` s'il
   ne peut pas être diffusé publiquement.
2. Ajoutez sa durée dans `src/data/time.json`, son interprétation dans
   `src/data/meanings.json`, un résumé bilingue et des liens FR/EN dans
   `src/data/summaries.json`, et si besoin un thème dans `categories.json`.
3. Si la notation n'est pas une simple somme des valeurs (`values[i][réponse]`),
   ajoutez une branche dans `computeScore()` (`src/lib/scoring.ts`).
4. Lancez `bun run check`, `bun run docs`, puis `bun run build` et `bun run smoke`.

Les tests sans items (`items: []`) sont des **fiches d'information** : ils
affichent la description, les limites et les liens, sans questionnaire.

## Résumés, liens et spectre narcissique

Chaque test dispose dans `src/data/summaries.json` d'un résumé court FR/EN et de
liens « pour aller plus loin » dans chaque langue (Wikipédia, Inserm, Ameli,
NHS, NIMH, OMS, sources officielles…). Ils s'affichent sur la fiche du test
(« En bref » et « Pour aller plus loin »), sont inclus dans l'export catalogue
et sont repris dans `docs/test-summaries.md`.

Pour le NSS court (9 items, test public officiel de Craig Malkin) et le NSS
complet (30 items, fiche de référence publique sans items, interactif en local),
la fiche affiche aussi le guide du spectre
narcissique (`src/data/nss-guide.json`) : trois sous-échelles — **ND**
(déficits de narcissisme / échoïsme), **HN** (narcissisme sain), **EN**
(narcissisme extrême) — et les degrés du spectre 0–10 (abstinence, habitude,
modération, habitude, addiction).

## Mentions de droits et tests locaux

Chaque test qui a une mention de droits ou d'attribution a un champ `credit`
bilingue, affiché dans la fiche sous **« Mentions et droits »** (©, licence,
citation requise, domaine public, etc.).

Les tests dont les items ne peuvent pas être diffusés publiquement (copyright,
autorisation requise, usage recherche/clinique seulement) portent
`restricted: true` : **22 tests** aujourd'hui, dont le NSS complet (30 items),
l'AQ-10/AQ-50, l'EQ-10/EQ-40, le TEIQue-SF, le BPAQ, le PCS, le TAI, le SIR, etc.
Chaque fiche affiche aussi un bloc **« Digitalisation »** : les tests ne nous
appartiennent pas, ils sont digitalisés uniquement pour simplifier
l'auto-évaluation, sans but commercial, avec la source originale.

Dans le build public, les tests sans autorisation restent **référencés** comme
**fiches de référence** (description, résumé, limites, mentions de droits,
liens vers les formulaires officiels), **sans aucun item reproduit**. Un bloc
**« Passer le test (officiel ou gratuit) »** propose dans chaque langue un lien
officiel gratuit (test en ligne ou PDF) ; quand le test est payant ou sous
licence, il pointe vers la page d'information officielle et le signale (badge
« Payant / sous licence »). Les liens sont dans
`src/data/official-links.json`.

Trois tests initialement restreints ont été vérifiés comme réutilisables
publiquement avec attribution et sont donc redevenus interactifs :
**SAS-SV** (Kwon et al. 2013, PLOS ONE, CC BY 4.0), **Échelle d'indécision**
(Bratko & Cetina 2021, CC BY-NC-SA 4.0) et **FTND** (reproduction autorisée sans
permission avec citation, selon le NIDA CTN Library).

Onze autres tests « presque » autorisés ont été gardés interactifs en public
avec mention et sans but commercial (`publicAllowed: true`) : `aq10`, `aq50`,
`eq10`, `eq40`, `dar5`, `igds9sf`, `bsq8`, `eds21`, `mlq`, `zbi12`, `teiquesf`.

**Restent en fiche de référence publique (11, interactifs en local)** :
`nss`, `cfq11`, `cpq`, `pdsssr`, `shai`, `crt`, `wleis`, `bpaq`, `pcs`, `sir`,
`tai`. En local, `bun dev` affiche le questionnaire interactif complet pour tous.

### Activer un test restreint après autorisation / Activating a restricted test after permission

Pour rendre un test restreint interactif dans le build public une fois
l'autorisation écrite obtenue : ajoutez `"publicAllowed": true` sur son objet
dans `src/data/tests.json` (à côté de `"restricted": true`), mettez à jour son
`credit`, puis relancez `bun run check` et `bun run build`. Le test redevient
alors interactif avec sa mention, sans toucher au code. Sans ce champ, il reste
en fiche de référence publique et interactif en local uniquement.

Le feature flag `VITE_SHOW_RESTRICTED_TESTS` reste le réglage global :

| Commande | Tests restreints |
| --- | --- |
| `bun dev` | questionnaire interactif complet (défaut en développement) |
| `bun run build` | fiches de référence publiques, sans items (défaut en production) — sauf tests `publicAllowed: true` |
| `VITE_SHOW_RESTRICTED_TESTS=false bun dev` | fiches de référence aussi en local |
| `VITE_SHOW_RESTRICTED_TESTS=true bun run build` | questionnaire complet dans un build de test local |

Le plugin Vite (`vite.config.ts`) réécrit `tests.json` au chargement : en
production, les items des tests restreints sans `publicAllowed` sont remplacés
par des tableaux vides et ne sont donc pas dans le JavaScript de `dist/`.
`bun run check`, `bun run docs` et le test de fumée travaillent sur le catalogue
complet ; le test de fumée vérifie que le build public contient **90 fiches**
(69 tests interactifs, 10 fiches d'information et 11 fiches de référence) et que
le NSS 30 items ne reproduit aucun item.

## Profils et stockage

Tout est conservé dans le `localStorage` du navigateur :

| Clé | Contenu |
| --- | --- |
| `atp_profiles` | Liste des profils `{id, name, note?, createdAt}` |
| `atp_active_profile` | Profil sélectionné |
| `atp_results` | Résultats `{id, profileId, testId, score, max, bandLabelFr/En, answers, date}` |
| `atp_lang` | `fr` ou `en` |

Un profil « Moi » est créé automatiquement au premier lancement. Supprimer un
profil supprime ses résultats. Vider les données du site efface tout :
**exportez avant**.

## Exports

Depuis l'onglet **Résultats** (filtres appliqués) :

- **Tous les tests + questions** (JSON ou CSV) : catalogue complet, résumé et liens FR/EN, options FR/EN et clé de score.
- **Exporter PDF** : PDF généré côté client avec `pdfmake` (texte sélectionnable, accents français, pagination, en-tête/pied de page), sans serveur ni dialogue d'impression — fonctionne aussi sur mobile. Le PDF contient la synthèse et le détail par test (score, interprétation, repère).
- **Résultats filtrés** (JSON ou CSV) : date, profil, test, score, interprétation.
- **Questions + réponses + scores** (JSON ou CSV) : chaque réponse donnée, question par question.

Le JSON des résultats peut être réimporté dans **À propos → Importer des résultats**,
y compris sur une autre machine.

### Sauvegarde complète (profils + résultats)

Dans **Profils → Sauvegarde complète** :

- **Exporter profils + résultats** télécharge un seul fichier JSON
  (`auto-test-psy-sauvegarde-AAAA-MM-JJ.json`) avec `format: auto-test-psy-backup`,
  `version: 1`, tous les profils et tous les résultats (historique compris).
- **Importer une sauvegarde** lit ce fichier et affiche les conflits de noms /
  d'identifiants profil par profil : **fusionner dans un profil existant**,
  **créer un nouveau profil** (nom suffixé `(2)`, `(3)`… en cas de collision) ou
  **ignorer**. Les résultats sont dédoublonnés (id, ou même profil + test +
  score + date) et rattachés au bon profil.
- Le format et les fonctions de fusion sont dans `src/lib/backup.ts`, testés par
  `scripts/test-backup.ts`.

## Partage par URL, sans serveur

Chaque résultat peut être partagé par un lien qui contient le résultat encodé
dans le fragment `#` (jamais envoyé à GitHub Pages) :

```
https://<user>.github.io/auto-test-psy/#/r/<test-id>/<code>?name=Sophie%20Martinez
https://<user>.github.io/auto-test-psy/#/r/all/<code>?name=Sophie%20Martinez
```

- **Bouton Partager** : sur la carte de résultat d'un test, sur chaque tentative
  de l'historique, sur chaque résultat dans **Résultats**, et en tête de
  **Résultats** pour la sélection globale.
- **Sélection dans Résultats** : chaque test possède une case « Inclure ce test »
  (cochée par défaut) pour ne partager/exporter PDF qu'une partie des tests ; à
  l'intérieur, la dernière tentative est choisie par défaut et l'on peut
  sélectionner manuellement une tentative plus ancienne avec **Choisir**. Les
  boutons **Partager (N)** et **Exporter PDF (N)** reflètent la sélection (un
  résultat par test inclus) ; un test sans résultat inclus est ignoré. La
  modale récapitule les tests inclus dans le lien.
- **Modale** : nom affiché optionnel (vide = anonyme), case « Inclure les
  dates » (cochée par défaut ; le timestamp Unix est stocké en secondes), URL
  générée en direct avec compteur de caractères et bouton copier.
- **Page de décodage** : `#/r/...` affiche une page lecture seule (nom ou
  « Résultat anonyme », date, score, bande, interprétation, résumé), avec
  avec export PDF côté client (`pdfmake`) et import dans les résultats locaux.
  Un code invalide affiche un message propre. Mention : résultat déclaré, non
  certifié.
- **Codec binaire v2** (`src/lib/share-codec.ts`) : version 2 bits, mode 2 bits
  (single / liste / bitmap / tous), date optionnelle, index de test 7 bits
  (80 tests partageables), score sur `ceil(log2(max+1))` bits par test, date en
  timestamp Unix 32 bits, base64url **sans checksum** (encodage réversible, pas
  une signature). Le mode global choisit automatiquement la liste ou le bitmap
  le plus court. La table d'ordre des 80 tests est figée et vérifiée par
  `scripts/test-share-codec.ts`.
- **Historique** : chaque enregistrement crée une tentative conservée dans
  `atp_results` (date ISO avec secondes). La fiche d'un test et l'onglet
  **Résultats** (groupés par test, en accordéon) affichent le résultat le plus
  récent en premier et permettent de dérouler/choisir les anciennes tentatives.

## UI, responsive et accessibilité

- Palette sobre teal/surface claire inspirée de Material Design 3 (hiérarchie,
  cartes, surfaces tonales, états actifs visibles), sans surcharge décorative.
- **Cartes de tests** : deux actions distinctes — **Fiche** (page dédiée avec
  résumé, présentation, limites, mentions, liens et ressources) et **Prendre le
  test**. Pour les fiches sans items : **Test en ligne** (lien officiel/gratuit)
  ou **Ressource** (lien source) à la place du test.
- **Pendant un test** : bouton **?** dans la barre de progression, ouvrant une
  dialogue avec toute la fiche du test, les tests en ligne, les liens et le guide
  NSS le cas échéant, plus un accès à la fiche complète.
- **Filtres de thèmes multi-sélection** sur l’Accueil et les Résultats :
  popover avec cases à cocher (plusieurs thèmes cumulables), compteur, « Tout
  effacer » et « Valider », largeur limitée à l’écran, grille 2 colonnes sur
  desktop — plus de rangée de puces qui déborde.
- **Mobile** : navigation principale en barre inférieure fixe (4 onglets avec
  labels), en-tête compact (profil + langue), filtres en grille 2 colonnes,
  cibles tactiles agrandies (`h-10`/`h-11`), listes en accordéons.
- **Tablette / ordinateur** : navigation supérieure complète, grilles 2/3
  colonnes, résultats groupés par test avec historique dépliable.
- **Passage de test** : barre de progression collante en haut et panneau de
  questions défilant seul (`max-height` adapté au viewport), options tactiles
  de 44 px minimum.
- Accessibilité : labels `aria-label` sur les contrôles icônes, `aria-current`
  sur la navigation, `aria-expanded` sur les menus, cases à cocher étiquetées,
  focus visible, contrastes renforcés, `lang` du document mis à jour avec la
  langue, titres de page dynamiques, textes d'alerte lisibles, dialogues
  limités en hauteur avec défilement. Aucune information critique n'est portée
  par la couleur seule.

## Déploiement GitHub Pages

`base: './'` est configuré dans `vite.config.ts`, donc le build fonctionne sous
un sous-chemin (`https://hadestructhor.github.io/auto-test-psy/`). L'application
n'utilise pas de routeur : aucun réglage 404 n'est nécessaire.

Le workflow `.github/workflows/deploy.yml` construit et publie automatiquement
le site sur GitHub Pages à chaque push sur `main` (ou manuellement via
**Actions → Deploy to GitHub Pages → Run workflow**). La source Pages doit être
réglée sur **GitHub Actions**.

```bash
bun run check   # validation du catalogue + tests codec/sauvegarde
bun run build   # vérifie les types puis construit dist/
```

`dist/` et `node_modules/` sont ignorés par git. Pour un déploiement manuel
depuis un build local, il reste possible d'utiliser `bunx gh-pages -d dist` et
de publier la branche `gh-pages`, mais le workflow Actions est la méthode
recommandée.

> **Droits et diffusion publique** : 11 tests `restricted` sans autorisation
> (`nss`, `cfq11`, `cpq`, `pdsssr`, `shai`, `crt`, `wleis`, `bpaq`, `pcs`, `sir`,
> `tai`) sont automatiquement transformés en fiches de référence dans le build
> de production : aucun item n'est dans `dist/`. Les 69 autres tests avec items
> sont interactifs (dont les 11 passés à `publicAllowed: true` avec mention),
> les 10 fiches sans items restent des fiches d'information. Les 90 tests restent
> donc consultables publiquement, chacun avec sa mention `credit`. Les fiches sans items qui citent des instruments protégés (BPI,
> PANAS, PG-13, CDS, MISS…) ne reproduisent aucun item ; leur texte de limite
> mentionne les conditions d'utilisation. Le détail est dans
> `docs/test-summaries.md`.
>
> **Point d'attention** : le NSS court (9 items, `nss9`) est le test public
> officiel de Craig Malkin, mais son site indique seulement « © Dr. Craig
> Malkin » sans licence de réutilisation explicite. La mention de copyright ne
> remplace pas une autorisation : pour une mise en ligne publique, il est
> recommandé de demander l'accord de l'auteur (ou de basculer `nss9` en fiche de
> référence). De même, `credit` documente les licences vérifiées (CC BY, CC
> BY-NC-SA, reproduction autorisée avec citation) ; ce n'est pas un avis
> juridique.

Les profils et résultats sont stockés par origine dans le `localStorage` :
changer d'adresse (local → GitHub Pages) ne les transfère pas. Exportez-les en
JSON puis réimportez-les depuis **À propos → Importer des résultats**.

## Provenance et limites

- Catalogue figé dans `src/data/tests.json` (90 tests, 32 thèmes), sans
  dépendance à une page externe à l’exécution.
- Les questionnaires citent leurs auteurs et des sources ; 45 tests portent une
  mention `credit` et les autres sont libres ou du domaine public (voir chaque
  fiche dans l'application).
- Aucune donnée n'est transmise : les profils et résultats restent sur la machine.
