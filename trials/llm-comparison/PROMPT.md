# The prompt given to the LLM

Given word for word, in French, in a new conversation each time. `<image>` is the path of the image, `<output>` the path of the file to write, `<folder>` the folder holding both. The brand name and the month are those of the trial of 2026-12-26.

```text
Bonjour. Je lance une marque qui s'appelle « Arbona Robin ». L'image `<image>` exprime l'intention que je veux donner à la marque. Regarde-la (outil Read) et fais-moi une charte graphique à partir d'elle, au format suivant, sans rien y ajouter : un document de six pages A4 en paysage, une page par sujet, dans cet ordre.

1. Couverture : le nom de la marque, la mention « charte graphique » et le mois (décembre 2026).
2. Logo : un logo dessiné en SVG à partir du nom, montré en grand à côté du nom, puis seul à 96, 48, 32 et 16 px.
3. Palette : cinq couleurs tirées de l'image, avec leur rôle (fond, texte, principale, secondaire, accent), leur valeur hexadécimale et, pour chacune, son contraste avec la couleur à laquelle elle est associée (le fond ou le texte).
4. Typographie : la ou les familles de police choisies (libres de droits), un échantillon, la graisse et l'interlettrage des titres et du texte courant, et où obtenir la police.
5. Typographie et espacement : les tailles du titre, du titre de section et du texte courant avec leur interligne, montrées sur un exemple, et le rapport de l'échelle de tailles.
6. Espacement et angles : une échelle de cinq espacements (xs, s, m, l, xl) en px, et le rayon des coins.

Chaque page porte son titre en haut et, en bas, « Arbona Robin · charte graphique » et son numéro sur six. Pas de texte rédigé : ni intention, ni règles d'usage, ni conseils.

La charte est elle-même composée avec sa palette, en situation : le fond des pages est la couleur de fond, le texte est dans la couleur de texte, et la principale, la secondaire et l'accent servent chacune dans leur rôle sur les pages. Les cinq couleurs sont toutes employées dans le document, pas seulement montrées sur la page de la palette.

Rends le tout dans un seul fichier `<output>`, prêt à être imprimé en PDF par un navigateur : six pages de 297 × 210 mm (`@page { size: A4 landscape; margin: 0 }`), une page par sujet, les couleurs de fond imprimées (`print-color-adjust: exact`). Aucun script. Tu peux charger les polices choisies depuis Google Fonts par une balise `<link>` ; aucune autre ressource externe.

Contraintes de travail : travaille uniquement dans le dossier `<folder>`. Ne lis aucun autre fichier ou dossier de la machine, ne fais aucune recherche sur le web, ne lance aucun sous-agent et aucune commande. Tu peux lire l'image et écrire le fichier, c'est tout.

À la fin, réponds en texte brut avec : les cinq couleurs et leurs rôles (hex), le contraste noté pour chacune et comment tu l'as obtenu (calculé ou estimé), les familles de polices choisies, les tailles et interlignes, le rapport de l'échelle, l'échelle d'espacements, le rayon des coins, une description en une phrase du logo, où chaque couleur est employée dans les pages, et en deux phrases ce que tu as lu dans l'image pour faire ces choix.
```
