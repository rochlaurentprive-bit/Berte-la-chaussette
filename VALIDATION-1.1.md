# L’Affaire Berte la chaussette · Android 1.1

**Version à tester du 29 décembre 2026** · [APK](downloads/Berte-1.1.apk) · [Empreinte SHA-256](downloads/Berte-1.1.apk.sha256) · [Guide de jeu](LISEZ-MOI.md)

Le fichier de 10 900 008 octets porte le code de version 2 et l’identifiant `fr.plouflesbains.berte`. Il requiert Android 8 ou plus récent, OpenGL ES 3 et une WebView compatible WebGL 2. La manette est facultative.

## Installer en conservant la partie

Sur le téléphone où la version 1.0 officielle est installée, ouvrir l’APK 1.1 et choisir **Mettre à jour**. Ne pas désinstaller le jeu ni effacer ses données. En cas de refus d’Android, conserver la 1.0 et relever le message d’erreur.

## Résultats

- Les 79 étapes de `verify.cjs` ont réussi, y compris la construction et l’intégration des ressources. Le parcours simulé atteint l’étape 12 à 20, 30, 60 et 90 Hz. Les contrôles couvrent les combats, les dialogues, l’épilogue à Tahiti et les retrouvailles.
- Les tests d’interface ont vérifié 1 008 configurations sans chevauchement. Les tests de commandes utilisent des entrées simulées. Le code Java et les commandes Android ont aussi été compilés et testés séparément.
- Les neuf fichiers audio ont été décodés. Le test Web Audio a vérifié les transitions, la reprise et la continuité des pistes lors des changements de caméra.
- L’APK 1.1 est signé en v2 et v3 avec le même certificat que la 1.0. L’alignement et l’intégrité de l’archive sont vérifiés. L’application ne demande aucune permission Internet. Les 12 ressources hors ligne sont présentes une seule fois.
- La page extraite du fichier signé est identique octet pour octet à la page testée. Chromium a repris et réenregistré la partie créée par la page de l’APK 1.0, puis vérifié la réparation depuis la copie de secours.

## Limites

Aucune installation sur téléphone ni sur émulateur Android. Il reste à vérifier sur appareil la mise à jour en place, les performances de la WebView, la manette physique et le rendu sonore au casque et sur haut-parleurs.

## Reproduire les vérifications

Après installation des prérequis du [README](README.md), utiliser `npm test`, puis `bash android/tests/check-pad.sh` et `bash android/tests/check-apk.sh downloads/Berte-1.1.apk`. Le dernier contrôle utilise la 1.0 du dépôt comme référence et ne nécessite aucune clé privée.
