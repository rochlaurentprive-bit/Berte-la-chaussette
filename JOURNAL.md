# Développement Android 1.1

## Sauvegarde de secours

La reprise valide les étapes, les positions, les collections et les pouvoirs. Si la dernière sauvegarde est illisible, le jeu essaie la précédente. Le choix « Effacer » supprime les deux. Les données de la 1.0 restent compatibles.

Vérifications réussies avec node progress.test.mjs, node build.cjs, la préparation de la page Android et node path-test.cjs. Le test simulé atteint l’épilogue avec repositionnement entre les missions. Aucun test sur téléphone physique à ce stade.

Prochaine priorité : fluidité sur mobile, notamment les écritures répétées de l’interface et le coût des scènes 3D. Conserver la version 1.0 publiée et vérifier la signature avant une future mise à jour.

## Interface tactile et travail par image

Les indications ne sont réécrites que lorsque leur contenu change. La mini-carte masquée ne se redessine plus. En paysage Android, les boutons d’action, de pause et du carnet mesurent au moins 48 pixels CSS dans chaque dimension.

Test Chromium tactile (640 × 360) sur 120 images à l’arrêt avec hud.test.cjs : 720 mutations de l’interface avant correction, zéro après, aucun dessin de la carte cachée. Le retour à proximité du témoin et la variation des cœurs restent visibles. Cette mesure ne donne pas le débit d’images sur téléphone.

Tests réussis : progress.test.mjs, compilation web et préparation Android, path-test.cjs jusqu’à l’épilogue, puis simulation sur la page Android préparée (800 × 360, dimensions des commandes, saut, manette, pause et sauvegarde). Aucun nouvel APK publié.

Prochaine priorité : manette, en particulier les entrées simultanées des gâchettes et des axes et la déconnexion en jeu.

## Manette Android et retour au tactile

Défaut reproduit puis corrigé : un mouvement de stick libérait une gâchette maintenue. Les touches et les axes de la croix et des gâchettes sont désormais combinés. Débrancher la manette utilisée met la partie en pause. Le retrait d’un autre périphérique est ignoré. Les commandes tactiles suivent aussi les changements de périphérique dans le tambour.

Vérifications réussies : compilation Java et DEX (API 35, minimum 26), bridge.test.cjs, progress.test.mjs, compilation web, page Android préparée puis testée via android/test.cjs avec le chemin HTML en argument (déconnexion, reprise tactile, reconnexion et sauvegarde), path-test.cjs jusqu’à l’épilogue. Événements simulés, aucune manette physique testée. Aucun APK publié.

Prochaine priorité : caméra et collisions, en particulier près des murs et des grands meubles.

## Caméra et collisions des grands meubles

La caméra conserve sa direction en approchant des murs et se relève progressivement. Les deux étagères, la machine, le canapé et la valise utilisent leurs dimensions 3D pour les collisions et disparaissent quand ils masquent le personnage. Une ancienne sauvegarde prise dans un meuble replace Micheline à proximité. Deux boutons situés dans la valise et la Reine des mites dans le canapé ont été déplacés en conservant leurs identifiants.

Tests réussis : camera.test.cjs (1 944 cas de caméra, masquage et retour des cinq meubles, anciennes positions, collision en marchant, centres des 24 boutons et cinq adversaires hors des meubles), progress.test.mjs, android/bridge.test.cjs, hud.test.cjs et path-test.cjs jusqu’à l’épilogue. Compilation web et préparation HTML Android réussies. Aucun APK publié.

Prochaine priorité : tester les trajets entre objectifs avec les déplacements et sauts du jeu, sans repositionnement automatique entre missions.

## Parcours continu et fil rose

Le test de scénario déplace les jumelles au stick simulé entre les objectifs, avec quatre impulsions de saut et les transitions normales de l’histoire. Il atteint l’épilogue sans modifier les coordonnées. Les points de passage du test sont indépendants du calcul du fil rose.

Le fil et la flèche suivent désormais un itinéraire autour des grands meubles et des piles de linge. Une pile portant un indice reste accessible par saut. Tests réussis sur 36 traversées avec obstacles, les 12 étapes du scénario, la caméra, l’interface, la sauvegarde et les entrées de manette. La page Android préparée a passé les essais tactiles et de reconnexion dans Chromium. Pas d’essai sur appareil physique ni de nouvel APK publié.

Prochaine priorité : étoffer les décors 3D et les animations des personnages tout en préservant la lisibilité et la fluidité sur téléphone.

## Gestes des jumelles et lagon

Les bras et la loupe suivent le mouvement, les yeux clignent et le corps amortit les réceptions. Les costumes sont réutilisés ou libérés au changement. La jumelle qui suit Micheline remplace désormais celle de la scène des retrouvailles, y compris après une reprise. Tahiti reçoit des îlots, des fleurs, des vaguelettes et un voilier animé. Les ombres au sol utilisent une texture locale.

Validation : animation.test.cjs (gestes, costumes, vagues, jumelles), path-test.cjs, camera.test.cjs, hud.test.cjs et inspection de trois captures Chromium tactiles 840 × 410 de la page Android préparée. Pas de mesure sur téléphone physique.

## Cinq gardiens

Vague au ras du sol, tir rapide, éventail, rayons alternés et tourbillons donnent à chaque gardien une attaque identifiable. Une animation et une indication précèdent chaque attaque. Le bouton tactile affiche le temps de recharge. Les projectiles disparaissent en quittant un combat.

Validation : combat.test.cjs vérifie les cinq salves, avertissements, bouclier, saut par-dessus la vague, dégâts et fin de combat. Les tests de parcours, d’interface et de la page Android préparée passent sous Chromium.

## Les indices de Téléplacard

Douze pages de carnet se dévoilent au fil de l’enquête. Le joueur peut répliquer à Jean-Patrique-Michel, relire ses notes en direct et désigner la preuve qui innocente Bernadette. Le cadeau choisi à Tahiti est conservé et porté par José après les retrouvailles.

Tests de progression et d’animation, scénario au stick avec fausse piste puis bonne réponse, cadeau et retrouvailles, et page Android en simulation tactile réussis. L’APK 1.0 est inchangé.

## Ambiances et musique

La machine se place à gauche ou à droite selon la caméra et les vagues se rapprochent au bord de l’eau. Le tambour augmente la réverbération des effets. Les deux ambiances ont un fondu de boucle et les pistes silencieuses cessent de jouer après le fondu. La musique reprend à la position mémorisée.

Validation : audio-mix.test.mjs pour les niveaux, panoramique et raccords, audio-browser.test.cjs pour le décodage des neuf fichiers et les transitions réelles Web Audio dans Chromium, puis path-test.cjs. Ces tests ne remplacent pas une écoute sur un appareil Android.

## Rendu mobile des tissus et des effets

Les objets opaques compatibles partagent un matériau par texture et conservent leurs couleurs par sommet. Le fil rose, les étincelles et les bulles sont dessinés par instanciation. Dans rendering.test.cjs, sur la scène de départ à 640 × 360, les appels de rendu passent de 336 à 99 au repos et de 396 à 100 avec une salve. Le fil seul passe de 55 appels à un. Ces mesures ne sont pas une fréquence d’images sur téléphone.

Contrôle visuel du lagon et des retrouvailles. Tous les tests de progression, itinéraires, caméra, interface, animations, combat, scénario, audio, manette et page Android préparée ont réussi. Aucun changement à l’APK 1.0 ni à la signature.

## Vérification de la branche

La commande npm test reconstruit les deux pages et exécute les douze scripts de test. Exécution complète réussie avec Chromium, sans compilation ni installation d’APK. Le SHA-256 de downloads/Berte-1.0.apk reste identique au fichier publié. Voir le guide pour les nouvelles interactions.

Prochaine priorité : vérifier le guidage après la réunion des jumelles, notamment la recherche des boutons restants et les objectifs facultatifs sur mobile. Garder le journal et les vérifications à jour.

## 28 décembre · Exploration après les retrouvailles

Le fil, la carte et le radar indiquent les boutons manquants, la tenue de José puis les derniers gardiens. Suppression de l’entretien fantôme et des marqueurs après la dernière récompense. La restauration rétablit la victoire obligatoire sur le Kraken à partir de l’étape 5.

Les 13 tests de npm test passent sous Chromium. Nouveau parcours à 640 × 360 au stick simulé, avec les gardiens déjà vaincus, 24 boutons ramassés et tenue obtenue à 30 Hz. Le test contrôle aussi le retour du repère quand il reste un gardien. Aucun essai sur téléphone physique.

## 28 décembre · Contrôles simultanés

La croix directionnelle fonctionne en exploration et dans le tambour. Les petits écarts des sticks restent neutres. Chaque geste tactile garde son doigt de départ, se termine en pause ou sur annulation, et un glissement lent de caméra ne frappe plus.

input.test.cjs et android/test.cjs réussis sur page préparée avec Chromium. Contrôle visuel à 568 × 320 pour José, les jumelles et le Kraken. Le bandeau du Kraken effleure l’objectif sur ce petit écran.

## 28 décembre · Lisibilité des combats

Le bandeau remplace temporairement la fiche d’objectif, affiche la portée effective des frappes et met l’alerte du gardien en jaune. Le guidage revient en sortie de combat. Ajustement du placement tactile sous 640 pixels.

Les 15 tests de npm test passent. Le contrôle de mise en page mesure 18 configurations de 533 × 300 à 1024 × 768 sur la page Android, avec vérification des boutons de 48 pixels minimum. Capture du Kraken vérifiée sous Chromium.

## 28 décembre · Stockage et reprise

La partie courante est écrite avant la copie de secours. Un refus de stockage déclenche un avertissement en pause et une possibilité de réessayer avant de quitter. Les options sont validées indépendamment, les touches réservées ou en conflit écartées. Une pause sur la tyrolienne conserve le dernier point de reprise.

Les 16 tests de npm test passent, dont les simulations de quota, sauvegarde illisible, réglages invalides, reprise du stockage, parcours complet et page Android.

## 28 décembre · Apparence des gardiens

Tentacules et mousse du Kraken, flexible et brosse d’Aspirator, ailes à motifs et antennes de la Reine, manteau et couronne du Seigneur, cornes et laine du Mouton. Rendu de contrôle des cinq modèles réunis sous Chromium, un maillage par gardien, 44 592 triangles au total.

Tests de combat et parcours jusqu’aux retrouvailles réussis. Sur la scène de départ de rendering.test.cjs, 99 appels de dessin au repos et 100 en action, avec 409 722 triangles au repos contre 402 138 auparavant. Empreinte de l’APK 1.0 inchangée.

## 28 décembre · Téléplacard après les retrouvailles

Trois échanges facultatifs avec le témoin, Bernadette et le Bac à linge. La caméra suit l’interlocuteur. La réponse de Berte dépend du souvenir de Tahiti, avec une réplique prévue pour les anciennes sauvegardes sans cadeau. Micheline annonce le bilan quand la collection est complète.

Parcours au stick sur les 12 étapes, collecte des 24 boutons, trois échanges sans altération de la sauvegarde et deux variantes de cadeau vérifiés. Tests de combat avec et sans galerie et simulation de la page Android réussis. La galerie est reproductible avec node combat.test.cjs --galerie.

Prochaine priorité proposée pour la branche Android 1.1 : vérifier les trajectoires de Berte près des meubles et à la descente des tyroliennes, puis la fluidité des déplacements à deux. Aucun APK intermédiaire publié.

## 28 décembre · Les jumelles en mouvement

Reproduction d’une traversée d’étagère par Berte. Elle contourne désormais les cinq meubles, marche et cligne des yeux. Les jumelles montent ensemble sur les deux tyroliennes. La caméra reste orientable, les poignées suivent les personnages et la reprise utilise le départ jusqu’à l’arrivée enregistrée.

npm test réussi avec 17 scripts. Après ajustement de la hauteur du câble et des poignées, nouveaux contrôles de caméra, animations et collecte réussis. twins.test.cjs vérifie 15 contournements, 6 traversées à deux à 20, 30 et 60 Hz simulés et un départ solo. Captures latérales et arrière sous Chromium.

## 28 décembre · Bruitages des jumelles

Les pas suivent la foulée et alternent entre deux extraits de la piste de tissu. Le saut, la réception et la glisse ont des découpes et vitesses dédiées. Panoramique relatif à la caméra pour Berte, les boutons et les tirs. Sources audio inchangées.

Tests unitaires et rendu Web Audio hors ligne réussis pour les huit effets. Débuts des pas mesurés à 2,73 et 0,50 ms dans le signal rendu, hors latence de l’appareil. Les neuf fichiers se décodent. Transitions, reprise, animations, tyroliennes, parcours et combats vérifiés.

## 28 décembre · Anticiper les attaques

Les cinq gardiens annoncent leurs attaques par des flèches au sol. La direction est fixée dès l’alerte et les projectiles courbes suivent la trajectoire affichée. Cadrage progressif sans modifier les angles choisis. Après une défaite, les sœurs sont replacées ensemble et le retour est sauvegardé.

Contrôle visuel du Kraken, de la Reine et du Seigneur. Esquive du tir d’Aspirator à 20, 30 et 60 Hz simulés, alertes, fin du combat et retour après défaite vérifiés dans combat.test.cjs. Parcours principal et collecte terminés sous Chromium.

## 28 décembre · Témoins et indices en gros plan

Albert a des poches cousues, Jean-Patrique-Michel un col et un motif fleuri, le reporter de Téléplacard un micro. Le code PPT est en relief sur l’étiquette et la valise. La caméra se rapproche de la pince et de l’étiquette pendant leur examen. Correction d’une erreur de cadrage lors des entretiens. Timi, le tee-shirt rétréci, donne un conseil et un mot facultatif conservé dans la sauvegarde.

Vérifications réussies sous Chromium avec les 17 scripts de npm test. Après le dernier ajustement du fil, nouveau contrôle des dialogues, de l’inspection des deux indices, de la sauvegarde, de la compilation hors ligne et des 18 configurations tactiles. Empreinte de l’APK 1.0 inchangée. Aucun essai sur appareil physique.

Prochaine priorité proposée : parcourir les quatre combats facultatifs avec les commandes de jeu et tester une reprise Android entre les victoires, puis ajuster la difficulté selon les résultats.

## 28 décembre · Reprise entre les gardiens

Le test Android sous Chromium reproduisait une victoire enregistrée avec la position du départ. Les récompenses, combats et choix d’équipement enregistrent désormais la position en même temps que le progrès. Les exceptions pour le tambour et la tyrolienne sont conservées.

android/guardians.test.cjs parcourt les quatre combats facultatifs au stick simulé avec gâchette ou frappe tactile, puis recharge la page après chaque victoire. Les quatre positions, les boutons et les souvenirs sont conservés. De un à deux cœurs perdus par combat sans bouclier. Tests des commandes, combats, jumelles et collecte également réussis.

## 28 décembre · Les défis de Téléplacard

Après les retrouvailles, le carnet donne accès à cinq revanches à un cœur. Une étoile par gardien, tenue Nuit étoilée à cinq. La sauvegarde conserve le point de départ, même pendant le défi.

Tests réussis sous Chromium pour les cinq victoires, le doublon, la défaite, la nouvelle tentative, l’abandon et les tenues de José. Validation des médailles au chargement et vérification visuelle à 800 × 380. Pas d’essai sur téléphone physique.

## 28 décembre · Protection et recharge

Le bouton Bouclier affiche les deux secondes de protection puis la recharge. Les jauges de frappe et d’élan indiquent quand réutiliser ces actions. La durée du bouclier reste celle choisie au lancement, même si le pouvoir change. Vérifications réussies des deux durées, des combats, des défis, des 18 configurations tactiles et de l’absence de réécriture au repos sur 120 images.

## 28 décembre · Commandes de manette

Deux défauts reproduits puis corrigés. Un appui simultané ne traverse plus deux menus et une gâchette analogique reste activée entre 35 et 20 % après pression. Le stick règle les curseurs horizontalement, avec un seuil de relâchement distinct pour limiter les rebonds.

Tests du pont Android, des entrées et des quatre gardiens réussis, y compris frappe et bouclier simultanés. La suite de 19 tests de la reprise a également terminé avec succès, dont le parcours jusqu’aux retrouvailles, les neuf pistes décodées et la page Android hors ligne.

## 28 décembre · Caméra guidée

Un appui sur R3, C, la flèche de distance ou l’encart du gardien tourne la caméra vers le prochain segment du trajet ou l’adversaire. Rotation de 360 ms par le chemin le plus court. La caméra manuelle et la pause ont priorité. Une ancienne affectation de C est conservée.

Tests réussis des entrées, du chargement des touches, des 1 944 cadrages près des murs et des 18 mises en page Android.

## 28 décembre · Albert retrouve les jumelles

Albert revient au placard après le retour de Tahiti. Il reparle du caddie de Timéo et de sa ceinture. La fin du dialogue change après les cinq étoiles. Pour les entretiens à trois, le cadrage tient compte de la position de Berte et elle regarde son interlocuteur.

La suite de 19 tests a réussi après le recentrage. Pendant l’ajout d’Albert, le test d’animation a détecté une confusion entre les coordonnées des personnages et la méthode at des chaînes de texte. Corrigé. Parcours jusqu’à l’étape 12, collecte, entretiens, animations, rendu, tyroliennes et page Android vérifiés. Le nouveau test Android ouvre une revanche à la manette, simule la veille puis recharge la page. Position extérieure, 24 boutons, cinq victoires et souvenirs conservés sans étoile indue. Testé sous Chromium. Empreinte de l’APK 1.0 inchangée.

## 28 décembre · Mixage des menus

Le carnet et la pause abaissent progressivement le gain de la musique et des ambiances à 65 %, sans redémarrer les pistes. Tests du mixage en exploration, combat, essorage et à Tahiti réussis. Les neuf fichiers se décodent sous Chromium. Transitions, reprise audio et 18 configurations tactiles vérifiées. Reste à écouter sur haut-parleurs et casque Android.

## 28 décembre · Récupération de la partie

Les réglages ne réécrivent plus la partie. La première sauvegarde crée aussi une copie et les étapes invalides sont refusées avant écriture. En cas de corruption, l’accueil propose de reprendre la copie ou de relire le stockage. La pause permet de réessayer une écriture refusée.

Tests de stockage, de saisie et de récupération réussis. La page Android sous Chromium à 568 × 320 a retrouvé les victoires, les médailles, Timi et le cadeau de Tahiti après corruption, puis redémarré sur la partie réparée.

## 28 décembre · Menus tactiles

Sur le petit écran de 533 × 300, les deux boutons secondaires de l’accueil étaient trop petits. Les menus ont désormais des cibles tactiles d’au moins 48 pixels CSS. Les cinq curseurs affichent leur valeur et tiennent sur deux colonnes.

Tests réussis sur six formats de 533 × 300 à 1 024 × 768, 18 configurations du jeu, réglage au stick et défilement à la croix. Récupération de partie confirmée avec les nouveaux menus.

## 28 décembre · Course et frappe maintenue

La course au bord du joystick a deux seuils pour éviter de basculer entre course et marche au moindre mouvement. La frappe maintenue ne se répète qu’à portée et respecte la recharge.

Les quatre gardiens ont été vaincus à 30 et 60 images simulées par seconde. Six et huit pressions distinctes pour les deux premiers. Une pression maintenue pour sept frappes à la gâchette et neuf au tactile. Annulation, pause, deuxième doigt et reprise Android vérifiés.

## 28 décembre · Coût du rendu tactile

Les fenêtres partagent un matériau. Sommets identiques des boîtes regroupés, détails des perles, coutures et petits anneaux simplifiés. À 640 × 360 sous Chromium, la maison passe de 422 940 à 316 468 triangles et de 101 à 92 appels de rendu. Le combat passe de 306 046 à 236 054 triangles et le lagon de 162 580 à 144 552. Comparaison visuelle de trois cadrages à 800 × 380. Ce sont des comptages de géométrie, sans mesure de cadence sur téléphone.

## 28 décembre · Arrivée à Tahiti

L’ancien point d’arrivée coïncidait avec un palmier. Les 18 troncs et les deux valises bloquent désormais le passage. Le fil rose contourne la valise du retour et les obstacles au premier plan sont masqués selon leur hauteur. La manette conserve les faibles diagonales quand le stick est engagé.

Le premier parcours a buté sur la nouvelle collision de la valise. Le test suit désormais le détour proposé par le jeu et rejoint les deux valises sans passer au travers. Étape 12 atteinte, quatre sauts, environ 258 m parcourus. Tests caméra et commandes réussis, images de l’arrivée, de la pile et de l’embarquement contrôlées.

## 28 décembre · Le vol de retour

Berte trouve une carte postale sur la pile de serviettes. Un rappel de double saut apparaît à proximité. Au moment d’embarquer, la caméra cadre un hydravion animé par la houle, avec hélice mobile. Le cadrage s’adapte au texte sur les petits écrans. La poche de Gérard, les deux souvenirs et les retrouvailles sont préservés.

Les 21 tests de la suite ont réussi après les corrections de plage. Après ajout de l’hydravion, vérifications ciblées des animations, du rendu, du parcours jusqu’à l’étape 12, des menus et des commandes tactiles. Nouveau test d’embarquement sur la page Android à 533 × 300, 640 × 360 et 800 × 380, avec retour et rechargement à la maison. Captures contrôlées sous Chromium. APK 1.0 inchangé, aucun APK intermédiaire publié.

## 28 décembre · Reprise dans le tambour

L’essorage conserve le dernier passage, les chocs et la position latérale. Après fermeture, on peut continuer ou recommencer. La victoire et le choix du mode histoire persistent jusqu’au témoignage de Bernadette. Une nouvelle tentative réutilise le décor 3D.

Tests de validation des données, parcours complet et android/spin.test.cjs réussis sous Chromium. Veille à six passages après deux chocs, reprise à trois cœurs, victoire à 30 Hz, défaite à 60 Hz, nouvel essai et mode histoire vérifiés.

## 28 décembre · Trois pistes accessibles

Le prochain anneau est annoncé par son côté et par un bouton doré au tactile. La croix déplace d’une piste par pression. Le joystick reste libre. Le test a repéré et permis de corriger un chevauchement lié au placement des boutons Android.

Les douze passages ont été franchis sans choc par pressions tactiles. La croix a permis de terminer après la reprise. Les 24 configurations tactiles et le parcours au stick sont validés sous Chromium.

## 28 décembre · Mise en scène de l’essorage

Pistes contrastées, marquages mobiles, balises de lumière, chevrons sous les anneaux et obstacles barrés. Micheline balance les bras, les lève en sautant et réagit aux chocs. Une ombre matérialise sa position au sol.

Test du saut, des articulations, du déplacement de la piste et de la reprise réussi. 23 appels de rendu au départ sous Chromium, sur une vue de 568 × 320.

## 28 décembre · Écoute dans le tambour

Un effet existant annonce chaque anneau environ 0,9 seconde avant le passage. Sa position stéréo suit la piste. Le bruit du lavage baisse brièvement, tandis que la musique reste au même niveau. Le franchissement, le saut et le choc ont des sons distincts.

Tests de mixage et de décodage des neuf pistes réussis sous Chromium. Séquence des douze signaux et des six signaux après reprise vérifiée, sans répétition. L’écoute au casque et sur haut-parleurs Android reste à faire.

## 28 décembre · La preuve de Bernadette

Après l’essorage, un travelling 3D montre Berte avec le linge propre puis le chaton brodé sur sa pointe. Il est possible de passer la scène immédiatement et de la revoir depuis le sixième indice.

Essais de reprise après victoire, relecture sans changement de sauvegarde et retour à la bonne page réussis. Cadrage vérifié à 533 × 300 et 800 × 380. Le parcours au stick atteint toujours les retrouvailles.

## 28 décembre · Les motifs des chaussettes

José porte désormais une mouche sur la pointe. Le chaton de Berte et de Micheline reprend les détails du gros plan de Bernadette. Les deux motifs ont été contrôlés en images.

Suite complète réussie avant les derniers changements visuels. Après ces changements, tests ciblés réussis pour le rendu, les animations, l’essorage, les 24 configurations tactiles, les menus, le parcours au stick et les 24 objets. Nouveau test sur la page Android sous Chromium sans accès externe à 533 × 300 pour vérifier que la relecture du sixième indice conserve la sauvegarde. Aucun essai sur téléphone physique.

## 28 décembre · Sauvegarde remplacée pendant le jeu

Le test du retour de Tahiti reproduisait un écrasement à la fermeture (étape 11 au lieu de 5). Les points de contrôle et la confirmation d’effacement vérifient désormais la partie lue au départ. En cas de conflit, la pause propose de recharger ou de continuer sans enregistrer. Une copie absente ou corrompue est réparée même si le point de contrôle reste identique.

Tests réussis pour le stockage, les commandes, les duels et les scénarios Android de récupération et de relecture hors ligne. Le dernier reproduit le remplacement de la partie avant fermeture et rejoint la suite npm.

## 28 décembre · Passage manette et tactile

La croix neutralise aussi la dérive sur l’axe perpendiculaire. Le menu conserve sa sélection quand le stick oscille autour d’une diagonale ou reste incliné à l’ouverture. Le premier contact sur la vue 3D après la manette réaffiche les commandes sans frapper.

Tests du pont Android et des entrées simulées réussis, y compris le deuxième appui tactile, la course et le recentrage. Manette physique à vérifier.

## 28 décembre · Arrêt et visibilité au bord des meubles

Une esquive à 20 Hz pouvait laisser un écart de 0,31 unité devant l’étagère. Le déplacement s’approche désormais du bord à moins de 0,006 unité tout en glissant sur l’autre axe. Les meubles qui masquent Micheline réapparaissent quand la vue est suffisamment dégagée.

Essais réussis à 20, 30, 60 et 120 Hz, avec 1 944 orientations de caméra, passage près de Bernadette, parcours au stick jusqu’aux retrouvailles et cinq duels.

## 28 décembre · Téléplacard en direct

Après les retrouvailles, le carnet et l’écran final donnent accès à trois questions du Bac à linge. Les jumelles répondent sur un plateau 3D animé. L’émission laisse la progression intacte. Le mixage coupe le lavage sur le plateau et réduit la réverbération. Les réponses utilisent les effets existants, placés du côté de la jumelle qui parle.

La suite précédente a réussi. Nouveau test hors ligne sur la page Android préparée à 533 × 300, 640 × 360 et 800 × 380, scores 3/3 au tactile et 0/3 à la manette simulée, retour au carnet sans modification de la sauvegarde. Contrôle visuel des trois formats, mixage et décodage des neuf pistes réussis.

## 28 décembre · Adaptateur de manette Android

Correction de l’inversion accélérateur/frein sur les gâchettes de secours. Ajout du stick droit RX/RY quand la paire Z/RZ est absente, de la croix dédiée et de l’annulation des mouvements. Le clavier ordinaire reste séparé.

Le script android/tests/check-pad.sh vérifie le câblage des 16 boutons et des axes puis compile le DEX avec API 35 et minimum 26. Réussi avec ECJ et D8, ainsi que les tests du pont et des entrées. L’avertissement sur l’ancien appel plein écran subsiste. Aucun APK produit.

## 28 décembre · Silhouettes des projectiles

Aspirator lance des boutons, la Reine des mites un éventail de mites roses, le Seigneur des orphelines des étoiles et le Mouton des peluches en spirale. Le Kraken conserve sa vague. Chaque tir utilise un seul maillage partagé par type. Galerie 3D vérifiée avec quatre appels de rendu pour quatre modèles.

Tests des combats, des cinq duels, des budgets de rendu et des parcours Android à 30 et 60 Hz réussis. Les sauvegardes après victoire et interruption en arène ont été relues.

## 28 décembre · Signaux de combat

Chaque gardien annonce sa salve avec un effet existant placé en stéréo. Le bouclier gonfle et s’éclaire pendant un quart de seconde quand il absorbe une attaque. Les huit rayons du Seigneur ne produisent qu’un seul son de parade.

Tests de combat réussis pour les cinq signaux, le blocage des huit rayons et la fin de l’impulsion. Les duels, le parcours de l’histoire et le décodage des neuf pistes passent également.

## 28 décembre · Reprendre le double saut

Les sauvegardes conservent l’orientation de la caméra, la vitesse verticale et les sauts déjà utilisés. L’atterrissage efface le mouvement enregistré. Le départ vers Tahiti et le retour en chambre rétablissent le cadrage initial. Les données invalides sont ignorées et le personnage réapparaît au moins à la hauteur du sol.

Suite complète réussie avant les dernières modifications de combat et de reprise. Tests ciblés réussis après celles-ci pour la progression, le stockage, la caméra, les duels, les six trajets en tyrolienne, le parcours au stick et la récupération Android. Sur la page Android hors ligne sous Chromium, les trois rechargements successifs donnent 1, 2 puis 2 sauts consommés, sans réinitialiser la caméra. Le test rejoint la suite. Empreinte de l’APK 1.0 inchangée.

## 28 décembre · Les programmes de Bernadette

Les trois programmes validés sont enregistrés un par un. Une erreur conserve les bonnes réponses et Bernadette donne un indice. Les étapes cochées restent visibles après une reprise. L’entrée dans le tambour transfère la progression à la sauvegarde de l’essorage.

Tests réussis pour les données invalides, le parcours au stick et la page Android hors ligne à 533 × 300 avec erreur, retour, rechargements, tactile et manette simulée. Cadrage contrôlé sur capture.

## 28 décembre · Définition 3D sur mobile

La résolution 3D peut descendre en deux paliers si les images prennent plus de 34 ms en moyenne sur deux secondes. Elle remonte après six secondes fluides. Les pauses, menus et longues interruptions ne déclenchent aucun changement. Le texte et les commandes HTML gardent leurs dimensions.

Simulations à 20, 30, 35, 60 et 120 Hz et contrôle du tampon WebGL sous Chromium réussis. Interface et caméra vérifiées. Le gain réel sur téléphone reste à mesurer.

## 28 décembre · Réglages à la manette

Les réglages s’ouvrent sur le premier curseur à la manette. Maintenir le stick ou la croix ajuste sa valeur par pas de 5 après 430 ms. La répétition s’arrête au relâchement ou au changement de curseur.

Entrées simulées, six formats de menus et 24 configurations tactiles validés sous Chromium.

## 28 décembre · Flash info de 6 h 30

Micheline et le Bac à linge ouvrent l’enquête devant le village au lever du jour. Une question facultative revient sur la lessive de la veille et le sort de Timi. Le premier indice permet de revoir l’entretien, y compris après les retrouvailles.

Ouverture et relecture hors ligne testées sur la page Android préparée avec commandes tactiles et manette simulée. Cadrage contrôlé de 533 × 300 à 800 × 380. Le retour au premier indice conserve la sauvegarde. Parcours au stick jusqu’aux retrouvailles et reprise Android réussis.

## 28 décembre · Plans du carnet

« Voir le plan » montre la position, la direction de la caméra et le trajet du fil rose. Le plan de la maison situe aussi les boutons et les gardiens. Celui de Tahiti indique les palmiers et les valises. « Me guider » reprend la marche face au prochain détour.

Test sur la page Android hors ligne à 533 × 300, 800 × 380 et 1024 × 768. Guidage tactile et manette simulée, retour au carnet et absence de cible après la collection complète vérifiés. La consultation seule ne modifie pas la sauvegarde.

## 28 décembre · Calcul du fil rose

Les segments entièrement du même côté d’un obstacle sont écartés avant les divisions. La boucle ne crée plus de tableaux temporaires pour chaque rectangle. Comparaison locale avec la version précédente sur 60 000 segments et 160 itinéraires identiques. Les trois mesures sur les 160 parcours passent de 134–189 ms à 40–51 ms sous Node, sans extrapolation aux téléphones.

Tests des tangentes dans les deux sens, des 24 boutons, des déplacements des jumelles, des six trajets de tyrolienne et du scénario au stick réussis.

## 28 décembre · Lecture locale des dialogues

La lecture vocale ne choisit que les voix françaises annoncées comme locales. Le fond musical baisse pendant une réplique et retrouve son niveau à la fin. La veille interrompt la voix et la reprise relit la phrase une fois. Sans Web Audio ou sans voix compatible, les dialogues à l’écran restent jouables.

Tests réussis pour la sélection des voix simulées, la veille, les erreurs audio, le mixage, le décodage des neuf pistes et les commandes Android. Ouverture hors ligne testée avec Web Audio indisponible et une voix locale simulée. La suite complète lancée avant les derniers ajouts a réussi. L’écoute et la disponibilité des voix restent à contrôler sur appareil.

## 28 décembre · Carnet compact

En paysage sur écran bas, le carnet présente le départ et la destination au-dessus des quatre commandes principales. La croix suit les colonnes. Changer la tenue met son nom à jour sans perdre la sélection ni remonter le carnet.

Page Android testée sur trois tailles en maison, à Tahiti et après la collection. Les quatre boutons restent accessibles à 533 × 300. Deux changements de tenue successifs à la manette ont conservé le focus et enregistré la couleur choisie. Tests des entrées, des duels et des 24 boutons réussis.

## 28 décembre · Reprise de la version 1.0

Le test Android retrouve l’APK archivé dans downloads. L’option --upgrade charge son HTML puis la page de développement dans le même stockage Chromium. Étape, boutons, victoires, coordonnées horizontales et création de la copie de secours vérifiés. Il s’agit d’un contrôle du format de sauvegarde. La mise à jour signée sur téléphone reste à tester. Empreinte 1.0 inchangée.

## 28 décembre · Choix du souvenir à Tahiti

Le choix provisoire de la chemise ou des lunettes est sauvegardé à l’étape 9. Après fermeture, Berte peut le corriger avant de ranger la carte. Seule la confirmation enregistre le cadeau définitif et ouvre le retour.

Données invalides, choix tactile, correction à la manette simulée et double rechargement testés sur la page Android hors ligne. Le souvenir de Timi est conservé.

## 28 décembre · Carte animée de Tahiti

Sur la plage, Berte présente les deux cadeaux en 3D puis montre en grand celui retenu. Le dixième indice permet de relire son message à Micheline avec le bon cadeau. Test Android hors ligne à 533 × 300 réussi pour les boutons de 48 px, le retour au bon indice et la sauvegarde inchangée.

## 28 décembre · Paysage sonore de la carte

La relecture depuis la maison fait place aux vagues et à la musique de Tahiti. Les pistes de la maison reprennent au retour au carnet. Tests de mixage et Web Audio réussis sur les neuf fichiers embarqués, avec extinction des pistes précédentes dans les deux sens.

## 28 décembre · Commandes pendant la veille

Les événements Android et les lectures de manette du navigateur ne peuvent plus valider un dialogue en veille. Le rendu est suspendu et le réveil de la voix attend que la page soit visible. Tests du pont Android, des entrées et du flash info réussis, y compris deux mises en veille, des commandes retardées et deux réveils.

## 28 décembre · Relais entre écran et manette

La prise en main à la manette libère la course, la frappe et la caméra tactiles. Un contact sur l’écran rend les commandes au joueur même avec le stick incliné, jusqu’au recentrage. Tests des entrées simultanées et du parcours d’essorage à 30 et 60 Hz réussis.

## 28 décembre · Cadrage des interrogatoires

Les conversations proches utilisent l’espace au-dessus des réponses. Le plan de Bernadette reste devant le fil à linge. Projection des visages vérifiée à 533 × 300 et 800 × 380 avec Albert, Timi et Bernadette, puis contrôle du retour au zoom et à l’inclinaison de jeu. Les 1 944 positions de caméra restent validées.

## 28 décembre · Du caddie à la réconciliation

Deux branches facultatives développent l’amitié d’Albert et de Berte et le souvenir du rétrécissement de Timi. Si Micheline a lu le mot de Timi, elle peut transmettre les excuses de Bernadette. Le carnet conserve la réponse. Les détails du sauvetage dans le caddie et de la réconciliation sont des ajouts au récit.

Parcours des 12 étapes au stick simulé, sauvegarde et restauration testés. Test Android hors ligne à 533 × 300 réussi avec trajet vers Timi, report du message, remise, deux reprises et vérification du carnet sans changer l’étape principale.

## 28 décembre · Changement de manette

Si le premier stick reste incliné lors du passage au tactile, la première commande d’une seconde manette est maintenant acceptée. Tests réussis avec deux identifiants Android simulés, déconnexion sélective et ouverture immédiate du carnet.

## 28 décembre · Contrôle de la reprise de 18 h 30 UTC

Suite npm complète réussie sur la copie correspondant à 1fb8dd9 (32 scripts de test et deux étapes de construction). Pour les ajouts suivants, contrôles ciblés du parcours, de la caméra, des entrées, de Timi et des données. La page issue de l’APK 1.0 a produit une sauvegarde relue par la page de développement dans Chromium. Captures de Timi et Bernadette contrôlées au format 533 × 300.

Empreinte de l’APK 1.0 inchangée. Pas de construction signée. Les essais en WebView sur appareil et avec manette physique restent à faire.

## 28 décembre · Copie de secours et quota

La sauvegarde vérifie les écritures. Une panne de la copie secondaire apparaît en pause avec possibilité de réessayer, même si la partie principale reste identique. Tests de stockage réussis pour écriture silencieuse, relecture indisponible et conflit entre fenêtres. Reprise après corruption et quota temporaire vérifiée sur la page Android à 568 × 320.

## 28 décembre · Guider Micheline jusqu’à Timi

Le carnet peut suivre les excuses sur le plan et avec le fil rose. Le détour est annulable, persiste au redémarrage et se termine à la remise du message. La plage conserve sa propre destination. Tests réussis pour la restauration, les interactions proches, le retour au trajet principal et les 12 étapes. Sur la page Android, le trajet vers Timi utilise le recentrage du plan puis le stick en avant pour tenir compte de l’angle sauvegardé.

## 28 décembre · Carnet compact

En paysage à partir de 520 px de largeur et jusqu’à 520 px de hauteur, le carnet étendu place le résumé à gauche. Les neuf actions sont accessibles à 533 × 300, sans couper le dernier bouton. La croix reste sur la même ligne horizontalement et retrouve la bonne colonne après la dernière rangée. Test des trois étapes du carnet et des plans réussi sur la page Android.

## 28 décembre · Aspiration d’Aspirator 3000

Avant le tir, 24 particules convergent dans le cône annoncé. L’aspiration tire sur 1,35 m au maximum et utilise les collisions habituelles. Le bouclier, le saut et la sortie du cône protègent le joueur. Contrôles à 20, 30 et 60 Hz, cinq duels et parcours des gardiens validés. La protection en saut couvre désormais aussi la descente.

## 28 décembre · Interruption en combat

Aux points de sauvegarde de campagne, le jeu mémorise les cœurs des deux adversaires. Au retour, le joueur peut reprendre avec une nouvelle annonce du tir ou revenir au placard en rétablissant les cœurs. Les défis temporaires restent exclus. Tests de données invalides, cinq gardiens, revanches, parcours complet et double interruption Android face au Kraken réussis.

## 28 décembre · Priorité sonore aux alertes

Pendant l’annonce d’une attaque, le mixage réduit la musique de combat à 74 % et le bruit de la machine à 50 %, puis les rétablit progressivement. Aucun changement si les effets sont coupés. Tests du calcul et de Web Audio réussis avec les neuf pistes locales, y compris la reprise des niveaux et les transitions vers Tahiti.

## 28 décembre · Écrans étroits

À 432 et 456 px de largeur, des commandes masquaient l’interaction, le guidage ou la voie de gauche. L’adaptation sous 480 px déplace les actions et resserre le haut de l’écran. Les 40 configurations de 432 × 243 à 1024 × 768 passent le contrôle de chevauchement et de taille minimale des boutons.

## 28 décembre · Conseils de Timi en pause

Le menu Pause propose une explication de l’attaque du gardien présent, en campagne et en défi. Les cinq conseils et le retour au même adversaire ont été vérifiés. Les cinq revanches, la préparation de la page Android et les 40 configurations tactiles passent également.

## 28 décembre · Contrôle de la reprise de 18 h 45 UTC

La suite npm sur la copie isolée de 45e91ef a réussi (33 scripts de test et deux étapes de construction). Tests ciblés ensuite sur le carnet, l’aspiration, les reprises de combat, le mixage, les petites résolutions et les conseils. Les contrôles de migration depuis la page 1.0, des entrées et des 1 944 positions de caméra ont réussi. L’APK 1.0 conserve son empreinte. Les essais utilisent Chromium et des commandes simulées. Téléphone et manette physiques restent à vérifier.

## 28 décembre · Interruption depuis le carnet

Un point de sauvegarde est créé en ouvrant le carnet depuis le jeu ou en engageant un dialogue. Tests réussis pour la position avant conversation, la navigation entre carnet et plan, le stockage, les 12 étapes et deux interruptions face au Kraken, dont une depuis le carnet.

## 28 décembre · Tyroliennes dans les deux sens

Les deux câbles se prennent depuis chaque extrémité. En pause ou à la fermeture, le jeu conserve le départ au sol, le sens et la fraction parcourue. L’arrivée efface la traversée et évite un faux saut causé par l’arrondi. Tests de validation des données, 12 trajets des jumelles à 20, 30 et 60 Hz et reprise sur la page Android hors ligne réussis.

## 28 décembre · Vérification de la collection

Le contrôle des entretiens après la collecte comparait la sauvegarde entière, y compris l’ancienne position. Il contrôle désormais séparément la position et la caméra devant le témoin, puis l’intégrité des récompenses et du récit. Parcours des 24 boutons et entretiens réussis.

## 28 décembre · Raccourcis sur le plan

Le plan compare la marche de part et d’autre du câble et la durée de traversée avec le chemin direct. Le joueur peut choisir le détour ou garder le trajet à pied. Le fil rose reprend l’objectif initial à l’arrivée. Trajets au témoin et au placard simulés, annulation du détour, trois formats de plan, affichage et douze étapes vérifiés.

## 28 décembre · Caméra des jumelles

À mi-trajet, la caméra se rapproche de profil et cadre les deux sœurs. Un glissement ou le stick droit reprend la vue affichée et ce choix survit à la veille. Projection des visages vérifiée sur les quatre trajets à 20, 30 et 60 images/s simulées. Tests de restauration et de caméra réussis.

## 28 décembre · Départs et son en mouvement

Poteaux décalés, cercles et chevrons au sol, destination visible avant le départ. Le son de la buanderie suit la caméra et les bruitages de départ ne se répètent plus en reprise. Vérifications sur la page Android hors ligne avec Chromium, 80 configurations tactiles sans chevauchement, veille et retour à la manette simulés, glissement tactile sans saut de vue, 9 fichiers audio décodés. Le décor reste à 92 appels de rendu au repos.

## 28 décembre · Bilan de la reprise de 19 h UTC

Les 35 scripts de vérification ont réussi sur plusieurs états successifs du projet, avec relance après correction du test de collection. Les derniers changements ont fait l’objet de tests ciblés, dont la traversée hors ligne. Reproduction à l’octet près de la page Android testée. Le parcours de Timi, les deux reprises du Kraken et le cadeau de Tahiti sont vérifiés en simulation. Pas de test sur téléphone physique. APK 1.0 inchangé.

## 28 décembre · Détour avant embarquement

La sélection et l’annulation sur le plan sont enregistrées immédiatement. La reprise vérifie l’étape, la cible et le câble avant de rétablir le fil. Un changement d’objectif ou l’embarquement clôt le détour. Tests de progression et stockage réussis, deux trajets avec rechargement avant le départ et douze traversées simulées.

## 28 décembre · Deux manettes Android

Un retour au repos ou un relâchement de bouton sur une autre manette coupait la commande en cours. Cas reproduit puis corrigé. Une vraie pression transfère toujours la main. La croix analogique a deux seuils pour éviter les répétitions. Tests du pont Android et des commandes simulées réussis.

## 28 décembre · Comparer les trajets

Le plan donne une estimation à vitesse de marche, dessine le chemin sélectionné et décompte les mètres à pied hors câble. La croix change la prévisualisation sans enregistrer avant validation. Affichage corrigé à 432 × 243. Quatre formats, rechargement hors ligne, détour vers Timi, parcours des douze étapes, contrôles et jumelles vérifiés.

## 28 décembre · L’appel à Gérard

La caméra du téléphone était cachée par un meuble. L’appel passe maintenant de Micheline au lagon puis revient au placard. Option pour préciser le motif fleurs et chatons, retour à la question et réaction de Micheline. Une interruption conserve la réplique. Tests hors ligne sur la page Android avec trois rechargements, tactile et manette, jusqu’au contrôle de Berte. Animation et parcours complet simulé réussis.

## 28 décembre · Salves des gardiens

La reine alterne trois et quatre mites. Les peluches du mouton se croisent à deux distances. Les avertissements et les flèches suivent le prochain tir, même après rechargement pour ces deux gardiens et les huit rayons du Seigneur. Chaque départ a un effet distinct issu des pistes existantes. Tests des cinq combats et revanches, quatre victoires de suite avec reprises et vérification audio hors ligne réussis.

## 28 décembre · Visibilité des jumelles

La caméra tient compte de Berte ou du gardien lorsqu’un meuble ne cache que le second personnage. Une petite pile de linge sous la ligne de vue reste visible. Cas reproduit au bord de Bernadette, puis corrigé. Tests sur 1 944 angles, douze traversées, collecte des 24 boutons et mesures de rendu réussis. Même nombre de lots au repos et en action.

## 28 décembre · Plein écran Android

Android 11 et suivants utilisent WindowInsetsController. Les gestes de bord révèlent temporairement les barres. Android 8 à 10 conservent les indicateurs immersifs précédents. Compilation API 35 sans avertissement et DEX minimum 26 réussis. Le test Java vérifie 16 boutons et deux dispositions de sticks. Rendu immersif à confirmer sur matériel.

## 28 décembre · Bilan de 19 h 15 UTC

La page extraite de l’APK 1.0 a créé une partie que la page Android de développement a relue puis enregistrée avec copie de secours. Ce contrôle rejoint la suite de vérification. La reconstruction du HTML est identique à l’octet près. Tests ciblés au fil des commits, dont récupération après corruption, pause, déconnexion, 80 dispositions tactiles, entretien d’ouverture et cadeau de Tahiti. APK 1.0 inchangé. Pas d’installation sur téléphone ni de nouvelle version publiée.

## 28 décembre · Échecs silencieux du stockage

L’effacement vérifie chaque suppression et conserve la copie lisible pour la fin. Une suppression ignorée laisse la partie disponible et permet un nouvel essai. Les réglages sont relus après écriture. Tests unitaires et page Android simulée avec corruption, quota, refus d’effacement, nouvel essai et conservation des réglages réussis.

## 28 décembre · Reprise entre deux anneaux

La veille, la pause et la fermeture de la page enregistrent le mouvement dans le tambour, y compris le saut et la piste visée. Le jeu laisse 1,5 seconde pour reprendre ses repères. Si le mouvement est incohérent, la reprise utilise le dernier anneau validé. Essais hors ligne à 30 et 60 Hz, saut interrompu, croix, stick, tactile, victoire et mode histoire réussis.

## 28 décembre · Lisibilité de l’essorage

Le double saut sortait du cadre. La caméra accompagne la montée en gardant la piste en vue. Une bande lumineuse indique le couloir, les blocs sortent sous le tapis et une gerbe distingue l’anneau réussi du choc. Vérification de 63 positions, de la couleur des deux effets et des 12 passages. 24 appels de rendu mesurés au départ. Parcours et trois programmes de lavage validés.

## 28 décembre · Signal directionnel

Le signal de piste atténue brièvement le fond musical et le tambour, uniquement si les effets sont audibles. Transitions mesurées dans Chromium, 9 fichiers locaux décodés, tests de mixage et de retour au volume normal réussis.

## 28 décembre · Le sprint de Berte

Après les retrouvailles, le carnet propose un défi de 12 anneaux à vitesse croissante. Seul le meilleur score rejoint la sauvegarde. Tests Chromium au tactile et à la croix simulés à 20, 30 et 60 Hz, 12/12 en 15,83 à 15,85 s, avertissement 0,9 s avant chaque anneau à une image près. Défaite en cinq chocs, veille, abandon, nouvel essai et retour en plein saut vérifiés, cadeaux et progression conservés. Tests de progression et de stockage réussis.

## 28 décembre · Le coup de téléphone

Le neuvième indice permet de revoir l’appel des parents et la réaction de Micheline. Sur la page Android hors ligne, trois reprises après fermeture, arrivée à Tahiti puis relecture tactile à 432 × 243 sans modification de la partie validées. Quatre combats facultatifs et essorage de campagne réussis. Compilation DEX et contrôles Java des 16 boutons et de la croix réussis, sans appareil physique.

## 28 décembre · Jouer sans son

Une jauge sous la consigne se vide entre le signal et le passage de chaque anneau, en campagne et en sprint. Vérifications à 20, 30 et 60 Hz avec 250 ms de réaction simulée, 12/12 à chaque cadence. Essorage, 90 configurations tactiles de 432 × 243 à 1024 × 768, parcours jusqu’aux retrouvailles et migration depuis la page 1.0 validés dans Chromium.

Contrôle complémentaire de 9 274 instants de reprise du tambour à huit cadences de 20 à 144 Hz. Tests de caméra et de saisie réussis.

## 28 décembre · Confirmation d’effacement

Une panne de lecture après suppression permet désormais une nouvelle tentative explicite. Une autre partie enregistrée entre les essais reste protégée. Huit cas de panne simulés sur les deux copies, tests de progression et restauration Android hors ligne réussis dans Chromium.

## 28 décembre · Priorité à la croix

Dans le tambour, une direction envoyée à la fois sur la croix et le stick déplace la chaussette d’une seule piste. Le stick reprend au recentrage. Le compte à rebours protège les deux sauts. Tests du sprint et de l’essorage de campagne réussis avec axe dupliqué, relâchement décalé et double appui.

## 28 décembre · Petits écrans

Correction des chevauchements entre la vie, les alertes de combat, le joystick et les pistes de 360 à 412 pixels. Le pouce reste dans le disque et le retour à la marche dépend du geste réel. Tests de saisie sur trois tailles de joystick et 135 configurations tactiles de 360 × 203 à 1024 × 768 réussis.

## 28 décembre · La couronne de Tahiti

Douze anneaux débloquent une couronne de fleurs pour Berte et quatre répliques inédites sur Téléplacard. Un seul maillage partagé entre le sprint et la maison. Rendu inspecté et essais réussis pour la sauvegarde du record, la collection, les 15 contournements et les 12 trajets en duo.

## 28 décembre · Trois personnages à l’image

La caméra compare 26 angles par réplique et garde les sœurs visibles. Albert se tourne vers la caméra sans changer de place. Contrôle visuel et tests de 16 directions d’approche, de la stabilité entre deux répliques et de 1 944 positions de caméra réussis.

## 28 décembre · Retour près des témoins

Berte cherche un emplacement libre près de Micheline au chargement et à la descente du câble. Vérification de 47 points de départ près des six témoins, de la collecte, des détours et des trajets en duo.

## 28 décembre · Cadence des gardiens

Les projectiles avancent uniquement du temps réellement écoulé depuis le tir. Chaque salve garde sa date prévue. Tests de 150 salves des cinq gardiens à 20, 24, 30, 60 et 90 Hz, duels, parcours des quatre combats facultatifs et retour après interruption réussis.

## 28 décembre · Ressac de Tahiti

La piste existante de vagues suit le rivage selon la caméra et se recentre pendant les dialogues. Tests des deux étapes sur 2 209 positions chacune, demi-tour stéréo mesuré dans Chromium et transitions des neuf fichiers hors ligne réussis.

## 28 décembre · Réglages compacts

Accueil, cinq curseurs et retour visibles sur treize formats dès 360 × 203. Signalement immédiat si le stockage refuse un réglage et nouvelle tentative à la fermeture. Tests du refus silencieux, de la manette, de la récupération et de la migration 1.0 réussis. Parcours jusqu’à Tahiti et retour validés, contrôles Java et compilation DEX réussis.

## 28 décembre · La plage de Berte

Cinq sternes de papier survolent le voilier dans un seul maillage de 70 triangles. La valise, le repère et le fil ne flottent plus lorsque la caméra masque les serviettes. Animation contrôlée sur 300 instants et réapparition après demi-tour vérifiée. Lagon mesuré à 48 appels et 152 182 triangles dans la scène de référence. Parcours simulé jusqu’aux retrouvailles et préparation de la page Android réussis.

## 28 décembre · Dernier coup enregistré

En campagne, les points de vie des deux adversaires sont enregistrés dès chaque coup, avant la pause ou la veille. Vérification sur la page Android hors ligne du Kraken avant ouverture du carnet, deux reprises et repli réussis. Tests des cinq gardiens, des duels et du parcours des quatre combats facultatifs réussis.

## 28 décembre · Boutons de tranche

L1 et R1 orientent la caméra par pas de 45° en gardant son inclinaison, changent de piste dans le tambour et feuillettent les indices découverts. Tests à 20, 30 et 60 Hz, double appui, priorité du stick droit, limites du carnet, campagne et sprint 12/12 réussis.

## 28 décembre · Feuilles quadrillées

Le carnet reprend la marge rose et les carreaux du manuscrit. Le glissement horizontal tourne une page, les gestes courts, verticaux et annulés ne changent rien. Essais de la page Android hors ligne dans Chromium, 12 indices sur cinq formats de 360 × 203 à 960 × 540 sans défilement, commandes de 48 pixels au minimum et sauvegarde inchangée.

## 28 décembre · Les témoins prennent le micro

Le direct propose une manche bonus. Albert, Timi puis Jean-Patrique-Michel posent chacun une question sur le plateau en 3D. La couronne de Berte apparaît si elle a obtenu 12 anneaux. Contrôle visuel des invités et test hors ligne du direct à la manette et au tactile, scores 0 et 3, bonus 3/3 et sauvegarde inchangée.

## 28 décembre · Calibration des sticks

Le pont Android tient compte de la zone de repos des quatre axes déclarée par le pilote. La croix et les gâchettes restent indépendantes. Contrôle des deux sens, des seuils invalides, compilation DEX sur API 35 et tests JavaScript de déconnexion et reconnexion réussis. Pas de matériel physique.

## 28 décembre · Sauts indépendants de la cadence

La gravité utilise la vitesse moyenne de chaque image dans la maison et le tambour. Hauteurs des deux sauts vérifiées à 20, 30, 60, 90 et 120 Hz avec et sans pouvoir. Le parcours intégral à la manette simulée atteint l’étape 12 aux quatre premières cadences. Vérifications réussies pour les trois reprises aériennes, les combats, le sprint, l’essorage et les souvenirs de Tahiti.

## 28 décembre · Écoute de la voix

Un réglage de volume déclenche une seule phrase de Micheline une fois le curseur stabilisé, avec atténuation des autres pistes. Seules les voix françaises déclarées locales sont utilisées. Vérification avec synthèse simulée, volume à 60 %, arrêt à zéro, refus de la voix distante et décodage des neuf fichiers locaux réussis. La disponibilité de la voix dépend de la WebView et du téléphone.

## 28 décembre · Gestes dans le tambour

Un glissement horizontal change de piste et un geste vers le haut fait sauter, sans tourner la caméra de la maison. Sprint terminé avec 12 anneaux par gestes, boutons tactiles, croix et boutons d’épaule. Annulation et glissements vérifiés via les événements tactiles de Chromium. Essorage, commandes mixtes, migration depuis la page 1.0, récupération, 135 configurations tactiles et 13 formats de menus validés en simulation.

## 28 décembre · Rappel sonore à la reprise

Si l’anneau est déjà proche, son signal stéréo revient une seule fois à mi-décompte. Le volume des pistes remonte après 380 ms même quand le tambour est immobile. Rechargement en plein saut, pause manuelle, direction et durée de l’atténuation contrôlés en simulation. Les tests de sprint, caméra, animation, progression et mixage passent.

## 28 décembre · Lecture interrompue au lancement

Défaut reproduit avec un emplacement principal absent ou corrompu. Une copie de secours redevenue lisible bloque désormais l’écriture et l’effacement depuis la partie vide. Le bouton de démarrage refait une lecture et propose la récupération. Tests de stockage et de récupération dans Chromium réussis, avec souvenirs et médailles conservés.

## 28 décembre · Navigation à la manette

Maintenir haut ou bas fait défiler les longues listes sans boucler ni valider. Le contour de sélection reste visible après un geste tactile. Tests réussis sur le paquet Android simulé pour 13 formats de menus, 135 configurations tactiles, maintien, relâchement, curseurs et changement de mode. La migration depuis la page 1.0 est également validée.

## 28 décembre · Deuxième personnage à l’écran

Les piles de serviettes qui cachaient Berte ou un gardien s’effacent comme les meubles. Sur la plage, les palmiers ne clignotent plus au bord du champ de vision. Cas de masquage reproduit puis corrigé. Tests réussis pour 1 944 angles, 15 contournements, 12 trajets à deux, 47 positions de départ et les cinq combats.

## 28 décembre · Une visite chez José

Après les retrouvailles et la tenue des six boutons, José montre le souvenir choisi et propose de relire la carte ou de parler de la paire. Cinq répliques inédites inspirées du manuscrit. Les jumelles et José prennent la parole à tour de rôle. Contrôle hors ligne du menu sur quatre formats de 360 × 203 à 640 × 360, des deux cadeaux, de la progression inchangée, de la collecte et du retour au jeu par manette. Captures vérifiées à 533 × 300.

## 28 décembre · Esquive et aspiration

La poussée s’arrête après 210 ms, même entre deux images. Elle ne raccourcit plus l’invulnérabilité après un coup. Aspirator ne reprend son aspiration que sur le temps restant. Distance de 3,36 m sans direction, reprise de marche et aspiration vérifiées à 20, 24, 30, 60, 90 et 120 Hz. Cinq combats, cinq revanches, caméra et commandes validés.

## 28 décembre · Combats sans son

La barre sous l’alerte des cinq gardiens se vide en 750 ms et disparaît au départ du tir. Le bouton Esquive distingue la protection et la recharge. Tests réussis pour les cinq attaques, les revanches, deux reprises contre le Kraken, les 135 configurations tactiles et l’absence de réécriture de l’interface au repos.

## 28 décembre · Dialogues et mixage

La baisse de la musique et des ambiances commence avant la demande de lecture, avec une constante de temps de 35 ms. Huit personnages ont des réglages de hauteur et de débit distincts sur la voix française locale. Tests de synthèse simulée, niveaux Web Audio, décodage des neuf fichiers et réglages réussis. La restitution dépend du moteur vocal du téléphone.

## 28 décembre · Diagonales natives Android

Quatre touches diagonales dédiées sont reconnues et transmises en une seule fois. Un relâchement conserve les directions encore tenues par un autre bouton. Correspondances Java, compilation DEX API 35, entrées simultanées et vitesse de déplacement simulée validées. Pas de manette physique dans cette session.

## 28 décembre · Arrivée tardive de la voix locale

La page des réglages réagit à la disponibilité de la voix française sans exiger de toucher le curseur à nouveau. Lecture différée unique, notifications répétées et annulation en quittant vérifiées en simulation. Migration de la page extraite de l’APK 1.0 réussie. Parcours jusqu’au retour à la maison validé à 20, 30, 60 et 90 Hz et sprint à 12/12. Rendu dans les limites des tests avec 92 appels dans la maison, 48 au lagon et 40 en duel. Aucun APK intermédiaire généré.

## 28 décembre · Protection à la reprise

Le bouclier est enregistré dès son activation en campagne. Sa durée, son temps de recharge et la protection après un coup survivent à la fermeture. Le panneau de reprise indique le délai restant. Contrôle des valeurs corrompues, des cinq combats, des revanches et de deux reprises contre le Kraken en simulation hors ligne.

## 28 décembre · Interruptions Android

La perte du focus de la fenêtre met le jeu en pause, même sans interruption de l’activité. Le réveil attend le retour des deux conditions et ne double pas le redémarrage audio. Compilation DEX API 35, quatre états de visibilité, gestes simultanés, reprise manette et sprint à 12/12 vérifiés en simulation. Le volet de notifications reste à essayer sur téléphone.

## 28 décembre · Joystick de précision

Le déplacement commence progressivement au-delà de quatre pixels. La taille du joystick est mesurée une fois par geste et réévaluée au redimensionnement. Contrôle de 101 positions sur trois tailles, du retour à la marche, du rendu adaptatif et de 135 configurations tactiles. La page Android simulée passe les tests de sauvegarde et reprise.

## 28 décembre · Départ des jumelles

Une rotation de la caméra suivie d’une fermeture pendant l’embarquement pouvait déplacer Berte à la reprise. Sa position initiale est conservée pendant la transition uniquement, avec contrôle des coordonnées. Défaut reproduit puis corrigé sur les quatre départs. Les tests de progression et les douze traversées à deux passent.

## 28 décembre · Recentrage en vol

R3, C ou un toucher sur le pourcentage ramènent progressivement la vue vers l’arrivée. À deux, le cadrage de trois quarts sépare les visages. Chevauchement corrigé à 360 pixels. Tests réussis pour 150 configurations, le trajet tactile aller-retour avec veille et reprise, les quatre directions, la caméra en solo et les commandes mixtes.

## 28 décembre · Poulies des jumelles

Deux roues à rayons tournent selon la longueur courbe parcourue. La rotation reste identique au rechargement. Une pile de serviettes de Tahiti décalait le câble dans la maison de 48 cm à une extrémité. Les deux décors sont maintenant isolés à la construction. Vérification des 26 points de câble, de 12 traversées et du rendu mobile. Capture en vol à 940 × 505 avec 70 appels de rendu.

## 28 décembre · Frappe maintenue

À 20 images/s, le septième coup partait après 3 s au lieu de 2,76 s. La recharge reporte désormais le reliquat d’une image sur le coup suivant et repart sans bonus après un arrêt. Dix-huit séries testées à six cadences, avec doigt maintenu, gâchette et clavier. Les cinq combats et revanches passent, tout comme les quatre gardiens facultatifs sur la page Android simulée.

## 28 décembre · Ambiance en hauteur

Le bruit de la machine s’éloigne pendant la montée. À la descente, un extrait du bruitage de glisse existant est orienté vers le point d’arrivée. Pas de doublon après reprise. Tests du mixage, des neuf fichiers locaux, des douze trajets et de la campagne jusqu’au retour de Tahiti à quatre cadences réussis.

## 28 décembre · Timi au micro

Après Tahiti, Timi propose une interview facultative en cinq répliques autour du hublot de l’avion et conseille les jumelles sur un gardien restant. Tests réussis pour la collection, la caméra et la scène hors ligne sur la page Android simulée, avec rechargement et contrôle de la sauvegarde. Migration depuis la 1.0 également vérifiée durant cette reprise.

## 28 décembre · Réglages et points de contrôle

La pause rétablissait le volume d’une ancienne fenêtre. Les points de contrôle ne réécrivent désormais les réglages qu’en cas d’échec à réessayer. Régression reproduite puis corrigée sur la page Android simulée. Tests de stockage, reprise après corruption, quota, effacement et menus sur treize écrans réussis.

## 28 décembre · Caméra au doigt et au stick

Le stick droit accélère progressivement dès la sortie de sa zone morte. Un geste de quatre pixels ou moins laisse la vue automatique en place, y compris sur la tyrolienne. Tests réussis sur les deux axes dans les deux sens, 12 trajets, 1 944 vues et un aller-retour avec mise en veille sur la page Android hors ligne.

## 28 décembre · Délais de combat

Une fermeture ne redonne plus immédiatement la frappe ni l’esquive. La reprise garde le délai et la protection sans rejouer le déplacement. Valeurs corrompues écartées. Tests de progression, cinq gardiens, cinq revanches et deux rechargements hors ligne du Kraken réussis.

## 28 décembre · Gestes des gardiens

Le Kraken lève les tentacules, Aspirator sa brosse, la Reine replie ses ailes, le Seigneur tourne sa couronne et le Mouton rabat ses oreilles. Le geste culmine à la salve et se relâche en 180 ms. Tests de géométrie, cadence et parcours des quatre gardiens facultatifs réussis hors ligne. Cinq appels de rendu pour la galerie et 40 en arène de test. Aperçu reproductible avec `node combat.test.cjs --galerie --motion`.

## 28 décembre · Trois mailles sur l’élastique

Micheline peut comparer le fil ou poursuivre directement l’enquête. Trois mailles en relief, cadrage adapté au texte et étincelles masquées pendant l’examen. Les deux chemins passent jusqu’au retour de Tahiti à 20, 30, 60 et 90 Hz (choix direct à 30 Hz). Sur la page Android hors ligne, quatre formats de 360 à 640 px, gestes tactiles, manette simulée et reprise à l’étape suivante vérifiés.

## 28 décembre · Écoute de proximité

Au gros plan, le bruit de Bernadette descend à 32 % du niveau de dialogue et ses aigus s’atténuent de 14 dB. Sur le câble, le filtre suit la hauteur jusqu’à −8 dB. La musique et la narration restent hors du filtre. Neuf pistes locales décodées, retour du niveau normal contrôlé dans Web Audio. Tests hors ligne du fil et du câble, migration de la page 1.0, sept suites Node et compilation DEX API 35 réussis. Pas de mesure sur appareil physique.

## 28 décembre · Contrôles de régression

L’ancien contrôle de distance fixe échouait avec le cadrage adaptatif. Le test vérifie désormais le contour de l’élastique au-dessus du texte, son agrandissement depuis huit directions et la sortie du gros plan. Vérification supplémentaire du volume après refus temporaire d’écriture, nouvel essai puis modification externe. Animation, commandes, affichage et sept suites Node réussis.

## 28 décembre · Esquive et calibrage Android

En campagne, l’esquive enregistre immédiatement le délai et la protection. Sur les manettes dont la zone morte dépasse 20 %, la caméra accélère sans saut au premier mouvement. Tests réussis sur les cinq gardiens et leurs revanches, les commandes combinées et 800 positions du stick droit. Compilation DEX avec le SDK 35 réussie.

## 28 décembre · Pistes du tambour

Chaque anneau intermédiaire mémorise aussi le saut et la destination. Un stick incliné pendant le décompte ne les efface plus. Un choix tactile ou L1/R1 prime sur un joystick déjà engagé. Le contour turquoise distingue destination et piste actuelle, avec libellé accessible. Tests réussis en essorage à 30 et 60 Hz, sprint à cinq cadences et 150 configurations tactiles.

## 28 décembre · Berte sur les serviettes

Berte anticipe les marches, lève les bras et franchit les piles avec la même gravité que Micheline. Une ombre suit le sol et un bruit de réception remplace les pas en l’air. Contrôles dans les deux sens à 20, 30 et 60 Hz, 15 contournements de meubles, 12 traversées en câble, 24 boutons, animations et budgets de rendu réussis.

## 28 décembre · Riposte du Kraken

Un saut au-dessus de toute la vague donne un anneau bleu et un point de dégâts supplémentaire au prochain coup réussi. Le bonus est unique, propre au Kraken et sauvegardé en campagne. Tests à cinq cadences, cinq revanches, campagne complète à quatre cadences et scénario Android hors ligne avec saut à la manette, fermeture, reprise puis frappe tactile réussis.

## 28 décembre · Albert après l’appel

« Écouter Albert » reprend la dernière réplique du manuscrit avec le pantalon animé et Micheline qui baisse les bras. Le choix direct et la relecture restent disponibles. Sur 360 × 203, le cadre des personnages passe de 24 à 76 px de haut. Appel hors ligne testé avec quatre reprises, entrée à Tahiti, relecture sans écriture et campagne directe à quatre cadences.

## 28 décembre · Tirs évités de justesse

Un extrait du souffle existant suit le côté et la proximité du projectile lorsqu’il commence à s’éloigner. Un seul effet par salve, avec priorité aux impacts et aux parades. Tests des deux côtés, tirs lointains, parades et rayons simultanés réussis, ainsi que les cinq revanches, les neuf pistes Web Audio et les 150 configurations tactiles.

## 28 décembre · Récupération des nouveaux états

Sauvegarde principale tronquée puis première réparation refusée. La copie restitue la riposte et l’esquive, le saut du tambour ou la scène d’Albert. Le second essai rétablit la partie principale. Sept suites Node, commandes, affichage, 1 944 vues et migration de la page extraite de la 1.0 réussis. Essais dans Chromium et sur la JVM, sans téléphone physique.

## 28 décembre · Sauvegarde des défis

Le bilan du sprint et des duels permet de réessayer l’écriture sans rejouer la victoire. Le retour à l’accueil prévient aussi quand seuls les réglages risquent d’être perdus. Stockage indisponible puis rétabli testé dans Chromium avec un record à 12/12, les cinq duels et le volume. Sept suites Node réussies.

## 28 décembre · Départ du tambour

Le dernier dixième et demi de seconde accepte un saut anticipé, annulé en pause. Les tranches opposées ne déplacent plus Berte dans la direction inverse pendant un appui. Sprint validé au toucher et à la manette simulée de 20 à 60 Hz, essorage à 30 et 60 Hz avec veille, reprise, échec et victoire.

## 28 décembre · Le dessin de Timéo

L’étiquette PPT se retourne pour dévoiler deux chatons et des fleurs en relief. Réplique facultative inspirée des motifs du manuscrit. La caméra reste dans la clairière, au-dessus du dialogue. Tests hors ligne des deux indices sur quatre tailles chacun, parcours à 20/30/60/90 Hz, animation, 1 944 vues et 150 configurations tactiles réussis.

## 28 décembre · Le tuyau d’Aspirator

Le bouclier renvoie le bouton et bloque le tuyau pendant 0,95 seconde avant le cycle normal. Le retour ne blesse plus et le blocage est enregistré dès la parade en campagne. Trajet, impact unique et durée testés à 20/30/60/120 Hz, cinq revanches, reprise de combat, rejet des durées invalides et récupération sur copie validés. Sept suites Node et compilation DEX API 35 réussies.

## 28 décembre · Acoustique du jardin

Les réflexions s’atténuent sur quatre mètres à l’entrée du jardin. Le retournement de l’étiquette change de côté en stéréo et le bouton qui bouche le tuyau produit un choc plus grave. Effets tirés des pistes locales. Neuf fichiers décodés, enveloppes et panoramiques contrôlés, sept suites Node, combats, rendu et affichage réussis. Migration depuis la page de l’APK 1.0 vérifiée dans Chromium. Aucune écoute sur haut-parleurs de téléphone.

## 28 décembre · Saut et caméra au doigt

Deux pastilles sur Saut indiquent les impulsions restantes en exploration et dans le tambour. Le dernier point du balayage est pris en compte même sans événement intermédiaire. Le redimensionnement annule le geste de caméra. Tests réussis des commandes, de la reprise en plein double saut, du sprint, de 150 configurations et du retour au sol. Aucune mutation de l’interface au repos sur 120 images.

## 28 décembre · Rendu mobile

La caméra et l’éclairage réutilisent leurs vecteurs et couleurs. Les 42 bulles ne recalculent que leur hauteur. Comparaison des 126 matrices à trois instants, du ciel, du brouillard et du soleil réussie. 92 appels de rendu à la maison, 48 au lagon, 40 en duel. Les 1 944 vues et le parcours de 20 à 90 Hz jusqu’au retour de Tahiti passent dans Chromium. Aucun gain de fréquence mesuré sur appareil.

## 28 décembre · Conflit pendant un nouvel essai

Un test reproduit un score local de 9/12 en attente puis un 12/12 enregistré ailleurs. Le nouvel essai conserve le 12/12, avertit et retire le bouton d’écriture. Les cinq revanches, la collecte des 24 boutons, les quatre gardiens facultatifs avec rechargement et la sortie d’une revanche interrompue passent dans Chromium.

## 28 décembre · Vérification à la reprise

Au clic sur « Reprendre la copie », le jeu relit les deux emplacements. Une principale redevenue accessible est prioritaire. Un changement de copie entraîne une nouvelle confirmation et un effacement est signalé. Scénarios de lecture temporairement impossible, remplacement et suppression entre deux écrans, quota et conservation des souvenirs validés sur la page Android dans Chromium.

## 28 décembre · Direction de l’esquive et vue sur câble

L’esquive conserve ses 3,36 m avec un stick peu incliné. La marche qui suit reste proportionnelle et une serviette arrête toujours le mouvement sur son axe. L1 et R1 tournent aussi la vue de 45° en tyrolienne depuis l’angle effectivement affiché. Tests des commandes, combats à six cadences et douze traversées réussis.

## 28 décembre · Le répondeur de Timéo

Après les retrouvailles, le téléphone rejoue sur le plateau un message inédit de Gérard et Berte suivi de la réaction des jumelles. Le ressac accompagne seulement l’enregistrement. Deux profils supplémentaires pour la voix française locale. Trois formats d’écran contrôlés, tactile et manette simulés hors ligne, progression inchangée. Téléplacard, neuf pistes, sept suites Node et 52 départs de Berte autour des témoins validés.

## 28 décembre · Gardiens au premier plan

Hors combat, un gardien situé entre la caméra et l’une des sœurs peut s’effacer visuellement. Sa présence logique est conservée et le début du combat le réaffiche immédiatement. Vérifications de la couronne de face, de côté, en hauteur et devant Berte, des 1 944 orientations et des budgets de rendu réussies.

## 28 décembre · Bobine de la Reine des mites

Pendant la recharge du bouclier, la salve de quatre mites offre une bobine bleue au centre. La ramasser sans impact rétablit immédiatement le bouclier disponible et enregistre ce gain en campagne. Huit scénarios à 20, 30, 60 et 120 Hz, cinq revanches et quatre combats facultatifs avec rechargement validés. Capture tactile à 860 × 404, un maillage pour la bobine.

## 28 décembre · Portée de frappe

Micheline pivote à l’arrêt face à son adversaire sans déplacer la caméra. Le bouton Frappe prêt s’éclaire à portée et montre « +1 » après la vague. Le contrôle à 960 pixels a révélé un chevauchement corrigé en replaçant le bonus dans le bouton. 165 configurations tactiles, quatre cadences de rotation et de campagne, sept suites Node et compilation DEX API 35 validées.

## 28 décembre · Réparation avant le premier dialogue

Dès la confirmation d’une copie toujours identique, le jeu tente de rétablir la sauvegarde principale sans attendre le prochain déplacement. Test hors ligne à Tahiti sur une partie tronquée. La position et les lunettes en attente sont rétablies avant de répondre à la carte postale, la copie reste intacte. Migration de la page 1.0, neuf fichiers audio, commandes et sept suites Node validés dans cette reprise. APK 1.0 inchangé.

## 28 décembre · Conflits après refus de réparation

Trois essais de récupération de la carte après quota simulent une autre fenêtre qui remplace la partie principale, change la copie ou efface les deux. Chaque conflit est détecté sans modifier un octet du stockage externe. Sept suites Node et nouvelle migration 1.0 vers la dernière page de développement réussies.

## 28 décembre · Déverrouillage du stockage et croix directionnelle

Le jeu redemande le stockage Android après un refus au démarrage. Si la copie devient illisible à la confirmation, la reprise propose de recharger et préserve les deux emplacements. Le test de récupération hors ligne retrouve la carte postale et les lunettes après déverrouillage. Les directions opposées ne déplacent plus les menus et arrêtent la répétition du volume. Test manette simulée et sept suites Node réussis.

## 28 décembre · Palmiers et bacs du jardin

Les cinq troncs et les bacs bloquent les déplacements. Le guidage, la carte et Berte utilisent les mêmes obstacles. Dix reprises à l’intérieur des obstacles repositionnent Micheline à moins de deux mètres. Caméra, 52 départs des jumelles, 12 trajets sur câble et parcours jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz validés sous Chromium.

## 28 décembre · Esquive royale

Traverser un rayon du Seigneur des orphelines en pleine esquive rapporte un cœur, avec étincelles, signal sonore et sauvegarde immédiate. Maximum cinq cœurs et un soin par salve. Les 24 cas à 20, 30, 60 et 120 Hz couvrent le soin et les exclusions (duel, bouclier, invulnérabilité, reprise et vie pleine). Cinq duels, sept suites Node, 165 dispositions tactiles et migration de la page 1.0 validés.

## 28 décembre · Aperçu de la reprise

Le bouton d’accueil précise l’étape, Tahiti, le trajet, les cœurs en combat, l’essorage ou les boutons après les retrouvailles. En cas de lecture impossible ou de copie de secours il annonce la vérification. Cinq états contrôlés dès 360 × 203, réglages et navigation manette simulée validés. Scénarios de récupération rejoués hors ligne.

## 28 décembre · José au micro

Après le quiz des témoins, José rejoint les jumelles sur le plateau et répond à deux questions sur la paire dépareillée et le cadeau de Tahiti. Sa tenue suit le choix du joueur. Les deux costumes, les gestes, le retour sans modification de la collection et les 24 boutons ont été vérifiés. Téléplacard hors ligne validé sur trois formats avec tactile et manette simulée. Combat du Kraken avec repli, reprise et riposte tactile également validé sur la page précédente.

## 28 décembre · Son de la buanderie

Quand la machine passe derrière la caméra, ses aigus diminuent progressivement de 6 dB au maximum. Le niveau des pistes reste constant. Le filtre de gros plan garde la priorité et le tambour conserve son mixage. Tour complet par pas de 1°, sept suites Node, décodage des neuf fichiers, mesures du filtre et reprise audio sous Chromium réussis.

## 28 décembre · Appuis brefs de la manette Android

L’adaptateur conserve les changements de la croix et des gâchettes regroupés dans un même événement Android. Seule la dernière position des sticks est envoyée en l’absence de transition. Une séquence synthétique Java rejouée dans le pont JavaScript conserve une diagonale et deux pressions distinctes avec retour au repos. Compilation Android 35 et DEX API 26 réussis. Sur la page hors ligne, 165 dispositions, migration 1.0 et trajet des jumelles après veille validés. Manette physique à vérifier.

## 28 décembre · Dernière fraction de l’esquive

Le test à 20 Hz reproduisait un soin perdu à 4,82 m du Seigneur. Le calcul tient maintenant compte du déplacement réel de la dernière fraction d’image. Une esquive bloquée au bord du terrain ne soigne plus. 32 scénarios de combat à quatre fréquences et les cinq duels passent. Parcours jusqu’à l’étape 12 rejoué de 20 à 90 Hz, sept suites Node et DEX vérifiés. Empreinte de l’APK 1.0 inchangée.

## 28 décembre · Contrôle intégré de eb4652c

La page Android hors ligne reprend et réenregistre une partie créée avec la page extraite de l’APK 1.0. Les 165 configurations tactiles passent, ainsi que les tests caméra et commandes. Les scènes de référence restent sous les limites de rendu avec 92 appels de dessin au calme, 48 au lagon et 40 en combat. Ces mesures sous Chromium ne permettent pas de prédire les images par seconde sur téléphone.

## 28 décembre · Réglages après une panne de stockage

Un test a reproduit la perte de raccourcis et du volume des ambiances quand une autre fenêtre enregistrait des réglages pendant un refus de quota. Chaque tentative relit les préférences et ne remplace que les champs modifiés. Les touches restent un groupe pour conserver les échanges. Sept suites Node, commandes et menus Android sous Chromium validés.

## 28 décembre · Rotation d’écran et sensibilité de la caméra

Un redimensionnement neutralise la course, la frappe et le glissement en cours. Le joystick repart au prochain mouvement du doigt sans exiger un nouvel appui. Le curseur de sensibilité agit aussi sur l’inclinaison en conservant la réponse par défaut. Cinq réglages testés au tactile et au stick droit de 20 à 120 Hz. Caméra, suivi de Berte, HUD et 165 dispositions tactiles validés.

## 28 décembre · Double parade du Mouton de poussière

Le bouclier peut renvoyer les deux peluches au croisement des boucles. Leur retour enlève jusqu’à deux cœurs et laisse le dernier coup au joueur. Timi explique la parade. Le bandeau confirme les dégâts et le soin de l’esquive royale sans masquer les avertissements. 48 scénarios de parade aux deux phases et de 20 à 120 Hz, cinq duels et HUD validés. Une seule peluche, le contact immédiat et une sortie de zone ne donnent aucun bonus.

## 28 décembre · Le placard royal

Douze piles de serviettes et six tiroirs à poignées garnissent les deux étagères. Le rangement reste dans le volume de collision initial et disparaît avec le meuble devant la caméra. Les coutures plates économisent 7 620 triangles sur le premier essai. Vue de référence à 94 appels et 321 792 triangles, lagon à 48 et 152 182. Rendu, caméra et limites de géométrie validés. Les parcours des quatre gardiens optionnels et la reprise du Kraken ont réussi sur la page précédente.

## 28 décembre · Le flash de 6 h 30

Après « Et hier soir ? », une question facultative revient sur Timi, trois ans avant la disparition. Les réponses de Micheline sont enregistrées avant affichage et l’accueil indique le flash en cours. Trois rechargements hors ligne ont retrouvé la bonne réplique. Le premier départ enregistre la position, la relecture dans le carnet laisse la partie intacte. Sept suites Node et parcours à quatre fréquences validés.

## 28 décembre · Frôlements dans le casque

Le souffle d’un tir suit sa trajectoire de part et d’autre du passage, courbes comprises. La position stéréo évolue pendant le même effet, sans doubler le son. Mesure des deux canaux par rendu audio hors ligne à 48 kHz dans les deux sens, huit passages de profil de 20 à 120 Hz, neuf fichiers décodés et sept suites Node validés. Migration 1.0 vérifiée sur la page précédente.

## 28 décembre · Invite manette sur petit écran

À 360 px, l’action manette occupait plusieurs lignes dans l’espace réservé entre les boutons tactiles. Elle est désormais centrée en bas sur la largeur disponible. Le rappel général disparaît devant l’action et revient quand on s’éloigne. Les 165 configurations tactiles et 60 configurations manette passent sans chevauchement, sans réécriture du HUD au repos.

## 28 décembre · Conflits pendant la rotation de la copie

La vérification avant écriture de la copie empêche de recréer une partie effacée ou d’écraser une copie plus récente si une autre fenêtre intervient pendant la lecture de secours. Les deux conflits reproduits sont détectés. En cas de simple panne de lecture, la copie est réessayée sans perdre la principale. Restauration du passage sur Timi après refus de quota et sept suites Node validées.

## 28 décembre · Interview sur écran de 360 × 203

La grille compacte de l’appel est partagée par le flash et le répondeur. Les quatre écrans de l’ouverture gardent les choix visibles sur 48 px de haut au minimum. Reprises aux trois répliques, relecture, répondeur de Gérard, carte de José, 225 dispositions et migration de la page 1.0 validés. Deux assemblages identiques de la page Android, sans permission Internet. DEX API 26 compilé avec Android 35. Aucun APK intermédiaire signé.

## 28 décembre · Retrouvailles après la fermeture du jeu

Les deux répliques finales sont enregistrées et proposées à la reprise près du placard. Le dernier indice permet de les revoir sans modifier la progression. La conclusion tient compte du souvenir de Tahiti. Test hors ligne avec deux rechargements, tactile, manette simulée et relecture, sept suites Node et parcours à 20, 30, 60 et 90 Hz réussis.

## 28 décembre · Les jumelles en 3D

Micheline et Berte se rejoignent en deux bonds dans le décor du flash, avec la valise de Gérard et le cadeau choisi à Tahiti. La transition entre les répliques conserve le mouvement. La relecture tient compte de la tenue de Micheline et du diadème débloqué. Cadrage, ombres et animation testés de 20 à 120 Hz. Réouverture des deux répliques, relecture hors ligne, caméra et confirmation du cadeau validées.

## 28 décembre · Les trois choix de fin

Exploration, Téléplacard et carnet tiennent sans défilement sur cinq formats de 360 × 203 à 800 × 380 avec des boutons de 48 px minimum. Navigation horizontale et validation à la manette simulée vérifiées, ainsi que le carnet et l’appel hors ligne.

## 28 décembre · Réveil Android

Une manette détectée via le navigateur pouvait quitter la pause au réveil. Le test reproduisait le défaut avec A. Le pont attend désormais le relâchement pour la manette Web. A et Menu maintenus puis relâchés et réappuyés, changement de manette native, saisie tactile et sept suites Node validés.

## 28 décembre · Pas précis à la manette

La marche démarre à vitesse nulle à la limite de la zone morte de chaque axe et atteint sa vitesse maximale au bord du stick. Un essai de zone circulaire a révélé une dérive diagonale, corrigée en gardant les seuils initiaux. Saisie validée sur 16 directions × 111 amplitudes, croix prioritaire, esquive de 20 à 120 Hz et caméra vérifiées.

## 28 décembre · Souvenir sonore de Tahiti

Le thème du vol accompagne aussi la relecture des retrouvailles. La machine s’efface et le ressac revient en sourdine quand Berte évoque le cadeau. Sept suites Node et neuf fichiers décodés dans Chromium, transitions et retour à la pièce validés. Le parcours avec le stick progressif atteint l’étape 12 à 20, 30, 60 et 90 Hz.

## 28 décembre · Reprendre au bon endroit

Le titre indique quand le joueur retrouve Gérard au téléphone. Les dialogues mémorisés loin du téléphone ou du lieu des retrouvailles sont écartés dès la lecture, sans perdre position, boutons ni chapitre. Sept suites Node, appel jusqu’à Tahiti, retrouvailles, relectures hors ligne et compilation DEX du pont manette validés.

## 28 décembre · Marcher à pas de loup

L’animation et le niveau des pas suivent la vitesse réellement parcourue, y compris le long des obstacles. À 1 % de la vitesse de marche, distance et foulée sont cohérentes entre 20 et 120 Hz. Commandes, animations, 15 traversées et 12 trajets en duo validés. La page de développement reprend une sauvegarde produite par la page de l’APK 1.0.

## 28 décembre · Confirmation de la sauvegarde

La relecture après contrôle de la copie détecte désormais un effacement ou une progression dans une autre fenêtre même si la copie est déjà à jour. Huit scénarios concurrents validés. Avec chacun des souvenirs, une fin tronquée restitue la réplique de Berte, les boutons et les victoires avant de terminer à nouveau.

Sept suites Node, récupération dans la page Android et parcours simulé jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz réussis. Les 225 dispositions ont passé le contrôle de chevauchement. Deux assemblages identiques de la page hors ligne. Empreinte de l’APK 1.0 inchangée. Téléphone et manette physiques à tester.

## 29 décembre · Le dessin de Timéo

L’inspection de la valise reprend sur le code PPT ou le dessin de Timéo. Un marqueur périmé ou trop éloigné est ignoré. Quitter ou poursuivre vers le téléphone l’efface. Sept suites Node et test hors ligne du fil et de l’étiquette réussis avec les deux rechargements, quatre tailles et le passage à l’étape 8.

## 29 décembre · Manipuler l’étiquette

Glisser sur le texte, presser une tranche de la manette ou toucher le bouton retourne la pièce à conviction. Le pivot 3D de 360 ms peut être inversé à tout instant. Gestes dans les deux sens, annulation, manette simulée, reprise et inversion de 20 à 120 Hz validés dans Chromium.

## 29 décembre · Décollage à Tahiti

L’hydravion accélère, monte et vire au-dessus du lagon. Le suivi de caméra tient compte de la hauteur du texte et le bouton permet de rentrer immédiatement. Le vol repart du début après fermeture, avec le cadeau choisi. Cadrage de l’avion vérifié à 18 instants. Correction du panneau trop haut à 360 × 203. Cinq formats, retour à la manette simulée, réouverture à Plouf-les-Bains et sept suites Node validés.

## 29 décembre · Sillage et prise d’altitude

Les deux flotteurs laissent des remous à leurs positions passées, regroupés dans un seul objet de rendu. Le ressac baisse avec la montée sans modifier le thème de Tahiti. Trajectoire et disparition du sillage, rendu, 100 niveaux du mixage, neuf sons décodés, reprise et arrivée contrôlés dans les tests Node et Chromium.

## 29 décembre · Le billet retour

Le onzième indice permet de relancer le vol depuis le placard. La scène réutilise le lagon et masque temporairement les autres éléments. Vérifications sur les chapitres 11 et 12, sauvegarde et copie inchangées, retour au même indice, conservation de la position et des objets visibles. Douze pages sur cinq formats sans défilement, animation et caméra validées.

## 29 décembre · L’étiquette dans le carnet

Au huitième indice, Micheline peut ressortir la valise et relire le dessin de Timéo. Nouvelle réplique autour du code PPT. Retour à la même page sans modifier la sauvegarde ni l’objet du jardin. Les deux faces, la navigation à la manette et au toucher et cinq formats du carnet sont vérifiés. Parcours de campagne jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz réussi.

## 29 décembre · Deux manettes Web

Le test a reproduit le blocage de la seconde manette par la première au repos. La manette active garde la priorité, le relais nettoie les touches maintenues et seul le débranchement de la manette utilisée interrompt la partie. Reprise au toucher, commandes simultanées et DEX du pont Android validés avec des entrées simulées.

## 29 décembre · Pannes entre deux chapitres

Tests ajoutés pour une écriture refusée, puis une sauvegarde principale tronquée après le dessin ou le vol avec chaque cadeau. La copie permet de retrouver la scène, les victoires, Timi et les boutons, puis de terminer le chapitre.

Sept suites Node, migration de la page 1.0, parcours à quatre fréquences, combats des cinq gardiens et reprise hors arène validés. Deux assemblages identiques avec douze ressources embarquées. Empreinte de l’APK 1.0 inchangée. Contrôles sur téléphone et manettes physiques encore à faire.

## 29 décembre · Preuve en direct

Micheline et le Bac à linge confrontent les indices sur le plateau de Téléplacard. Les quatre répliques reprennent après fermeture, y compris la fausse piste de la lavande. Le septième indice rejoue l’émission sans progression. Rechargements, abandon et retour, consultation de la preuve, relecture, quatre formats et campagne jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz validés.

## 29 décembre · Réplique interrompue et stockage temporairement indisponible

Une panne simulée reproduisait la perte du direct à la mise en veille. Une écriture ou copie manquée pendant un dialogue est retentée avec son instantané lors de la veille Android, du masquage ou de la fermeture de la page. Les tests de saisie et sept suites Node vérifient la réparation et la protection contre le remplacement d’une autre partie.

## 29 décembre · Le témoin et la répartie de Micheline

Le tee-shirt, Micheline et Albert rejouent ensemble la dispute du manuscrit, avec réactions animées et deux chemins de dialogue. Cinq reprises et relecture depuis le deuxième indice. Correction de la rotation héritée par Albert et du dernier texte à 360 × 203. Tests du trio de 20 à 120 Hz, rechargements hors ligne, deux chemins, récupération Android et campagne complète réussis.

## 29 décembre · Atelier de Berte

Le troisième indice ouvre un défi de mémoire facultatif. Reproduire les motifs de trois, cinq et sept mailles sur un cadre 3D, sans limite de temps. Boucles et fleurs distinguent aussi les deux couleurs. Chaque modèle terminé est conservé. Une validation manette après un toucher pouvait perdre le focus, désormais conservé. Échec, nouvel essai, trois modèles, reprise, navigation mixte, cinq formats du carnet et campagne à quatre fréquences validés.

## 29 décembre · Broderie en stéréo

Les deux formes et l’erreur emploient trois bruitages existants distincts. Leur position stéréo suit la maille. Le clic générique est désactivé pour ces deux boutons. Neuf fichiers décodés, niveaux et panoramique contrôlés dans Chromium. Vérification 3D des motifs, des réponses cachées, du curseur et de l’abandon. Trois modèles réussis au toucher et à la manette simulée. Migration 1.0, 225 dispositions et compilation DEX du pont validées.

## 29 décembre · Conservation des modèles

Quatre parties sans atelier, des chapitres 3, 6, 11 et 12, ont reçu les trois modèles sans perdre les boutons, le cadeau ni le record de sprint. La copie de secours retrouve le modèle précédent après corruption. Un test de veille vérifie aussi que déplacer la position en mémoire après une panne n’altère pas le point de contrôle à réessayer. Deux pages Android identiques, douze ressources locales embarquées.

## 29 décembre · Conflits pendant la copie

La partie principale est vérifiée aussi après écriture de la copie. Si une autre fenêtre a effacé ou remplacé la partie pendant cette opération, le jeu signale le conflit et ne poursuit pas l’écriture des réglages. Tests Node réussis pour les deux conflits et pour le rétablissement après quota avec copie absente ou illisible.

## 29 décembre · Réessayer depuis l’atelier

Le résultat distingue la sauvegarde indisponible, la copie en attente et une partie modifiée ailleurs. Réessayer depuis le cadre réutilise le point de contrôle sans rejouer le modèle. Test Chromium hors ligne à 360 × 203 réussi avec deux pannes simulées persistantes puis levées, validation au toucher et à la manette simulée, rechargement et trois modèles terminés.

## 29 décembre · Broder au toucher ou aux gâchettes supérieures

Les boutons montrent la boucle et la fleur. L1 et R1 les posent directement pendant la saisie. Une erreur anime la maille à corriger et place le repère sous elle. Les tests de scène et de la page Android dans Chromium confirment les trois modèles, l’absence de double point lors d’un appui maintenu et la désactivation des raccourcis à la fin.

## 29 décembre · Cadre au repos

Pendant la mémorisation, la boucle continue à traiter les commandes sans redessiner le modèle fixe. Le test d’animation vérifie, pour chaque modèle, zéro rendu supplémentaire sur 120 images au repos, un rendu après redimensionnement puis la reprise du curseur animé. Aucun gain de batterie mesuré sur appareil.

## 29 décembre · Le nœud des jumelles

Les trois modèles terminés débloquent un nœud brodé sur les deux sacoches. Le bouton « Voir le nœud » montre la récompense sur la tenue en cours. Le test 3D contrôle le maillage unique par sacoche, les changements de tenue, les retrouvailles avec ou sans couronne et le cadrage sur 120 images. Parcours de l’atelier validé hors ligne dans Chromium à 360 × 203 puis 800 × 420. Campagne automatisée au chapitre 12 à 20, 30, 60 et 90 Hz sans recourir à l’atelier.

## 29 décembre · Rejouer les trois modèles

Une fois les trois modèles terminés, le troisième indice donne accès à chacun et à la présentation du nœud. La croix suit les deux rangées du menu. Test Chromium réussi après rechargement à 360 × 203, sans modification de la partie. Le test des commandes vérifie dix déplacements et l’ouverture du modèle à sept mailles. Guide mis à jour.

## 29 décembre · Vérification ciblée

La commande `npm test -- --atelier` recompile la page Android et valide sauvegarde, progression, mixage des mailles, pont manette, tactile, navigation et animation. Exécution réussie. La liste générale intègre aussi les tests du direct, de l’indice, des retrouvailles, du témoin et de l’atelier. La suite générale lancée avant les derniers ajouts a été interrompue après la migration 1.0 pour éviter de tester les nouvelles scènes sur une page périmée. Neuf pistes décodées, 225 configurations et treize formats de menus validés. Contrôle Java et DEX réussi séparément.

## 29 décembre · Allègement de la page Android

Le dégradé portrait est superposé à l’unique image du menu. La page passe de 13 932 063 à 10 723 206 octets. Captures PNG identiques avant et après à 360 × 203, 800 × 420, 420 × 800 et 480 × 480. Les menus passent sur treize formats. Le nouveau test détecte le doublon sur l’ancienne page et confirme que les douze ressources sont présentes une seule fois sur la nouvelle. Ces mesures concernent le HTML hors ligne.

## 29 décembre · Contrôles de fin de reprise à 00 h 59 UTC

Deux compilations de la page allégée identiques octet par octet. Les 225 dispositions, le tactile, la manette simulée, la pause, la reprise et l’enregistrement local passent sur cette page. Le test de récupération après corruption sur la page précédente a également abouti. Empreinte de l’APK 1.0 inchangée. Pas d’essai sur matériel physique ni de signature.

## 29 décembre · Course du stick de déplacement

Le stick gauche et celui de caméra compensent les zones mortes Android supérieures à 20 %. La vitesse démarre progressivement au bord du seuil et atteint toujours son maximum en butée. Contrôle Java réussi sur quatre seuils, deux directions et cent positions par plage. Les boutons, les diagonales, les événements groupés et la compilation DEX passent aussi.

## 29 décembre · Veille dans les menus et visibilité

Une sauvegarde en attente ou des réglages refusés sont réessayés en veille et à la fermeture, même dans un menu. Après succès, la pause rend la sélection à « Reprendre ». Un effacement explicite annule la tentative en attente. Tests de commandes et de récupération Chromium réussis, dont une panne de copie avant effacement et un rechargement sans résurrection de la partie.

Les serviettes et les valises restent masquées pendant les petites oscillations de caméra. La marge du gardien cesse de s’appliquer à la fin du duel. Le premier essai masquait encore une pile après le combat. Correction vérifiée par les tests de caméra, dont 1 944 angles et les passages en bord de valise à Tahiti.

## 29 décembre · Saut anticipé

Après un double saut, un appui pendant les 120 dernières millisecondes de chute déclenche le saut suivant au contact du sol. La pause annule la demande. Tests réussis à 20, 30, 60, 90 et 120 Hz, y compris un appui trop tôt à 121 ms. Essorage, reprise en plein saut et campagne jusqu’au chapitre 12 à quatre fréquences validés.

## 29 décembre · Les paires de José

Après les retrouvailles et la rencontre avec José pour les six boutons, « Les paires » ouvre un jeu de mémoire sans chronomètre. Les six cartes 3D associent fleurs, mouches et étoiles, avec un bruitage placé à gauche ou à droite selon la carte. Le meilleur nombre de coups est conservé hors ligne.

Tests Chromium réussis sur cinq formats de 320 × 200 à 800 × 420. Abandon, double sélection, erreur, victoire tactile en quatre coups, victoire manette simulée en trois coups, conservation du record après un résultat inférieur et rechargement. Quatre distributions contrôlées en 3D, sans rendu supplémentaire au repos. Restauration après corruption et visite de José, carte postale et répondeur validés.

## 29 décembre · Impulsions de manette dans les menus

Quand Android groupe une inclinaison rapide du stick et son relâchement, le pont transmet aussi les franchissements des seuils aux menus. La marche ne rejoue pas ces impulsions. Les tests Java et JavaScript vérifient deux directions opposées, la sélection dans l’atelier et le repos en jeu. DEX compilé, deux pages Android identiques et douze ressources embarquées. Tactile, manette simulée, pause et reprise validés dans Chromium.

Après l’ajout des paires, les cinq duels, les combats, 225 dispositions et le parcours complet jusqu’au chapitre 12 à 20, 30, 60 et 90 Hz ont réussi. Tests ciblés sans appareil physique. APK 1.0 inchangé.

## 29 décembre · Reprendre une manche chez José

Le plateau, les cartes ouvertes, les paires trouvées et le nombre de coups sont enregistrés après chaque choix. Un retour volontaire ferme la manche. Trois reprises Chromium validées après une carte, une erreur et deux paires trouvées. Les tests de stockage et de progression couvrent les cartes incohérentes, le quota et la copie de secours. Les tests d’animation et de commandes passent aussi.

## 29 décembre · Commandes des paires

Le compteur affiche les coups et signale les écritures refusées. À la manette, gauche et droite sautent les paires trouvées. Test de la page Android hors ligne sous Chromium réussi, y compris le quota simulé, la nouvelle tentative au réveil et la navigation dans les deux sens.

## 29 décembre · Neuf tapis pour se repérer

Deux écussons par tapis, avec les mêmes motifs et couleurs sur le plan. Après inspection des captures, déplacement des symboles masqués par les meubles. Rendu vérifié pour les 18 écussons regroupés en un lot, 95 appels dans la scène initiale. Caméra validée sur 1 944 orientations. Tests du plan Android hors ligne réussis pour la maison, Tahiti et la collection complète.

## 29 décembre · Plan interactif

Le toucher et L1/R1 permettent de consulter le nom d’une pièce et son nombre de boutons restants sans changer la destination. Tests Chromium du plan sur quatre formats de 432 × 243 à 1 024 × 768, sauvegarde intacte et Tahiti inchangé. Parcours jusqu’au chapitre 12 à 20, 30, 60 et 90 Hz réussi. Adaptateur Android, DEX et 12 ressources hors ligne vérifiés.

## 29 décembre · Caméra sous les cordes à linge

Une serviette qui masque Micheline ou Berte disparaît individuellement. Les 34 serviettes partagent deux lots dont les matrices restent inchangées à visibilité constante. Vérifications sur les deux cordes, 1 944 orientations et 97 appels de rendu au départ. Capture de contrôle dans la maison. Validation Chromium de la page Android hors ligne, de 225 dispositions et de la reprise d’une sauvegarde issue de la page extraite de l’APK 1.0. Aucun appareil physique.

## 29 décembre · Contrôles de régression

Les 90 distributions de José passent les 3 240 tests de restauration après le premier choix puis après deux cartes distinctes. Après la correction de caméra, le parcours simulé rejoint à nouveau le chapitre 12 à 20, 30, 60 et 90 Hz. Commandes, combat et cinq duels validés. Tests ciblés de stockage, guidage, résolution, mixage et narration réussis. Empreinte de l’APK 1.0 inchangée.

## 29 décembre · L’atelier après une interruption

Chaque maille correcte du modèle en cours est conservée. Le chargement vérifie la suite, écarte les brouillons impossibles et donne priorité aux scènes en cours. Revoir le modèle, se tromper ou quitter annule l’essai. Tests réussis de progression, stockage avec sauvegarde principale endommagée, animation, commandes et atelier Chromium hors ligne. Reprise à la troisième maille sur sept, refus d’écriture et nouvelle tentative vérifiés.

## 29 décembre · Cartes tactiles et atelier au repos

Le toucher sélectionne directement les cartes 3D de José. Un glissement ou une pression hors plateau ne retourne rien. Dans l’atelier, le curseur se stabilise en 720 ms et la scène cesse de se redessiner. Les tests d’animation, de commandes et des paires sur la page Android ont réussi, dont les deux cartes extrêmes et un glissement annulé.

## 29 décembre · Couleurs des sacoches

Après les trois modèles, le présentoir propose quatre fils au toucher ou avec L1/R1. Les deux jumelles et le mannequin partagent le choix sauvegardé. Contrôles des sommets colorés sans remplacement du maillage, des fleurs inchangées et du retour à la teinte originale. Tests de progression, stockage, animation, commandes et atelier Android hors ligne réussis, y compris après rechargement.

## 29 décembre · Écouter les paires

Fleur, mouche et étoile ont des bruitages distincts parmi les effets existants. Sur une paire, le tintement relie les cartes. Le premier rendu présentait une dominante gauche, corrigée en centrant cette source avant son déplacement. Mesure des énergies gauche et droite dans les deux sens sous Web Audio, neuf fichiers décodés, transitions et reprise validées. Le présentoir des nœuds conserve désormais l’acoustique de l’atelier.

## 29 décembre · L’avis de recherche

Nouvel échange facultatif avec le Bac à linge lors du flash de 6 h 30. Deux tambours à broder reprennent les motifs de José et de Berte. Le choix, la rectification et la réponse se mémorisent pendant l’introduction. Le carnet rejoue la scène sans toucher à la partie. Tests du flash hors ligne, des sauvegardes, du cadrage et du retour de veille réussis. Capture vérifiée à 800 × 420 et commandes testées à 360 × 203.

## 29 décembre · Choisir la broderie à l’écran

Les deux tambours répondent au toucher et à la croix directionnelle. Le centre vide ignore le geste. La sélection utilise la caméra 3D comme chez José. Tests Android sous Chromium réussis sur les deux motifs après passage de 800 × 420 à 360 × 203 et sur le parcours des paires. Le scénario des broderies est intégré à la suite de vérification.

## 29 décembre · Veille Android et conflits de reprise

Le passage en veille annule immédiatement le toucher en cours, même sans image intermédiaire. Vérifié sur les broderies, à la manette et au toucher dans Chromium. Tests de récupération depuis la copie pour le portrait, l’atelier et la couleur des nœuds, avec refus d’écriture. Neuf états hybrides conservent leur scène prioritaire. Passage de la sauvegarde de la page 1.0 à la page de développement, 12 ressources intégrées, 225 dispositions, adaptateur Java et DEX vérifiés. Aucun essai sur appareil physique.

Le parcours simulé de cette reprise rejoint le chapitre 12 à 20, 30, 60 et 90 Hz. Après les dernières corrections tactiles, les cinq duels, les combats, les animations et les commandes passent. Les scènes de départ, du lagon et de combat utilisent respectivement 97, 48 et 43 appels de rendu dans le test. Empreinte de l’APK 1.0 inchangée.

## 29 décembre · Réessayer au réveil

La WebView réessaie les écritures en attente au réveil ou au retour à l’écran. Les alertes de l’atelier, du lavage et du cadeau de Tahiti disparaissent après confirmation. Le résultat de couture conserve la sélection sans rejouer la récompense. Tests Chromium des trois activités avec quota temporaire, essais du pont Android, des animations et des commandes réussis.

## 29 décembre · Choisir un bouton sur le plan

Après les retrouvailles, toucher une pièce ou la parcourir avec L1/R1 propose un bouton restant. Seule la confirmation du trajet enregistre le repère. Il disparaît à la collecte ou sur demande dans le carnet. Les 24 trajets à pied depuis le placard ont abouti en simulation. Tests du plan hors ligne, du détour en tyrolienne, du redémarrage, de l’annulation et des sauvegardes invalides réussis. La campagne et Tahiti conservent leurs objectifs.

## 29 décembre · Des boutons en relief

Les 24 boutons dorés ont quatre trous traversants et un bord biseauté. Le bouton choisi pulse. Un seul appel dessine les exemplaires dans le champ de la caméra. Au départ, Chromium mesure 82 appels au lieu de 97, avec 323 620 triangles contre 321 828. Tests de rendu, caméra et collecte réussis.

## 29 décembre · Parcourir les boutons au pouce et à la manette

Le plan propose Suivant ou LT/RT dans les pièces où il reste plusieurs boutons. La croix rejoint les trajets sur la ligne du dessous. La sélection reprend dans la pièce épinglée. La visibilité des boutons est rétablie au placement et à la sortie des duels, sans recalcul à chaque image.

Vérifié dans Chromium sur la page Android hors ligne avec une cible tactile d’au moins 48 × 48 à 533 × 300, changement de bouton, trajet en tyrolienne, reprise et annulation. Tests des neuf pièces avec 0 puis 12 boutons ramassés, collecte des 24, cinq duels, commandes, pont Android et DEX réussis. Aucun chevauchement dans les 225 configurations du HUD. Parcours simulé jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz. Aucun essai sur téléphone physique.

Contrôles complémentaires réussis sur la branche de développement. Plans maison et Tahiti, collection complète, combats, HUD, déplacements des jumelles (15 traversées, 12 trajets en tyrolienne, 52 départs), décodage des neuf fichiers audio, transitions et reprise sonore. Empreinte SHA-256 de l’APK 1.0 inchangée.

## 29 décembre · Copie de secours et perte de manette

Une erreur de lecture pendant une pause sans déplacement pouvait remplacer le point précédent par un doublon. Le nouvel essai conserve une copie valide et répare une copie absente ou corrompue. La perte de la manette Web active déclenche la pause même si la liste des appareils change avant l’événement. Une seconde manette avec A maintenu ne relance pas la partie. Tests de stockage, progression, récupération Android hors ligne, commandes et pont natif réussis.

## 29 décembre · Le tee-shirt de Jean-Patrique-Michel

Après Tahiti, les jumelles peuvent signer le tee-shirt du témoin avec une fleur ou un chaton en relief. L’aperçu reste sur le plateau. Coudre enregistre le choix pour la chambre, le quiz et les répliques suivantes. Le souvenir de l’enquête garde le costume d’origine. Le premier appui tactile sur l’invite après la manette conserve sa position jusqu’au clic.

Tests réussis pour la validation des sauvegardes, les deux écussons en 3D, les commandes et la page Android hors ligne avec annulation, rechargement, repère conservé et retour au tactile. Panneaux vérifiés à 360 × 203 et 533 × 300.

## 29 décembre · Caméra et reprise des combats

Une pile occultée par la caméra emporte son bouton à l’écran sans le retirer du plan. Les cinq gardiens conservent leur délai après une salve si celui-ci dépasse les 1,15 s de sécurité à la reprise. Les durées incohérentes sont écartées. Tests de caméra, rendu, collecte, sauvegarde, combat, duel, Téléplacard et témoin réussis.

## 29 décembre · Lire la vague du Kraken

Le Kraken annonce la vague puis affiche « Saute ! » en fonction du temps avant impact. Le bouton Saut devient doré immédiatement. La manette affiche A / ✕. Un bruitage existant ponctue le signal une seule fois par salve avec baisse temporaire du mixage.

Tests réussis à quatre distances de 1,7 à 5,1 m et cinq fréquences de 20 à 120 Hz. Le test Android hors ligne confirme le saut manette et la riposte tactile après reprise. Vérifications du HUD sur 255 configurations, des quatre autres gardiens, du parcours jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz, des 12 ressources embarquées et du pont natif avec DEX réussies.

## 29 décembre · Commandes après veille

Les sticks, la croix analogique et les gâchettes maintenus avant la veille attendent leur propre retour au repos. Les autres commandes et la seconde manette restent utilisables. Tests du pont, de la sélection dans la pause, de la reprise de marche et de frappe, du changement de manette et du DEX réussis.

## 29 décembre · Alerte discrète en jeu

Pause signale un risque de perte en rouge et un échec de copie ou de réglages en jaune. Une annonce accessible précise la cause. L’alerte disparaît après confirmation. Tests de reprise hors ligne après corruption et refus de quota, des commandes et des 255 configurations d’affichage réussis.

## 29 décembre · Les trésors du lagon

Après l’épilogue, Berte peut repartir à Tahiti, choisir un coquillage sur le plan et rentrer quand elle veut. La sauvegarde distingue les deux lieux, leurs caméras et leurs repères. Trois coquillages débloquent un dialogue rejouable avec Micheline. Le ressac suit le passage du coquillage entre les sœurs.

Tests réussis sous Chromium hors ligne et en simulation à 20, 30, 60 et 90 Hz. Deux ordres de collecte, retour anticipé, rechargements, choix tactile et manette, dialogue et relecture vérifiés. Contrôles du stockage, du mixage, des 12 ressources et des 255 configurations d’affichage réussis. Le parcours principal atteint l’étape 12 aux quatre fréquences. Repère et détour en tyrolienne validés sur le plan de la maison. Les nouveaux tests figurent dans verify.cjs. Aucun essai sur appareil physique.

## 29 décembre · Reprendre l’écoute

La première écoute de la mer reprend à la bonne réplique après fermeture. Une fois terminée, elle se rejoue sur demande. Contrôles réussis des quatre reprises, des données incohérentes, du retour libre et de la relecture sans écriture. Tests progress, storage, beach et android/beach sur page embarquée hors ligne.

## 29 décembre · Interactions directes

Le toucher utilise le modèle 3D à portée, distingue le glissement et ignore les objets masqués par les sœurs. Sur la plage, les gâchettes et les boutons de combat pilotent le plan et la cible. Le recentrage de proximité décale la caméra pour dégager le coquillage. Tests réussis sur les trois coquillages, Albert, le hublot fixe de Bernadette, les commandes, les collisions, les combats et le trajet hors ligne. Vérification visuelle sur capture.

## 29 décembre · Le hublot de Bernadette

Inspection 3D facultative de trois objets. Le tambour suit le toucher et les boutons de tranche. Le son de la machine accompagne sa rotation et baisse sous la voix. L’étiquette de Timi modifie une réplique après les retrouvailles. Progression et mixage testés, trois objets visés en 3D, glissement annulé et budgets de rendu vérifiés. Test Android hors ligne sous Chromium avec rechargement des trois descriptions puis passage au Kraken.

## 29 décembre · Renvoi contre Aspirator

Le signal de parade suit l’aspiration et le trajet réel du bouton. Un seul son directionnel par salve, un bouton doré ou une consigne LT, et une invitation à esquiver pendant la recharge. Le décompte conserve son élément pendant les changements de texte. Vingt combinaisons de distance et de cadence avec réaction après 200 ms, sorties latérales, combats, duels, interface au repos et 285 configurations d’affichage validés. Les tests de Timi, des paires et du choix des motifs passent également.

## 29 décembre · Reprise après un refus d’écriture

L’écoute indique si la réplique n’a pas pu être enregistrée. Après récupération, les deux gros plans se recadrent quand l’alerte disparaît. Test de quota simulé sur le hublot et les jumelles, mise en veille, sauvegarde réparée et sélection conservée. Tests des commandes, du rendu, du parcours de plage et des 285 dispositions réussis. Les quatre combats facultatifs, les rechargements et la sortie du duel interrompu passent également en simulation.

Migration vérifiée sous Chromium avec la page extraite de l’APK 1.0. La page de développement conserve la position, les boutons et les victoires, puis crée une copie de secours. Empreinte de l’APK inchangée.

## 29 décembre · Rotation tactile du hublot

Le tambour suit le doigt sur le verre et change d’objet au relâchement à partir de 36°. Annulation, perte de capture et veille conservent la sélection. Une fois stabilisé, aucun rendu 3D supplémentaire sur 120 images simulées. Une seule actualisation après réveil ou redimensionnement. Tests rendering, input et android/porthole réussis, dont les gestes tactiles sur la page hors ligne à 533 × 300.

## 29 décembre · Le pyjama de Nounours

Après la découverte du flocon, le fil guide Micheline jusqu’à Timi. Le joueur choisit un programme de lavage, peut se tromper deux fois avec des réactions différentes ou reporter la visite. Le flocon reste sur le tee-shirt et le carnet permet de revoir la scène 3D. Les excuses de Bernadette restent accessibles indépendamment. Ce détour facultatif ne change ni la progression principale ni Tahiti.

Tests hors ligne sous Chromium avec déplacement au stick depuis le hublot, croix en portrait, toucher en paysage, rechargement sur deux répliques, récompense et relecture sans modification de la sauvegarde. Stockage plein puis récupéré en veille, cinq états de reprise et données invalides vérifiés. Aucun dessin supplémentaire sur 120 images après l’endormissement, un seul après réveil ou redimensionnement. Les 285 dispositions et le parcours jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz passent en simulation. APK 1.0 inchangé. Essai sur appareil physique à faire.

Le point de reprise de Timi utilise la même distance et la même hauteur que l’invite à l’écran. Régression testée à 1,29 et 1,30 de hauteur. Contrôles Android simulés, routage, mixage et intégrité des douze ressources embarquées vérifiés.

Quarante cas de récupération supplémentaires dans storage.test.mjs. Pour chacune des cinq répliques et des huit étapes compatibles, corruption simulée de la sauvegarde principale, relecture de secours puis réparation. La commission de Bernadette reste active. Les six suites de tests .mjs passent.

## 29 décembre · Écriture concurrente pendant la récupération

Une autre fenêtre pouvait faire avancer la partie pendant la lecture de la copie de secours. La réparation ou l’effacement pouvait alors toucher cette partie plus récente. Reproduction avant correction, puis vérification de la principale après lecture du secours. Cinq scénarios de concurrence sans écriture ni suppression après détection du conflit. Tests storage et progress réussis.

## 29 décembre · La réponse de Timi

Le premier récit de Timi et sa réponse à Bernadette se déroulent auprès de Nounours et reprennent après fermeture. Les deux commissions sont accessibles dans les deux ordres. Le carnet permet de revoir le pardon. Pendant le choix du lavage, toucher chaque personnage ou presser L1/R1 donne un indice sans changer la sélection. Nounours prend un registre plus grave si la synthèse française locale est disponible. Sa dernière réplique atténue la piste en cours.

Tests de progression, entrées et rendu réussis. Sous Chromium, trajet à la manette, indices tactiles, reprise des excuses et relecture vérifiés. Neuf fichiers sonores décodés, transitions, veille, profils de voix et niveaux du mixage testés. Écoute sur appareil physique à faire.

## 29 décembre · Carnet à la manette

Le maintien vertical suit la colonne choisie en paysage et s’arrête au bord. Le retour depuis la dernière ligne pleine respecte la colonne d’origine. Le maintien cesse si la disposition change. Test input réussi sur grilles de sept et huit choix, sans activation involontaire.

## 29 décembre · Champ de vision des témoins

Masquage de Timi reproduit devant Bernadette avec le recul de caméra du mode portrait. Les meubles, le linge, les piles et les gardiens tiennent maintenant compte du témoin proche, en plus des jumelles. Les meubles restent solides. Rotation par pas de cinq degrés autour de Timi, collisions, rendu et commandes vérifiés. Le parcours atteint l’étape 12 à 20, 30, 60 et 90 Hz et la collecte des 24 boutons débloque la collection de José. Reprise Android après corruption vérifiée sur la page embarquée.

## 29 décembre · Essayage chez José

Après les retrouvailles, José propose un podium 3D avec bobines et surpiqûres. Micheline peut tourner au doigt, au stick droit ou par demi-tour. L1/R1 font défiler les modèles et le nœud de l’atelier garde son fil. Seul « Porter » enregistre le choix. Le changement rapide du carnet reste disponible.

Essais hors ligne de 320 × 200 à 900 × 506. Le panneau prenait trop de place à 200 px de haut, les quatre boutons occupent désormais une ligne sur les écrans très bas. Rotation tactile, annulation, veille, stick, sélection et reprise testés. Les cinq tenues sont réutilisées et la dernière nécessite cinq médailles. En cas de quota, la réparation conserve la couleur validée même après un autre essai. Tests de rendu, des cinq duels, des animations et des commandes réussis. APK 1.0 inchangé.

Contrôles finaux sous Chromium pour cette reprise. Les cinq commandes de José tiennent sur quatre formats, l’accueil et les réglages passent sur treize écrans et les 285 dispositions testées restent sans chevauchement.

## 29 décembre · Le curseur des paires

Un cadre doré désigne la carte sélectionnée. La veille conserve les déplacements de la croix depuis le dernier retournement sans compter de coup ni écrire à chaque mouvement. Tests input, rendering et parcours des paires sous Chromium réussis. Quota simulé, récupération du curseur et rendu unique par changement de sélection vérifiés.

## 29 décembre · Double renvoi du Mouton

Le cercle bleu marque le croisement accessible des boucles. Un signal sonore et le bouton jaune annoncent la parade, avec une indication LT à la manette. Berte se décale pour dégager la vue. La sauvegarde crédite les deux dégâts dès la deuxième parade, même si Android interrompt le trajet retour. Le dernier cœur reste à gagner à la main.

Tests Chromium réussis sur les deux salves à 20, 30, 60, 90 et 120 Hz, dont la parade simple, le dernier cœur et la reprise sans tir fantôme. Contraste instantané et déplacement de Berte vérifiés à 900 × 506. Duels, quatre gardiens, jumelles, caméra, parcours et Tahiti validés en simulation.

## 29 décembre · Lire et entendre les trajectoires

Des points de couture ambrés suivent le bouton et les peluches. Ils repartent en turquoise après une parade, dans un seul lot de rendu. Si le bouclier expire avant le croisement ou si le terrain coupe la trajectoire, le jeu conseille de se décaler. Deux souffles issus des bruitages existants convergent vers le Mouton.

Tests de parade au toucher et à la gâchette gauche simulés, interruption pendant le retour et nettoyage des traînées. Neuf fichiers audio décodés. Crête de 0,223 sur 1 pour les deux souffles et le tintement superposés à 48 kHz, hors musique et réverbération. Sur la page Android, 285 configurations sans chevauchement, restauration après corruption et riposte du Kraken validées sous Chromium. Les douze ressources restent embarquées. Empreinte de l’APK 1.0 inchangée.

À 20 Hz, l’avertissement de la salve suivante masquait le résultat du double renvoi. Le résultat garde la priorité pendant son affichage. Tests combat et counter relancés avec succès après correction.

## 29 décembre · Enchaîner les frappes

À 20 Hz, la septième frappe enregistrait 460 ms de recharge au lieu des 420 ms restantes. Le calcul précède maintenant la sauvegarde. Un appui bref dans les dernières 120 ms est accepté au contact du même gardien. Le contour tactile se rallume à ce moment. Une pause, une rotation de l’écran ou un éloignement annule la commande.

Tests de cadence de 20 à 120 Hz, reprise exacte, contact annulé, gâchette numérique et analogique, veille et déconnexion réussis. Les cinq duels, le HUD et les 285 configurations d’interface passent sous Chromium.

Page Android hors ligne vérifiée sur le Kraken avec recharge initiale de 460 ms, frappe en cours d’image, repli, saut à la manette et riposte tactile après rechargement.

## 29 décembre · Leçons de Timi

Les cinq conseils de pause montrent les trajectoires au ralenti sur un tambour à broder 3D. Le bouton de lecture fonctionne au doigt et à la manette. Avec la réduction des animations, la leçon attend sur une image fixe. Le plateau et les géométries sont réutilisés.

Sous Chromium, les cinq leçons sont vérifiées de 320 × 200 à 900 × 506, dont une rotation depuis le portrait. De 13 à 17 appels de rendu sur les images contrôlées. Positions, tirs en vol, cœurs, délais, caméra et stockage restent identiques à la reprise. Tests de menus Android sur treize écrans, quatre gardiens facultatifs, duels et ressources embarquées réussis.

### Revoir un geste

Glisser sur la maquette ou utiliser L1 et R1 pour revoir un passage. Une jauge suit la lecture, sans écrire dans la sauvegarde. Tests de glissement annulé, de second doigt et de pas de 100 ms réussis. La page Android hors ligne conserve son curseur en veille et après rotation. Le bouton Retour ramène au Kraken. Tests de progression, stockage, commandes, rendu, combats et Tahiti réussis.

## 29 décembre · Les jumelles à la reprise

Selon l’angle de caméra, Berte pouvait se retrouver dans la ligne de tir au chargement. La reprise cherche désormais un emplacement latéral accessible, au sol et hors des témoins. Si les deux côtés sont bloqués, le placement d’exploration reste en vigueur.

Tests de double chargement réussis sur chacun des quatre gardiens facultatifs sous huit angles. Position des deux sœurs, cœurs, absence de traversée de meuble et première image en mouvement vérifiés. Tests caméra, combats, double renvoi et leçon Android hors ligne réussis. APK 1.0 intact.

## 29 décembre · Première relecture de la sauvegarde

Une modification concurrente juste après l’écriture apparaissait comme une panne de stockage. La première relecture signale maintenant le conflit et abandonne la rotation en attente. Une écriture silencieusement refusée reste réessayable. Reproduction avant correction, puis tests de remplacement et d’effacement depuis une partie principale et une copie récupérée. Tests storage, progress et restauration de la page Android hors ligne réussis.

## 29 décembre · Le réveil du Bac

Le premier indice donne accès à un réveil 3D. En retrouvant l’heure du flash, on peut écouter deux échanges inédits autour de la pince à linge et des mouches de José. La grande aiguille suit le doigt, y compris au passage de midi. Les boutons et les tranches de la manette avancent par cinq minutes.

Tests de progression, valeurs invalides, carnet et ouverture réussis. Sur la page Android hors ligne, gestes circulaires dans les deux sens, deux erreurs, mise en veille à 6 h 10, reprise et réussite à 6 h 30. Le chapitre et les boutons collectés sont conservés. Le panneau de l’entretien à trois choix occupait trop de hauteur à 360 × 203. Les trois choix sont désormais côte à côte.

## 29 décembre · La photo du Bac

La pince offerte par Micheline orne le chapeau du Bac. Après les retrouvailles, le dernier indice ouvre un studio avec trois poses. Le carnet mémorise la pose choisie. Les sons du réveil et du déclencheur utilisent les bruitages embarqués.

Dans Chromium hors ligne, contrôle des poses au toucher et avec les touches de manette simulées, annulation, rechargement, stockage plein puis reprise, retour au direct. Aperçu et tirage contrôlés à 360 × 203, 568 × 320 et 640 × 360 avec boutons de 48 px au minimum. Tests de sauvegarde, mixage, décodage, rendu, commandes, interface et Tahiti réussis. Aucun test sur téléphone physique.

Avec la réduction des animations, l’aperçu reste fixe jusqu’au changement de pose. Vérifié en comptant les effacements WebGL, puis en réactivant les animations. Les douze étapes conservent la pince au rechargement. Une pose invalide est écartée indépendamment.

Contrôle complémentaire de 067e9fd. Tests caméra, animation et jumelles réussis, dont 15 traversées, 12 trajets et 52 départs. Le HTML autonome démarre jusqu’au premier entretien dans Chromium hors ligne avec interception de la page. La politique locale bloque l’ouverture directe en file://.

## 29 décembre · Cadran et commandes mixtes

Le relâchement du doigt annulait le pas de cinq minutes demandé à la manette. Échec reproduit puis corrigé. Un appui sur un chiffre sélectionne les minutes dans l’heure courante. Un geste annulé ou un retour au réglage initial ne provoque plus de sauvegarde inutile. Test Android hors ligne dans Chromium réussi avec toucher, annulation, changement de commande, veille et rechargement.

## 29 décembre · Deux manettes en veille

Après deux veilles successives, un ancien stick encore incliné pouvait reprendre le contrôle. Chaque manette attend maintenant son propre recentrage. Défaut reproduit puis corrigé dans le pont Android. Tests du pont, des ressources, des 285 configurations tactiles et des menus sur treize écrans réussis.

## 29 décembre · Toucher à travers un accessoire rangé

Un maillage masqué pouvait encore intercepter le toucher. Le test du lagon reproduit désormais ce cas et vérifie aussi qu’un accessoire visible bloque bien le geste. Correction appliquée aux cibles et aux jumelles. Parcours de Tahiti à quatre fréquences, caméra et commandes réussis.

## 29 décembre · Crépuscule à Tahiti

La pince et l’écoute des trois coquillages débloquent une quatrième pose. Le décor reprend les îlots de la carte postale, avec voilier, reflets et coquillages. Le thème insulaire et le ressac reviennent dans ce décor. Le balayage des personnages change de pose avant le tirage.

Tests hors ligne réussis pour la plage, la carte, José, la photo et les indices. Retour au même emplacement, déblocage après écoute, sauvegarde de la pose, annulation et rechargement vérifiés. Le mixage tient compte du volume ambiant, de la parole et de la veille. Neuf fichiers décodés. Raccord du sable et de l’eau corrigé après inspection des captures.

## 29 décembre · L’élan face aux huit rayons

Quand une esquive dans la direction actuelle peut rendre un cœur, le bouton Élan devient vert et la consigne indique « Soin ». La manette affiche B ou Rond. Une seule alerte sonore par salve. Pas de conseil en duel, en saut, sous bouclier ou à pleine santé. Une transition CSS de 160 ms retardait le signal tactile. La couleur change désormais immédiatement.

Essais de direction et de soin à 20, 30, 60 et 120 Hz. Appui tactile sur le bouton vert suivi du passage de trois à quatre cœurs dans la sauvegarde. Tests des gardiens, duels, caméra, jumelles, interface et commandes réussis. Le parcours au stick simulé termine les douze étapes à 20, 30, 60 et 90 Hz.

## 29 décembre · Reprise après le soin et la photo

Après rechargement du point enregistré pendant l’élan, les quatre cœurs restent acquis, la recharge se poursuit et ni les tirs ni la poussée ne se répètent. La copie de secours restitue la pose au crépuscule après troncature de la principale, y compris après échec puis reprise de la rotation faute de place.

Tests de migration depuis la page extraite de l’APK 1.0, récupération Android après corruption, 285 dispositions et 12 ressources embarquées réussis. Les vérifications se font dans Chromium et Node. Empreinte de l’APK 1.0 inchangée.

## 29 décembre · Garder Micheline visible pendant l’élan

La capture du soin montrait la poussière et le cœur gagné mais Micheline disparaissait comme après une blessure. Pendant la protection d’un élan elle reste maintenant visible. La réduction des animations désactive aussi le clignotement des blessures. Nouvelle capture et tests du contre, de la reprise du soin et des cinq gardiens réussis. Vérifications complémentaires du hublot, de l’essayage et des commandes de la page Android réussies.

## 29 décembre · Se replier depuis la pause

Le repli est accessible en plein combat de campagne. La confirmation peut être annulée sans modifier le point de contrôle. En cas de manque de place, le jeu avertit et réessaie à la reprise. Test hors ligne sur la page Android avec touches de manette, retour Android, annulation tactile, quota, veille et rechargement. Le chapitre, Timi et les boutons ont été conservés.

## 29 décembre · Retenter après une défaite

Les cinq combats de campagne peuvent redémarrer directement depuis le bilan ou la démonstration de Timi. Les deux camps ont tous leurs cœurs et aucun projectile ne subsiste. Le point de contrôle n’est déplacé du placard qu’au choix de retenter.

Cinq gardiens testés, duels et parcours des gardiens validés. Dans la page Android hors ligne, perte réelle du dernier cœur au Kraken, consultation de la leçon, veille, retour, nouvelle tentative et rechargement à cinq cœurs. Tests de reprise de la riposte et des commandes de la démonstration réussis.

## 29 décembre · Les maquettes de Timi

Après une défaite, Timi présente à Micheline une tactique et le gardien en miniature. Balayage horizontal ou L1/R1 pour le tourner. Les cinq modèles partagent la géométrie du combat et gardent leur propre pose. En mode animations réduites, le plateau reste fixe entre deux actions. La commode et la tringle ferment le décor en portrait.

Sous Chromium, les cinq gardiens passent sur cinq formats de 320 × 200 à 360 × 720, sans défilement du bilan normal. Rotation tactile et manette simulée, annulation, redimensionnement, repli hors ligne, combats, duels, commandes et caméra vérifiés. Aucun essai physique Android.

## 29 décembre · Stockage saturé au dernier cœur

Si le retour au placard ne peut pas être enregistré, on peut réessayer avant le bilan. Deux refus successifs et une reprise réussie après une défaite réelle au Kraken sur la page Android hors ligne. Le test de combat vérifie aussi la réparation de la copie secondaire et le refus d’écraser la progression d’une autre fenêtre.

Autres vérifications sous Chromium réussies pendant cette reprise. Récupération après corruption, migration depuis la page de l’APK 1.0, 285 configurations de commandes et parcours jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz simulés. Empreinte de l’APK 1.0 inchangée.

## 29 décembre · Caméra de retour

Le repli volontaire et la défaite replacent Micheline face au parcours avec la même caméra. Test sur les cinq gardiens avec une caméra inclinée et décalée avant la perte du dernier cœur. Le décalage de combat disparaît et l’angle de retour est enregistré. Tests de caméra et de commandes réussis. Les douze ressources de la page Android sont embarquées une seule fois.

## 29 décembre · Sauvegarder le départ des défis

En duel et en sprint, la pause signale les erreurs de sauvegarde et permet de réessayer sans quitter le défi. Si la page se ferme en pleine épreuve, le jeu réessaie aussi d’enregistrer le point de départ. Les tests de duel et de sprint confirment la conservation de la caméra et du saut initial après indisponibilité du stockage, sans enregistrer un combat temporaire. Tests de stockage et de la passerelle manette réussis.

## 29 décembre · Timi entraîne les duellistes

Après une défaite en duel, Timi montre la miniature du gardien et sa parade au ralenti. Réessayer depuis la démonstration relance le duel à un cœur. Le conseil sur les rayons tient compte de l’absence de soin en duel. Tests réussis sur les cinq gardiens, les démonstrations et 50 bilans en campagne et en duel, y compris en mode animations réduites.

## 29 décembre · Mes étoiles

Les victoires à un cœur débloquent une médaille réversible par gardien. Timi commente chaque étoile dans le carnet. Un seul cadre 3D et les modèles existants servent à toute la collection. La tenue Nuit étoilée reste la récompense des cinq victoires.

Tests réussis sur les cinq duels et 75 bilans et vues de collection. Sur la page Android hors ligne, comparaison des captures recto et verso au toucher et via L1/R1 simulés, filtrage des doublons et des médailles invalides, veille, retour et sauvegarde inchangée. Accueil et réglages vérifiés sur treize formats.

## 29 décembre · Au bord du cercle

Le test initial au Kraken reproduisait un pas tangent bloqué à 20 Hz. Le déplacement se projette maintenant sur le cercle avant le contrôle des meubles. Le contour des trois arènes proches des murs suit la limite jouable. Les tests contrôlent les sommets des cinq tracés et le glissement dans les deux sens à 20, 60 et 120 Hz. Combats, caméra et parcours jusqu’à l’étape 12 à quatre cadences validés.

## 29 décembre · Repères de duel et impact stéréo

Un seul maillage de flèches apparaît à proximité du bord et disparaît quand Micheline s’en éloigne. Un élan freiné par la limite produit un seul choc, plus discret quand il reste de la vitesse. Le panoramique tient compte de la caméra.

Tests des cinq duels, du déplacement à la manette simulée et de la reprise hors arène. Rendu audio hors ligne à 48 kHz des effets d’élan et de choc superposés au volume maximal, crête inférieure à 0,684 pour les deux directions testées. Neuf fichiers décodés, transitions et reprise audio vérifiées sous Chromium. Écoute sur appareil Android à faire.

Vérifications complémentaires sur la page Android reconstruite après le réglage du choc. Migration réussie depuis la page extraite de l’APK 1.0, 285 configurations de commandes sans chevauchement, douze ressources intégrées et collection de médailles utilisable hors ligne. Parcours des gardiens et retour après interruption du duel vérifiés avec la passerelle Android simulée. L’APK 1.0 conserve son empreinte.

## 29 décembre · Quitter sans perdre la copie

Le retour à l’accueil signale aussi une copie de secours en attente quand la partie principale est déjà enregistrée. Une réparation pendant la veille met à jour le message et laisse le joueur décider de quitter. Test sur la page Android hors ligne avec quota, nouvel essai, veille, reprise à la manette et modification concurrente de la partie.

## 29 décembre · Confort tactile et manette

Réglages → Confort mémorise indépendamment les axes Y du tactile et du stick droit, ainsi que la réduction des animations. Navigation à la croix avec retour au bouton Confort. Test des quatre combinaisons à cinq sensibilités et quatre cadences manette. Menus testés jusqu’à 360 × 203 et préférences relues après rechargement. Tests de stockage, commandes, caméra, animations et sortie vers l’accueil réussis sous Chromium. Le message dédié aux réglages perdus a retrouvé sa formulation initiale.

## 29 décembre · Réduire les mouvements

En mode réduit, l’essayage et la carte de Tahiti gardent une image fixe entre deux actions. La rotation demandée reste disponible. L’étiquette et le tambour changent de face directement, et les oscillations de caméra cessent pendant les dialogues et le vol. Test de l’essayage par comparaison des poses après deux demi-tours et une veille. Inspection du hublot, reprise et retour au parcours vérifiés.

## 29 décembre · Les motifs de Berte

Après l’essorage et dans « Mes indices », Bernadette commente trois vues de Berte. Le chaton et la fleur restent au-dessus des commandes. Le travelling se termine sur une image fixe, sans rendu 3D répété. Un redimensionnement annule le balayage en cours.

Vérifications sous Chromium hors ligne avec manette simulée. Essorage à 30 et 60 Hz, relecture sur quatre formats, boutons de 48 px minimum, gestes dans les deux sens, veille et sauvegarde inchangée après consultation. Les 285 configurations de commandes passent. Migration depuis la page de l’APK 1.0 vérifiée. Essai sur téléphone encore nécessaire.

## 29 décembre · Caméra sur les câbles

La mini-carte suit l’angle affiché sur les tyroliennes. Les animations réduites gardent l’angle, la distance et la pente choisis, avec recentrage et rotations de 45° directs. Le fondu sonore continue. Tests des jumelles sur les quatre trajets, commandes, 1 944 cadrages et aller-retour hors ligne avec veille et reprise réussis.

## 29 décembre · Plan direct

Le nom du lieu ouvre le plan au toucher et Sélection l’ouvre ou le ferme en exploration. Un glissement oriente toujours la caméra. Les aperçus de pièces et de boutons conservent le bon écran de retour. Tests hors ligne sur la maison et Tahiti, passage manette puis tactile, sélection et annulation d’un détour, collecte des 24 boutons et 285 configurations d’affichage.

## 29 décembre · Copie de secours concurrente

Reproduit puis corrigé le remplacement d’une copie modifiée dans une autre fenêtre après un refus de quota, même si la partie principale est identique. Dix scénarios supplémentaires couvrent les écritures ignorées, la relecture interrompue et les conflits. Les tests de stockage, de progression, du retour à l’accueil et de migration depuis la page de l’APK 1.0 passent sous Chromium.

## 29 décembre · La voix de Bernadette

La relecture de la preuve restitue la buanderie même depuis Tahiti. Le bruit de la machine se recentre et ses aigus baissent progressivement de 5 à 14 dB avec le rapprochement de la caméra. La musique garde son niveau pendant le zoom. Tests du mix sur six chapitres, des neuf fichiers décodés et du retour au ressac sous Chromium. Écoute sur téléphone à faire.

## 29 décembre · Le fil rose et la lavande

Deux détails en 3D rejoignent la preuve de Bernadette. Sa pince retient le fil rose trouvé par Jean-Patrique-Michel et le flacon rappelle la lessive du manuscrit. Cinq vues avec dialogue, relecture hors ligne sur quatre formats et contour de sélection intérieur pour dégager le texte. Les extrémités du fil et du flacon restent visibles avec au plus 32 appels de rendu par vue testée.

Essorage à 30 et 60 Hz, parcours jusqu’au retour de Tahiti à 20, 30, 60 et 90 Hz, commandes Android simulées et douze ressources embarquées vérifiés. Empreinte de l’APK 1.0 inchangée. Ces tests sous Chromium ne mesurent pas les performances sur téléphone.

## 29 décembre · Vérification des commandes en combat

Les cinq gardiens gardent leur chronomètre après consultation du carnet. Le raccourci du plan se réactive en sortie d’arène. Tests ajoutés pour Entrée, Espace et l’annulation tactile. Aucune écriture dans l’interface ni dessin du radar masqué sur 120 mises à jour immobiles. Duels, double renvoi, soin royal et 285 configurations d’affichage vérifiés.

## 29 décembre · Joystick à droite ou à gauche

Réglages → Confort permet de changer de côté en jouant. Sur Android, l’objectif, la pause et l’invite se déplacent aussi. Les flèches du tambour gardent leur sens. Le premier essai en 360 × 203 révélait un chevauchement désormais corrigé. Les 570 configurations passent, ainsi que les menus sur treize écrans, la persistance du réglage et la course avec saut à deux doigts simulés dans Chromium. Les anciennes parties gardent le joystick à gauche.

## 29 décembre · Changement de manette

Le stick, la croix ou la gâchette encore engagés sur la première manette attendaient une mise en veille pour être neutralisés. Ils attendent désormais le retour au centre dès le changement d’appareil. Un autre axe reste utilisable. Échec reproduit avant correction, puis dix axes testés. Passerelle, entrées du jeu, commandes tactiles à deux doigts et compilation DEX avec l’API 35 validées. Aucun APK signé.

## 29 décembre · Passage des anneaux

À 20 Hz, un changement de piste commencé trop tard pouvait encore rapporter un anneau. Le jeu calcule maintenant la position horizontale et la hauteur au franchissement, avec l’accélération propre au sprint. Les effets partent du point de contact et la sauvegarde conserve la position de fin d’image. Quarante cas testés sur cinq cadences de 20 à 120 Hz, dont les sauts en montée et en descente. Reprise de l’essorage et sprint à 12 anneaux vérifiés.

## 29 décembre · Confort dans le tambour

Avec les animations réduites, le tambour ne tourne plus, les pistes restent centrées sans zoom et un cercle fixe remplace la gerbe. Les 63 cadrages de saut passent dans chaque mode. À 25 Hz, 20 ms de course étaient perdus à la fin du décompte. La dernière image conserve désormais ce temps et le saut anticipé. Départs testés à sept cadences de 20 à 120 Hz, sprint, essorage et reprise vérifiés.

## 29 décembre · Anticiper le prochain anneau

En pause et à la reprise, une barre rose marque la position du personnage et un cercle doré indique la prochaine piste. Le lecteur d’écran reçoit les deux directions. La reprise privilégie la position exacte enregistrée pendant le déplacement. Test hors ligne sur cinq tailles de 360 × 203 à 900 × 506, boutons de 48 px minimum, puis pause et contrôle de la piste inversée du sprint. Les 570 configurations de commandes et les 12 ressources embarquées restent validées. Parcours jusqu’à l’étape 12 vérifié à 20, 30, 60 et 90 Hz.

## 29 décembre · Sauvegarde au franchissement

À 1,68 s, la course pouvait compter zéro anneau et la relecture en attendre un, ce qui effaçait la position précise. Le franchissement et la validation utilisent désormais le même seuil. Le signal de l’essorage précède le passage de 900 ms comme dans le sprint. Échec reproduit puis onze seuils de reprise vérifiés dans le moteur. Progression, stockage, essorage et sprint validés.

## 29 décembre · Départ sonore

Trois coups centrés accompagnent les chiffres, puis un son plus aigu marque le départ. Le signal de piste reste plus fort et tombe entre deux coups à la reprise. Tests à sept cadences de 20 à 120 Hz, rappel gauche, pause et départ anticipé. Mixage et rendu Web Audio validés avec les neuf fichiers existants.

## 29 décembre · Direction mémorisée

Le cadre turquoise et la flèche signalent la direction déjà demandée avant la pause. Le lecteur d’écran distingue position, destination et anneau. Au décompte, la direction est rappelée à la manette. Rechargement hors ligne sur cinq tailles d’écran, correction tactile pendant le décompte et choix par R1 dans le sprint validés.

## 29 décembre · La couture de maman

Après « QUOI, ALBERT ?! », Micheline peut examiner trois mailles en 3D et répondre à Albert. L’indice en cas d’erreur et la réponse sont sauvegardés. Le carnet rejoue la scène sans modifier la partie. En mode réduit, les plans immobiles cessent de solliciter le GPU. Huit reprises hors ligne, tactile, manette, arrêt et redémarrage du rendu après redimensionnement vérifiés. Les mailles restent dans le cadre et le parcours atteint l’étape 12 à quatre cadences.

## 29 décembre · Les deux bords de la vague

Un saut tardif à 20 Hz pouvait éviter un impact entre deux images. La vague tient désormais compte du déplacement et de la hauteur aux deux extrémités du contact. Le bonus exige de franchir le bord arrière sans choc. Échec reproduit, vingt sauts et dix esquives rapides vérifiés de 20 à 120 Hz. Les cinq duels, le double renvoi et le soin royal passent aussi les tests.

## 29 décembre · Récupération après mise à jour

Le test de migration crée une partie dans la page extraite de l’APK 1.0 et vérifie la copie de secours après passage à la page de développement. Dans le profil de test, une troncature de la principale déclenche la confirmation de restauration. L’étape, la position horizontale, les boutons et les victoires sont conservés au rechargement. Parcours à quatre cadences, caméra, entrées, douze ressources hors ligne et compilation DEX API 35 validés. Aucun appareil physique testé.

Contrôles complémentaires sur la page embarquée de cette reprise. Récupération après corruption avec les souvenirs conservés, 570 dispositions tactiles et manette sans chevauchement. Essorage à 30 et 60 Hz, veille, victoire, échec et mode histoire validés. Empreinte de l’APK 1.0 inchangée.

## 29 décembre · Sortir du mobilier à la reprise

Une sauvegarde prise au croisement de deux obstacles pouvait retrouver Micheline encore bloquée après correction. La reprise compare les bords des obstacles, y compris en diagonale, et replace Micheline au sol. Blocage reproduit avant correction. Tests sur les bords et les centres des obstacles de la maison et de Tahiti, stabilité au second chargement, caméra, jumelles, collecte et retour de plage validés.

## 29 décembre · Stick dans le tambour

Le stick à 20,1 % donnait immédiatement 20,1 % de vitesse latérale. La vitesse part désormais de zéro au seuil de 20 % et atteint toujours le maximum en butée. Dix positions des deux côtés, douze anneaux, croix, tranches, relais de manettes et entrées du jeu validés.

## 29 décembre · Les trésors du lagon

Trois silhouettes partagées entre la plage, la collection, les retrouvailles et la photo. Dès la première trouvaille, « Mes coquillages » permet de faire tourner le modèle au doigt, au stick droit ou par demi-tour. L1 et R1 suivent l’ordre de collecte. Le décor reprend le coucher de soleil et le mixage de la photo. Un seul dessin 3D par coquillage et arrêt du rendu immobile.

Tests hors ligne sur cinq formats, collection partielle et complète, tactile, manette, veille, écoute, photo et point de retour. Le stick tourne à la même vitesse à 20, 30, 60 et 90 Hz. Essayage de José vérifié après mutualisation de la rotation.

## 29 décembre · Retrouvailles en mode réduit

Les jumelles se retrouvent sans bonds. Le coquillage passe de Berte à Micheline entre deux répliques et reste du bon côté au réveil. Le test a reproduit le rendu continu, puis vérifié un rendu par plan sur les six répliques, avec actualisation après veille et redimensionnement. Les animations normales et l’exploration de Tahiti passent aussi les tests.

## 29 décembre · Son des coquillages

Le tintement rejoint le centre depuis la position du coquillage dans le champ stéréo. La troisième trouvaille utilise une fin plus longue du même effet. Deux ordres de collecte et quatre cadences validés. Rendu Web Audio à 48 kHz dans les deux directions, retour au centre et absence de saturation vérifiés sur les effets seuls au volume maximal.

## 29 décembre · Carnet de Tahiti sur petit écran

Débordement reproduit à 320 × 200. Les actions occupent deux colonnes, avec des cibles de 48 px minimum et navigation à la croix dans la colonne choisie. Accès depuis la maison et la plage validés sur quatre formats, collection sur cinq formats et 570 dispositions de jeu sans chevauchement. Les douze ressources restent embarquées.

Contrôle de la page embarquée après intégration. Parcours jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz, caméra, accueil et réglages sur treize formats, défilement à la manette et retour de Tahiti hors ligne validés. Commandes Android compilées en DEX avec l’API 35. Empreinte 1.0 inchangée. Aucun essai sur appareil physique pendant cette reprise.

## 29 décembre · Reprise des trouvailles du lagon

La collecte et la réplique de Berte sont enregistrées ensemble. La reprise affiche le coquillage manipulable en 3D sans répéter le son de récompense. Un identifiant incohérent ou une position hors de portée annule seulement la réplique. Validation de la progression, des deux ordres de collecte à 20, 30, 60 et 90 Hz et du retour hors ligne. Contrôle des boutons de 48 px et du texte sur quatre formats dès 320 × 200 dans Chromium.

## 29 décembre · Du tactile à la manette

Défaut reproduit sur l’essayage avec R1 avant de lever le doigt. Un changement de modèle, la veille et la rotation d’écran annulent le geste en cours. Les tests Chromium hors ligne comparent les poses avant et après la sélection, le demi-tour, l’annulation et le retour. Essayage et collection validés.

## 29 décembre · Derniers pas sur le sable

À 2,1 m, la flèche disparaissait et la caméra pivotait avant que Berte puisse agir. Le guidage reste frontal jusqu’à portée de chaque coquillage et de la valise. Le cadrage du socle se recalcule quand l’avertissement de sauvegarde disparaît. Parcours du lagon validé à quatre fréquences, avec trois pannes d’écriture simulées à 60 Hz et reprise sans double son. Tests caméra et modules passés.

## 29 décembre · Écouter la coquille en la tournant

Le ressac suit la rotation du modèle sur le socle et baisse de 40 % quand on voit son dos. Le thème garde son niveau. Vérification des gains, du silence, de la priorité à la voix et des deux côtés du panoramique dans Web Audio. Neuf fichiers décodés et transitions testées dans Chromium.

## 29 décembre · Un cadeau pour Micheline

Le joueur choisit Corail, Lavande ou Soleil au bouton, par balayage ou avec L1/R1. La réplique de Berte et le modèle tendu à Micheline suivent ce choix. Le geste ne démarre qu’après validation. Reprendre restitue la bonne scène et la relecture laisse le premier choix intact.

Tests du lagon et du trajet principal jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz. Animations, commandes, interface, six modules et page Android hors ligne validés dans les tests locaux. Six cas de copie de secours couvrent la panne de stockage suivie d’une sauvegarde tronquée. DEX des commandes vérifié avec l’API 35, douze ressources embarquées, empreinte de l’APK 1.0 inchangée. Aucun essai sur appareil physique.

Contrôles complémentaires sur la même version. Les cinq duels, les renvois, le soin et la reprise de combat passent, ainsi que 15 traversées, 12 trajets et 52 départs des jumelles. Les 570 configurations tactiles et manette passent sans chevauchement. Neuf fichiers audio décodés et deux assemblages identiques de la page hors ligne.

## 29 décembre · Reprendre les visites du placard

Les cinq conversations de fin de jeu retrouvent leur réplique, y compris le répondeur de Gérard. L’aperçu de l’écusson reste distinct du motif cousu. La restauration vérifie le lieu, la hauteur, les défis en cours et le nombre de répliques débloquées. Tests de progression, des 19 répliques ordinaires et de la collecte des 24 boutons réussis. Fermeture, rechargement et annulation de l’écusson validés dans Chromium hors ligne.

## 29 décembre · Téléplacard sur petit écran

La première question ne laissait que 41 px de hauteur au plateau sur un écran de 320 × 200. La nouvelle disposition laisse les réponses côte à côte et un anneau indique qui parle. En mouvements réduits, les plans fixes du direct, du flash du matin, du téléphone et de l’étiquette du carnet ne se redessinent plus en boucle. Contrôle du réveil, des deux faces et du changement de locuteur dans le test d’animation. Quiz hors ligne validé sur cinq formats, au tactile et à la manette.

## 29 décembre · Relire les dialogues

L1/R1 et le balayage du texte permettent de revenir sur une phrase sans quitter l’entretien ou signer le tee-shirt. Le répondeur propose aussi « Réécouter ». Sur petit écran, le bouton de suite à côté du texte dégage les visages. La première réplique d’Albert ne laissait que 18 px à 320 × 200. Tests de la collecte, des conversations sur quatre formats avec le bonus du sprint, du répondeur après fermeture et de l’écusson réussis.

## 29 décembre · Le son du répondeur

Les aigus du ressac s’atténuent dans le message de Gérard et au dos des coquilles. Le filtre agit uniquement sur les vagues de la piste existante. Mesures Web Audio à 250 Hz et 8 kHz, retour à une réponse neutre, décodage des neuf fichiers et transitions réussis. Les quiz, José et le répondeur ont aussi été rejoués hors ligne après la modification des dialogues.

## 29 décembre · Cadrage des trois personnages

À 360 × 640, une tête sortait du cadre pendant la visite à Albert. La caméra mesure l’espace occupé par les trois personnages à l’ouverture du plan et recentre le groupe si nécessaire. Cinq formats vérifiés de 320 × 200 à 320 × 720 avec contrôle des visages, du retour au zoom normal et du balayage dans les deux sens. Collecte des 24 boutons, caméra et déplacements des jumelles validés.

Contrôles de cette reprise. Trajet principal jusqu’à l’étape 12 à quatre fréquences, 570 dispositions tactiles et manette, modules et commandes Android compilées en DEX API 35. Douze ressources dans la page hors ligne. APK 1.0 inchangé et aucune publication stable. Tests locaux sans téléphone physique.

Vérifications du dernier assemblage. Budgets de rendu respectés dans la maison, au lagon et en combat. Attaques des cinq gardiens, double renvoi, soin royal et reprise sans répétition validés. Deux assemblages de la page Android identiques octet par octet.

## 29 décembre · Reprendre les premiers interrogatoires

Douze points de reprise couvrent Albert, la comparaison du fil et Bernadette. La promesse à Timi et la réplique suivante sont enregistrées ensemble. Dialogues compacts en paysage. Tests de progression, commandes, caméra, fil, hublot et Timi réussis, parcours jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz.

## 29 décembre · Le caddie de Timéo

Deux plans 3D montrent comment Berte a retenu Albert par la ceinture. Le souvenir se rejoue depuis les indices. En paysage, les cinq actions de la première page tiennent sur deux rangées. Reprise des deux plans, tactile, L1/R1, poses fixes, réveil et relecture sans modifier la partie validés. Quatre formats pour le souvenir et cinq pour le carnet, dès 320 × 200. Prise de la ceinture et parcours principal vérifiés à quatre fréquences. Modules et douze ressources hors ligne contrôlés, APK 1.0 inchangé.

## 29 décembre · Alléger le magasin et protéger le sauvetage

À 640 × 360 sous Chromium, les dalles et rayons simplifiés ramènent le plan de 80 232 à 52 104 triangles pour 14 appels de rendu. Le geste repart de l’angle affiché, accompagné d’un souffle stéréo existant. Le dernier plan reste fixe jusqu’au réveil ou au recadrage. Tests réussis pour le mouvement, le rendu, les gestes courts et annulés et une panne de stockage au changement de plan. La sauvegarde précédente reste lisible puis la réplique en attente est enregistrée au réveil.

570 configurations tactiles et manette contrôlées, DEX API 35 compilé, deux assemblages hors ligne identiques. Tests locaux sans appareil physique ni publication stable.

## 29 décembre · Bruitage du geste d’Albert

Le souffle suit le mouvement à 0,36 s puis un choc assourdi marque le retour dans le panier à 1,02 s. Les deux effets existants restent silencieux en pose fixe ou en reprise. Déclenchement unique vérifié à cinq fréquences et dans la scène à quatre fréquences. Rendu stéréo isolé à 48 kHz sans saturation, neuf fichiers décodés et reprise audio validée. Tests de combat et de Tahiti réussis, y compris les deux ordres de collecte et le retour anticipé.

## 29 décembre · Feuilleter à la manette

La croix suit les rangées des indices, y compris les trois boutons au-dessus de deux en paysage. Après une relecture, la sélection revient au souvenir lancé. Tests des commandes et des douze pages hors ligne réussis en portrait et paysage, avec rotation et retour du caddie.

## 29 décembre · Fermer le jeu au dernier coup

La réplique des cinq gardiens se recharge avec la victoire et le butin. Le conseil de Bernadette reste accessible après une fermeture sur le Kraken, y compris pour une ancienne sauvegarde de l’étape 4. La validation ne saute pas le lavage. Tests de progression, combat avec rechargement des cinq victoires et parcours jusqu’à l’étape 12 à quatre fréquences réussis.

## 29 décembre · La mémoire de Bernadette en 3D

Le savon, la goutte et la spirale tournent avec le tambour. Un appui sur un symbole ou la croix et A valident le choix. La sélection est cerclée en or et chaque réussite reçoit une coche. Le rendu s’arrête quand le tambour est immobile. La sauvegarde distingue une fermeture en cours de programmation d’un retour volontaire dans la maison. Les étapes cochées restent acquises pendant les détours.

Vérifiés hors ligne sur cinq formats de 320 × 200 à 360 × 640 et 800 × 360. Reprise dès l’ouverture, panne de stockage, erreur, détour, toucher sur la goutte, manette, inspection de l’ancien hublot et entrée dans le tambour réussis. 570 dispositions, tests de rendu, parcours à quatre fréquences et quatre gardiens facultatifs avec reprise de leurs répliques validés.

## 29 décembre · Choisir son départ dans le tambour

Avant de lancer l’essorage, le joueur peut toucher une piste ou la choisir avec la croix et L1/R1. Un anneau signale la première cible. La coche et la position de départ sont enregistrées, puis la course prend le relais. Vérification des trois départs sur le parcours complet à 20, 30, 60 et 90 Hz. Fermeture et panne de stockage simulées, reprise au bon emplacement. Onze tailles vérifiées avec alerte, 570 dispositions de commandes et reprise de piste validées.

Les tests de modules et du pont Android passent. Compilation DEX API 35 réussie. Les deux assemblages hors ligne sont identiques avec douze ressources, empreinte de l’APK 1.0 inchangée. Tests sous Chromium, sans téléphone physique. Aucune version stable publiée.

## 29 décembre · Position exacte en veille

Le test de reprise comparait la position au sixième anneau à celle enregistrée 40 ms plus tard, après animation de la gerbe. Il vérifie désormais l’égalité stricte entre position avant veille, sauvegarde et reprise. Essorage à 30 et 60 Hz, victoire, échec, mode histoire, caméra et commandes validés.

## 29 décembre · Reporter le départ

Retour lançait la course. « Plus tard », Retour Android et la croix suivie de A permettent désormais de revenir dans la maison avec les trois programmes et la piste choisis. A après sélection tactile démarre sur la piste affichée. Validation des sauvegardes, pause, rechargement et retour chez Bernadette sur la page hors ligne.

## 29 décembre · Faire un détour en pleine course

Pause → Explorer la maison garde la position dans le tambour indépendamment des déplacements dans la maison. Bernadette permet de retrouver la course et le jeu demande confirmation avant de la remettre à zéro. Tests des données invalides, rechargement Android simulé, annulation du redémarrage, saut en cours et piste choisie réussis. Essorage à 30 et 60 Hz, victoire, défaite et mode histoire validés.

## 29 décembre · Les six mouches de José

« Faire la paire ? » réunit les jumelles et José sur un plateau 3D. Les costumes et le cadeau de Tahiti sont conservés. Deux répliques facultatives réunissent les six mouches en trois paires. Les sept positions de dialogue sont validées au chargement. Reprise après fermeture, navigation tactile et L1/R1, mode réduit, cadeau, ailes et absence de son répété vérifiés. Parcours à quatre fréquences, 570 dispositions et douze ressources hors ligne validés.

## 29 décembre · Se donner la main

Micheline garde sa loupe. Berte et José ont les mains libres pour la pose finale. Le rendu groupé des mouches ramène la scène de 48 à 32 appels pour 88 238 triangles. Le test contrôle le contact des mains, les douze ailes et les matrices envoyées au rendu à 20, 30, 60 et 90 Hz.

Sous Chromium, la scène hors ligne, la caméra, les transitions audio et Tahiti passent. Modules, pont Android, commandes simulées et compilation DEX API 35 validés. Deux assemblages hors ligne identiques avec douze ressources. Empreinte de l’APK 1.0 inchangée. Aucun essai sur téléphone physique.

## 29 décembre · Préserver la course suspendue

Une entrée active corrompue ne masque plus la course suspendue. La priorité reste à la course active valide. Les tests de progression couvrent cinq types de données endommagées, les seuils de passage à huit fréquences et le rechargement d’un saut.

## 29 décembre · Viser une piste en pause

Les trois pistes sont sélectionnables au toucher, à la croix et avec L1/R1 sans faire avancer le temps. L’essorage conserve ce choix après fermeture. Le sprint laisse la sauvegarde de la maison intacte. En cas de conflit, continuer sans enregistrer conserve la course et le décompte.

Tests sous Chromium sur cinq formats dès 360 × 203, stockage plein puis rétabli, ancienne sauvegarde, seconde fenêtre et reprise. Sprint à cinq fréquences, essorage à 30 et 60 Hz, commandes et caméra validés. DEX API 35 compilé, douze ressources hors ligne et deux assemblages identiques. Empreinte de l’APK 1.0 inchangée. Aucun appareil physique testé.

## 29 décembre · Une pression, une piste

Le test reproduisait un déplacement supplémentaire avec R1 maintenu pendant la validation par A. La sélection et la course partagent désormais le même état de direction. Sprint et pont Android validés, y compris L1 combiné à la croix puis reprise tactile.

## 29 décembre · Reprendre en plein saut

La pause indique la montée ou la descente, les sauts disponibles et le moment où il faut attendre le sol. Le sprint de Berte ignore les sauts de la maison. Tests du sprint et de la reprise hors ligne réussis sur la page actualisée, dont six formats de 320 × 200 à 900 × 506. Un essai sur l’ancien assemblage ne trouvait pas le nouvel indicateur.

## 29 décembre · Du dialogue au premier anneau

Le test reproduisait le décalage de caméra hérité du dialogue de Bernadette. L’entrée dans le tambour efface ce cadrage. En fenêtre étroite, le zoom conserve les pistes latérales. Vérifications de 504 positions et modes de cadrage sur quatre formats, départ hors ligne, veille, reprise, échec et victoire à 30 et 60 Hz. Captures contrôlées au premier anneau et à mi-course.

Sur cette reprise, 570 configurations d’interface, douze étapes et Tahiti à quatre fréquences, combats, neuf fichiers audio et transitions validés. Assemblages hors ligne identiques. Tests sur Chromium et commandes simulées, sans appareil physique.

## 29 décembre · Rejouer un anneau manqué

Le bilan du sprint distingue les chocs des sauts qui évitent un bloc sans marquer. La fiche montre la position de Berte et la piste à viser. Chaque essai démarre au passage précédent, à la vitesse de la course et au sol. Les exercices ne changent ni le record, ni la couronne, ni la sauvegarde de la maison.

Les douze passages ont été rejoués à 20, 60 et 90 Hz. Fiche contrôlée sur quatre formats dès 320 × 200. Un toucher juste après un balayage pouvait ne produire aucun clic. Le test de navigation vérifie le premier toucher et celui suivant le geste. Sprint, pause, commandes, essorage à 30 et 60 Hz et douze ressources hors ligne validés sous Chromium.

## 29 décembre · Les fleurs de Tahiti

Après un sprint parfait, Monsieur le Bac à linge présente la remise des fleurs. Micheline lance la couronne à Berte sur le plateau de Téléplacard. La scène est accessible depuis le bilan et le départ, y compris après rechargement. Le mode réduit passe directement à la réception. La couronne partagée reste visible au-dessus du revers.

Tests du lancer, de la réception, du record inchangé et de la relecture par A, B et R1. Quatre formats vérifiés sur la page hors ligne, captures avant et après le lancer contrôlées. Tests des médailles, de l’animation et du rendu réussis.

## 29 décembre · Commandes du sprint

Le départ explique le geste adapté au tactile, à la manette ou au clavier. Le bilan se parcourt en deux colonnes à la croix. Le retour aux défis débordait à 320 × 200. Les cinq variantes du départ ou du bilan passent sur quatre formats, boutons de 48 pixels minimum.

Sur cette reprise, 570 configurations d’interface, douze étapes et Tahiti à 20, 30, 60 et 90 Hz, modules, pont manette et DEX API 35 validés. Deux assemblages hors ligne identiques avec douze ressources. Empreinte de l’APK 1.0 inchangée. Aucun téléphone physique testé.

## 29 décembre · Geste interrompu en entraînement

La veille entre l’appui et le relâchement déclenchait « Suivant » au réveil. Le jeu annule désormais le toucher et son rappel différé en quittant la fiche ou en passant en veille. Les deux interruptions, le toucher après balayage, le sprint et le pont manette passent sous Chromium et Node.

## 29 décembre · Conserver les erreurs du meilleur sprint

Un nouveau record incomplet mémorise les passages manqués pour « Revoir mes erreurs ». Leur validation écarte les données incohérentes sans perdre le score. Un sprint moins bon conserve les exercices et un sans-faute les retire. La réplique de Bernadette à la deuxième victoire tient désormais sur un écran de 320 × 200.

Progression, 10/12 puis 9/12 et 12/12, rechargement hors ligne, navigation R1 et A, veille pendant l’essai et retour au départ validés. Aucune migration requise pour les anciens records.

## 29 décembre · Ralenti d’entraînement

Le bouton « Ralenti » réduit à 60 % le temps de simulation après le décompte, y compris dans l’image du départ. La course classée reste inchangée. Les 72 essais couvrent douze passages, deux vitesses et trois fréquences. Durées contrôlées à une image près. Veille, pause et quatre formats tactiles validés.

## 29 décembre · Le fil de l’entraînement

Un fil turquoise suit les déplacements de Berte jusqu’au seul anneau de l’exercice. Les mailles partagent une géométrie. Sur 72 essais, contrôle de l’anneau visible, de la destination du fil et de sa disparition au retour. Capture en 568 × 320 et budget de 32 appels de rendu vérifiés dans Chromium. Tests de progression, pont Android, compilation DEX des commandes et empreinte de l’APK 1.0 validés.

## 29 décembre · Conseils et anciens records

Après un choc ou un saut manqué, le bilan indique le sens de la correction, un dépassement du centre ou la possibilité de rester sur place. L’exercice à vitesse normale affiche « Normal » à la place des vies. Une égalité complète un ancien record sans historique une seule fois.

Quatorze cas de conseil, deux égalités successives, départ et retour en maison, essorage, commandes, 570 configurations d’affichage et parcours jusqu’à Tahiti à quatre fréquences validés dans Chromium.

## 29 décembre · Répéter à la manette

Le bouton « Ralenti » reste sélectionné à la manette après un essai, une sortie par la pause ou un changement de fiche. Après veille, le premier appui sélectionne « Reprendre » et le deuxième « Quitter l’essai ».

Une sauvegarde avec deux positions incompatibles pour le même passage conserve son score sans proposer d’exercice incohérent. Anomalie reproduite puis corrigée. Seuils 0,95 et 0,951 vérifiés. Tests de progression, stockage, récupération après corruption, caméra, neuf fichiers audio, combats et renvois validés. Deux assemblages hors ligne identiques avec douze ressources. Tests sous Chromium et sur le pont Android, sans téléphone physique.

Les 4 094 combinaisons de réussites et d’erreurs des records de 1 à 11 ont été relues avec deux variantes de position, soit 8 188 sauvegardes synthétiques valides.

## 29 décembre · La valise de Gérard

Retour prématuré reproduit en passant près de la valise. Berte peut désormais rester ou rentrer, avec trois répliques selon la récolte. Le bouton Retour annule et « Rester » recadre le trajet. Le troisième coquillage conserve le retour direct. Position, repère de plage et maison vérifiés à 20, 30, 60 et 90 Hz. Paquet hors ligne validé dans Chromium, dont quatre tailles d’écran, croix, veille et photo au crépuscule.

## 29 décembre · Collection sur la plage

À Tahiti, un coquillage remplace les cœurs de combat pendant la collecte. Il ouvre le carnet à vide puis la dernière trouvaille en 3D. Retour direct sur la plage, ordre des modèles, navigation L1 et position de retour vérifiés hors ligne. Les 660 configurations de 360 à 1 024 pixels passent. À 320 × 200, le test supplémentaire révèle des chevauchements du guidage et des commandes.

## 29 décembre · Commandes dès 320 × 200

Réduction du joystick à 74 pixels et repositionnement des commandes Android sous 360 pixels de large en paysage. Séparation des pistes, du guide, des invites et du carnet. Les 792 configurations passent. Course et saut à deux doigts vérifiés à 320 et 640 pixels des deux côtés dans Chromium. Les quatre trajets alternent désormais leur direction pour éviter une étagère. Tests de sensibilité, pistes, pont Android et compilation DEX validés. Empreinte de l’APK 1.0 inchangée.

## 29 décembre · Timi avant la reprise

« Conseil de Timi » est accessible avant de relancer un combat sauvegardé. La fiche affiche l’état du bouclier et les cœurs. Retour conserve la pause. Reprendre réinstalle le combat et ses bonus. Cinq gardiens sur cinq formats contrôlés, avec phase, recharge de frappe, santé, bouclier et bonus. Paquet hors ligne testé dans Chromium après veille, repli et riposte tactile sur le Kraken.

## 29 décembre · Ambiance de la démonstration

La piste de combat existante accompagne désormais le plateau de Timi même avant la restauration du gardien. Son niveau descend à 62 % de celui de la pause. La machine se tait et les réflexions diminuent. Vérification du silence en arrière-plan, des niveaux et de la continuité de la source Web Audio pour la transition pause, leçon, pause. Les neuf fichiers sont décodés. Tests des cinq combats et des 792 configurations d’affichage réussis.

## 29 décembre · Retour à la manette

Après la démonstration, B revient sur « Conseil de Timi » et A permet de la revoir. La première ouverture sélectionne toujours « Reprendre le combat ». Croix, A, B, état du combat et sauvegarde vérifiés pour les cinq gardiens sur cinq formats. Commandes, audio et 792 configurations revérifiés. Deux assemblages hors ligne identiques.

## 29 décembre · Copie de secours en concurrence

Conflit reproduit lorsque la copie seule change pendant le contrôle de la principale. Nouvelle lecture avant rotation pour préserver une copie concurrente et éviter de réécrire la même valeur. Cinq scénarios de remplacement, suppression et réparation contrôlés. Tests de progression, stockage, retour à l’accueil et récupération hors ligne après corruption validés. Le stockage Web ne garantit pas de transaction entre fenêtres.

## 29 décembre · Détour par Lavande

La commande nomme le coquillage à portée. Vingt points de couture réunis en un seul maillage le signalent au sol. « Cadrer », RT, R3 ou C oriente la caméra sans déplacer le repère. La flèche garde la direction choisie. Collecte de Lavande en route vers Soleil vérifiée hors ligne avec les deux repères conservés. Deux parcours, quatre fréquences, caméra, commandes et 792 configurations validés.

## 29 décembre · Le double saut guidé

Sur les deux piles de serviettes, « Saute ! » puis « Encore ! » suivent la hauteur et la vitesse de Micheline. Le bouton tactile change de couleur et le bandeau indique la commande manette ou clavier. Parcours jusqu’aux retrouvailles à 20, 30, 60 et 90 Hz, 20 reprises en vol, cinq gardiens et 864 configurations validés. Sur la page hors ligne dans Chromium, fermeture et rechargement entre les deux impulsions réussis dans la maison et à Tahiti.

## 29 décembre · Repère sonore du saut

Un signal discret accompagne « Encore ! » une seule fois par saut, y compris à la réouverture en vol. Les 20 cas du test d’interface contrôlent ce déclenchement. Avec 100 puis 200 ms de réaction à 60 et 90 Hz, un seul saut suffit parfois à Tahiti. Le parcours contrôle désormais la réception sur chaque pile et atteint les retrouvailles aux quatre fréquences. Neuf fichiers audio décodés, deux pages Android identiques, tests de manette Java et empreinte de la 1.0 vérifiés.

## 29 décembre · Touches personnalisées

La touche de saut choisie apparaît dans les commandes, le guidage, le tambour et le sprint. Contrôles de quatre libellés et du retour à la manette réussis. Sur deux assemblages hors ligne identiques, un exemplaire testé dans Chromium confirme le saut avec V enregistré et la reprise tactile sur chaque pile. Tests des entrées et des 864 configurations réussis. Aucun essai sur téléphone physique.

## 29 décembre · Guidage au bord des meubles

Défaut reproduit puis corrigé. Entrer dans la marge de guidage ne retire plus le meuble entier du calcul. Douze trajets de bord, trois départs contre l’étagère, caméra, parcours des jumelles et collecte à Tahiti validés. Le test de collecte dans la maison arrive chez José puis signale un geste absent, à vérifier sur le plateau du dialogue.

## 29 décembre · L’invitation de Berte

Berte tend le bras pendant « Et si on sortait tous les trois ? ». La pose reste lisible en mouvement réduit et à la reprise. Le contrôle observe désormais la jumelle du plateau de José. Les 24 boutons, les sept répliques avec les deux cadeaux, la carte, le répondeur et les commandes tactiles et manette passent les tests. Vérification de la nouvelle consigne de saut à Tahiti intégrée au test d’animation.

## 29 décembre · Fil rose en relief

Les 55 points du fil épousent maintenant la montée vers les objets en hauteur. Pas de maillage supplémentaire et la distance reste mesurée au sol. Continuité vérifiée à 3 m et au bord des piles dans les deux décors, de 20 à 120 Hz. Animations, sauts tactiles après rechargement et touche V validés hors ligne. Une vue latérale révèle du linge suspendu devant la pince.

## 29 décembre · Pince dégagée

Deux rayons supplémentaires près des piles repèrent les serviettes suspendues devant l’indice et la flèche. Le test vérifie le dégagement, la stabilité à caméra fixe et le retour du linge après rotation. Contrôle visuel à 800 × 400 sur la page hors ligne et quatre parcours jusqu’aux retrouvailles réussis.

## 29 décembre · Bonne journée ?!

Après la présentation du fil rose, « Pourquoi la mer à boire ? » donne la parole à Bernadette. Le Bac rend l’antenne et Micheline se retourne pour protester. Trois nouvelles étapes sauvegardées. Le raccourci vers le Kraken reste disponible. Parcours avec et sans le flash, reprise hors ligne sur la réplique, réécoute, passage du tactile à la manette et livraison des excuses à Timi validés. Le test à 360 × 203 contrôle les boutons et la place du plateau en mouvement réduit. Deux assemblages identiques, 864 configurations, commandes Java et empreinte de l’APK 1.0 vérifiés. Tests sur ordinateur.

## 29 décembre · Réglages modifiés dans deux fenêtres

Conflit reproduit sur le réglage des effets pendant une modification du volume musical. Une relecture et au plus une nouvelle fusion protègent les autres réglages. Une suppression concurrente ou des changements répétés suspendent cette tentative. Le stockage local reste non transactionnel. Cinq cas simulés, progression, commandes et retour à l’accueil hors ligne validés.

## 29 décembre · Lecture des manettes

Le jeu lit la manette Android directement, sans remplacer du code au moment de l’assemblage. Deux tableaux alternent pour mémoriser les boutons. Au repos sans manette, le tableau reste en place. Identité des tableaux contrôlée sur 120 et 240 lectures. Tests des entrées, adaptateurs Java et JavaScript, gardiens, sprint et essorage validés. Le gain de fréquence sur téléphone reste à mesurer.

## 29 décembre · Commandes sans contact direct

Les boutons d’action et de piste reconnaissent les clics sans contact. Le clic physique qui suit un toucher ne déclenche pas un deuxième saut. Tab, Maj + Tab et Entrée donnent accès au plan, au carnet, à la pause et au recentrage. Tests hors ligne du parcours clavier, touche V, reprise en vol, essorage et 864 configurations réussis. Aucun essai avec un lecteur d’écran physique.

## 29 décembre · Ambiance du flash

Le bruit du tambour reste continu entre l’interrogatoire et le flash. Il recule à gauche et ses aigus diminuent quand Micheline répond. Vérification Web Audio de la continuité de la source, de la position stéréo, du filtrage et des transitions sur les neuf fichiers décodés. Tests du volume de narration et de la coupure des ambiances réussis.

## 29 décembre · Le fil de la Reine des mites

Deux coutures turquoise délimitent le passage de la bobine. Les 34 points au maximum partagent un seul lot, raccourci sans réécrire les matrices. La consigne aide à reculer ou à revenir au centre. Un contact très bref au bord était manqué entre deux images. Le jeu teste désormais le mouvement relatif en tenant compte de la hauteur du saut.

Tests réussis sur 40 situations de collecte de 20 à 120 Hz, deux traversées avec et sans réception tardive, cinq gardiens, 936 configurations et quatre parcours jusqu’aux retrouvailles. Deux pages Android identiques et empreinte de la 1.0 vérifiée. Capture de combat sur ordinateur.

## 29 décembre · Virages du stick

Un glissement droite-bas dans un seul événement Android perdait la première direction. Les menus reçoivent maintenant les variations en diagonale. La marche garde la dernière position. Le pont réutilise le tableau des sticks et évite trois tableaux temporaires par mouvement courant.

Échec reproduit puis corrigé dans le flux Java vers JavaScript. Accueil, pause, dialogues, DEX, 512 changements de commandes simulés, entrées et deux montées tactiles avec veille validés.

## 29 décembre · Collection tactile

La commande de saut s’allume à proximité d’un bouton en hauteur et retrouve son libellé dès le décollage. Le compteur reste visible. Les 24 trajets depuis le placard ont réussi avec cette seule indication de saut dans Chromium tactile simulé. José et 936 configurations d’écran validés.

## 29 décembre · Reprise des sticks

Après la veille, les deux sticks restaient bloqués si le retour au centre et la nouvelle inclinaison arrivaient ensemble. Chaque stick se déverrouille désormais séparément sans rejouer les mouvements passés.

Blocage reproduit puis corrigé sur le flux Java vers JavaScript. Tests réussis pour le DEX, les entrées, la veille, la page masquée, la seconde manette, les gâchettes, les modules dont la sauvegarde, les 12 ressources embarquées, la caméra et les parcours à 20, 30, 60 et 90 Hz. Empreinte de la 1.0 inchangée. Contrôles simulés sur ordinateur.

## 29 décembre · Effacement concurrent

Une suppression pendant la dernière lecture du secours recréait une copie après l’effacement. Le jeu revérifie maintenant la partie principale juste avant d’écrire le secours. Deux simulations de suppression et de remplacement confirment zéro écriture résiduelle. Tests de stockage, progression, récupération et retour à l’accueil réussis sous Node et Chromium.

## 29 décembre · Raccourcis sur clavier externe

Maintenir Entrée ne remplace plus une commande pendant son attribution. La touche d’interaction personnalisée valide aussi les menus, sauf Tab qui garde la navigation. La sélection revient à la commande modifiée après validation, Échap ou Retour Android.

Répétition reproduite avant correction. Tests des entrées, de treize écrans de réglages, du défilement manette et de 936 configurations réussis dans Chromium.

## 29 décembre · Directions et boutons simultanés

Une commande sans fonction dans un menu absorbait la direction reçue au même instant. Les huit combinaisons testées avancent maintenant d’un seul choix, comme la diagonale. La reprise de l’essorage hors ligne et les quatre parcours à 20, 30, 60 et 90 Hz ont réussi sous Chromium.

Six suites de modules et pont Android validés. Deux pages Android identiques avec douze ressources embarquées. Empreinte de l’APK 1.0 inchangée. Aucun essai sur appareil physique.

## 29 décembre · Vue sur les boutons

Près du placard, le meuble pouvait cacher le bouton sans cacher Micheline. La caméra vérifie désormais aussi le bouton et son repère à moins de six unités sur le trajet direct. Les détours gardent leurs obstacles et les collisions restent actives. La pince conserve sa hauteur propre.

Masquage reproduit puis corrigé. Balayage autour des piles, 1 944 vues aux murs, affichage et collecte des 24 boutons validés dans Chromium.

## 29 décembre · Saut après recentrage

Après un clic sur la flèche ou le gardien, Espace recentrait encore la caméra. La commande libère maintenant la sélection après un clic physique et la garde après une activation au clavier ou assistée.

Échec reproduit puis corrigé sur la page Android hors ligne. Deux montées tactiles avec veille, saut après clic, touche V, entrées, six suites de modules et quatre parcours à 20, 30, 60 et 90 Hz jusqu’au retour de Tahiti validés. Deux pages identiques, douze ressources embarquées et empreinte de la 1.0 vérifiée. Tests sur ordinateur.

## 29 décembre · Départ depuis le mât

Un médaillon 3D à deux chevrons permet de toucher directement le départ actif. Un seul maillage suit la caméra. Le bouton de destination et la commande manette restent disponibles. Un glissement ou un contact annulé ne lance pas le trajet.

Quatre départs tactiles, 12 traversées et 52 départs décalés simulés dans Chromium. Sur la page Android hors ligne en 533 × 300, contrôle visuel, toucher du médaillon, trajet retour à la manette, veille et reprise réussis.

## 29 décembre · Gestes rapides

Un aller-retour du doigt regroupé par la WebView pouvait provoquer une frappe ou perdre un changement de piste. Le jeu lit les positions intermédiaires lorsqu’elles sont disponibles et garde une seule action par geste dans le tambour.

Échec reproduit avant correction. Tests des entrées et de l’essorage à 30 et 60 Hz réussis, y compris veille, reprise, échec et victoire.

## 29 décembre · Son des poulies

Le bruit de départ part du mât actif, la glissade suit le câble et la descente revient au centre. Les effets existants gardent leur volume et ne redémarrent pas à la reprise.

Vérifications sous Chromium à 48 kHz dans les deux sens, sans saturation des effets mesurés séparément. Neuf fichiers décodés, 12 traversées, six suites de modules, pont manette et parcours jusqu’au retour de Tahiti à 20, 30, 60 et 90 Hz réussis. Deux pages Android identiques avec douze ressources embarquées. Empreinte de la 1.0 inchangée. Écoute sur téléphone à vérifier.

## 29 décembre · Sauvegarde dès l’attache

Une fermeture juste après l’embarquement ramenait les jumelles au quai. Le premier enregistrement contient maintenant le départ et les deux positions. Seule une attache confirmée autorise une progression nulle. Au retour, aucun nouveau déclic.

Défaut reproduit puis corrigé sur les quatre départs. Tests de progression, stockage, traversées et reprise immédiate après veille à la manette réussis dans Node et Chromium sur la page Android hors ligne.

## 29 décembre · Arrivée sans déplacement involontaire

Quand les commandes tactiles disparaissent au départ, le jeu annule les appuis du joystick et de la frappe. Les contacts tardifs ne les réactivent plus pendant le trajet. Défaut reproduit avec trois doigts simulés. Tests des entrées et des traversées réussis.

## 29 décembre · Indications de combat

Les commandes tactiles affichent « Saute ! » face à la vague et « Soin +1 » quand l’élan peut rendre un cœur. Les libellés habituels reviennent dès que l’action cesse d’être possible.

Cinq gardiens, contre, soin, reprise et affichage validés. Les 1 008 configurations du test tactile et manette passent sans chevauchement dans Chromium.

## 29 décembre · Récupération des quatre départs

Test ajouté pour un quota épuisé, une nouvelle tentative réussie puis une principale tronquée à mi-parcours. La copie restitue le départ, Berte et son cadeau sur les quatre trajets.

Six suites de modules, pont manette, tyrolienne hors ligne et parcours jusqu’au retour de Tahiti à 20, 30, 60 et 90 Hz réussis sur ordinateur. Deux pages Android identiques avec douze ressources embarquées et empreinte de la 1.0 inchangée.

## 29 décembre · Le message de Timéo
Après les retrouvailles, le répondeur propose aussi un dialogue inédit inspiré du manuscrit. Le choix du message et la réplique sont mémorisés. Trois pas accompagnent Timéo à cloche-pied, sans répétition au rechargement. Le ressac reste réservé à Gérard.

Tests réussis de stockage, progression et collection (trois pas à 20, 60 et 90 Hz), puis parcours José et répondeur sur le paquet hors ligne dans Chromium, au tactile et à la manette simulés.

## 29 décembre · Relecture tactile
Les deux messages indiquent la progression sur « Suite ». Le bouton « Précédent » permet de revenir depuis les répliques 2 et 3. Vérifié par appui à 360 × 203 après rechargement des deux messages. Un test de corruption de la sauvegarde principale vérifie aussi le correspondant et la réplique récupérés depuis la copie de secours.

Les six suites MJS, le pont manette, la collection et le parcours José passent. Deux paquets HTML identiques, 12 ressources intégrées une fois chacune et empreinte de l’APK 1.0 inchangée.

## 29 décembre · Des pas vers le combiné
Les trois pas de Timéo se rapprochent de la gauche vers le centre. Leur amplitude est divisée par deux pendant la narration. Rendu Web Audio à 48 kHz vérifié sur les deux canaux réunis (énergie croissante, crêtes sous 0,18). Neuf fichiers décodés, transitions et reprise audio, collection et 12 ressources embarquées validés. Avant le réglage stéréo, parcours complet jusqu’au retour de Tahiti à 20, 30, 60 et 90 Hz dans Chromium. Écoute sur téléphone à confirmer.

## 29 décembre · Balayage du téléphone
Le répondeur accepte le balayage sur la scène 3D. En cas de quota dépassé, le nom et l’alerte partagent la même ligne. À 360 × 203, la scène passait à 47 pixels de haut. Elle conserve désormais au moins 32 % de l’écran et les boutons gardent 48 pixels.

Test Android hors ligne dans Chromium avec mouvement réduit, gestes annulés ou trop courts, limites du message, manette, stockage plein puis rétabli au réveil et rechargement de la réplique. Stockage, progression et pont manette validés.

## 29 décembre · Revoir les entretiens du placard
Chez Albert, Bernadette et Téléplacard, ajout du bouton Précédent, de la progression et du balayage sur les personnages. Terminer clôt la visite. Les 17 répliques, dont les quatre bonus de Téléplacard, passent en WebView simulée à 360 × 203 avec passage du tactile à la croix et aux gâchettes de navigation. Le test de collection vérifie le cadrage sur cinq formats. Six suites MJS réussies, paquet reproductible, 12 ressources embarquées et APK 1.0 intact.

## 29 décembre · Le micro de Timi
Le reportage de Timi reprend à la réplique interrompue, avec accès à Précédent. La reprise vérifie les retrouvailles, la rencontre avec Timi, les excuses éventuelles et la portée exacte du bouton d’interaction. Le test de cadrage clôt désormais la visite d’Albert avant de déplacer les jumelles.

Tests réussis des cinq répliques, veille puis reprise à 3/5, trajet au stick et excuses, collection, six suites MJS et pont Android. Après harmonisation de la portée en fin de saut, nouvelle vérification du micro sur le paquet final de cette reprise, reproductible avec ses 12 ressources hors ligne.

## 29 décembre · Cadrage du micro et conflits de sauvegarde
À 360 × 640, un visage du trio sortait du cadre. La caméra inclut désormais Timi à sa hauteur et le tee-shirt se tourne vers l’objectif. Test de cadrage réussi pour les cinq répliques sur cinq formats, caméra et reprise du micro validées. Le stockage refuse aussi la réplique périmée d’une autre fenêtre après une panne de quota et conserve la copie de secours.

Contrôles de cette reprise réussis en simulation, dont les entrées, les 16 boutons Android et la compilation DEX de test. Parcours jusqu’au retour de Tahiti à 20, 30, 60 et 90 Hz avant le réglage du cadrage. Six suites MJS, paquet hors ligne reproductible et empreinte de la 1.0 vérifiés après le réglage.

## 29 décembre · Conseils adaptés à la prochaine salve
Timi montre le pas de côté entre trois mites ou le recul entre quatre selon le combat et sa sauvegarde. Les peluches du Mouton suivent leurs petites ou grandes boucles réelles. La revanche repart de la première salve.

Tests de stockage et progression, trajectoires à 60 Hz, relecture sur cinq formats, interruption et retour au Kraken sous Chromium réussis. Les 12 ressources sont embarquées hors ligne.

## 29 décembre · L’élan du Seigneur des orphelines
La démonstration reproduit les deux orientations des huit rayons. Micheline traverse le rayon pendant ses 210 ms de poussée. En duel ou à pleine vie, Timi annonce une esquive sans promettre de soin. Les tests à 60 Hz vérifient le croisement dans les deux phases.

Le test de duel envoyait encore un score seul au bilan du sprint. Il fournit désormais le score et les trois anneaux manqués et vérifie leur conservation avant le conflit de sauvegarde. Suites leçons, combat et duel réussies.

## 29 décembre · Arrêt sur le geste de défense
Une touche sur le plateau ou Y à la manette fige la démonstration sur le geste indiqué par le repère jaune. Le glissement et L1/R1 restent disponibles. En mouvement réduit, la leçon s’ouvre directement sur le repère.

Leçons et test Android hors ligne réussis, y compris retour au repère avec les deux commandes, veille et redimensionnement sans écriture dans la partie.

## 29 décembre · Signal et mixage de l’esquive
La première lecture de la démonstration joue un signal au repère. Les boucles suivantes et la recherche manuelle restent silencieuses. En combat, le mixage laisse de la place au signal de soin tant que la trajectoire de l’élan est favorable.

Tests leçons, combat et Web Audio réussis. Neuf fichiers décodés, baisse puis retour des niveaux sans redémarrer la piste.

## 29 décembre · Conseils sur petits écrans
Texte du Mouton raccourci, marges et boutons ajustés en portrait. Le conseil débordait de 11 pixels à 320 × 200 et de 40 pixels à 320 × 480. Les deux formats tiennent maintenant sans défilement. Vérifié sur cinq formats avec les polices du paquet Android, des boutons d’au moins 48 pixels et le retour sans écriture au combat sauvegardé. Leçons et ressources embarquées validées.

## 29 décembre · Écarter un combat périmé dès la lecture
La sauvegarde, la reprise et la simulation partagent la portée de 5,8 mètres. Un gardien éloigné ne masque plus l’appel de Gérard, la visite à Tahiti ou une victoire. Tests des cinq gardiens à 5,79 et 5,81 mètres et récupération depuis la copie de secours.

Six suites MJS, combat, leçon, repli avec panne de quota et appel hors ligne avec quatre reprises validés. Parcours complet à 20, 30, 60 et 90 Hz dans Chromium. Pont Android, compilation DEX de test, 12 ressources, paquet reproductible et empreinte de la 1.0 vérifiés.

## 29 décembre · Le mot de Berte
Depuis le carnet ou José, retourner la carte dévoile un mot inédit pour Micheline, un cœur en fil et un timbre sur papier quadrillé. La valise se retire au verso pour laisser l’adresse visible. Le cadeau et la progression restent inchangés.

Sauvegarde, progression, collection, cadeaux et José validés dans les tests locaux. Contrôle visuel à 533 × 300, balayage et annulation simulés à 360 × 203, manette simulée et mouvements réduits. Ressources hors ligne vérifiées.

## 29 décembre · Comparer les souvenirs
Un balayage ou L1/R1 fait essayer l’autre cadeau sans confirmer le départ. L’accueil nomme le choix provisoire et une copie de secours restaurée reste à Tahiti. Sur très petit écran, priorité au geste ou à l’alerte de sauvegarde.

Tests des cadeaux à 360 × 203 et 533 × 300, quota, relance, annulation, comparaison et confirmation. Six suites MJS, parcours simulé de 20 à 90 Hz, collection complète, pont et DEX des commandes Android validés. Empreinte de la 1.0 intacte.

## 29 décembre · Le ressac derrière la lettre
Au verso, le niveau des vagues passe à 62 % du recto et les aigus baissent de 6 dB. Le thème de Tahiti conserve son niveau. Les tests du mixage et de Web Audio dans Chromium vérifient le filtre, son retour au recto et la continuité des deux sources. Neuf fichiers décodés, sans écoute sur téléphone.

## 29 décembre · Toucher le cadeau dans le décor
Les deux objets 3D au-dessus de la valise répondent au toucher. Le centre projeté le plus proche départage les zones qui se recouvrent, y compris entre les verres. Les gestes annulés, déplacés ou interrompus par un changement de format ne doivent rien sélectionner. Le rendu réutilise la liste des modèles et le cache commun en mouvements réduits.

Tests tactiles Chromium à 533 × 300 et 360 × 203, annulation, glissement aller-retour, toucher hors cadeau, choix et correction réussis. Paires et récupération Android après corruption également validées.

## 29 décembre · La voix de Berte
La narration locale conserve le registre de Berte sur les deux faces de la carte, même avec un titre différent du prénom. Le geste de comparaison est affiché séparément du dialogue pour ne pas être lu à voix haute.

Synthèse française simulée dans Chromium, texte et hauteur vérifiés. Tests de choix, de lecture, de reprise du pyjama de Nounours et de correction réussis. Les 12 ressources sont embarquées et les deux paquets WebView sont identiques.

## 29 décembre · Dernier choix après une panne
Tests supplémentaires sur les deux cadeaux après quatre changements sous quota, avec ou sans partie concurrente. Le dernier choix reste provisoire jusqu’à la confirmation et les boutons collectés sont préservés. Une écriture concurrente bloque la reprise sans modifier les données. Procédure de contrôle sur téléphone ajoutée au README de développement.

## 29 décembre · Timéo au répondeur
Timéo dispose d’un registre vocal distinct de celui de Timi. Test de synthèse locale simulée avant et après relance sous quota, puis passage à Micheline et Berte. Les douze profils sont distincts. L’interprétation réelle dépend de la voix française installée.

Six suites MJS, répondeur, parcours complet à 20, 30, 60 et 90 Hz, pont manette, DEX des commandes et 12 ressources validés. Deux paquets WebView identiques. Empreinte APK 1.0 inchangée. Aucun APK intermédiaire.

## 29 décembre · Relais WebView et manette Android
Un refus de lecture des manettes Web laisse le tactile et le pont natif disponibles. Nouvelle tentative au plus une fois par seconde pendant le refus. Les erreurs de vibration ne coupent plus la boucle du jeu. Après débranchement Android, les boutons déjà maintenus sur une manette Web attendent leur relâchement.

Appui fantôme sur A reproduit avant correction. Tests de A, B, croix, reprise après refus, quatre comportements de vibration, pont natif simulé et menus sur treize formats validés. Sauvegarde et progression réussies.

## 29 décembre · Faire de la place à Micheline
Un recul impossible contre le mur laissait les jumelles superposées. Berte cherche maintenant un passage latéral libre et garde ce côté jusqu’au dégagement. Cas reproduit à 20 Hz puis corrigé. Tests de bords, d’angles, de meubles et de départ au même point à 20, 30, 60 et 90 Hz, sans traversée de coin ni dépassement de vitesse. Caméra, 15 contournements, 12 trajets en tyrolienne et 52 placements près des témoins validés.

## 29 décembre · Garder sa place pendant un combat
Après un demi-tour de caméra, Berte changeait de côté à la reprise. Seul le côté relatif au gardien est conservé et le placement vérifie toujours les obstacles et les témoins. Les anciennes parties gardent le placement automatique.

Reproduction avant correction puis validation sur les quatre gardiens après les retrouvailles et huit angles chacun. Sauvegarde principale endommagée et secours des deux côtés testés. Combat, Kraken, repli et riposte tactile simulés avec succès.

## 29 décembre · Timi avant et après le lavage
Dans le flash de 6 h 30, « Et Timi ? » montre le tee-shirt qui rétrécit devant une toise. Le bouton, le balayage et L1/R1 comparent les tailles sans relire la réplique ni changer la progression. Les animations réduites affichent directement la pose. Le flash et le portrait signalent désormais un enregistrement manqué.

Contrôle visuel à 360 × 203 et 800 × 420. La règle a été déplacée pour dégager la manche. Après redimensionnement le test attend le rendu avant de toucher le bouton. Animation et inversion à 20, 30, 60 et 90 Hz, reprise du dialogue, relecture et sept pannes de stockage simulées validées. Test de conflit sur les six étapes du flash. Le scénario de panne rejoint la suite standard.

### Contrôles de la reprise de 14 h 30 UTC
Parcours simulé jusqu’à l’étape 12 à 20, 30, 60 et 90 Hz. Flash, motifs, animation, entrées et six suites MJS réussis. Pont et DEX de test des commandes Android vérifiés. Le paquet WebView reconstruit contient 12 ressources et correspond octet pour octet au paquet testé. Captures du souvenir de Timi contrôlées sur 360 × 203 et 800 × 420. Empreinte de la 1.0 intacte. Aucune installation sur téléphone ni signature de version.

## 29 décembre · Parcourir l’appel de Gérard
Balayage et L1/R1 parcourent les cinq répliques dans les deux sens sans lancer le départ. L’appel indique les échecs de sauvegarde et recadre la scène au rétablissement. Contrôles hors ligne dans Chromium à 360 × 203, six pannes, annulation du geste, limites de navigation, quatre relances, passage à Tahiti et relecture sans écriture validés.

## 29 décembre · Du combiné au lagon
Le ressac filtré suit le téléphone à gauche puis s’ouvre au centre sur le plan de Gérard. Le retour à Micheline conserve la boucle puis Albert ramène le calme. Le carnet retrouve ce mixage même depuis Tahiti. Tests du mixage, des changements de plan et du filtre Web Audio réussis. Neuf fichiers décodés et continuité de la source vérifiée dans Chromium.

## 29 décembre · Les preuves de Téléplacard
Le joueur peut toucher le brin de lavande ou le chaton brodé en 3D. Un cercle suit la sélection à la manette sur les deux plateaux. Les motifs restent au repos entre deux choix. Tests Chromium du portrait et du direct, gestes annulés, croix, panne puis rétablissement de la sauvegarde, alternance des plateaux et relecture sans écriture réussis. Six suites de logique, pont Android, contrôles Java et DEX validés. Paquet hors ligne reproductible, APK 1.0 intact.

## 29 décembre · Repères de reprise
Le menu indique la réplique de Gérard sur cinq et distingue la question, le nouvel essai, le chaton et la valise sur Téléplacard. Les huit reprises des deux scènes passent dans Chromium. Migration et réécriture d’une partie issue de la page de l’APK 1.0, pause, tactile et manette simulés validés. Le parcours automatisé a atteint l’étape 12 à 20, 30, 60 et 90 Hz simulés avec les nouvelles broderies.

## 29 décembre · La dispute et le fil rose
Balayage ou L1/R1 permettent de revoir les quatre premières répliques de Jean-Patrique-Michel, Micheline et Albert. Le joueur choisit ensuite s’il veut examiner le fil. En cas de panne, un avertissement laisse les boutons accessibles. Huit rechargements, relecture du carnet, huit étapes sous quota à 360 × 203, restauration de l’écriture et ouverture dans une nouvelle page Chromium validés. Paquet reconstruit identique, six suites de logique réussies. Aucun essai sur téléphone physique.

## 29 décembre · Retourner la valise sans quitter l’indice
Droite sélectionne directement le verso après une commande tactile. A conserve cette sélection, le balayage fonctionne aussi sur le décor et le carnet arrête de redessiner la carte immobile. Le jeu signale les échecs d’écriture. Tests du fil et de la valise réussis dans Chromium sur quatre formats, dont une panne à 360 × 203, un geste annulé et la reprise du dessin. Rotation et arrêt du rendu validés à 20, 60 et 120 Hz.

## 29 décembre · Retrouvailles à deux voix
Balayage et L1/R1 alternent les deux répliques sans recommencer le saut ni terminer l’enquête. Alerte en cas de panne et récupération vérifiées à 360 × 203. Tests Chromium des deux reprises, du cadeau de Tahiti, de la fin puis du carnet réussis. Continuité de l’animation contrôlée à 20, 30, 60 et 120 Hz.

## 29 décembre · Contrôler la compatibilité de signature
Le mode de mise à jour exige la clé existante et protège les fichiers déjà présents. Le mode local utilise des noms séparés. Le certificat disponible correspond à celui de la 1.0 signée, dont l’empreinte reste intacte. Syntaxe Bash et contrôles de refus testés (clé absente, certificat différent, identifiant ou version incorrects). Aucun nouvel APK construit ou signé à ce stade. La validation du binaire reste à faire lors de la dernière reprise.

## 29 décembre · Trois vues du vol de retour
Balayage et L1/R1 déplacent la caméra autour de l’hydravion. L’ombre suit les flotteurs et disparaît en altitude. Une fleur rappelle les chaussettes sur la dérive. Cadrage contrôlé à 20, 60 et 90 Hz et sur cinq tailles dans Chromium, reprise après quota, vol et carnet validés. Rendu du lagon dans le budget du test (44 appels, 139 466 triangles). Les captures de l’étiquette attendent désormais la fin de la rotation.

## 29 décembre · Sillage et parcours complet
Le sillage se centre en vue de face et perd ses aigus avec l’altitude. Tests Web Audio dans Chromium et du mixage réussis, neuf fichiers décodés, musique et ressac continus. Le parcours à 30 Hz a révélé un blocage de la manette sur l’étiquette. B replace désormais la sélection sur « Au téléphone ! », tandis que A retourne toujours le dessin. Test étendu et parcours jusqu’à l’étape 12 réussis à 20, 30, 60 et 90 Hz simulés. Contrôles caméra, entrées, pont, Java et DEX réussis.

## 29 décembre · Préparation du contrôle final
Le script vérifie le contenu de l’archive, l’absence de permission Internet et la présence unique de la page, du DEX, du manifeste et des ressources. Contrôle réussi sur la 1.0, tests de refus sur listes incomplètes et inattendues. Compilation isolée des ressources, de GameActivity et du DEX de production réussie sans APK. Deux pages Android identiques octet pour octet, 12 ressources, 1 008 configurations, pause et reprise, migration et réparation depuis la page 1.0 validées dans Chromium. Aucun test physique ni publication. À la dernière reprise, vérifier le manifeste puis utiliser le mode `--update` après validation.

Dernier contrôle avant la reprise finale · Combats, double renvoi, soin royal et reprise sans doublon de tirs ni d’élan validés. Empreinte de l’APK 1.0 inchangée.

## 29 décembre · Validation finale Android 1.1
79 étapes réussies sur 79, contrôles Java et DEX réussis. APK 1.1 (code 2) signé et vérifié avec le certificat de la 1.0, restée intacte. Page extraite identique à celle de la suite, migration depuis la 1.0 et réparation revérifiées dans Chromium. Aucun essai sur appareil physique. [Résultats et limites](VALIDATION-1.1.md). Version à tester sur android-v1.1 uniquement.
