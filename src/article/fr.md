# faut-il intégrer un LLM à votre outil ?

On me demande parfois d'intégrer un LLM, un grand modèle de langage, dans un outil métier. La demande se comprend. Les LLM mettent le langage naturel à la portée de la machine, ils évoluent vite et savent faire à peu près tout ce qu'on leur demande. Est-ce la bonne solution ? Je ne peux pas le dire tant que je ne connais pas le besoin. Je commence toujours par lui.

Dans cet article, je déroule cette démarche sur un cas fictif, traité comme une vraie demande. L'outil qui en sort est réel, c'est un [générateur de charte graphique](https://arbona.app/outils/charte-graphique/) que j'ai construit. Vous lui donnez une image et le nom de votre marque, il rend une charte complète. Je pars du besoin, je le découpe en fonctions et je retiens une solution pour chacune. À l'arrivée, l'outil contient de l'IA, sous la forme d'un modèle de 9 Mo qui tourne dans votre navigateur, et il ne contient pas de LLM. Je montre ensuite ce que donne le même travail confié à un LLM.

## le besoin

Une entreprise vend en ligne des emballages personnalisés, des boîtes, des étiquettes et des sachets, à de petites marques qui se lancent. Elle veut plus de visiteurs sur son site. Son idée est d'y mettre un outil gratuit qui génère une charte graphique, et elle me demande de le bâtir sur un LLM.

La demande contient déjà la solution. Je reviens au besoin, et il y en a deux.

Le premier est celui de l'entreprise. Elle veut attirer des personnes qui lancent une marque, parce qu'elles commanderont un jour des emballages. L'outil doit leur rendre service sans rien leur demander, ni inscription ni paiement.

Le second est celui du visiteur. Il a un nom, une image qui lui plaît, et pas encore de charte graphique. Il veut voir ce que cette image donnerait une fois devenue des couleurs, des polices et un logo, avant d'y mettre le temps d'un graphiste.

Un outil ouvert sur un site reçoit des visiteurs que l'entreprise ne connaît pas. Ils viennent quand ils veulent, autant de fois qu'ils veulent. Le cahier des charges vient de là, et il tient en quatre exigences.

1. **Le coût.** Le visiteur ne paie pas. C'est l'entreprise qui paie chaque charte. Ce coût ne doit pas grandir avec le trafic qu'elle cherche.
2. **La répétabilité.** Le visiteur a envoyé sa charte à un associé ou reporté ses couleurs dans son site. S'il revient avec la même image, il doit retrouver la même charte.
3. **La vérification.** Personne ne relit la charte avant qu'elle arrive au visiteur. L'outil doit avoir vérifié lui-même ce qu'il rend.
4. **Les données.** L'image est celle d'une marque qui n'est pas encore lancée, et elle n'a pas à circuler.

## les fonctions

Je découpe ensuite ce besoin en fonctions, les choses que l'outil doit savoir faire. Il y en a cinq.

1. Saisir l'intention de la marque.
2. Tirer des couleurs de l'image.
3. Choisir des polices, des tailles et des espacements.
4. Dessiner un logo.
5. Mettre le tout en page.

Pour chaque fonction, je cherche la solution qui y répond. Je commence par la solution que l'entreprise demande, le LLM.

## ce qu'un LLM coûte à un outil

Un LLM branché à un outil tourne le plus souvent sur les serveurs de son éditeur, la société qui le vend, et l'outil lui envoie chaque demande. Il sait remplir presque toutes ces fonctions. L'outil entier pourrait se réduire à une consigne, le texte qui dit au LLM quoi faire. Ce choix a cinq contreparties, qui se voient moins vite que ses avantages.

- **La dépendance.** Le LLM appartient à une autre entreprise. Elle fixe son prix, change son modèle, et votre outil suit.
- **La valeur.** Si le LLM fait tout, la valeur de votre outil est dans le LLM. Un concurrent qui branche le même obtient le même outil.
- **La répétabilité.** La même demande, posée deux fois, peut recevoir deux réponses différentes.
- **Le coût.** Chaque usage se paie, en argent et en énergie.
- **Les données.** Ce que vos utilisateurs confient à l'outil part sur les serveurs de cette entreprise.

Aucune de ces contreparties n'interdit le LLM, et je pèse chacune face au besoin. Pour une charte à produire une seule fois, que je relirais avant de la remettre, elles pèsent peu et le LLM est plus adapté.

Pour l'outil de l'entreprise, trois de ces contreparties vont contre le cahier des charges. Chaque charte lui coûterait de l'argent. La même image pourrait donner deux chartes différentes. L'image du visiteur partirait chez l'éditeur du LLM.

Les deux autres la touchent directement. Si l'éditeur du LLM augmente son prix, elle le subit. Un concurrent peut aussi écrire la même consigne et obtenir le même outil.

Pour chaque fonction, je cherche une solution qui évite ces problèmes.

## quatre fonctions sur cinq sont des règles

Une charte graphique est un ensemble de règles qui rendent la communication d'une marque homogène, d'une page à l'autre et d'un support à l'autre. Une partie de ce travail est artistique. L'autre applique les règles du métier de graphiste. Un texte doit rester lisible sur son fond, les tailles de texte se suivent selon un rapport, les espacements viennent d'une échelle.

Les quatre dernières fonctions de la liste relèvent de ces règles, et des règles s'écrivent en code, sans aucune IA. Le code est une suite d'instructions que la machine suit à la lettre. Il [extrait les couleurs des pixels](https://github.com/arbona-robin/charte-graphique/blob/main/src/core/extract-colours.ts) de l'image, [leur donne un rôle](https://github.com/arbona-robin/charte-graphique/blob/main/src/core/palette.ts), puis corrige leur clarté jusqu'à ce que chaque couple, un texte et son fond, reste lisible. Il choisit les polices parmi dix familles libres de droits. Il calcule les tailles et les espacements. Il dessine des logos à partir du nom de la marque, selon [seize façons de construire un logo](https://github.com/arbona-robin/charte-graphique/blob/main/src/core/marks.ts). Il met la charte en page.

Ce code suit ses instructions à la lettre. Avec la même image et le même nom, il rend toujours la même charte. Il vérifie aussi chaque couple de couleurs, et le corrige s'il n'est pas assez lisible. Deux exigences du cahier des charges sont remplies, la répétabilité et la vérification.

Il manque une chose à ce code. Pour choisir entre deux polices, ou entre des coins droits et des coins arrondis, il doit connaître l'intention de la marque.

## la fonction qui lit une image

Pour saisir l'intention de la marque, la première fonction de la liste, je pourrais poser au visiteur une série de questions. Veut-il une identité plutôt calme ou énergique, classique ou moderne, une mise en page structurée ou libre, des formes organiques ou géométriques ? Quatre réponses suffiraient au code, et l'outil fonctionnerait sans aucune IA.

J'ai pris le parti de solliciter le visiteur le moins possible. Il a déjà donné une image, dont le code tire la palette. Une photo, une œuvre ou une matière dit aussi ce qu'une marque veut être, et je cherche l'intention dans cette donnée qu'il a déjà fournie, sans rien lui demander de plus. Il faut alors lire l'image et la placer sur ces quatre axes. Du code ordinaire ne sait pas le faire, parce que je ne connais aucune règle à écrire qui dise qu'une image est calme. C'est la fonction que je confie à l'IA.

L'IA ne se réduit pas aux LLM, et elle existait bien avant eux. Les algorithmes de recommandation, qui vous proposent la prochaine série à regarder, en sont un exemple. Un modèle d'IA est un programme qui a appris sa tâche sur des exemples au lieu de suivre des règles écrites. Un LLM est un modèle généraliste. Il existe aussi des modèles spécialisés, qui ne savent faire qu'une chose.

Je pouvais confier cette seule fonction à un LLM. Il lirait l'image, rendrait quatre nombres, et le code ferait le reste, pour bien moins cher qu'une charte entière. Deux contreparties resteraient entières. L'image partirait toujours chez l'éditeur du LLM, et rien ne garantirait les quatre mêmes nombres au lancement suivant. L'entreprise pourrait aussi héberger elle-même un LLM ouvert. L'image resterait chez elle, mais elle aurait un serveur à payer et à entretenir.

Le modèle spécialisé que j'ai retenu s'appelle TinyCLIP et vient de Microsoft. Il place des images et des phrases sur une même carte, où ce qui se ressemble se retrouve côte à côte. Les développeurs appellent cette carte un espace d'embeddings.

Sur cette carte, j'ai posé des phrases qui s'opposent, comme « une image calme et tranquille » et « une image énergique et intense ». Deux phrases opposées tracent un axe, et une image penche du côté de la phrase dont elle est la plus proche.

Cette proximité dit de quel côté l'image penche, sans dire de combien. Pour le mesurer, j'ai réuni [27 images de référence](https://github.com/arbona-robin/charte-graphique/tree/main/reference-set). Elles sont libres de droits ou dessinées pour l'occasion, et [leurs sources](https://github.com/arbona-robin/charte-graphique/blob/main/reference-set/manifest.json) sont publiées. Le modèle les a rangées sur chaque axe, et la position de l'image du visiteur est son rang parmi elles.

[image : les 27 images de référence placées par le modèle sur deux axes]

Une fois l'image placée sur les quatre axes, le code prend le relais. Une image énergique reçoit des couleurs vives et une police épaisse. Une image géométrique reçoit des coins droits. Une image moderne reçoit une seule police et peu de tailles. Le modèle sert une seconde fois pour les logos. Le code les dessine, le modèle les place sur la carte, et l'outil propose les plus proches de l'image.

Cette lecture de l'image porte deux biais. Le premier vient des images sur lesquelles Microsoft a entraîné le modèle. Le second vient de moi. J'ai choisi les 27 images. J'ai écrit les phrases. J'ai étiqueté quinze images à la main, et j'ai écarté les phrases qui les rangeaient mal. J'ai retenu TinyCLIP parce que ses classements me semblaient plus justes que ceux de l'autre modèle que j'ai essayé. Une autre personne aurait tracé d'autres axes. Ces choix sont écrits dans l'outil, où l'entreprise peut les lire et les changer.

Le premier biais ne se corrige pas, et un LLM l'aurait aussi. Tout modèle a appris sa tâche sur des exemples et juge d'après eux. Prendre un LLM aurait changé les exemples sans enlever le biais.

## un modèle spécialisé, réduit à la partie qui sert

Placer une image sur quatre axes est un besoin étroit, et un modèle spécialisé y suffit. TinyCLIP ne sait que tenir sa carte, et il est assez léger pour tenir dans un fichier. Le site de l'entreprise le sert au visiteur comme il sert une image, et le modèle tourne ensuite dans le navigateur du visiteur, sur son propre appareil. L'image qu'il lit reste sur cet appareil, et une charte de plus ne coûte rien à l'entreprise. Les deux dernières exigences sont remplies, le coût et les données. La licence du modèle, appelée MIT, permet de l'utiliser et de le modifier librement.

Le visiteur doit télécharger ce fichier avant de s'en servir, et j'ai cherché à lui en envoyer le moins possible. Le fichier d'origine pèse 24,3 Mo et contient deux parties, que les développeurs appellent des encodeurs. L'une place les images sur la carte, l'autre y place les phrases. Chez le visiteur, seule l'image change. Les phrases sont les miennes et elles ne changent jamais. Je les ai placées une fois, à l'avance, sur mon ordinateur, et [leurs positions sont livrées avec l'outil](https://github.com/arbona-robin/charte-graphique/blob/main/scripts/model/calibrate.mjs).

La partie qui lit les phrases n'a plus rien à faire chez le visiteur. [Un script](https://github.com/arbona-robin/charte-graphique/blob/main/scripts/model/cut-image-encoder.py), un petit programme, la retire sans rien changer à l'autre. Il reste 9,0 Mo, que le visiteur télécharge une fois. Un second script contrôle que le fichier coupé lit chaque image de référence exactement comme le fichier complet.

La lecture d'une image prend environ 30 millisecondes. Je n'ai fait cette mesure qu'une fois, sur mon Mac, dans Chrome, et elle vaut comme ordre de grandeur.

Cette coupe n'est possible que parce que le besoin est borné. Si le visiteur écrivait ses propres phrases, il faudrait lui envoyer les deux parties.

## le même travail confié à un LLM

J'avais écarté le LLM en pesant ses contreparties, sans l'avoir essayé. J'ai voulu voir ce qu'il rend. J'ai pris l'outil tel qu'il est en ligne, et un LLM. Je leur ai donné la même image, *Painterly Architectonic* de Lioubov Popova (1916), et le même nom, le mien, « Arbona Robin ». Le LLM est Claude Fable, l'assistant avec lequel je développe. Il a reçu la même consigne dans deux conversations neuves, sans accès au projet ni à la charte de l'outil. [La consigne](https://github.com/arbona-robin/charte-graphique/blob/main/trials/llm-comparison/PROMPT.md) lui demande le même format que l'outil, c'est-à-dire six pages sur les mêmes sujets, sans texte rédigé, mises en page avec les couleurs de la charte. J'ai lancé l'outil deux fois lui aussi. Une seule image et deux lancements de chaque côté ne font pas une étude, et je donne ce qui suit comme un exemple.

[image : le tableau donné à l'outil et au LLM]

Les deux lancements de l'outil ont rendu la même charte. Il reste trois chartes à comparer, celle de l'outil et les deux du LLM. Celles du LLM sont de bonne tenue, complètes et au format demandé. Les trois lisent l'image de la même façon, une composition géométrique et énergique, et toutes ont des coins droits. L'outil propose plusieurs palettes au visiteur. J'ai gardé la claire, la plus proche de celles du LLM, pour que les chartes se comparent.

[image : la charte de l'outil et les deux chartes du LLM, page à page]

Les trois chartes s'ouvrent en PDF : [celle de l'outil](charte-outil.pdf), [la première du LLM](charte-llm-1.pdf) et [la seconde](charte-llm-2.pdf).

La qualité est affaire de goût. Les chartes du LLM reprennent le tableau de plus près, avec ses aplats en couverture et son fond clair. Je préfère celle de l'outil, plus tranchée. Je les compare sur ce qui se mesure, les quatre exigences du cahier des charges.

**La répétabilité.** Les deux lancements de l'outil ont rendu six pages identiques au pixel près. Les deux chartes du LLM se ressemblent beaucoup. Elles ont les mêmes polices, Archivo et IBM Plex Sans, les mêmes tailles, la même échelle d'espacements et les mêmes couleurs dans les mêmes rôles. Le reste diffère. Le logo est un monogramme « AR » dans les deux, avec un A noir dans la première et rouge dans la seconde. La couverture n'est pas composée de la même façon, et les titres sont noirs dans l'une, rouges dans l'autre. Chaque couleur d'une charte est notée par un code, et aucun des cinq codes n'est le même d'une charte à l'autre. Le rouge est `#C4250A` dans l'une et `#C42A0C` dans l'autre, le fond `#E9E5DC` et `#EDE8DC`. Cet écart ne gêne pas pour une charte faite une fois. Il compte pour un outil qui doit rendre demain ce qu'il a rendu hier.

**La vérification.** Elle porte sur le contraste, le nombre qui mesure si un texte se détache assez de son fond pour être lu. Plus il est élevé, plus le texte est lisible, et les règles d'accessibilité du web demandent au moins 4,5 pour un texte courant. Dans la charte de l'outil, le texte sur le fond est à 12,82 et la couleur principale, sur ce même fond, à 4,69. Le LLM a lu ses couleurs à l'œil et calculé ses contrastes à la main. Je les ai recalculés, et ils sont justes dans les deux chartes. Il a aussi assombri son rouge et son vert, les deux fois, pour passer 4,5. Sur cette image, l'essai ne sépare pas l'outil du LLM. Une différence demeure. L'outil corrige toujours, parce que c'est écrit dans son code. Le LLM l'a fait les deux fois, et rien ne l'y oblige la fois suivante.

**Le coût.** Pour chaque charte, le LLM a écrit environ 13 000 jetons, l'unité dans laquelle il se facture, en deux minutes environ. Au tarif public de son API, environ 40 euros le million de jetons écrits, cela fait à peu près 50 centimes par charte, sans compter ce qu'il lit. Mille chartes coûtent environ 500 euros, et dix mille dix fois plus. Construire l'outil représente entre 1 000 et 2 000 euros de travail. Ensuite, une charte de plus ne coûte rien. La version bâtie sur un LLM demande de 500 à 1 000 euros d'intégration, pour l'interface et le branchement, puis se paie à l'usage. Je n'ai pas de chiffre d'énergie à donner, parce que je ne peux pas mesurer de mon côté ce que consomme une demande à un LLM.

**Les données.** L'outil n'envoie rien. Le LLM reçoit l'image chez son éditeur.

Je résume l'essai ci-dessous.

|                     | l'outil                                        | le LLM                                                  |
| ------------------- | ---------------------------------------------- | ------------------------------------------------------- |
| ce qu'il rend       | une charte de six pages                        | une charte de six pages, au format imposé               |
| deux lancements     | deux chartes identiques                        | deux chartes très proches, aucun code couleur en commun |
| les contrastes      | corrigés jusqu'au seuil, par construction      | corrigés jusqu'au seuil dans cet essai                  |
| ce qui est envoyé   | rien                                           | l'image, à l'éditeur du LLM                             |
| le coût par charte  | rien, après 9,0 Mo téléchargés une fois        | environ 50 centimes et environ deux minutes             |
| le coût à construire | entre 1 000 et 2 000 euros, une fois          | de 500 à 1 000 euros d'intégration                      |

Le LLM sait faire ce travail. Ses deux chartes se ressemblent sans être les mêmes, et la répétabilité que demande le cahier des charges n'y est pas.

## ce que je réponds à l'entreprise

Je lui propose l'outil sans LLM, et je reprends avec elle les cinq contreparties.

- **La dépendance.** Le modèle est un fichier sous licence MIT que son site sert lui-même. Personne ne peut en changer le prix ou le remplacer à sa place.
- **La valeur.** J'ai choisi de publier le code de mon outil, et un concurrent peut le copier. La valeur est dans les réglages, c'est-à-dire les axes, les images de référence et les règles. L'entreprise les adapte à ses clients.
- **La répétabilité.** La même image et le même nom rendent la même charte.
- **Le coût.** Elle paie la construction une fois. Une charte de plus ne lui coûte rien, et elle peut laisser venir le trafic qu'elle cherche sans surveiller une facture.
- **Les données.** L'image du visiteur ne quitte pas son navigateur.

Elle y perd ce qu'un LLM sait faire de plus, rédiger. Si elle veut une intention ou des règles d'usage écrites dans la charte, je pèserai un LLM pour cette seule fonction.

Je lui dis aussi ce que vaut la charte que l'outil rend. Elle sert au visiteur en début de projet, à comprendre la direction à prendre avant d'y mettre le temps d'un graphiste. Je la tiens pour une base de travail.

Ce cas est celui d'un outil public et gratuit. Pour un outil métier interne, la pesée change. Ses utilisateurs sont connus et relisent ce qu'ils reçoivent. Chaque usage coûte, mais il leur fait gagner du temps. Il faut encore regarder quelles données ils confient à l'outil, et de quel éditeur il dépend. La démarche est la même, et sa conclusion peut être le LLM.

Le [générateur de charte graphique](https://arbona.app/outils/charte-graphique/) est en ligne, gratuit et sans inscription. Si vous vous posez la question pour votre propre outil, [parlons-en](https://arbona.app/#contact).

## crédits

- **Le modèle.** TinyCLIP ViT-8M/16 Text-3M YFCC-15M, de Kan Wu, Houwen Peng, Zhenghong Zhou, Bin Xiao, Mengchen Liu, Lu Yuan, Hong Xuan, Michael Valenzuela, Xi (Stephen) Chen, Xinggang Wang, Hongyang Chao et Han Hu (Microsoft), sous licence MIT. Ses auteurs le décrivent dans *TinyCLIP: CLIP Distillation via Affinity Mimicking and Weight Inheritance* (ICCV 2023) et [le publient avec son code](https://github.com/wkcn/TinyCLIP).
- **Le fichier du modèle.** L'[export au format ONNX](https://huggingface.co/onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX) que publie `onnx-community` sur Hugging Face.
- **La coupe.** La fonction `extract_model` de la bibliothèque `onnx`, appelée par [le script de coupe](https://github.com/arbona-robin/charte-graphique/blob/main/scripts/model/cut-image-encoder.py).
- **Le moteur.** Transformers.js, de Hugging Face, fait tourner le modèle dans le navigateur.
- **Les images de référence.** 27 images, dont 4 du domaine public et 23 sous licence CC0. Elles viennent du Metropolitan Museum of Art, des musées de la Smithsonian Institution, de Wikimedia Commons et de Flickr, et cinq ont été dessinées pour l'outil. [Chaque image a sa source et sa licence](https://github.com/arbona-robin/charte-graphique/blob/main/reference-set/manifest.json).
- **L'image de l'essai.** *Painterly Architectonic*, Lioubov Popova, 1916, domaine public, [sur Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Painterly_Architectonic_-_Lyubov_Popova.jpg).
- **Les polices.** Dix familles sous licence SIL Open Font License 1.1, servies depuis Fontsource. Ce sont Atkinson Hyperlegible Next, Bricolage Grotesque, EB Garamond, Fraunces, Inter, Jost, Libre Franklin, Literata, Nunito et Space Grotesk.

La [liste complète](https://github.com/arbona-robin/charte-graphique/blob/main/THIRD-PARTY.md) est dans le dépôt de l'outil.
