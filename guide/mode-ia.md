# Mode IA

Le bouton « Mode IA », avec le halo de Google et le manche de la loupe arrondi comme les icônes du site, remplace la loupe dans l’en-tête uniquement
en mode détaillé, lorsque `BLOG_AI_ENABLED=true` est défini au build et après acceptation du service
optionnel « Mode IA » (`blog-ai`) dans les préférences de consentement. Sans choix, après refus ou
avec un ancien consentement ne contenant pas ce service, la loupe et la recherche classique restent
actives, même en mode détaillé. Il ouvre la recherche
classique : le champ, les tags et les résultats restent disponibles. La barre arrondie
occupe toute la largeur sur ordinateur comme sur mobile. Aucun contrôle de tri n'est affiché :
les résultats sont classés automatiquement par pertinence.

Un complément IA apparaît **sous les résultats** lorsqu'une question ou une demande d'explication
est détectée localement, après 1,4 seconde sans modification. Les débuts interrogatifs français
(`pourquoi`, `comment`, `quand`, `que`, `quoi`, `quel`, `à quoi`, `qu'est-ce que`, etc.)
déclenchent aussi les questions courtes comme « Pourquoi Gaia », sans ponctuation obligatoire.
Les formes courantes comme « C'est quoi Gaia » sont reconnues ; accents, casse, apostrophes et
traits d'union sont normalisés. Un mot interrogatif isolé ne suffit pas. Un point d'interrogation
final reste un autre indice ; les mots-clés, demandes de recherche d'articles et titres exacts trouvés restent dans
la recherche classique. Cette détection est prudente, mais n'est pas une compréhension parfaite de
l'intention. Aucun appel au modèle n'est utilisé pour classifier la saisie.

La liste s'appuie sur les [mots interrogatifs d'Alloprof](https://www.alloprof.qc.ca/fr/eleves/bv/francais/les-mots-interrogatifs-3e-cycle-f1816p56)
et les [constructions interrogatives de l'OQLF](https://vitrinelinguistique.oqlf.gouv.qc.ca/23383/la-ponctuation/point-dinterrogation/phrase-interrogative-et-emploi-du-point-dinterrogation).
L'absence de ponctuation est une tolérance du champ de recherche, pas une règle d'orthographe.

Modifier la saisie, fermer la modale ou revenir au mode simple annule la demande en cours. Le champ
reste modifiable pendant la génération ; les réponses périmées ne s'affichent pas. Les cinq dernières
réponses sont gardées uniquement en mémoire dans la page pour éviter de repayer une même question.
La fermeture efface la réponse affichée et conserve le texte de recherche.

Retirer le consentement masque la réponse, vide ce cache et annule la requête côté navigateur.
Le choix est vérifié à nouveau juste avant chaque appel, et les changements dans un autre onglet
sont pris en compte. Cela n'annule pas les données déjà reçues par le serveur ou OpenAI.

## Choisir les articles accessibles

Le corpus contient seulement les articles de `src/content/blog` dont `listed` et `ai` ne sont pas
`false`. Les pages du site hors de cette collection ne sont pas indexées. Pour exclure un article
de l’IA tout en le laissant publié et consultable dans Pagefind :

```yaml
listed: true
ai: false
```

`ai` vaut `true` par défaut. Les démonstrations portent explicitement `ai: false` ; `listed: false`
suffit également à exclure un brouillon. Une modification nécessite un nouveau déploiement pour
remplacer le corpus. Cela ne restreint pas l’accès public à l’URL de l’article.

`pnpm build:ai-corpus` génère `.generated/blog-ai-corpus.json`, hors de `dist` et de `public`.
Les identifiants sont ceux du chargeur Astro. Le Markdown, les shortcodes et le texte statique MDX
sont extraits sans exécuter les imports, expressions ou composants MDX. Le contenu produit
dynamiquement par un composant MDX n’est donc pas disponible pour les réponses.

## Fonctionnement et limites

L’API `/api/blog-questions` appelle directement OpenAI avec **GPT-6 Luna**. La clé reste côté serveur.
Chaque question est indépendante ; aucune conversation n’est enregistrée par l’application.
Le titre du complément affiche le logo OpenAI et le nom du modèle, défini avec son identifiant
dans `src/lib/blog-ai-model.mjs` pour garder l’affichage et l’appel API cohérents.
`store: false` est demandé au fournisseur ; cela ne constitue pas une garantie d’absence de toute
conservation technique par OpenAI.

La question est limitée à 1 200 caractères, le contexte à 16 000 caractères, la sortie à 1 024 jetons
et l’appel à 30 secondes, sans réessai automatique. Si le corpus grandit, une recherche lexicale
sélectionne les passages ; elle peut manquer des correspondances par synonymes.

L’IA ne dispose d’aucun outil, accès au dépôt, fichier serveur ou secret. Le serveur fournit les
extraits autorisés et contrôle les identifiants des sources renvoyées. Une référence inconnue
entraîne une abstention. Les réponses sont affichées comme du texte, jamais comme du HTML.
Ces contrôles limitent l’accès aux données ; ils ne garantissent pas qu’une réponse soit toujours
exacte. Les liens permettent de vérifier les articles cités.

## Configuration Vercel

Configurer ces variables dans le projet `cta/ct-blog-cta-li` pour l’environnement voulu :

| Variable                | Valeur                                                  |
| ----------------------- | ------------------------------------------------------- |
| `OPENAI_API_KEY`        | Clé serveur du projet OpenAI de l’organisation Personal |
| `BLOG_AI_RATE_LIMIT_ID` | `blog-questions`                                        |
| `BLOG_AI_ENABLED`       | `true` après configuration des protections              |

La fonction refuse les appels hors de Vercel en production ou si une variable, le corpus ou le
contrôle de limitation manque. `BLOG_AI_ENABLED=false` désactive le serveur et retire le bouton
lors du prochain déploiement.

Commencer en Preview avec une règle en observation : les dépassements de 50 requêtes par
période de 10 minutes sont journalisés sans bloquer les questions. La condition d’environnement
réserve cette règle aux déploiements Preview.

```sh
vercel firewall rules add "Questions du blog (Preview)" \
  --project ct-blog-cta-li --scope cta \
  --condition '{"type":"rate_limit_api_id","op":"eq","value":"blog-questions"}' \
  --condition '{"type":"environment","op":"eq","value":"preview"}' \
  --action rate_limit --rate-limit-window 600 --rate-limit-requests 50 \
  --rate-limit-action log --yes
vercel firewall diff --project ct-blog-cta-li --scope cta
vercel firewall publish --project ct-blog-cta-li --scope cta
```

Après le premier essai et la vérification des requêtes correspondantes dans le Firewall, activer
le refus à partir de 10 requêtes par période de 10 minutes :

```sh
vercel firewall rules update "Questions du blog (Preview)" \
  --project ct-blog-cta-li --scope cta \
  --action rate_limit \
  --rate-limit-window 600 --rate-limit-requests 10 --rate-limit-action rate_limit --yes
vercel firewall diff --project ct-blog-cta-li --scope cta
vercel firewall publish --project ct-blog-cta-li --scope cta
```

Vérifier que chaque diff contient seulement la modification prévue avant de publier. La
publication du Firewall active la configuration du projet, mais la condition `environment=preview`
conserve la portée Preview de cette règle. L’activation en Production nécessite sa propre
validation et l’adaptation de cette condition.

La même règle est vérifiée avec un compteur par adresse IP puis un compteur partagé par région,
avec la même limite. Les compteurs Vercel sont régionaux : il ne s’agit pas d’un plafond financier
global ou d’un quota journalier. Une règle manquante, bloquée ou inaccessible interdit l’appel à
OpenAI. Les réponses de l’API ne sont jamais mises en cache publiquement.

Activer l’exposition automatique des variables système en Preview et en Production : la fonction
vérifie notamment `VERCEL=1` et `NODE_ENV=production` avant tout appel à OpenAI.
Pour une Preview protégée, activer également « Protection Bypass for Automation ».
Le SDK utilise `VERCEL_AUTOMATION_BYPASS_SECRET` côté serveur.
Conserver les protections existantes contre les bots et le blocage géographique. Vérifier en
Preview que le contrôle interne `/.well-known/vercel/rate-limit-api/*` fonctionne avec ces règles
avant activation ; ne pas ajouter d’exclusion générale du Firewall.

Le script `vercel-build` génère le corpus avant le bundling de la fonction Node ; le build Astro le
génère également. `includeFiles` l’ajoute uniquement au paquet serveur de la fonction.

Références : [SDK Firewall](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk),
[compteurs régionaux](https://vercel.com/i/rate-limiting-algorithms),
[build des fonctions Node](https://vercel.com/docs/functions/runtimes/node-js/advanced-node-configuration#custom-build-step-for-node.js).

## Vérification

`pnpm build:test` active l’interface avec les ressources de test. Les tests navigateur
`site-ai-search.spec.ts` simulent les réponses de l’API, sans appel payant. Les tests serveur
vérifient validation, limites, abstention et erreurs avec des dépendances simulées.
`BLOG_AI_ENABLED=false pnpm build:test` permet aussi de vérifier un build sans interface IA.

Un test réel sur Vercel avec une clé reste nécessaire pour valider l’accès au modèle, la
limitation et les réponses générées. Les tests locaux ne prouvent pas ces trois points.
