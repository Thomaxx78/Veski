# Veski : passation du projet

État au 16 décembre 2026. Ce document suffit pour reprendre le projet sans l'historique des conversations. Il remplace tous les anciens prompts.

**À lire en premier :** l'étape C (le tunnel) n'est **pas validée**. La caméra est continue, mais l'image est inutilisable. La prochaine tâche est la section 5.

---

## 1. Le projet

**Veski** est un projet de cours fictif : le « Waze du métro parisien ». On entre une destination, l'app montre le trajet, les alertes signalées dessus et une alternative.

- Fonction star : les contrôleurs signalés. Autres alertes : train bondé, retard, panne, travaux, divers.
- Phrase clé : « Le métro, vu par ceux qui sont dedans. »
- Un seul site : `/` est l'intro au scroll, `/app` est l'application.

**Limites à ne jamais dépasser**

- Maquette uniquement : aucun backend, aucun signalement réel, rien n'est partagé entre utilisateurs. En France, diffuser la présence de contrôleurs est un délit (article L2242-10 du Code des transports).
- Mention visible : « Projet étudiant fictif, données simulées ».
- Aucun logo, plan ou police de la RATP. Pas de faux témoignages ni de faux chiffres.

**Style urbain :** le métro comme mur d'affiches collées et déchirées. Papier `#E9E4D8`, encre `#141414`, rouge `#D92B2B` réservé à Veski, à l'action principale et aux alertes. Titres en Anton, interface en Archivo. Ton direct, tutoiement. Pas de néon, de dégradé violet, de glassmorphism ni d'emojis.

**Technique :** Vite + TypeScript sans React, three, gsap (ScrollTrigger, SplitText), lenis pour l'intro, animejs v5 pour l'app (`import { animate } from 'animejs'`). Pas de Blender pour l'instant.

---

## 2. Ce qui est fait

Informations issues des rapports de Claude Code, sauf mention contraire.

| Étape | État |
|---|---|
| A. Inventaire des modèles | Fait |
| B. Train sur ses rails | Validée sans contrôle visuel détaillé |
| C. Tunnel : allègement du train | Fait : 5,1 Mo sur téléphone, 10 Mo sur ordinateur |
| C. Tunnel : caméra continue | Faite, sans coupure, 0 collision sur 200 positions |
| C. Tunnel : image | **Terminée et acceptée** (vitres, inox, brume, bloom, grain, cadrage) |
| D1. Station seule | **En cours** (tâche actuelle) |
| D2 à H | Pas commencées |

**Décisions prises**

- Train principal : le R46 d'Alex Murias, en 3 voitures. Le train de kane_sk06 reste dans `sources/` et n'est pas chargé.
- Une seule voie continue, et le scroll fait avancer et reculer le train.
- Aucune coupure ni fondu au noir pendant les mouvements de caméra.
- Ciel de l'aube : Qwantani Dawn, déjà téléchargé. Citrus Orchard est rejeté, trop gris.
- Deux trajectoires de caméra différentes pour ordinateur et téléphone.

**Bug déjà résolu, à ne pas réintroduire :** dans `extract_r46.mjs`, l'index du modèle d'origine n'a pas de `byteOffset`. Il faut écrire `bv.byteOffset ?? 0`, sinon les triangles sont vides et le train est invisible.

---

## 3. Les fichiers

- Page de travail : `http://localhost:5174/stepC.html`. Étape précédente : `stepB.html`.
- Captures : `captures/etape-c/`, 8 par format.
- Originaux : `sources/modeles`, `sources/textures`, `sources/ciels`. Ils ne vont jamais dans le site.
- `style-guide.html`, `tear-test.html` et `app.html` viennent d'une version précédente. Vérifie leur contenu avant de les réutiliser ou de les supprimer.

| Modèle | Auteur Sketchfab | Triangles d'origine |
|---|---|---|
| Station et train R46 | Alex Murias (@Xlay3D) | 1 113 196 |
| Tunnel | edauretir | 168 720 |
| Pont ferroviaire 76 m | Szakal (@Grabka) | 55 098 |
| Immeubles haussmanniens | Holistique.production | 1 315 821, à alléger fortement |
| Train de secours | kane_sk06 | 382 681 |

Tous en CC BY : auteur, lien, licence et mention « modifié » dans `CREDITS.md` et sur une page Crédits. Textures et ciels : Poly Haven, CC0.

---

## 4. Étape C — état (terminée et acceptée)

Le tunnel est validé. Tout vit dans `stepC.html` (Three via importmap, rendu par `EffectComposer`).

**Acquis, à ne pas casser :**
- **Tube droit** aligné sur l'axe du train (fonction `buildEnvironment`), pas sur la voie courbe — sinon train et caméra sortent du tube. Rayon 6 m, axe à 3 m.
- **Vitres** : pas de matière verre dédiée dans le modèle ; les vitres partagent les matières du corps. On les repère **par nom de mesh** (`cristal|ventana|window`, hors `marco|goma|soporte|frame|cover`) et on leur applique une matière verre transparente. L'intérieur chaud se voit à travers.
- **Réparation BLEND→opaque** permanente sur les panneaux acier (sinon caisse invisible), sauf verre.
- **Inox** : `scene.environment` = HDRI `mosaic_tunnel` via `PMREMGenerator` (jamais en fond) ; panneaux metalness 1, roughness 0.30, envMapIntensity 2.
- **Pas de mesh de cône de phare** (régression connue : disque gris / caméra qui entre dedans). Seulement des spotlights sur les rails.
- **Effets** : brume `FogExp2` (fond fondu, pas de trou noir), bloom seuil 0.9 (lampes + vitres seulement), grain **après l'OutputPass** (après sRGB), ±2.5/255.
- **Modes** : `?debug=1` coupe effets + éclaire neutre + neutralise métal/transparence.
- **Mesure** : `window.__trainCoverage()` (couverture train en pixels réels via layer 1), `window.__frameStats()` (écart-type zone sombre, fraction noire), `window.__measureBody()` (dimensions carrosserie en espace local).

**Résultats acceptés :** collision 0/200, console propre, couverture desktop 49-53 % (frontal contraint par le 16:9), mobile 51-75 %, σ zone sombre < 4 partout, noir < 1/3 partout.

**Deux corrections demandées (faites au passage vers D) :**
- **Échelle** : la carrosserie mesurait 4,135 m de large (réel R46 ≈ 3,05 m) alors que la hauteur (3,70 m) est juste → le modèle est **étiré en largeur**. Correction = **scale Z ×0,738** (largeur seule), + rails à l'**écartement réel 1,435 m** (±0,7175). Longueur 49,9 m et hauteur conservées.
- **Plan frontal ordinateur** : garder la distance de sécurité (hl+4,7, hors boîte de danger hl+4) et **resserrer la focale** vers ~40° d'angle vertical pour que la face remplisse 85-95 % de la hauteur.

---

## 5. Prochaine tâche : D1 — la station seule

Construire la station comme **point de départ du voyage**, dans le même fichier/approche que le tunnel. Méthode identique : **d'abord tout en lumière neutre sans effets, puis ambiance, puis effets**.

1. **Base** : station d'Alex Murias, prolongée à ~90 m en répétant ses modules. Aucun raccord ni répétition évidente : varier saletés, affiches, bancs. Quai d'origine ~34 m.
2. **Ambiance parisienne** : carrelage blanc usé et brillant, voûte si possible. **Retirer tous les panneaux new-yorkais.**
3. **Murs** : grandes affiches Veski en papier collées/superposées/déchirées. Papier `#E9E4D8`, encre `#141414`, rouge `#D92B2B`, titres en Anton.
4. **Lumière** : néons blancs légèrement froids au plafond, intérieur du train chaud, sol humide à reflets. **Plus clair que le tunnel.**
5. **Départ** : train à quai, portes ouvertes → au scroll elles se ferment, le train part et accélère. (Si les portes ne sont pas séparables dans le modèle, le dire.) La caméra part du quai, suit le train, entre dans le tunnel derrière/à côté et **rejoint exactement la trajectoire de l'étape C**. Aucune coupure ni fondu ; la lumière baisse naturellement à l'entrée.
6. **Premier plan** : garder une zone calme pour le futur titre VESKI et le champ « Où tu vas ? » (ne pas les ajouter encore). Téléphone : train de trois quarts serré.

**Contrôle D1 :** collisions sur tout le trajet station + tunnel, **400 positions**. Triangles et poids dans les limites (§7). 8 captures par format, dont 3 pendant l'entrée dans le tunnel. Pour chaque capture, oui/non : on reconnaît le lieu en 1 s ? le train a l'air en métal ? la lumière a une source visible ? Corriger chaque « non » avant de montrer. **STOP avant le viaduc.**

---

## 6. La suite

**D. Les autres décors**, même qualité et mêmes matières que le tunnel :

- Station : carrelage blanc usé, affiches Veski, ambiance parisienne. Le quai d'origine fait environ 34 m : le prolonger à environ 90 m en répétant ses modules.
- Viaduc à l'aube : pont répété, immeubles en silhouettes lointaines dans la brume, moins de 30 000 triangles chacun.
- Tunnel rouge : le même tunnel avec une lumière d'alarme lente et douce.
- Terminus : la station réutilisée, au petit matin.
- Changements de décor cachés dans la pénombre des tunnels, sans coupure.

**E. Le récit au scroll**

1. Quai : VESKI géant, champ « Où tu vas ? » (Bastille par défaut).
2. Départ : les portes se ferment, la caméra rattrape le train.
3. Tunnel : « La 13 est blindée. » « Encore 8 minutes. » sur des affiches géantes.
4. Viaduc : plan large, respiration.
5. Tunnel rouge : « Ça contrôle à Châtelet. »
6. Aiguillage : « Tout droit » (contrôleurs) ou « Passe par là » (voie libre, + 3 min). Les deux voies ont la même longueur, la hauteur de page ne change jamais. Sans choix : « Passe par là ».
7. Terminus : les portes s'ouvrent, l'app est derrière.

Boutons « Ouvrir l'app » et « Passer l'intro » toujours visibles. Textes en vrai HTML.

**F. App, écrans 1 à 4 :** carte, choix du trajet (rapide, tranquille, zéro alerte), trajet en direct (écran star, la ligne se sépare à l'alerte), signaler en deux taps.

**G. App, écrans 5 à 7 :** détail d'une alerte, mes lignes, profil. Puis le passage de l'intro à l'app.

- Réseau fictif de 5 lignes et environ 30 stations, vrai calcul d'itinéraire, alertes simulées qui apparaissent et expirent. Tout repart à zéro au rechargement.
- Trois niveaux d'alerte : bloquant, à éviter, info. Toujours une icône et un mot, jamais la couleur seule.
- Mode présentation : `C` contrôleurs, `P` panne, `R` réinitialiser, avec les mêmes boutons dans le profil.
- Ordinateur : barre latérale et panneau à gauche. Téléphone : barre basse et panneau qui monte. Deux vraies versions.

**H. Finitions :** son désactivé par défaut, performance, accessibilité, `prefers-reduced-motion`, README, configuration Vercel avec accès direct à `/app`.

---

## 7. Objectifs techniques

- Triangles visibles : 300 000 sur ordinateur, 100 000 sur téléphone.
- Téléchargement : 15 Mo sur ordinateur, 7 Mo sur téléphone.
- 60 images/s sur ordinateur, 30 sur un téléphone moyen, qualité adaptative.
- Three.js chargé à la demande, jamais dans `/app`.
- Meshopt compresse les fichiers mais ne réduit pas les triangles : utiliser `simplify` pour ça.

## 8. Méthode de travail

- Une étape à la fois, avec un STOP à la fin. Ne jamais enchaîner sans validation.
- Réponses courtes, en français. Pas de longs rapports.
- Montrer les images, pas seulement les décrire. Dire honnêtement ce qui est raté.
- « Terminé » veut dire : build sans erreur, console propre, captures regardées et critiquées.
