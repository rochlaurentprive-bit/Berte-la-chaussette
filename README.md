# L’Affaire Berte la chaussette

[**Télécharger la version Android 1.1 à tester (APK, 10,9 Mo)**](downloads/Berte-1.1.apk) · [Contrôles effectués](VALIDATION-1.1.md)

[Version stable 1.0 (APK, 14 Mo)](https://raw.githubusercontent.com/rochlaurentprive-bit/Berte-la-chaussette/v1.0/downloads/Berte-1.0.apk)

![Micheline mène l’enquête](assets/menu.png)

Jeu d’enquête et de plateforme 3D en français. L’application Android affiche la version Three.js embarquée via Android System WebView. Le jeu et les pistes audio sont inclus dans le paquet. Aucune permission Internet n’est demandée.

## Installation Android

Pour mettre à jour la version 1.0 officielle, ouvre `Berte-1.1.apk` sur le même téléphone et choisis **Mettre à jour**. Conserve la 1.0 installée jusqu’à cette opération. Si Android refuse la mise à jour, ne désinstalle pas le jeu et n’efface pas ses données. La 1.1 utilise le même certificat et le code de version 2. La migration a été testée dans Chromium et reste à confirmer sur téléphone.

Ouvrir le fichier APK sur un appareil Android 8 ou plus récent avec prise en charge WebGL 2, OpenGL ES 3 et Android System WebView à jour. Le jeu utilise le mode paysage et les commandes tactiles. Les boutons d’une manette USB ou Bluetooth sont traduits en commandes du jeu. Les sauvegardes sont stockées dans l’application et disparaissent à sa désinstallation.

## Compilation

Prérequis : Node.js 22+, npm, JDK 17 ou 21, Android SDK Platform 35, Build Tools 35.0.0, Bash, zip et OpenSSL. Définir ANDROID_HOME sur le répertoire du SDK.

    npm ci
    bash android/build.sh

Cette commande produit `Berte-local.apk` avec une clé de développement distincte. Utiliser un appareil de test séparé pour éviter de désinstaller la version 1.0 et de perdre sa sauvegarde. Le script s’arrête si la destination existe.

### Contrôler une mise à jour Android 1.1

Sur Linux, définir `BERTE_SIGNING_DIR` vers le dossier protégé contenant la clé et son fichier de mot de passe d’origine. Les conserver hors du dépôt. Avec le SDK configuré, `bash android/tests/check-update.sh` vérifie en lecture seule le certificat de la 1.0 et les refus de signatures ou versions incompatibles.

Une fois les tests terminés et le manifeste passé à 1.1 avec un `versionCode` supérieur à 1, lancer `bash android/build.sh --update`. Ce mode exige la clé d’origine, vérifie la signature, l’alignement et le contenu embarqué puis dépose `Berte-1.1.apk` à la racine. Pour répéter le contrôle de compatibilité, exécuter `bash android/update-check.sh Berte-1.1.apk`. Ces commandes ne publient aucune version.

Pour contrôler le fichier signé du dépôt sans clé privée, exécuter `bash android/tests/check-apk.sh downloads/Berte-1.1.apk` avec les outils Android, Chromium et les dépendances installées. Le test vérifie le certificat, la version, les ressources et la migration en ouvrant la page extraite de l’APK.

## Tests de la branche de développement

Après installation des dépendances avec `npm ci`, exécuter `npm test` à la racine du dépôt sur Linux avec Chromium disponible dans `/usr/bin/chromium` et la commande `unzip`. Cette commande prépare les pages web et Android, puis vérifie les sauvegardes, les trajets, le mixage, les commandes, la caméra, les animations, le combat et le rendu. Le scénario complet utilise une manette simulée. Le contrôle de migration extrait en lecture seule la page de `downloads/Berte-1.0.apk`, y crée une partie et la reprend dans la nouvelle page Android avec la même origine locale. Les tests se terminent au premier échec.

La commande fonctionne sans serveur local, sans SDK Android et sans clé de signature. Le contrôle final ouvre la page HTML destinée à WebView dans Chromium. L’installation, le rendu et les performances sur un téléphone réel restent à vérifier séparément.

### Vérifier la carte de Tahiti sur la branche android-v1.1

1. À Tahiti, toucher la chemise ou les lunettes au-dessus de la valise. Les boutons permettent aussi de choisir avec la manette.
2. Balayer la scène ou appuyer sur L1 ou R1. Le souvenir change sans valider le départ. Fermer le jeu puis le rouvrir. Le sous-titre de « Continuer » doit nommer le dernier choix.
3. Valider avec « Glisser la carte dans la valise ». Dans le carnet, ouvrir « Mes indices » puis « Relire la carte ». Le recto doit montrer le cadeau retenu.
4. Retourner la carte au doigt ou à la manette. Vérifier que le mot de Berte et l’adresse restent lisibles, que le ressac s’atténue et que la musique continue. Au recto, le cadeau doit réapparaître.
5. Refaire la lecture depuis la conversation avec José en mode avion, avec les animations réduites. Si une voix française locale est disponible et activée, vérifier que Berte ne lit pas les consignes de commande.

## Contrôle d’un APK compilé

Le script node android/test.cjs extrait le jeu de l’APK et lance Chromium avec une fenêtre tactile en paysage. Il vérifie le démarrage, le saut, les événements de la manette simulée, la pause et la sauvegarde. Il nécessite Chromium dans /usr/bin/chromium et unzip. Il ne teste pas l’installation sur un appareil Android.

Voir aussi [le guide du jeu](LISEZ-MOI.md) et [les crédits](credits.txt).
