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
