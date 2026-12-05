# Nombre de mots et temps de lecture

Chaque article affiche sous son titre le nombre de mots et une durée approximative :
« 1 200 mots · Environ 6 min de lecture ». Le calcul se fait au build, sans JavaScript ni suivi
du lecteur. Il est disponible dans les deux modes d’affichage et sur mobile.

## Pourquoi 214 mots par minute ?

Le tableau 5 de [Brysbaert (2019), _How many words do we read per minute?_](https://doi.org/10.1016/j.jml.2019.104047)
rapporte **214 mots/minute pour la lecture silencieuse en français**, sur six études et 215
participants. C’est le repère retenu. Les 238 mots/minute souvent cités dans le résumé concernent
la non-fiction **en anglais**. Le même tableau donne 180 mots/minute pour le français à voix haute,
une tâche différente. Le [texte intégral, tableau 5, p. 20](https://gwern.net/doc/psychology/linguistics/2019-brysbaert.pdf#page=20)
permet de vérifier ces distinctions.

Ce petit ensemble d’études n’est pas un sondage représentatif de la population française.
Le français désigne ici la langue de lecture, pas la nationalité. L’âge, la maîtrise de la langue,
le texte et l’objectif de lecture font varier le résultat : le site affiche donc « Environ ».

Deux vérifications complètent ce choix :

- [Trauzettel-Klosinski et Dietz (2012), IReST](https://doi.org/10.1167/iovs.11-8284)
  mesure la lecture **à voix haute**, chez des adultes de 18 à 35 ans. Ses normes ne conviennent
  donc pas directement à un blog lu silencieusement.
- [Clinton (2019), lecture sur papier et écran](https://doi.org/10.1111/1467-9817.12269)
  ne trouve pas de différence fiable de temps de lecture dans les 14 études mesurant cette durée
  (1 233 participants), tout en trouvant des différences de compréhension. Nous n’ajoutons donc
  pas de coefficient arbitraire pour l’écran. Ce résultat n’est pas une norme propre au français.

## Ce qui est compté

Le compteur analyse le HTML de l’article rendu une seule fois : le Markdown, les shortcodes et
le texte effectivement produit par les composants MDX. Il conserve les titres de section, les
paragraphes, les listes, les tableaux et les légendes. Les balises, URL de liens, commentaires,
scripts, styles, texte masqué explicitement, sommaire, commandes d’interface, blocs de code,
formules MathML et images ne sont pas comptés. Le titre principal et les métadonnées sont hors
du corps analysé. Le code court au milieu d’une phrase reste compté.

La segmentation utilise `Intl.Segmenter("fr")` : les accents et apostrophes françaises sont
respectés ; un mot composé avec trait d’union peut être segmenté en plusieurs mots. Ce choix de
comptage n’est pas une reproduction exacte des protocoles de chaque étude.

La durée est `max(1, ceil(nombreDeMots / vitesse))`. Les images, le code et les équations peuvent
demander du temps même s’ils n’ajoutent pas de mots : pour un article technique, diminuez la
vitesse ou indiquez une durée éditoriale. Aucun supplément universel par image n’est inventé.

## Réglages par article

Les articles existants utilisent automatiquement les valeurs par défaut. `pnpm new:post` écrit
les réglages dans le frontmatter du nouveau brouillon pour les rendre faciles à modifier :

```yaml
reading:
  showWordCount: true
  showTime: true
  wordsPerMinute: 214
  # minutes: 8       # Durée éditoriale, prioritaire sur le calcul automatique
  # wordCount: 1200  # Comptage éditorial, également utilisé pour calculer la durée
```

`reading: false` masque toute la ligne. Les deux options d’affichage permettent de ne garder que
les mots ou la durée. `minutes` est un entier positif ; `wordCount` accepte zéro. Une option
inconnue, une vitesse nulle ou une valeur invalide fait échouer la validation du contenu.

Ces options sont aussi accessibles dès la création :

```sh
pnpm new:post "Mon article" --reading-speed 180
pnpm new:post "Étude technique" --reading-minutes 8
pnpm new:post "Texte relu" --word-count 1200 --no-word-count
pnpm new:post "Annonce" --no-reading-info
```

`--no-reading-time` masque uniquement la durée. `--no-reading-info` ne se combine pas avec
les autres options de lecture. Enlever une valeur forcée rétablit le calcul automatique au build
suivant. Cette fonctionnalité est préparée sur une branche Preview ; sa promotion suit le
parcours habituel de revue et de contrôles.
