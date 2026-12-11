# Auto-tests psy

Application web de **90 auto-évaluations psychologiques** bilingues (FR/EN), avec
profils, historique des résultats, filtres et exports. Entièrement côté navigateur :
aucune donnée n'est envoyée à un serveur.

> Ces questionnaires sont des outils de **dépistage**, pas des diagnostics. Les
> scores indiquent ce qui mérite d'être exploré avec un professionnel.

## Stack

- **[Bun](https://bun.sh)** (gestionnaire de paquets et exécuteur)
- **Vite 8** + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **[shadcn/ui](https://ui.shadcn.com)** (style `radix-nova`, icônes Lucide)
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
| `bun run check` | Valide le catalogue (ids, catégories, appariement options/clé de score, bandes, liens, scoring) |
| `bun run smoke` | Test de bout en bout Playwright : teste un questionnaire, enregistre, vérifie les résultats, crée un profil, exporte (nécessite `bun run build` avant et Chrome) |
| `bun run lint` | oxlint |

`CHROME_PATH` permet d'indiquer un autre exécutable Chrome que `/usr/bin/google-chrome`.

## Structure

```
src/
  data/                 Catalogue extrait, en JSON
    tests.json          90 tests : items bilingues, options, clés de score, bandes, liens
    categories.json     32 thèmes (fr/en)
    meanings.json       « Ce que ça veut dire » par test
    time.json           Durée estimée par test
    ui.json             Textes de la page d'origine (avertissement, crise…)
  lib/
    types.ts            Modèle de données
    data.ts             Chargement typé + helpers (txt, optionsForLang, itemText…)
    scoring.ts          Portage fidèle du calcul des scores (branches spécifiques incluses)
    storage.ts          localStorage (profils, résultats, langue)
    app-context.tsx     État global React (profils, résultats, langue)
    export.ts           Exports JSON/CSV (catalogue, résultats, questions+réponses)
    strings.ts          Textes de l'interface (fr/en)
  components/
    AppHeader.tsx       Navigation, sélecteur de profil, langue
    TestCard.tsx        Carte d'un test sur l'accueil
    ProfileDialog.tsx   Création / renommage d'un profil
    ui/                 Composants shadcn/ui
  views/                Home, Test, Results, Profiles, About
scripts/
  validate-catalog.ts   `bun run check`
  smoke.ts              `bun run smoke`
```

## Données

Les 90 questionnaires et leurs textes bilingues ont été **extraits de
`/home/hades/auto-test.html`**, qui reste inchangé et sert de source de vérité.
`scoring.ts` est un portage fidèle de la fonction de score de cette page,
vérifié par comparaison automatique (1280 cas aléatoires sur les 90 tests, en
français et en anglais : 0 écart).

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
  links: [["Libellé", "https://…"]]
}
```

## Ajouter un test

1. Ajoutez l'entrée dans `src/data/tests.json` (voir le modèle ci-dessus), avec
   `optionsFr`, `textFr` et une clé `values` de la même longueur que les options.
2. Ajoutez sa durée dans `src/data/time.json`, son interprétation dans
   `src/data/meanings.json` et, si besoin, un thème dans `categories.json`.
3. Si la notation n'est pas une simple somme des valeurs (`values[i][réponse]`),
   ajoutez une branche dans `computeScore()` (`src/lib/scoring.ts`).
4. Lancez `bun run check`, puis `bun run build` et `bun run smoke`.

Les tests sans items (`items: []`) sont des **fiches d'information** : ils
affichent la description, les limites et les liens, sans questionnaire.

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

- **Tous les tests + questions** (JSON ou CSV) : catalogue complet, options FR/EN et clé de score.
- **Résultats filtrés** (JSON ou CSV) : date, profil, test, score, interprétation.
- **Questions + réponses + scores** (JSON ou CSV) : chaque réponse donnée, question par question.
- **Imprimer** (via la boîte de dialogue du navigateur).

Le JSON des résultats peut être réimporté dans **À propos → Importer des résultats**,
y compris sur une autre machine.

## Déploiement GitHub Pages

`base: './'` est déjà configuré dans `vite.config.ts`, donc le build fonctionne
sous un sous-chemin (`https://user.github.io/auto-test-psy/`).

```bash
bun run build
# puis publier dist/ sur la branche gh-pages, ou via une GitHub Action
```

Avec une action, gardez `dist/` ignoré (comme ici) ; avec une publication manuelle,
poussez `dist/` sur la branche `gh-pages` (`git subtree push --prefix dist origin gh-pages`).

## Provenance et limites

- Page d'origine conservée : `/home/hades/auto-test.html`.
- Les questionnaires citent leurs auteurs et des sources ; plusieurs sont
  protégés par copyright (voir chaque fiche dans l'application).
- Aucune donnée n'est transmise : les profils et résultats restent sur la machine.
