♟️ Anarchy Chess — Édition Chaos Équilibrée (HTTPS + Mode Stream)

Jeu d'échecs multijoueur léger hébergeable sur votre PC en HTTPS, jouable à 2 à distance sans aucune redirection de port sur votre box Internet, et doté d'un écran Stream en direct pour les spectateurs.

📁 1. Structure des fichiers du projet

anarchy_chess/
├── asset/                  # Dossier contenant vos 12 images PNG
│   ├── bb.png, bk.png, bn.png, bp.png, bq.png, br.png
│   └── wb.png, wk.png, wn.png, wp.png, wq.png, wr.png
├── certs/                  # Certificat SSL HTTPS généré automatiquement au 1er lancement
├── setup/                  # Dossier contenant Node.js portable (optionnel)
├── package.json            # Dépendances (express, selfsigned, socket.io)
├── server.js               # Serveur HTTPS + Interface complète du jeu
└── README.md               # Ce guide


💻 2. Installation isolée dans VS Code & Activation HTTPS

Ouvrez votre dossier anarchy_chess dans VS Code et ouvrez le terminal (Ctrl + ù).

Si vous utilisez Node.js portable, activez-le pour le terminal :

$env:PATH = "$PWD\setup\node-v26.14.0-win-x64\node-v26.14.0-win-x64;" + $env:PATH


Installez les dépendances (incluant selfsigned pour le certificat HTTPS) :

npm.cmd install


Démarrez le serveur :

node server.js


Ouvrez https://localhost:3000 dans votre navigateur.

Note sur le certificat local : Comme le certificat HTTPS est généré localement sur votre PC, votre navigateur affichera une page "Votre connexion n'est pas privée" la première fois. Cliquez simplement sur "Paramètres avancés" → "Continuer vers le site localhost (dangereux)". La connexion sera ensuite chiffrée en HTTPS.

🌐 3. Multijoueur, Écran Stream & Accord de Réinitialisation

Joueur 1 (Blancs) : Cliquez sur "➕ Créer une partie en ligne (Blancs)" et partagez le code généré.

Joueur 2 (Noirs) : Entre le code et prend automatiquement contrôle des Noirs.

📺 Écran Stream (Spectateurs) : Dès que les 2 joueurs sont connectés, toute personne supplémentaire qui utilise le même code bascule automatiquement sur l'Écran Stream en direct : elle voit le plateau, les coups et les alertes en temps réel sans pouvoir déplacer de pièces.

🤝 Réinitialisation par accord mutuel : En partie en ligne, cliquer sur Réinitialiser envoie une demande de confirmation à l'adversaire (qui doit cliquer sur Accepter ou Refuser).

📜 4. Règles complètes d'Anarchy Chess

Objectif — Échec et Mat Anarchique : Il est interdit de capturer le Roi. Vous gagnez en le mettant Échec et Mat.

Interdit de créer des pièces : Aucune promotion de pion sur la dernière rangée.

Interdit de jouer un coup légal : Tout mouvement valide aux échecs classiques est bloqué (sauf exception En Passant).

Déplacement du Roi : Le Roi bouge uniquement de 2 cases (ligne droite ou diagonale) et peut sauter par-dessus les pièces.

🛡️ Protection Royale : Le Roi est immunisé avant le tour 5 (ou tant qu'il n'a pas fait son 1er saut).

🚧 Zone de téléportation limitée : Interdit d'atterrir à côté du Roi adverse depuis sa propre moitié de terrain.

🔒 Pas deux fois la même pièce : Interdit de rejouer la même pièce deux tours de suite.

🥐 En Passant Obligatoire : Ignorer un En Passant détruit une de vos pièces (hors Roi) au hasard.

🐴 Cavalier Inverse : Se déplace uniquement comme une Dame.

🔄 Échange de place (Trahison) : Cliquer sur une pièce alliée échange leurs places.