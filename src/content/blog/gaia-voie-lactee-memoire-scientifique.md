---
title: "Gaia et la Voie lactée : de la mesure des étoiles à l’archéologie galactique"
description: "Un mémoire scientifique sur l’histoire de Gaia, l’astrométrie, les catalogues DR3 et DR4, la dynamique de la Voie lactée et les limites de l’archéologie galactique."
listed: true
ai: true
tags:
  - astronomie
  - gaia
  - voie-lactee
  - astrophysique
---

Comment reconstituer l’histoire d’une galaxie depuis l’intérieur de son disque, lorsque les étoiles ne livrent que leur
lumière et leur mouvement apparent ? Gaia transforme cette difficulté en un problème de mesure, de statistique et de
dynamique. Ce mémoire suit la chaîne complète : détecter des photons, construire un catalogue, estimer des distances,
reconstruire des mouvements, puis confronter plusieurs histoires possibles de la Voie lactée.

**Mémoire de synthèse — état des sources au 3 décembre 2026.** Les résultats observationnels présentés proviennent des
publications citées. Les démonstrations et expériences numériques sont
pédagogiques ; elles ne constituent pas une nouvelle
analyse du catalogue ni une thèse soutenue. La publication de Gaia DR4, le 2
décembre 2026, est intégrée à cette version.

![Carte panoramique du ciel créée à partir des mesures de Gaia EDR3 : le disque de la Voie lactée traverse l’image, avec des
bandes sombres dues à la poussière.](./images/gaia/ciel-edr3.png)

_Carte du ciel en luminosité et en couleur, issue de Gaia EDR3 : il s’agit
d’une reconstruction à partir de mesures, pas d’une
photographie unique._ Crédit : ESA/Gaia/DPAC ; A. Moitinho. [Source
ESA](https://www.esa.int/media/the-colour-of-the-sky-from-gaia-s-early-data-release-3), [CC BY-SA 3.0
IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/).

## Résumé scientifique

La mission Gaia a fait de l’astrométrie un outil central de l’astrophysique
galactique. Son apport ne réside pas uniquement
dans le nombre d’objets observés : la cohérence des positions, mouvements,
mesures photométriques et informations
spectroscopiques permet de poser des questions communes à des populations stellaires très différentes. Le catalogue relie
ainsi géométrie, évolution stellaire et gravitation.

La proposition défendue ici est méthodologique. Une carte d’étoiles n’est jamais directement une carte de masse, une
distribution de vitesses n’est jamais automatiquement à l’équilibre, et une ressemblance entre orbites ne prouve pas une
origine commune. Pour passer de l’observation à l’histoire galactique, il faut expliciter les transformations, leurs
incertitudes et la sélection des objets. La qualité d’une conclusion se mesure autant à sa résistance aux hypothèses
alternatives qu’à la précision affichée de ses paramètres.

Le texte articule trois niveaux. Le premier concerne la construction instrumentale et mathématique des observables. Le
deuxième examine les modèles qui traduisent ces observables en propriétés physiques. Le troisième confronte ces modèles à des
résultats marquants : vestiges de fusions, structures hors équilibre, refroidissement des naines blanches et compagnons
compacts. Un protocole reproductible termine cette progression, avec une expérience numérique entièrement synthétique.

## 1. La Voie lactée, un système observé de l’intérieur

Une galaxie lointaine se présente comme une projection extérieure : sa forme globale peut être reconnaissable alors que ses
étoiles individuelles restent difficiles à distinguer. Pour la Voie lactée, la situation s’inverse. Beaucoup d’étoiles sont
résolues, mais l’observateur est plongé dans le système qu’il tente de cartographier. Deux étoiles proches sur le ciel peuvent
être séparées par une grande distance ; deux étoiles voisines dans l’espace peuvent posséder des trajectoires très
différentes.

Cette distinction entre angle, distance et mouvement organise toute l’enquête. Une direction céleste fournit deux coordonnées.
La distance complète une position tridimensionnelle. Deux composantes du mouvement propre et une vitesse le long de la ligne
de visée permettent ensuite, après changement de référentiel, de construire une vitesse tridimensionnelle. Ces six coordonnées
définissent un point de l’espace des phases ; elles ne donnent pas directement l’âge, la masse ni la composition chimique de
l’étoile.

La Galaxie rassemble un disque stellaire, du gaz, de la poussière, une région centrale structurée par une barre, un halo
stellaire et une distribution de matière gravitationnelle plus étendue. Ces composantes ne constituent pas des boîtes
indépendantes. Le gaz forme de nouvelles étoiles ; les étoiles restituent une partie de leur matière ; les structures non
axisymétriques redistribuent du moment cinétique ; les galaxies satellites perturbent l’ensemble.

Le disque mince et le disque épais sont des descriptions utiles de populations dont les distributions verticales, les
vitesses, les âges et les abondances diffèrent. Leur définition dépend toutefois du critère retenu. Une séparation géométrique
n’est pas identique à une séparation chimique. Attribuer une étoile à une population exige donc de préciser la règle de
classement plutôt que de transformer une étiquette descriptive en propriété intrinsèque incontestable.

La poussière complique encore la représentation. Une région apparemment pauvre en étoiles peut être intrinsèquement peu
peuplée, obscurcie, trop lointaine ou mal échantillonnée. Une carte de comptages mélange ces effets. L’astronomie galactique
moderne doit donc construire simultanément une description de la population et une description de ce que l’instrument pouvait
effectivement observer.

## 2. De l’astrométrie ancienne à une expérience spatiale

L’astrométrie mesure des positions et leurs variations. Son histoire comporte un changement conceptuel décisif : les petites
variations angulaires ne sont plus seulement des corrections apportées à un atlas, mais des informations physiques. Le
déplacement annuel apparent d’une étoile peut révéler sa distance ; une dérive persistante renseigne sur son mouvement ; une
oscillation supplémentaire peut signaler un compagnon.

Les mesures au sol rencontrent une atmosphère variable, une couverture géographique incomplète et des difficultés de
raccordement entre régions du ciel. Un observatoire spatial réduit certaines de ces contraintes, sans supprimer les problèmes
de calibration. L’absence de turbulence ne garantit pas la stabilité des détecteurs, de la géométrie optique ou du pointage.

Hipparcos, lancé par l’ESA en 1989, a établi l’intérêt de l’astrométrie spatiale globale. Gaia prolonge cette ambition avec
une couverture beaucoup plus vaste et plusieurs types de mesures complémentaires. Le passage d’une mission à l’autre
représente aussi une évolution du traitement : la précision scientifique dépend d’un système associant satellite,
calibrations, calculs distribués et validation. [ESA, histoire de l’astrométrie
spatiale](https://www.esa.int/content/view/full/416406).

Le projet Gaia est proposé en 1993, sélectionné par l’ESA en 2000, puis entre dans sa réalisation industrielle en 2006. Son
nom conserve la trace d’un concept initial fondé sur l’interférométrie ; l’instrument finalement construit repose sur
l’imagerie directe. Cette différence rappelle qu’un nom de mission n’est pas une description technique suffisante de son
architecture. [Gaia Collaboration, présentation de la mission, 2016](https://arxiv.org/html/1609.04153v1).

La continuité historique n’est donc pas simplement une course au nombre d’étoiles. Elle transforme ce que signifie une mesure
collective : les observations de nombreuses directions sont liées pour construire un référentiel commun, et les paramètres
instrumentaux sont estimés conjointement avec les paramètres des sources. Le catalogue est le résultat de cette résolution
globale.

## 3. Chronologie : le satellite et les catalogues n’ont pas la même horloge

| Date              | Étape                              | Signification scientifique                                              |
| ----------------- | ---------------------------------- | ----------------------------------------------------------------------- |
| 19 décembre 2013  | Lancement de Gaia                  | Début du voyage et des opérations spatiales.                            |
| Juillet 2014      | Début du relevé scientifique       | Installation de la série temporelle utilisée dans les catalogues.       |
| 14 septembre 2016 | Gaia DR1                           | Première publication de données.                                        |
| 25 avril 2018     | Gaia DR2                           | Nouvelle étape majeure de l’astrométrie et de la cinématique.           |
| 3 décembre 2020   | Gaia EDR3                          | Publication anticipée centrée sur l’astrométrie et la photométrie.      |
| 13 juin 2022      | Gaia DR3                           | Extension importante des produits spectroscopiques et astrophysiques.   |
| 10 octobre 2023   | Focused Product Release            | Produits ciblés complémentaires.                                        |
| 15 janvier 2025   | Fin des observations scientifiques | Arrêt de l’acquisition scientifique régulière.                          |
| 27 mars 2025      | Fin des opérations du satellite    | Passivation après transfert vers une orbite héliocentrique de retraite. |
| 2 décembre 2026   | Gaia DR4                           | Publication fondée sur 66 mois d’observations.                          |

Les dates des premières publications et du lancement sont récapitulées dans la [fiche de mission de
l’ESA](https://www.esa.int/articles/about-us/directorates/science/gaia/gaia-factsheet). La [fin des
observations](https://www.esa.int/articles/about-us/directorates/science/gaia/last-starlight-for-ground-breaking-gaia) et la
[fin des
opérations](https://www.esa.int/articles/about-us/directorates/operations/farewell-gaia-spacecraft-operations-come-to-an-end)
correspondent à deux événements distincts. La [publication de
DR4](https://www.esa.int/articles/about-us/directorates/science/gaia/gaia-unveils-two-billion-star-map-of-our-galaxy-and-beyond)
est postérieure aux deux.

Le décalage entre observation et publication n’est pas un temps mort. Les mesures doivent être identifiées, calibrées et
reliées ; les solutions doivent être comparées à des références indépendantes ; les anomalies doivent être documentées. Un
nouveau traitement peut modifier l’interprétation de photons collectés plusieurs années auparavant.

Il faut ainsi distinguer quatre dates dans une analyse : la période des observations, l’époque de référence des paramètres, la
publication du catalogue et la date d’extraction des données. Confondre ces dates peut produire des appariements erronés,
surtout pour les étoiles dont le mouvement propre est important.

![Photographie de Gaia en salle blanche à Kourou pendant un essai de déploiement de son grand bouclier solaire, avec les
équipements de support au sol.](./images/gaia/bouclier-kourou.jpg)

_Gaia lors d’un essai de déploiement de son bouclier solaire à Kourou, le 10 octobre 2013._ © ESA–M. Pedoussaut, 2013.
[Photographie originale](https://www.esa.int/media/deployment-of-gaia-s-dsa-en-155189), reproduite à des fins éditoriales
selon la [licence ESA](https://www.esa.int/terms-and-conditions/terms-and-conditions-for-images-and-videos).

## 4. Une machine à comparer des directions

Gaia observait depuis le voisinage du point de Lagrange Soleil–Terre L2, avec une géométrie thermique favorable à la stabilité
instrumentale. Ses deux télescopes, d’ouverture rectangulaire de 1,45 × 0,50 m, partageaient un plan focal. Leurs directions
étaient séparées par un angle de base nominal de 106,5°. Le plan focal comprenait 106 CCD et environ 938 millions de pixels.
[Description technique de Gaia](https://arxiv.org/html/1609.04153v1).

L’intérêt de deux champs de vision éloignés est géométrique. Une mesure relative à des étoiles immédiatement voisines laisse
certaines déformations globales difficiles à distinguer. Relier des régions éloignées, puis répéter ces liaisons sous
différentes orientations, fournit des contraintes complémentaires sur l’ensemble de la sphère céleste.

La rotation de six heures organise le balayage, tandis que l’évolution de l’orientation de l’axe répartit les passages sur le
ciel. Cette répétition n’est pas uniforme : le nombre de transits et leur orientation varient avec la direction observée. La
loi de balayage devient donc une partie de la réponse instrumentale et de la fonction de sélection. [Fabricius et al.,
prétraitement des observations, 2016](https://www.aanda.org/articles/aa/pdf/2016/11/aa28643-16.pdf).

Les CCD fonctionnent en intégration à décalage temporel : les charges sont déplacées en synchronisation avec les images
stellaires. Le signal est ainsi accumulé pendant le passage. Il faut ensuite déterminer le centre de l’image, estimer le fond
et corriger les effets liés aux détecteurs. L’intensité du signal, la couleur de la source et la présence de voisins modifient
la difficulté de cette estimation.

L’astrométrie, la photométrie large bande, les spectres basse résolution BP/RP et le spectromètre de vitesse radiale RVS
apportent des informations différentes. Ils n’observent pas tous les mêmes objets avec la même qualité. La présence d’une
source dans le catalogue principal ne garantit donc ni une vitesse radiale, ni un spectre exploitable, ni un âge fiable.

## 5. Du photon aux cinq paramètres astrométriques

Pour une source décrite comme unique, la solution astrométrique usuelle comporte deux coordonnées de position, une parallaxe
et deux composantes du mouvement propre. Certaines solutions nécessitent un paramètre supplémentaire lié à la couleur
instrumentale ; d’autres modèles traitent explicitement les systèmes multiples. Une étoile physique et un modèle astrométrique
de source unique ne sont pas des notions équivalentes.

On peut représenter schématiquement une observation projetée le long du balayage par une relation linéarisée. Cette écriture
n’est pas le logiciel de réduction de Gaia : elle isole les dépendances nécessaires pour comprendre l’inférence.

$$
\begin{aligned}y_i &= \mathbf a_i\cdot\mathbf x_0 + \mathbf b_i\cdot\boldsymbol\mu\,(t_i-t_0)\\
 &\quad + P_i\varpi+c_i+\varepsilon_i\end{aligned}
$$

Ici, $$\mathbf x_0$$ représente la position à l’époque de référence, $$\mu$$ le mouvement propre, $$P_i$$ le facteur de
parallaxe, $$c_i$$ les contributions de calibration et $$\varepsilon_i$$ le résidu. Les coefficients $$\mathbf a_i$$ et
$$\mathbf b_i$$ dépendent de la géométrie du passage. Les paramètres doivent être exprimés dans des unités compatibles avec la
projection observée.

Une série de mesures sur quelques jours peut contraindre une position sans bien séparer mouvement propre et parallaxe. Une
série plus longue, répartie sur les saisons et les orientations, apporte une information différente. Le nombre de mesures ne
résume donc pas leur pouvoir de contrainte : leur calendrier et leur géométrie comptent aussi.

Sous une approximation linéaire et des erreurs gaussiennes, un ajustement pondéré s’écrit comme un problème matriciel. Si
$$A$$ est la matrice de conception et $$C$$ la covariance des mesures, l’information sur les paramètres est portée par
$$A^\mathsf T C^{-1} A$$.

$$
\begin{aligned}\chi^2 &= (\mathbf y-A\boldsymbol\theta)^\mathsf{T}C^{-1}(\mathbf y-A\boldsymbol\theta)\\
 \operatorname{Cov}(\boldsymbol\theta)&\simeq(A^\mathsf{T}C^{-1}A)^{-1}\end{aligned}
$$

La seconde relation suppose que le modèle est localement identifiable et que la matrice peut être inversée. Elle ne
comptabilise pas automatiquement les erreurs de modèle, les calibrations mal connues ou les observations contaminées. Une
petite erreur formelle peut donc coexister avec un biais physique important.

Les paramètres du pointage et ceux des sources sont couplés. Si une dérive instrumentale ressemble à un mouvement collectif
d’étoiles, le traitement doit disposer d’informations supplémentaires pour les séparer. Les objets extragalactiques
contribuent à l’ancrage du référentiel ; leur immense distance rend leur parallaxe négligeable à cette échelle, mais leur
structure apparente et leurs variations restent des sujets de contrôle.

Enfin, la précision astrométrique exige de modéliser la propagation de la lumière et le mouvement de l’observateur.
L’aberration et la déviation gravitationnelle ne sont pas des raffinements facultatifs lorsqu’on cherche de très petits
angles. Une coordonnée de catalogue appartient à un référentiel et à une convention temporelle : elle ne flotte pas
indépendamment de ces choix.

## 6. La distance : une inférence, pas une simple colonne inversée

La parallaxe géométrique décrit le changement de direction associé au déplacement annuel de l’observateur. Avec la parallaxe
en secondes d’arc et la distance en parsecs, la relation idéale est $$d=1/\varpi$$. Avec la parallaxe en millisecondes d’arc,
elle devient $$d(\mathrm{pc})=1000/\varpi(\mathrm{mas})$$. Le parsec est précisément construit à partir de cette géométrie.

Cette identité entre grandeurs vraies ne signifie pas que l’inverse d’une mesure bruitée soit un estimateur universellement
satisfaisant. L’inversion est non linéaire : une distribution symétrique en parallaxe ne devient pas une distribution
symétrique en distance. Si les mesures approchent zéro, la transformation produit une longue queue et devient particulièrement
instable.

Une parallaxe mesurée négative n’implique aucune distance physique négative. Elle peut résulter d’un signal faible noyé dans
le bruit d’un ajustement autorisant des résidus des deux signes. L’éliminer systématiquement modifie l’échantillon observé et
peut déplacer les statistiques d’une population. [Luri et al., utiliser les parallaxes Gaia,
2018](https://arxiv.org/html/1804.09376v2).

Une approche bayésienne conserve la vraisemblance dans l’espace de la mesure. Pour une erreur gaussienne et un décalage de
zéro $$z_\varpi$$, un modèle pédagogique est :

$$
\begin{gathered}p(d\mid\varpi_{\mathrm{obs}})\propto p(d)\exp\!\left[-\frac{(\varpi_{\mathrm{obs}}-1/d-z_\varpi)^2}{2\sigma_\varpi^2}\right]\\
 d>0,\qquad d\text{ en kpc, parallaxes en mas}\end{gathered}
$$

Le choix d’un a priori $$p(d)$$ exprime une connaissance sur la distribution des distances avant la mesure considérée. Il doit
être discuté, pas caché. Un modèle simple de densité décroissante utilise $$p(d)\propto d^2\exp(-d/L)$$ : le facteur $$d^2$$
vient du volume d’une coquille sphérique, tandis que l’exponentielle impose une décroissance à grande distance. Ce modèle est
utile pour apprendre ; il ne décrit pas à lui seul toute la Voie lactée. [Bailer-Jones, estimation des distances,
2015](https://arxiv.org/abs/1507.02105).

La figure suivante calcule trois distributions à partir de mesures fictives. Elle fixe $$L=1{,}35\,\mathrm{kpc}$$ et
$$z_\varpi=0$$, uniquement pour rendre l’effet du bruit visible. Les distances sont intégrées sur une grille finie, de 0,01 à
30 kpc ; les résultats numériques sont donc ceux de cette expérience définie, pas ceux d’un catalogue Gaia.

![Trois distributions de distance calculées à partir de parallaxes fictives : une mesure précise donne un pic étroit, une
mesure incertaine une distribution étendue, et une parallaxe négative conserve une distribution de distances
positives.](./images/gaia/parallaxe-distance.png)

_Figure 1 — Expérience synthétique. Le trait plein représente la densité postérieure normalisée ; la zone colorée contient
l’intervalle entre les quantiles 16 % et 84 %. Le trait vertical discontinu donne la médiane. Les trois panneaux ont des
échelles verticales différentes. Aucune courbe n’est une observation Gaia._ Le [script de calcul et de
tracé](/downloads/gaia-distance-demo.py) est fourni pour reproduire la figure.

Cette expérience invite à poser une question plus utile que « quelle est la distance exacte ? » : quelle plage de distances
reste compatible avec la mesure et le modèle ? À fort rapport signal sur bruit, différents a priori raisonnables peuvent
donner des réponses proches. À faible rapport signal sur bruit, leur influence devient visible et doit entrer dans l’analyse
de sensibilité.

Un résultat scientifique robuste peut alors être une distribution, une médiane accompagnée d’un intervalle, ou une probabilité
d’appartenance à une région. Réduire immédiatement cette information à un seul nombre fait perdre une partie de ce que les
données autorisent réellement à conclure.

## 7. Covariances, biais et précision collective

La matrice de covariance astrométrique relie les incertitudes des positions, de la parallaxe et des mouvements propres.
Lorsqu’on transforme ces paramètres en coordonnées cartésiennes ou en vitesses, ces corrélations se propagent. Les ignorer
revient à modifier la forme de la région d’incertitude avant même de comparer les étoiles à un modèle.

Pour une transformation suffisamment régulière autour du point considéré, la propagation linéaire emploie la jacobienne $$J$$.
Si $$C_x$$ est la covariance des paramètres initiaux, on obtient approximativement $$C_y=JC_xJ^\mathsf T$$. Une transformation
fortement non linéaire, notamment l’inversion d’une parallaxe peu significative, appelle plutôt un calcul sur des échantillons
de la distribution jointe.

Il faut distinguer dispersion aléatoire et erreur commune. Considérons un groupe de $$N$$ étoiles dont les parallaxes mesurées
contiennent un bruit indépendant de variance $$\sigma^2$$ et un décalage partagé de variance $$\tau^2$$. La variance de la
moyenne est alors :

$$
\operatorname{Var}(\text{moyenne})=\frac{\sigma^2}{N}+\tau^2
$$

Augmenter $$N$$ réduit le premier terme, mais pas le second. Un amas contenant beaucoup d’étoiles peut donc offrir une
précision formelle spectaculaire tout en restant limité par une calibration collective. Cet exemple élémentaire explique
pourquoi la taille d’un catalogue ne suffit pas à garantir l’exactitude d’une mesure moyenne.

Dans EDR3, le biais de parallaxe dépend notamment de la magnitude, de la couleur, de la latitude écliptique et du type de
solution. Une correction constante universelle ne représente pas cette structure. Les corrections EDR3/DR3 ne doivent pas être
appliquées automatiquement à DR4 : chaque publication possède son propre traitement et sa documentation. [Lindegren et al.,
biais de parallaxe EDR3, 2021](https://arxiv.org/abs/2012.01742).

Les indicateurs de qualité aident à repérer des ajustements problématiques. Ils ne constituent pas des verdicts
astrophysiques. Une mauvaise adéquation au modèle de source unique peut signaler une contamination, un défaut instrumental ou
une multiplicité réelle. Inversement, un indicateur acceptable ne prouve pas l’absence de compagnon. Un seuil doit être motivé
par la question scientifique et accompagné d’une étude de la population qu’il retire.

## 8. La lumière complète la géométrie

La luminosité intrinsèque d’une étoile ne se confond pas avec le flux reçu. Dans le modèle isotrope le plus simple, sans
extinction, le flux décroît comme l’inverse du carré de la distance. La photométrie transforme habituellement les rapports de
flux en différences de magnitude, ce qui conduit au module de distance.

$$
\begin{aligned}F&=\frac{L}{4\pi d^2}\\
M_G&=G-5\log_{10}\!\left(\frac{d}{10\,\mathrm{pc}}\right)-A_G\end{aligned}
$$

La première relation emploie une luminosité et un flux définis de manière cohérente, bolométriques ou dans une bande adaptée.
Dans la seconde, $$G$$ est la magnitude apparente Gaia, $$M_G$$ la magnitude absolue dans cette bande et $$A_G$$ l’extinction
correspondante. Employer une extinction dans une autre bande sans conversion introduirait une incohérence.

Un diagramme couleur–magnitude organise les étoiles selon leur couleur et leur luminosité estimée. On y reconnaît des
populations associées à des états évolutifs différents. Mais une position dans ce plan dépend simultanément de la masse, de
l’âge, de la composition, de l’extinction et d’une éventuelle multiplicité non résolue. Ce n’est pas une machine attribuant
automatiquement un âge unique à chaque point.

Pour deux étoiles identiques non résolues, le flux total double. Le décalage de magnitude vaut
$$-2{,}5\log_{10}2\simeq-0{,}753$$. Ce calcul élémentaire explique pourquoi une population binaire peut se situer au-dessus
d’une séquence d’étoiles uniques, sans que chaque objet soit intrinsèquement plus évolué. Le déplacement de couleur dépend,
lui, du rapport des flux dans les différentes bandes.

Les diagrammes produits avec Gaia DR2 ont montré de nombreuses structures fines, notamment dans les séquences stellaires et
les populations de naines blanches. Leur interprétation relie les mesures astrométriques aux modèles d’évolution et aux
propriétés des populations. [Gaia Collaboration, diagrammes de Hertzsprung–Russell observationnels,
2018](https://arxiv.org/abs/1804.09378).

La poussière atténue et rougit la lumière. Une étoile chaude obscurcie peut ainsi ressembler, dans certaines observables, à
une étoile plus froide moins obscurcie. Les paramètres astrophysiques nécessitent une combinaison d’informations et de
modèles. Le système Apsis de DR3 fournit ces inférences, avec des hypothèses et des domaines de validité documentés. [Creevey
et al., méthodes et produits Apsis, 2023](https://doi.org/10.1051/0004-6361/202243688).

## 9. Lire les catalogues sans mélanger leurs populations

DR3 repose sur 34 mois d’observations et reprend l’astrométrie ainsi que la photométrie large bande d’EDR3. Il enrichit cette
base avec, notamment, plus de 33 millions de vitesses radiales et environ 220 millions de spectres moyens BP/RP. Les
différents produits ne correspondent pas au même ensemble de sources. [Gaia Collaboration, contenu et propriétés de DR3,
2023](https://arxiv.org/abs/2208.00211).

Une analyse des seules étoiles avec vitesse radiale ne porte donc pas sur un sous-échantillon aléatoire de tout le catalogue.
La luminosité, la couleur, la qualité des observations et les critères de traitement interviennent. Comparer directement sa
distribution à celle de toutes les sources sans tenir compte de cette sélection peut produire une interprétation physique
artificielle.

DR4, publié le 2 décembre 2026, utilise 66 mois d’observations, du 25 juillet 2014 au 20 janvier 2020. Sa documentation
distingue environ 2,8 milliards de sources traitées et environ 2 milliards de sources de haute qualité dans `gaia_source`,
dont 85 millions possèdent une vitesse radiale valide. Les produits temporels et les images par époque enrichissent fortement
les possibilités d’analyse. Il ne faut donc pas résumer ces chiffres à « 2,8 milliards d’étoiles confirmées ». [Documentation
officielle DR4](https://gea.esac.esa.int/archive/documentation/GDR4/).

Le centre partenaire [Gaia@AIP](https://gaia.aip.de/cms/data/catalogues/) confirme la disponibilité de DR4. Cette publication
très récente appelle une lecture attentive de ses tables, de ses modèles consolidés et de ses problèmes connus. La nouveauté
du catalogue ne rend pas les travaux antérieurs caducs ; elle permet de les réexaminer avec une information différente.

Enfin, les identifiants de source ne doivent pas être assimilés à des noms éternels indépendants du traitement. Une
comparaison entre publications doit utiliser les correspondances et les critères recommandés pour ces versions. La proximité
angulaire seule peut être insuffisante lorsqu’une étoile se déplace ou qu’une source a été résolue différemment.

## 10. La fonction de sélection fait partie du modèle

Notons $$S(\mathbf x)$$ la probabilité qu’un objet de propriétés vraies $$\mathbf x$$ entre dans l’échantillon analysé. Même
si la population physique suit une distribution simple $$f(\mathbf x)$$, la distribution observée est modifiée par $$S(\mathbf
x)$$ et par les erreurs de mesure. Le catalogue analysé est donc une population filtrée et brouillée.

$$
p(\mathbf y\mid\boldsymbol\theta,\text{sélection})=\frac{\int p(\mathbf y\mid\mathbf x)\,S(\mathbf x)\,f(\mathbf x\mid\boldsymbol\theta)\,\mathrm d\mathbf x}{\int S(\mathbf x)\,f(\mathbf x\mid\boldsymbol\theta)\,\mathrm d\mathbf x}
$$

Cette écriture suppose que la sélection est représentable dans l’espace latent choisi. Si les coupes sont appliquées aux
mesures bruitées, leur probabilité doit être calculée dans cet espace observé. La normalisation dépend des paramètres
$$\theta$$ ; l’omettre peut changer l’estimateur, même quand les mêmes étoiles sont conservées.

Un exemple suffit à comprendre l’enjeu. Dans une population fictive où toutes les étoiles ont la même luminosité, une limite
de flux favorise les distances proches. Si la luminosité varie, les objets plus lumineux restent visibles plus loin. Une
relation apparente entre distance et type stellaire peut donc provenir en partie de la sélection, avant toute différence de
formation ou de dynamique.

Les coupes de qualité ajoutent une seconde sélection. Retirer les sources mal ajustées peut améliorer certaines mesures tout
en diminuant la représentation des binaires, des champs denses ou des objets faibles. L’analyse doit conserver la trace des
coupes et examiner si la conclusion dépend de leur sévérité.

La validation DR3 documente précisément des difficultés de contamination, de sélection de produits et de paramètres dépendants
des modèles. Elle montre pourquoi une colonne disponible n’est pas une colonne universellement fiable pour tous les usages.
[Babusiaux et al., validation du catalogue, 2023](https://arxiv.org/html/2206.05989v1).

Une stratégie raisonnable consiste à simuler des populations, à leur appliquer les erreurs et la sélection prévues, puis à
vérifier si la méthode retrouve les paramètres injectés. Ce test ne prouve pas que le modèle simulé est le vrai ; il détecte
cependant des incohérences que l’ajustement des seules données observées pourrait masquer.

## 11. De l’astrométrie à l’espace des phases

La dynamique galactique cherche à relier la distribution des étoiles à la gravitation qui organise leurs mouvements. Gaia
fournit une partie des coordonnées nécessaires à cette reconstruction : positions angulaires, parallaxes et mouvements
propres, complétés par des vitesses radiales pour un sous-ensemble des sources. Un catalogue astrométrique ne constitue donc
pas automatiquement un relevé complet à six dimensions. La distinction entre ces produits est explicitée dans la [présentation
scientifique de Gaia DR3](https://doi.org/10.1051/0004-6361/202243940).

Pour une étoile située à la distance d, les mouvements propres deviennent des vitesses tangentielles selon :

$$
\begin{aligned}v_\alpha&=k\,d\,\mu_{\alpha *},&v_\delta&=k\,d\,\mu_\delta\\
 k&=4{,}74047\,\frac{\mathrm{km\,s^{-1}}}{\mathrm{kpc\,mas\,an^{-1}}},&\mu_{\alpha *}&=\mu_\alpha\cos\delta\end{aligned}
$$

Ici, α désigne l’ascension droite, δ la déclinaison et μ leurs dérivées temporelles, exprimées en millisecondes d’arc par an.
La distance d est exprimée en kiloparsecs. Le facteur cos δ transforme la variation de longitude céleste en déplacement
angulaire sur le ciel. La vitesse barycentrique devient :

$$
\begin{aligned}\mathbf v_{\mathrm{bar}}&=v_r\mathbf e_r+v_\alpha\mathbf e_\alpha+v_\delta\mathbf e_\delta\\
\mathbf v_{\mathrm G}&=\mathbf v_{\mathrm B}+Q\mathbf v_{\mathrm{bar}}\end{aligned}
$$

Les vecteurs unitaires $$\mathbf e_r$$, $$\mathbf e_\alpha$$ et $$\mathbf e_\delta$$ forment la base locale de visée ; $$v_r$$ est la vitesse radiale, positive pour un
éloignement. Q est la matrice orthogonale qui tourne les composantes cartésiennes équatoriales vers les axes galactocentriques
choisis, tandis que $$\mathbf v_{\mathrm B}$$ représente le mouvement du barycentre du Système solaire dans ce référentiel. Une convention d’axes et
une vitesse solaire différentes modifient les composantes obtenues. Elles doivent accompagner chaque résultat publié.

La transformation est non linéaire dès que la distance provient de la parallaxe. Inverser systématiquement une parallaxe
bruitée ne produit pas un estimateur universellement satisfaisant. Une parallaxe mesurée négative reste une observation
exploitable dans une vraisemblance, sans correspondre à une distance physique négative. Les recommandations de [Luri et
collaborateurs](https://arxiv.org/abs/1804.09376) expliquent notamment le traitement des covariances astrométriques.

Une procédure cohérente propage une distribution jointe des observables vers les positions et les vitesses. Elle conserve
ainsi les corrélations entre distance et vitesse tangentielle. En l’absence de vitesse radiale, on peut intégrer sur cette
inconnue dans un modèle probabiliste ; lui attribuer arbitrairement zéro créerait une population cinématique artificielle.

## 12. Le potentiel gravitationnel et la masse qu’il représente

Dans l’approximation newtonienne, une étoile répond au gradient du potentiel gravitationnel Φ :

$$
\begin{aligned}\mathbf a&=-\nabla\Phi\\
\nabla^2\Phi&=4\pi G\rho_{\mathrm{tot}}\end{aligned}
$$

a est l’accélération, G la constante gravitationnelle et $$\rho_{\mathrm{tot}}$$ la densité totale de masse. Le potentiel possède les dimensions
d’une vitesse au carré ; son gradient possède celles d’une accélération. Ajouter une constante à Φ ne change aucune
trajectoire. Les mouvements contraignent donc des différences de potentiel et des forces, sous des hypothèses dynamiques,
plutôt qu’une valeur absolue de Φ.

En coordonnées cylindriques galactocentriques, R est le rayon, φ l’azimut et z la hauteur au-dessus du plan médian. Dans un
potentiel axisymétrique, la vitesse circulaire dans ce plan vérifie :

$$
v_c^2(R)=R\,\frac{\partial\Phi(R,0)}{\partial R}
$$

Cette définition correspond à une orbite circulaire idéale. Elle ne signifie pas que chaque étoile située au rayon R possède
cette vitesse. Une population à forte dispersion peut tourner en moyenne plus lentement, sa distribution de mouvements
contribuant à son équilibre radial.

Déduire une masse enfermée par $$M(<R)=Rv_c^2/G$$ exige en outre une symétrie sphérique. Cette formule ne s’applique pas
directement à un disque aplati : sa gravitation dépend aussi de la matière située à des rayons supérieurs. Confondre courbe de
rotation et profil sphérique transforme une hypothèse géométrique en faux résultat observationnel.

L’étude de [Eilers et collaborateurs](https://arxiv.org/abs/1810.09466) illustre une reconstruction de courbe de rotation à
partir de traceurs stellaires et de l’équation de Jeans. Elle distingue l’incertitude statistique de plusieurs contributions
systématiques et écarte la région centrale fortement influencée par la barre. Ce choix rappelle que la validité spatiale du
modèle fait partie du résultat.

## 13. De Boltzmann aux équations de Jeans

La fonction de distribution $$f(\mathbf x,\mathbf v,t)$$ décrit le nombre d’étoiles par élément de volume de l’espace des phases. x est le vecteur
position, v le vecteur vitesse et t le temps. Pour une population dont les rencontres individuelles sont négligeables sur la
durée étudiée, elle satisfait l’équation de Boltzmann sans collisions :

$$
\frac{\partial f}{\partial t}+\mathbf v\cdot\nabla_{\mathbf x}f-\nabla_{\mathbf x}\Phi\cdot\nabla_{\mathbf v}f=0
$$

Le mot « sans collisions » ne supprime pas la gravitation collective. Il signifie que l’évolution est décrite par un champ
moyen plutôt que par une succession de déviations à deux corps. Cette approximation est adaptée à de nombreux problèmes du
disque galactique, sans s’étendre automatiquement aux systèmes stellaires très denses.

Intégrer cette équation sur les vitesses donne une hiérarchie d’équations pour les moments de f. La densité numérique des
traceurs est $$\nu=\int f\,\mathrm d^3v$$. Elle ne doit pas être confondue avec $$\rho_{\mathrm{tot}}$$ : les étoiles sélectionnées échantillonnent la gravitation
sans représenter toute la masse.

### Équilibre radial

Sous stationnarité et axisymétrie, le moment radial s’écrit :

$$
\begin{aligned}&\frac{\partial(\nu\langle v_R^2\rangle)}{\partial R}+\frac{\partial(\nu\langle v_Rv_z\rangle)}{\partial z}\\
&\quad+\frac{\nu}{R}\left(\langle v_R^2\rangle-\langle v_\phi^2\rangle\right)=-\nu\frac{\partial\Phi}{\partial R}\end{aligned}
$$

Les crochets désignent une moyenne locale sur la population. $$v_R$$, $$v_\phi$$ et $$v_z$$ sont respectivement les composantes radiale,
azimutale et verticale de la vitesse galactocentrique. Au plan médian, isoler la force donne :

$$
\begin{aligned}v_c^2={}&\langle v_\phi^2\rangle-\langle v_R^2\rangle\\
&-\frac{R}{\nu}\frac{\partial(\nu\langle v_R^2\rangle)}{\partial R}\\
&-\frac{R}{\nu}\frac{\partial(\nu\langle v_Rv_z\rangle)}{\partial z}\end{aligned}
$$

Le second moment azimutal comprend la rotation moyenne et la dispersion : $$\langle v_\phi^2\rangle=\langle v_\phi\rangle^2+\sigma_\phi^2$$. Le terme croisé traduit
l’inclinaison de la distribution des vitesses dans le plan méridien. Le négliger demande une justification ; sa moyenne nulle
dans le plan n’impose pas une dérivée verticale nulle.

### Équilibre vertical

Le moment vertical, avec les mêmes hypothèses, devient :

$$
\frac1R\frac{\partial[R\nu\langle v_Rv_z\rangle]}{\partial R}+\frac{\partial[\nu\langle v_z^2\rangle]}{\partial z}=-\nu\frac{\partial\Phi}{\partial z}
$$

Si le mouvement vertical moyen s’annule et si le terme radial croisé est négligeable, on obtient :

$$
K_z=-\frac{\partial\Phi}{\partial z}\simeq\frac1\nu\frac{\mathrm d(\nu\sigma_z^2)}{\mathrm dz}
$$

$$K_z$$ est négatif au-dessus d’un plan attractif ; $$\sigma_z$$ représente la dispersion verticale. La force dépend à la fois du gradient
de densité et de celui de dispersion. Les moments seuls ne ferment pas toute la hiérarchie de Boltzmann : plusieurs fonctions
de distribution peuvent partager les mêmes moyennes et dispersions. Un ajustement de Jeans réussi ne démontre donc ni
l’unicité du potentiel ni l’équilibre réel des traceurs.

## 14. Une expérience numérique entièrement hypothétique

Considérons une population fictive, construite uniquement pour examiner les dimensions et les hypothèses précédentes. Aucune
valeur de cet exemple n’est présentée comme une mesure de Gaia. Au-dessus du plan, sur un intervalle limité de hauteurs,
supposons :

$$
\begin{aligned}\nu(z)&=\nu_0\exp(-z/h)\\
 h&=300\,\mathrm{pc}\\
\sigma_z&=20\,\mathrm{km\,s^{-1}}\quad\text{indépendante de }z\end{aligned}
$$

ν₀ est une normalisation arbitraire. Le modèle suppose une population stationnaire, un mouvement vertical moyen nul et un
couplage radial négligeable. La normalisation disparaît dans le rapport définissant $$K_z$$ :

$$
\begin{aligned}K_z&=-\frac{\sigma_z^2}{h}\\
&=-\frac{400}{300}\,\mathrm{(km\,s^{-1})^2\,pc^{-1}}\\
&\simeq-1{,}333\,\mathrm{(km\,s^{-1})^2\,pc^{-1}}\end{aligned}
$$

La quantité calculée est une accélération, puisque vitesse au carré divisée par longueur possède les dimensions
longueur/temps². Elle correspond environ à −4,32 × 10⁻¹¹ m s⁻².

Dans l’approximation supplémentaire d’une couche plane symétrique, lorsque le terme radial de Poisson est négligeable, la
densité surfacique entre −z et +z vérifie :

$$
\begin{aligned}\Sigma(|z|)&\simeq\frac{|K_z|}{2\pi G}\\
G&=4{,}3009\times10^{-3}\,\mathrm{pc\,(km\,s^{-1})^2}\,M_\odot^{-1}\\
\Sigma&\simeq49{,}3\,M_\odot\,\mathrm{pc^{-2}}\end{aligned}
$$

$$M_\odot$$ désigne la masse solaire. Le résultat est une masse par surface, pas une densité volumique. Il ne représente pas non plus
une mesure de matière noire : toutes les composantes gravitationnelles contribuent à la force.

La force constante révèle une limite instructive. Une couche de densité volumique régulière, symétrique autour du plan,
possède $$K_z$$ = 0 exactement au plan. Le profil exponentiel isotherme choisi ne peut donc pas être prolongé jusqu’à z = 0 sans
modifier la structure centrale ou introduire une couche singulière. Il sert ici d’approximation sur un intervalle situé hors
du plan.

Supposons enfin des erreurs indépendantes de 5 % sur $$\sigma_z$$ et de 10 % sur h. La propagation linéaire donne :

$$
\begin{aligned}\left(\frac{\delta\Sigma}{\Sigma}\right)^2&\simeq4\left(\frac{\delta\sigma_z}{\sigma_z}\right)^2+\left(\frac{\delta h}{h}\right)^2\\
\frac{\delta\Sigma}{\Sigma}&\simeq0{,}141\\
\delta\Sigma&\simeq7{,}0\,M_\odot\,\mathrm{pc^{-2}}\end{aligned}
$$

Cette erreur exclut les biais de sélection, les corrélations entre paramètres et l’erreur de modèle. Augmenter le nombre
d’étoiles fictives réduirait l’erreur d’échantillonnage, sans rendre plus juste une approximation géométrique incorrecte.

## 15. Fonctions de distribution, actions et sélection des étoiles

Une autre stratégie ajuste une fonction de distribution entière plutôt que ses seuls moments. Dans un potentiel stationnaire,
axisymétrique et intégrable, les actions constituent des coordonnées naturelles :

$$
\begin{aligned}J_i&=\frac1{2\pi}\oint_{\gamma_i}\mathbf p\cdot\mathrm d\mathbf q\\
J_\phi&=L_z\\
 f&=f(J_R,J_z,L_z)\end{aligned}
$$

q et p sont des coordonnées canoniques conjuguées, et $$\gamma_i$$ un cycle indépendant du tore orbital ; le Hamiltonien est ici défini
par unité de masse. $$L_z$$ est donc le moment cinétique spécifique autour de l’axe galactique. Les actions ont les dimensions
longueur × vitesse, souvent exprimées en kpc km s⁻¹. $$J_R$$ et $$J_z$$ quantifient les oscillations radiales et verticales sur les
tores orbitaux réguliers.

Une fonction dépendant seulement d’intégrales du mouvement fournit une solution stationnaire de Boltzmann. Pour un potentiel
réaliste, le calcul des actions peut cependant être approximatif, et certaines orbites peuvent être chaotiques. Les méthodes
de [Binney pour les potentiels axisymétriques](https://arxiv.org/abs/1207.4910) proposent précisément une voie numérique vers
ces quantités. Un changement de potentiel modifie les actions attribuées aux mêmes étoiles ; elles ne sont donc pas des
observables indépendantes du modèle.

L’approche de [Bovy et Rix](https://arxiv.org/abs/1309.0809), développée avec des données SEGUE, constitue un précédent
méthodologique : potentiel, distributions de populations et sélection y sont traités ensemble. Elle ne doit pas être présentée
comme une découverte issue de Gaia.

La sélection intervient dans la normalisation même de la vraisemblance. Notons y les observables, Θ les paramètres du modèle,
q(y|Θ) leur distribution prédite après convolution par les erreurs, et S(y) la probabilité de sélection :

$$
\begin{aligned}p(\mathbf y\mid\Theta,\text{sélection})&=\frac{S(\mathbf y)\,q(\mathbf y\mid\Theta)}{Z(\Theta)}\\
Z(\Theta)&=\int S(\mathbf y\prime)\,q(\mathbf y\prime\mid\Theta)\,\mathrm d\mathbf y\prime\end{aligned}
$$

Cette écriture suppose que les variables nécessaires à décrire la sélection sont incluses dans y. Une sélection dépendant
aussi de propriétés latentes exige leur marginalisation. Oublier Z(Θ) favorise des modèles qui déplacent artificiellement la
population vers les régions observées. Une coupure de magnitude, une extinction variable et l’exigence d’une vitesse radiale
peuvent sélectionner des populations différentes. La densité des entrées du catalogue ne se confond donc pas avec la densité
physique des traceurs.

## 16. Barre, spirales et mémoire des perturbations

La Voie lactée n’est pas une réalisation exacte d’un modèle stationnaire axisymétrique. Sa barre et ses structures spirales
peuvent échanger du moment cinétique avec les étoiles. Un potentiel tournant à vitesse angulaire $$\Omega_p$$ devient particulièrement
efficace près de résonances :

$$
l\Omega_R+m(\Omega_\phi-\Omega_p)+n\Omega_z\simeq0
$$

Les Ω désignent les fréquences orbitales ; l, m et n sont des entiers caractérisant la résonance. Dans ce cadre perturbatif,
le même motif peut déplacer durablement le rayon d’une orbite ou accroître ses oscillations, selon la résonance et l’évolution
du motif. Une surdensité cinématique ne prouve donc pas, à elle seule, une origine commune des étoiles qui la composent.

Les passages de galaxies satellites peuvent également exciter des mouvements cohérents. La découverte de structures en spirale
dans le plan hauteur–vitesse verticale par [Antoja et collaborateurs](https://arxiv.org/abs/1804.10196) fournit une
manifestation observée du mélange de phase incomplet. Elle motive une lecture dynamique des écarts à l’équilibre, au lieu de
leur traitement systématique comme bruit.

Après une impulsion, en négligeant ensuite la perturbation dans un potentiel de fond stationnaire intégrable, les angles
évoluent selon :

$$
\begin{aligned}\theta_z(t)&=\theta_z(0)+\Omega_z(\mathbf J)\,t\\
\Delta\theta_z(t)&=\Delta\theta_z(0)+\Delta\Omega_z\,t\end{aligned}
$$

$$\theta_z$$ est l’angle de phase vertical ; J désigne l’ensemble des actions. Si la dispersion initiale des angles est négligeable, le
terme $$\Delta\theta_z(0)$$ peut être omis. Des orbites de fréquences différentes déphasent progressivement une structure initialement
cohérente. Une spirale peut ainsi porter une information sur le potentiel et sur l’histoire de la perturbation. Elle n’est
toutefois pas une horloge universelle : sa forme dépend de l’impulsion initiale, de la gravitation collective et des couplages
avec les mouvements dans le plan.

Les travaux de [Widmark et collaborateurs sur la spirale de phase](https://arxiv.org/abs/2105.14030) montrent comment
exploiter cette évolution pour contraindre le potentiel vertical. Cette famille de méthodes remplace certaines hypothèses
d’équilibre par des hypothèses sur la perturbation et son évolution. La comparaison avec Jeans devient particulièrement
instructive lorsque les deux approches reposent sur des hypothèses réellement différentes.

## 17. Matière noire et limites d’identifiabilité

Le potentiel total reçoit les contributions des étoiles, des résidus stellaires, du gaz et, dans le cadre usuel, de la matière
noire. L’écriture compacte est :

$$
\rho_{\mathrm{tot}}=\rho_{\mathrm{baryons}}+\rho_{\mathrm{DM}}
$$

$$\rho_{\mathrm{baryons}}$$ regroupe ici toutes les composantes baryoniques. La dynamique contraint leur somme avant de permettre leur
séparation. Une incertitude sur le gaz ou sur la masse des populations peu lumineuses se transmet donc à l’estimation de $$\rho_{\mathrm{DM}}$$.
Gaia ne mesure pas directement la nature microscopique d’une particule de matière noire.

La difficulté apparaît aussi dans l’équation de Poisson axisymétrique :

$$
\frac{\partial^2\Phi}{\partial z^2}+\frac1R\frac{\partial}{\partial R}\left(R\frac{\partial\Phi}{\partial R}\right)=4\pi G\rho_{\mathrm{tot}}
$$

Le terme radial ne disparaît pas par définition. Dans le plan, son écriture fait intervenir la dérivée de $$v_c^2$$. Assimiler une
mesure verticale locale à une densité volumique réclame donc une information sur la variation spatiale de la force et sur la
contribution radiale. La dérivation amplifie en outre le bruit : une force bien contrainte n’implique pas automatiquement une
densité précise.

L’identifiabilité demande si deux ensembles de paramètres distincts produisent des observables distinguables dans le domaine
effectivement exploré. Un disque plus massif et un halo différent peuvent expliquer des champs de force proches sur une région
limitée. Une distribution de traceurs plus flexible peut absorber certains changements du potentiel. Des intervalles étroits
obtenus dans une famille restrictive ne démontrent pas que ces alternatives ont été exclues.

Il faut alors comparer plusieurs populations, plusieurs régions et plusieurs observables, tout en suivant leurs erreurs
communes. Des étoiles partageant la même calibration astrométrique n’apportent pas nécessairement des contraintes
systématiques indépendantes. La cohérence entre méthodes devient probante lorsqu’elle survit à la variation des hypothèses
baryoniques, des coupes de qualité et des prescriptions de déséquilibre.

## 18. Une inférence reproductible et réfutable

Une analyse convaincante commence par une question limitée : force verticale locale, courbe de rotation sur un intervalle
radial, ou réponse à une perturbation définie. Elle documente les requêtes de catalogue, les critères de sélection, les
conventions de coordonnées et les distributions de paramètres solaires utilisées. Elle conserve les observables originales
afin de tester le modèle avant leur transformation en grandeurs dérivées.

L’ajustement doit être suivi d’une simulation de l’expérience observationnelle. On génère une population à partir du modèle,
produit les observables avec leurs erreurs, puis applique les coupes définies sur les mesures ; les sélections instrumentales
dépendant des propriétés vraies sont appliquées à l’étape correspondante. On compare ensuite les distributions obtenues aux
données. Des cartes de résidus en position, vitesse, magnitude et direction céleste peuvent révéler un défaut dissimulé par
une statistique globale. Il est utile de répéter l’exercice sur des populations ayant des dispersions et des répartitions
spatiales différentes.

Un outil comme [galpy, présenté par Bovy](https://arxiv.org/abs/1412.3451), permet notamment de représenter des potentiels,
d’intégrer des orbites et de calculer des actions. Employer un tel logiciel ne valide pas les hypothèses physiques introduites
dans le calcul. La convergence numérique et la conservation des invariants attendus doivent être vérifiées séparément de
l’accord avec les observations.

Enfin, des expériences synthétiques où le potentiel est connu permettent de mesurer les biais de la procédure. Elles doivent
inclure des cas qui violent volontairement ses hypothèses : perturbation verticale, sélection mal décrite ou paramètres
baryoniques décalés. Le résultat scientifique recherché est alors une contrainte assortie de son domaine de validité, et une
description explicite des observations capables de la mettre en défaut.

## 19. Archéologie galactique : reconstruire une fusion ancienne

L’expression « archéologie galactique » désigne une reconstruction historique à partir de traces présentes. Les étoiles
anciennes conservent une information chimique sur leur milieu de formation ; leurs trajectoires reflètent les forces qu’elles
ont subies. Ces deux mémoires ne sont ni parfaites ni identiques. Une orbite peut être profondément modifiée, tandis que
certaines abondances atmosphériques gardent une signature de naissance plus durable.

L’étude de Gaia-Enceladus par Helmi et ses collaborateurs relie des propriétés cinématiques, chimiques et chronologiques à un
événement majeur d’accrétion survenu il y a environ dix milliards d’années. Elle ne signifie pas que toute la Voie lactée, ni
tout son halo, provient d’un unique objet initial. [Helmi et al., fusion ancienne de la Voie lactée,
2018](https://arxiv.org/abs/1806.06038).

Le raisonnement peut être décomposé. On identifie d’abord une population qui se distingue dans plusieurs espaces
d’observables. On vérifie ensuite si cette structure persiste sous des erreurs plausibles et des changements de sélection. On
compare enfin plusieurs scénarios de formation. L’existence d’une structure observée et l’identification de son origine
correspondent à deux étapes différentes de la démonstration.

Une difficulté essentielle vient du mélange de phase. Les étoiles issues d’un même système se dispersent le long de
trajectoires différentes. Leur distribution spatiale peut devenir diffuse alors que certaines relations dynamiques subsistent.
Rechercher une origine commune dans les seuls angles sur le ciel peut donc manquer un événement ancien ; la rechercher
uniquement dans des intégrales approximatives peut, à l’inverse, fabriquer des regroupements dépendants du potentiel choisi.

La chimie offre une contrainte complémentaire. Deux populations partageant une vitesse moyenne peuvent avoir connu des rythmes
d’enrichissement différents. Mais un rapprochement chimique n’est pas non plus une signature unique : plusieurs environnements
peuvent produire des compositions voisines. La force d’une interprétation vient de la convergence de contraintes dont les
dégénérescences ne sont pas toutes les mêmes.

Cette logique invite à exprimer les reconstructions comme des ensembles de scénarios compatibles. Une date de fusion, une
masse du progéniteur ou une durée d’accrétion résulte d’une comparaison de modèles. Leur incertitude inclut la physique de la
simulation, l’histoire supposée du potentiel et les critères de définition de la population étudiée.

## 20. Une Galaxie qui conserve la trace des perturbations

Antoja et ses collaborateurs ont mis en évidence une spirale dans le plan position verticale–vitesse verticale à partir de
Gaia DR2. Leur interprétation initiale situait une perturbation entre environ 300 et 900 millions d’années auparavant,
compatible avec une influence de Sagittarius. Cette estimation n’est pas la lecture directe d’une date inscrite dans le
catalogue. [Antoja et al., disque galactique hors équilibre, 2018](https://arxiv.org/html/1804.10196v2).

Une spirale de phase apparaît lorsque des étoiles initialement corrélées se déphasent à des vitesses différentes. Dans un
oscillateur parfaitement harmonique, la fréquence ne dépend pas de l’amplitude ; toutes les trajectoires tournent ensemble
dans le plan de phase. Une dépendance de fréquence avec l’amplitude permet au motif de s’enrouler. L’anatomie du motif
renseigne donc sur la dynamique, autant que sur la perturbation initiale.

L’origine du signal demeure une question de modélisation. Des simulations de flambage de barre dans une galaxie isolée peuvent
aussi produire des spirales de phase. Cette possibilité montre qu’une forme similaire peut émerger de mécanismes distincts ;
elle ne prouve pas que le flambage explique à lui seul la structure réellement observée. [Khoperskov et al., écho du flambage
de barre, 2019](https://arxiv.org/abs/1811.09205).

Une comparaison discriminante doit aller au-delà d’une image ressemblante. Elle examine la variation du motif avec le rayon
galactocentrique, l’azimut, l’âge des traceurs et leurs actions. Elle demande si un même scénario reproduit simultanément ces
dépendances, sans ajuster séparément une histoire différente pour chaque région.

Cette démarche transforme une apparente complication en occasion scientifique. Les écarts à l’équilibre limitent certaines
méthodes de mesure de masse, mais ils fournissent aussi des informations sur les événements récents. Le choix n’est pas entre
une Galaxie parfaitement ordonnée et une Galaxie impossible à comprendre : il porte sur la classe de modèles capable de
décrire les structures effectivement présentes.

## 21. Les naines blanches : une horloge dont le mécanisme doit être compris

Une naine blanche est un résidu stellaire dont le refroidissement peut servir à étudier les populations anciennes. La relation
entre luminosité et âge de refroidissement dépend cependant de sa structure interne, de sa composition et des sources
d’énergie qui retardent la perte de chaleur. Compter les objets à différentes luminosités exige donc un modèle physique de
leur évolution.

Les données Gaia ont révélé une accumulation de naines blanches compatible avec un ralentissement du refroidissement associé à
la cristallisation de leur intérieur. L’annonce de 2019 souligne le rôle décisif de distances et de photométries suffisamment
précises pour faire apparaître cette structure de population. [ESA, cristallisation des naines blanches,
2019](https://www.esa.int/Science_Exploration/Space_Science/Gaia/Gaia_reveals_how_Sun-like_stars_turn_solid_after_their_demise).

L’idée statistique peut se comprendre sans simuler une étoile entière. Si des objets évoluent lentement dans un intervalle de
luminosité, ils y séjournent plus longtemps. À taux d’alimentation comparable, cet intervalle contient davantage d’objets. Une
surdensité dans un diagramme peut ainsi renseigner sur un ralentissement de l’évolution, et pas seulement sur une augmentation
du nombre de naissances.

Le problème inverse reste couplé. Une variation du taux de formation stellaire, une distribution différente de masses
initiales ou une sélection mal comprise peuvent également modifier les comptages. Pour attribuer une accumulation à une
transition physique, il faut vérifier sa position, sa dépendance à la masse et sa cohérence avec les modèles de
refroidissement.

Gaia relie ici deux échelles qui semblent éloignées : les propriétés d’un intérieur stellaire dense et l’histoire collective
d’une galaxie. Une erreur sur le refroidissement se transmet à la chronologie des populations. Inversement, des populations
bien caractérisées deviennent des laboratoires pour tester la physique stellaire.

## 22. Gaia BH3 : peser un compagnon invisible

En 2024, l’étude de Gaia BH3 a présenté un compagnon compact de masse $$32{,}70\pm0{,}82\,M_\odot$$, dans un système de
période proche de 11,6 ans situé à environ 590 pc. La découverte reposait sur des données préliminaires de DR4, avec
validation spectroscopique de l’orbite. Il s’agit du résultat de l’article de 2024, et non d’un produit tiré de DR3 seul.
[Gaia Collaboration, Panuzzo et al., 2024](https://arxiv.org/abs/2404.10486).

L’observation fondamentale n’est pas une photographie de la surface du trou noir. Le mouvement de l’étoile visible permet de
contraindre une orbite ; cette orbite, combinée aux informations sur le système, renseigne sur la masse du compagnon. Le
raisonnement repose sur la gravitation et sur la cohérence entre plusieurs types de mesures.

Dans un système binaire idéal dont la lumière provient presque entièrement de l’étoile visible, une relation classique de
fonction de masse s’écrit :

$$
\begin{aligned}f(M)&=\frac{P K_1^3(1-e^2)^{3/2}}{2\pi G}\\
&=\frac{M_2^3\sin^3i}{(M_1+M_2)^2}\end{aligned}
$$

$$P$$ est la période, $$K_1$$ la demi-amplitude de vitesse radiale de l’étoile visible, $$e$$ l’excentricité, $$i$$
l’inclinaison, $$M_1$$ sa masse et $$M_2$$ celle du compagnon. Les vitesses radiales seules laissent une dépendance à
l’inclinaison ; l’astrométrie peut contribuer à lever cette ambiguïté. La relation exige des unités cohérentes et un modèle
orbital adapté.

Une orbite astrométrique mesure en général le mouvement d’un photocentre, pas nécessairement celui du centre d’une composante.
Si le compagnon contribue à la lumière, cette distinction modifie le lien entre déplacement apparent et orbite physique. La
modélisation doit aussi examiner les solutions alternatives, la couverture temporelle et la cohérence des résidus.

BH3 constituait un record historique parmi les trous noirs stellaires connus de la Voie lactée lors de son annonce. Ce
qualificatif ne doit pas être repris au présent sans date : le communiqué DR4 du 2 décembre 2026 annonce notamment un objet de
37 masses solaires. [ESA, nouveaux résultats de
DR4](https://www.esa.int/articles/about-us/directorates/science/gaia/gaia-unveils-two-billion-star-map-of-our-galaxy-and-beyond).

## 23. Un observatoire galactique qui dépasse les étoiles du disque

La stratégie de balayage ne sélectionne pas exclusivement les étoiles ordinaires de la Voie lactée. Des objets du Système
solaire, des sources variables, des quasars et des galaxies entrent aussi dans les observations. Leur traitement demande des
modèles adaptés : une source en déplacement apparent rapide n’obéit pas au même ajustement qu’une étoile lointaine à mouvement
propre presque linéaire.

Le relevé du Système solaire publié avec DR3 fournit notamment des observations astrométriques et des solutions orbitales pour
un grand ensemble d’astéroïdes. La publication méthodologique distingue les objets traités, les ajustements convergents et les
orbites finalement retenues, distinctions essentielles pour interpréter les comptages. [Tanga et al., relevé du Système
solaire dans DR3, 2023](https://doi.org/10.1051/0004-6361/202243796).

Une orbite d’astéroïde est un exemple particulièrement clair de problème inverse. Les données sont des directions à des dates
connues ; les paramètres recherchés décrivent une trajectoire sous l’effet de plusieurs corps. Une petite erreur angulaire ne
garantit pas une petite incertitude sur toute prédiction future : la couverture de l’orbite et les corrélations entre
paramètres sont déterminantes.

Les quasars remplissent un autre rôle. Ils servent de points de comparaison à très grande distance et contribuent à définir le
référentiel céleste. Les variations de leur émission ou les effets de structure peuvent cependant perturber leur centre
lumineux apparent. Un objet utile comme référence statistique n’est pas nécessairement une balise parfaite à chaque
observation individuelle.

Les séries temporelles complètent enfin la cartographie. Une moyenne photométrique peut masquer une pulsation, une éclipse ou
un épisode transitoire. Étudier l’ordre des observations, leurs intervalles et leurs incertitudes permet d’accéder à une
physique que la seule valeur moyenne aurait effacée.

## 24. Un protocole de recherche que l’on peut reproduire

Une étude de niveau recherche commence par une question formulée avant l’extraction. Par exemple : comment une sélection en
qualité astrométrique modifie-t-elle un diagramme couleur–magnitude de proximité ? Cette question est plus contrôlable qu’une
demande générale de « trouver toute l’histoire de la Galaxie » dans une table.

La requête suivante est un exemple pédagogique pour l’archive DR3, dont les noms de colonnes sont connus. Elle n’a pas été
exécutée pour produire des résultats dans cet article. Le plafond de 2 000 lignes sert à une exploration technique ; l’ordre
par identifiant ne constitue pas un tirage aléatoire ni un échantillon représentatif.

```sql
SELECT TOP 2000
  source_id, ra, dec,
  parallax, parallax_error,
  pmra, pmdec,
  phot_g_mean_mag, bp_rp,
  radial_velocity, ruwe
FROM gaiadr3.gaia_source
WHERE parallax > 5
  AND parallax_over_error > 20
  AND astrometric_params_solved = 31
  AND phot_g_mean_mag < 17
ORDER BY source_id
```

La coupe `parallax > 5` sélectionne des parallaxes observées compatibles avec un voisinage de l’ordre de 200 pc selon
l’inversion simple ; elle ne crée pas une sphère parfaitement complète de rayon 200 pc. Les erreurs déplacent des objets de
part et d’autre de la frontière, et les autres critères retirent certaines populations. Le filtre sur le type de solution
impose ici une astrométrie à cinq paramètres.

La documentation de l’archive doit être conservée avec la requête, la date d’exécution, la version du catalogue et le format
du résultat. Les unités, les valeurs manquantes et la définition des erreurs doivent être examinées avant tout calcul. Une
absence de vitesse radiale ne vaut pas une vitesse nulle. [Documentation de Gaia
DR3](https://gea.esac.esa.int/archive/documentation/GDR3/).

L’étape suivante compare au moins deux traitements : une transformation simple sur un échantillon très précis et une
propagation probabiliste plus complète. On étudie les objets pour lesquels les résultats divergent. Ce diagnostic est souvent
plus instructif qu’une moyenne globale, car il montre où la non-linéarité, la sélection ou la multiplicité deviennent
déterminantes.

Les contrôles doivent être préparés avec l’analyse. On peut séparer des régions du ciel, modifier raisonnablement les seuils
de qualité, comparer plusieurs traitements de l’extinction et examiner les résidus selon la magnitude. Un résultat qui change
fortement sous une variation plausible de ces choix doit être présenté comme sensible à cette hypothèse.

Une chaîne reproductible conserve aussi les versions logicielles et les paramètres numériques. Pour une intégration orbitale,
on vérifie la convergence lorsque le pas diminue et la conservation des invariants attendus dans le potentiel choisi. Une
trajectoire visuellement lisse peut être numériquement fausse ; une énergie non conservée peut être physique dans un potentiel
dépendant du temps.

La dernière étape consiste à publier ce qui permet la réfutation : requête, sélection, modèles, paramètres, diagnostics et
restrictions. Le résultat ne devrait pas seulement être une image finale, mais une procédure qui permet à une autre personne
de comprendre pourquoi cette image a cette forme.

## 25. Ce que les prochaines analyses doivent encore établir

La publication de DR4 élargit l’espace des questions accessibles, notamment grâce à la dimension temporelle des produits. Elle
ne supprime pas la nécessité de tester les modèles. Une série plus longue peut révéler qu’une source décrite auparavant comme
unique nécessite un modèle orbital ; elle peut aussi rendre visibles de nouveaux écarts instrumentaux ou astrophysiques.

La durée d’observation intervient différemment selon le phénomène recherché. Pour une orbite très longue, observer une
fraction plus grande du cycle aide à distinguer courbure et dérive. Pour une variabilité rapide, le calendrier des passages et
les ambiguïtés de période restent essentiels. Pour une parallaxe, la géométrie annuelle et la calibration demeurent centrales.

Le communiqué de décembre 2026 annonce DR5 au plus tôt à la fin de 2030, avec l’ensemble des quelque dix années et demie
d’observations. Ce calendrier est une prévision, pas une publication déjà réalisée. [ESA, perspectives après
DR4](https://www.esa.int/articles/about-us/directorates/science/gaia/gaia-unveils-two-billion-star-map-of-our-galaxy-and-beyond).

Trois programmes d’analyse paraissent particulièrement structurants. Le premier confronte les estimations de force obtenues
sous équilibre aux informations portées par les perturbations. Le deuxième relie les familles orbitales à des contraintes
chimiques et chronologiques indépendantes. Le troisième caractérise explicitement la sélection et les erreurs communes, afin
que l’augmentation des volumes ne transforme pas de petits biais en conclusions très significatives mais fausses.

Ces programmes exigent des comparaisons entre relevés, plutôt qu’une attente de complétude absolue dans un seul instrument. La
spectroscopie au sol, les observations infrarouges et d’autres mesures de distance répondent à des limites différentes. Leur
combinaison est utile lorsqu’elle conserve leurs calibrations et leurs sélections propres au lieu de les fusionner sans
contrôle.

## 26. Conclusion : mesurer une Galaxie, éprouver une histoire

Gaia a rendu possible une lecture de la Voie lactée où la position d’une étoile, sa lumière et son mouvement se répondent. La
mission ne livre pourtant pas une histoire déjà écrite. Elle fournit des contraintes avec lesquelles plusieurs histoires
peuvent être proposées, comparées et parfois rejetées.

Le fil scientifique de ce mémoire relie quatre opérations : mesurer, propager les incertitudes, modéliser la population
observée et chercher des tests indépendants. Une parallaxe devient une distance sous certaines hypothèses ; une vitesse
devient une contrainte gravitationnelle dans un modèle dynamique ; une structure collective devient un indice historique si
les explications alternatives sont examinées.

La difficulté de l’astrophysique galactique ne tient donc pas seulement à la taille du catalogue. Elle tient à l’écart entre
ce que l’on mesure et ce que l’on souhaite comprendre. Gaia réduit cet écart en multipliant les contraintes cohérentes. Le
rôle de l’analyse scientifique est de rendre explicites les hypothèses qui restent nécessaires pour le franchir.

## Glossaire des grandeurs et des concepts

| Terme                          | Sens dans ce mémoire                                                     |
| ------------------------------ | ------------------------------------------------------------------------ |
| Astrométrie                    | Mesure des directions célestes et de leurs variations.                   |
| Parallaxe $$\varpi$$           | Déplacement angulaire associé à la géométrie annuelle de l’observation.  |
| Mouvement propre $$\mu$$       | Variation angulaire de position par unité de temps.                      |
| Vitesse radiale $$v_r$$        | Composante de vitesse le long de la ligne de visée.                      |
| Parsec, kiloparsec             | Unités de distance ; 1 kpc = 1 000 pc.                                   |
| Milliseconde d’arc, mas        | Unité d’angle ; 1 mas = 10⁻³ seconde d’arc.                              |
| Covariance                     | Description des variations conjointes de plusieurs paramètres.           |
| Vraisemblance                  | Probabilité des données dans un modèle fixé.                             |
| A priori                       | Distribution des paramètres utilisée avant les données considérées.      |
| Distribution postérieure       | Distribution des paramètres après combinaison du modèle et des données.  |
| Fonction de sélection          | Probabilité qu’un objet entre dans l’échantillon analysé.                |
| Espace des phases              | Espace des positions et des vitesses.                                    |
| Potentiel $$\Phi$$             | Grandeur dont le gradient négatif donne l’accélération gravitationnelle. |
| Fonction de distribution $$f$$ | Densité d’une population dans l’espace des phases.                       |
| Traceur                        | Population utilisée pour sonder un champ gravitationnel.                 |
| Action orbitale                | Intégrale canonique associée à une orbite régulière.                     |
| Mélange de phase               | Déphasage d’orbites ayant des fréquences différentes.                    |
| Photocentre                    | Centre de lumière d’une source éventuellement multiple.                  |
| DPAC                           | Consortium de traitement et d’analyse des données Gaia.                  |
| DR                             | Publication de données, ou « Data Release ».                             |

## Références et ressources de travail

Les liens placés dans le texte indiquent les sources des résultats décrits. Les références suivantes rassemblent les
principaux points d’entrée pour prolonger la lecture ; les versions auteur permettent d’accéder aux méthodes lorsque la page
de revue n’est pas disponible.

- **Mission et instrument :** Gaia Collaboration, Prusti et al. (2016), [The Gaia mission](https://arxiv.org/html/1609.04153v1), _Astronomy & Astrophysics_, 595, A1, DOI 10.1051/0004-6361/201629272.
- **Prétraitement :** Fabricius et al. (2016), [Pre-processing and source list creation](https://www.aanda.org/articles/aa/pdf/2016/11/aa28643-16.pdf), _Astronomy & Astrophysics_, 595, A3.
- **Parallaxes :** Luri et al. (2018), [Using Gaia parallaxes](https://arxiv.org/html/1804.09376v2), _Astronomy & Astrophysics_, 616, A9.
- **Distances :** Bailer-Jones (2015), [Estimating distances from parallaxes](https://arxiv.org/abs/1507.02105), _Publications of the Astronomical Society of the Pacific_, 127, 994.
- **Biais astrométriques :** Lindegren et al. (2021), [Parallax bias versus magnitude, colour, and position](https://arxiv.org/abs/2012.01742), _Astronomy & Astrophysics_, 649, A4.
- **Diagrammes stellaires :** Gaia Collaboration, Babusiaux et al. (2018), [Observational Hertzsprung–Russell diagrams](https://arxiv.org/abs/1804.09378), _Astronomy & Astrophysics_, 616, A10.
- **Produits DR3 :** Gaia Collaboration, Vallenari et al. (2023), [Summary of the content and survey properties](https://arxiv.org/abs/2208.00211), _Astronomy & Astrophysics_, 674, A1.
- **Validation :** Babusiaux et al. (2023), [Catalogue validation](https://arxiv.org/html/2206.05989v1), _Astronomy & Astrophysics_, 674, A32.
- **Paramètres astrophysiques :** Creevey et al. (2023), [Apsis: methods and content overview](https://doi.org/10.1051/0004-6361/202243688), _Astronomy & Astrophysics_, 674, A26.
- **Courbe de rotation :** Eilers et al. (2019), [The circular velocity curve of the Milky Way](https://arxiv.org/abs/1810.09466), _The Astrophysical Journal_, 871, 120.
- **Actions :** Binney (2012), [Actions for axisymmetric potentials](https://arxiv.org/abs/1207.4910), _Monthly Notices of the Royal Astronomical Society_, 426, 1324.
- **Distribution et sélection :** Bovy et Rix (2013), [A direct dynamical measurement of the Milky Way’s disk surface density profile](https://arxiv.org/abs/1309.0809), _The Astrophysical Journal_, 779, 115.
- **Spirale de phase :** Antoja et al. (2018), [A dynamically young and perturbed Milky Way disk](https://arxiv.org/html/1804.10196v2), _Nature_, 561, 360–362.
- **Scénario interne :** Khoperskov et al. (2019), [The echo of the bar buckling](https://arxiv.org/abs/1811.09205), _Astronomy & Astrophysics_, 622, L6.
- **Potentiel vertical :** Widmark et al. (2021), [Weighing the Galactic disk using phase-space spirals, II](https://arxiv.org/abs/2105.14030), _Astronomy & Astrophysics_, 653, A86.
- **Archéologie :** Helmi et al. (2018), [The merger that led to the formation of the Milky Way’s inner stellar halo and thick disk](https://arxiv.org/abs/1806.06038), _Nature_, 563, 85–88.
- **Compagnon compact :** Gaia Collaboration, Panuzzo et al. (2024), [Discovery of a dormant 33 solar-mass black hole in pre-release Gaia astrometry](https://arxiv.org/abs/2404.10486), _Astronomy & Astrophysics_, 686, L2.
- **Petits corps :** Tanga et al. (2023), [The Solar System survey](https://doi.org/10.1051/0004-6361/202243796), _Astronomy & Astrophysics_, 674, A12.
- **Calcul dynamique :** Bovy (2015), [galpy: a Python library for galactic dynamics](https://arxiv.org/abs/1412.3451), _The Astrophysical Journal Supplement Series_, 216, 29.
- **État actuel :** ESA/DPAC, [documentation de Gaia DR4](https://gea.esac.esa.int/archive/documentation/GDR4/) et [annonce du 2 décembre 2026](https://www.esa.int/articles/about-us/directorates/science/gaia/gaia-unveils-two-billion-star-map-of-our-galaxy-and-beyond).
