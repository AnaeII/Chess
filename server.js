const express = require('express');
const https = require('https');
const http = require('http');
const os = require('os');
const path = require('path');
const fs = require('fs');

const app = express();

// Sert le dossier "asset" contenant vos images PNG (bp.png, wk.png, etc.)
app.use('/asset', express.static(path.join(__dirname, 'asset')));

// Interface Web complète servie directement par Node.js (P2P + Stream Spectateur + Accord Reset)
const htmlPage = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Anarchy Chess - Édition Chaos Équilibrée</title>
  <!-- Logo du pion blanc dans l'onglet du navigateur -->
  <link rel="icon" type="image/png" href="/asset/wp.png">
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- PeerJS pour la connexion directe entre navigateurs sans redirection de port -->
  <script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Inter', sans-serif;
      background-color: #302e2b;
    }
    .chess-grid {
      display: grid;
      grid-template-columns: repeat(8, minmax(0, 1fr));
      grid-template-rows: repeat(8, minmax(0, 1fr));
    }
    .square {
      width: 100%;
      height: 100%;
      aspect-ratio: 1 / 1;
      overflow: hidden;
    }
    .piece-img {
      user-select: none;
      -webkit-user-drag: none;
      transition: transform 0.12s cubic-bezier(0.4, 0, 0.2, 1);
      width: 85%;
      height: 85%;
      object-fit: contain;
      pointer-events: none;
    }
    .square:hover .piece-img {
      transform: scale(1.08);
    }
  </style>
</head>
<body class="text-[#f3f3f2] min-h-screen flex flex-col items-center justify-center p-4">

  <!-- En-tête principal avec le logo du pion blanc -->
  <header class="max-w-6xl w-full text-center mb-5">
    <h1 class="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-1 flex items-center justify-center gap-3">
      <img src="/asset/wp.png" alt="Logo Pion Blanc" class="w-9 h-9 sm:w-12 sm:h-12 object-contain drop-shadow-md">
      ANARCHY CHESS
      <img src="/asset/wp.png" alt="Logo Pion Blanc" class="w-9 h-9 sm:w-12 sm:h-12 object-contain drop-shadow-md">
    </h1>
    <p class="text-[#b0aea9] text-xs sm:text-base">
      Édition Chaos Équilibrée • Mode Stream Spectateur • HTTPS & Sans Box
    </p>
  </header>

  <!-- Écran d'accueil / Choix du mode -->
  <div id="lobby" class="bg-[#262421] p-6 sm:p-8 rounded-xl shadow-2xl border border-[#3d3b37] max-w-xl w-full space-y-6">
    <div class="text-center">
      <h2 class="text-xl font-bold text-white mb-1">Démarrer ou regarder une partie</h2>
      <p class="text-xs text-[#b0aea9]">Si 2 joueurs sont déjà connectés, le code ouvre automatiquement l'écran Stream</p>
    </div>

    <!-- Option 1 : Multijoueur en ligne (P2P direct) -->
    <div class="bg-[#302e2b] p-4 rounded-lg border border-[#3d3b37] space-y-4">
      <div class="flex items-center justify-between">
        <span class="font-bold text-[#81b64c] text-sm uppercase tracking-wider">🌐 En ligne (Jouer ou Stream)</span>
      </div>

      <div>
        <button id="btnHostP2P"
          class="w-full py-2.5 px-4 bg-[#81b64c] hover:bg-[#95bb4a] text-white font-bold rounded-lg shadow-lg transition transform active:scale-95 text-sm">
          ➕ Créer une partie en ligne (Blancs)
        </button>
      </div>

      <div class="relative flex py-1 items-center">
        <div class="flex-grow border-t border-[#45433e]"></div>
        <span class="flex-shrink mx-3 text-xs text-[#b0aea9]">OU REJOINDRE / REGARDER LE STREAM</span>
        <div class="flex-grow border-t border-[#45433e]"></div>
      </div>

      <div class="flex flex-col sm:flex-row gap-2">
        <input type="text" id="joinCodeInput" placeholder="Collez le code de la partie ici..."
          class="flex-1 px-4 py-2.5 rounded-lg bg-[#21201d] border border-[#45433e] focus:border-[#81b64c] focus:outline-none text-white text-sm">
        <button id="btnJoinP2P"
          class="px-5 py-2.5 bg-[#4a7c59] hover:bg-[#5a946b] text-white font-bold rounded-lg shadow-lg transition transform active:scale-95 text-sm whitespace-nowrap">
          Rejoindre
        </button>
      </div>
      <p id="lobbyStatus" class="text-xs text-[#f5c26b] text-center hidden"></p>
    </div>

    <!-- Option 2 : Local (Même écran) -->
    <div class="bg-[#302e2b]/70 p-4 rounded-lg border border-[#3d3b37] flex items-center justify-between gap-4">
      <div>
        <h3 class="font-bold text-white text-sm">🖥️ Mode Local (1 seul écran)</h3>
        <p class="text-xs text-[#b0aea9]">Pour jouer à deux sur le même PC.</p>
      </div>
      <button id="btnLocal"
        class="px-4 py-2.5 bg-[#3d3b37] hover:bg-[#4d4b46] text-white font-semibold rounded-lg transition text-sm whitespace-nowrap">
        Jouer en local
      </button>
    </div>

    <!-- Résumé des règles -->
    <div class="pt-4 border-t border-[#3d3b37] text-xs text-[#d6d5d2] space-y-2 max-h-48 overflow-y-auto pr-1">
      <p class="font-bold text-[#e05a47] uppercase tracking-wider">⚠️ Règles d'Anarchy Chess :</p>
      <ul class="space-y-1 text-[#b0aea9]">
        <li>• <strong class="text-white">Objectif :</strong> Échec et Mat anarchique (le Roi ne peut jamais être capturé).</li>
        <li>• <strong class="text-white">Coups illégaux :</strong> Tout coup légal classique est interdit (sauf En Passant).</li>
        <li>• <strong class="text-white">Roi :</strong> Bouge de <strong>2 cases</strong> exactement et saute par-dessus les pièces.</li>
        <li>• <strong class="text-white">Bouclier Royal :</strong> Pas d'échec/attaque sur le Roi avant le <strong>tour 5</strong> (ou son 1er saut).</li>
        <li>• <strong class="text-white">Téléportation limitée :</strong> Interdit d'atterrir à côté du Roi depuis sa propre moitié.</li>
        <li>• <strong class="text-white">Cavalier Inverse :</strong> Se déplace uniquement comme une <strong>Dame</strong>.</li>
        <li>• <strong class="text-white">Trahison :</strong> Cliquer sur une pièce alliée échange leurs places.</li>
        <li>• <strong class="text-white">Rotation :</strong> Interdit de jouer la même pièce deux tours de suite.</li>
        <li>• <strong class="text-white">En Passant obligatoire :</strong> Ignorer un En Passant détruit une pièce alliée au hasard !</li>
      </ul>
    </div>
  </div>

  <!-- Interface de jeu principale -->
  <div id="gameArea" class="hidden max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    
    <!-- Panneau de contrôle (Gauche) -->
    <div class="lg:col-span-4 bg-[#262421] p-5 rounded-xl border border-[#3d3b37] shadow-xl space-y-3.5">
      
      <!-- Bandeau ÉCRAN STREAM (Visible uniquement pour les spectateurs) -->
      <div id="streamBanner" class="hidden bg-gradient-to-r from-[#581c1c] to-[#7f1d1d] p-3.5 rounded-lg border border-[#ef4444] space-y-1.5 shadow-lg">
        <div class="flex items-center justify-between">
          <span class="flex items-center gap-2 font-extrabold text-white text-xs uppercase tracking-wider">
            <span class="w-2.5 h-2.5 rounded-full bg-red-400 animate-ping"></span>
            ÉCRAN STREAM EN DIRECT
          </span>
          <span id="spectatorCountBadge" class="text-[11px] bg-black/40 px-2 py-0.5 rounded text-red-200 font-semibold">
            👁️ Live
          </span>
        </div>
        <p class="text-[11px] text-red-100 leading-snug">
          Les deux joueurs sont déjà connectés. Vous regardez la partie en temps réel (lecture seule).
        </p>
      </div>

      <!-- Code d'invitation -->
      <div id="inviteBox" class="hidden bg-[#21201d] p-3 rounded-lg border border-[#81b64c] space-y-2">
        <div class="flex items-center justify-between">
          <p class="text-xs text-[#81b64c] font-bold">Code (Joueur 2 ou Stream) :</p>
          <span id="hostSpectatorCounter" class="text-[11px] text-[#b0aea9]">👁️ 0 spectateur</span>
        </div>
        <div class="flex gap-2">
          <input type="text" id="myPeerIdDisplay" readonly
            class="w-full px-2.5 py-1.5 bg-[#302e2b] border border-[#45433e] rounded text-xs font-mono text-white select-all">
          <button id="btnCopyCode"
            class="px-3 py-1.5 bg-[#81b64c] hover:bg-[#95bb4a] text-white font-bold rounded text-xs whitespace-nowrap">
            Copier
          </button>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2 text-xs border-b border-[#3d3b37] pb-2.5">
        <div>
          <span class="text-[#b0aea9] block">Mode</span>
          <span id="displayRoom" class="font-bold text-[#81b64c]"></span>
        </div>
        <div class="text-right">
          <span class="text-[#b0aea9] block">Tour n°</span>
          <span id="displayTurnNum" class="font-bold text-white text-sm">1</span>
        </div>
      </div>

      <div class="flex justify-between items-center border-b border-[#3d3b37] pb-2.5">
        <span class="text-xs uppercase tracking-wider text-[#b0aea9]">Votre rôle</span>
        <span id="displayColor" class="font-bold px-2.5 py-0.5 rounded bg-[#302e2b] text-xs sm:text-sm"></span>
      </div>

      <div class="flex justify-between items-center border-b border-[#3d3b37] pb-2.5">
        <span class="text-xs uppercase tracking-wider text-[#b0aea9]">Trait</span>
        <span id="displayTurn" class="font-bold text-[#81b64c] text-sm"></span>
      </div>

      <!-- Statut Bouclier Royal & Échec -->
      <div id="statusBadges" class="flex flex-wrap gap-1.5 text-[11px]"></div>

      <!-- Zone de notifications et pop-up des coups illégaux -->
      <div id="messageBox" class="p-3.5 rounded-lg bg-[#21201d] border border-[#3d3b37] text-xs sm:text-sm min-h-[88px] flex items-center justify-center text-center text-[#d6d5d2] leading-snug">
        Sélectionnez une pièce pour commencer.
      </div>

      <!-- Boîte de confirmation d'accord mutuel pour réinitialiser -->
      <div id="resetConfirmBox" class="hidden bg-[#3b2f18] border border-[#f5c26b] p-3 rounded-lg space-y-2">
        <p id="resetConfirmText" class="text-xs text-[#fde8c3] font-semibold text-center">
          L'adversaire demande à réinitialiser la partie. Êtes-vous d'accord ?
        </p>
        <div class="grid grid-cols-2 gap-2">
          <button id="btnAcceptReset"
            class="py-1.5 px-3 bg-[#81b64c] hover:bg-[#95bb4a] text-white font-bold rounded text-xs">
            ✅ Accepter
          </button>
          <button id="btnDeclineReset"
            class="py-1.5 px-3 bg-[#7a3b36] hover:bg-[#944741] text-white font-bold rounded text-xs">
            ❌ Refuser
          </button>
        </div>
      </div>

      <!-- Boutons d'action -->
      <div class="grid grid-cols-2 gap-2 pt-1">
        <button id="btnReset"
          class="py-2 px-3 bg-[#3d3b37] hover:bg-[#4d4b46] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition text-xs">
          🔄 Réinitialiser
        </button>
        <button id="btnQuit"
          class="py-2 px-3 bg-[#4a2623] hover:bg-[#61312d] border border-[#7a3b36] text-[#f5c2be] font-semibold rounded-lg transition text-xs">
          🚪 Quitter
        </button>
      </div>

      <!-- Aide-mémoire compact -->
      <div class="bg-[#21201d] p-3 rounded-lg border border-[#3d3b37] text-[11px] text-[#b0aea9] space-y-1">
        <p class="font-semibold text-white">Règles actives :</p>
        <p>• <span class="text-[#e05a47]">Roi :</span> Jamais capturable • Bouge de 2 cases (saute)</p>
        <p>• <span class="text-[#81b64c]">Cavalier :</span> Bouge uniquement comme une Dame</p>
        <p>• <span class="text-[#f5c26b]">Alliés :</span> Cliquez sur un allié pour échanger de place</p>
        <p>• <span class="text-[#69b3e7]">En Passant :</span> Obligatoire sous peine de sanction !</p>
      </div>
    </div>

    <!-- Échiquier style Chess.com (Droite) -->
    <div class="lg:col-span-8 flex flex-col items-center">
      <div id="board" class="chess-grid w-full max-w-[540px] aspect-square rounded-md overflow-hidden shadow-2xl border-2 border-[#262421]">
      </div>
      <p id="boardCaption" class="mt-3 text-xs text-[#b0aea9] text-center">
        Les cases grisées indiquent la pièce bloquée (jouée au tour précédent) ou la case de destination du Roi.
      </p>
    </div>

  </div>

  <script>
    // --- ÉTAT DU JEU ---
    let gameMode = 'local'; // 'local' ou 'p2p'
    let myColor = 'white'; // 'white', 'black', 'both', 'spectator'
    let boardState = [];
    let turn = 'white';
    let turnCount = 1;
    let winner = null;
    let selectedSquare = null;

    // Suivi des règles spéciales
    let kingHasMoved = { white: false, black: false };
    let lastMovedDest = { white: null, black: null };
    let enPassantTarget = null;

    // Suivi de l'accord mutuel de réinitialisation
    let resetRequestedByMe = false;

    // PeerJS : L'hôte gère le Joueur 2 (blackConn) ET les spectateurs (spectatorConns)
    let peer = null;
    let blackConn = null;        // Utilisé par l'hôte (Blancs) pour parler aux Noirs
    let spectatorConns = [];     // Utilisé par l'hôte (Blancs) pour diffuser aux écrans Stream
    let hostConn = null;         // Utilisé par les Noirs ou un Spectateur pour parler à l'hôte

    // Images PNG dans /asset/
    const pieceAssets = {
      'p': '/asset/bp.png', 'r': '/asset/br.png', 'n': '/asset/bn.png',
      'b': '/asset/bb.png', 'q': '/asset/bq.png', 'k': '/asset/bk.png',
      'P': '/asset/wp.png', 'R': '/asset/wr.png', 'N': '/asset/wn.png',
      'B': '/asset/wb.png', 'Q': '/asset/wq.png', 'K': '/asset/wk.png'
    };

    function createInitialBoard() {
      return [
        ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
        ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
        ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
      ];
    }

    function cloneBoard(b) {
      return b.map(row => [...row]);
    }

    function isWhitePiece(p) {
      return p && p === p.toUpperCase();
    }

    function getPieceColor(p) {
      if (!p) return null;
      return isWhitePiece(p) ? 'white' : 'black';
    }

    function findKing(board, color) {
      const kingChar = color === 'white' ? 'K' : 'k';
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c] === kingChar) return { r, c };
        }
      }
      return null;
    }

    function isRoyalShieldActive(defenderColor, currentTurnNum) {
      return currentTurnNum < 5 && !kingHasMoved[defenderColor];
    }

    function isPathClear(board, r1, c1, r2, c2) {
      const dr = Math.sign(r2 - r1);
      const dc = Math.sign(c2 - c1);
      let r = r1 + dr;
      let c = c1 + dc;
      while (r !== r2 || c !== c2) {
        if (board[r][c] !== null) return false;
        r += dr;
        c += dc;
      }
      return true;
    }

    function isStandardLegalMove(board, r1, c1, r2, c2) {
      const piece = board[r1][c1];
      if (!piece) return false;
      const target = board[r2][c2];
      const isW = isWhitePiece(piece);

      if (target && isWhitePiece(target) === isW) return false;

      const dr = r2 - r1;
      const dc = c2 - c1;
      const absDr = Math.abs(dr);
      const absDc = Math.abs(dc);
      const type = piece.toLowerCase();

      switch (type) {
        case 'p':
          const dir = isW ? -1 : 1;
          const startRow = isW ? 6 : 1;
          if (dc === 0 && target === null) {
            if (dr === dir) return true;
            if (r1 === startRow && dr === 2 * dir && board[r1 + dir][c1] === null) return true;
          }
          if (absDc === 1 && dr === dir && target !== null) return true;
          return false;
        case 'r':
          if (dr !== 0 && dc !== 0) return false;
          return isPathClear(board, r1, c1, r2, c2);
        case 'n':
          return (absDr === 2 && absDc === 1) || (absDr === 1 && absDc === 2);
        case 'b':
          if (absDr !== absDc) return false;
          return isPathClear(board, r1, c1, r2, c2);
        case 'q':
          if (dr !== 0 && dc !== 0 && absDr !== absDc) return false;
          return isPathClear(board, r1, c1, r2, c2);
        case 'k':
          return absDr <= 1 && absDc <= 1;
        default:
          return false;
      }
    }

    function getAvailableEnPassantMoves(board, color) {
      if (!enPassantTarget || enPassantTarget.byColor === color) return [];
      const moves = [];
      const pawnChar = color === 'white' ? 'P' : 'p';
      const dir = color === 'white' ? -1 : 1;
      const { targetR, targetC, victimR, victimC } = enPassantTarget;

      for (const dc of [-1, 1]) {
        const pr = victimR;
        const pc = victimC + dc;
        if (pr >= 0 && pr < 8 && pc >= 0 && pc < 8 && board[pr][pc] === pawnChar) {
          if (pr + dir === targetR && pc - dc === targetC) {
            moves.push({ fromR: pr, fromC: pc, toR: targetR, toC: targetC, victimR, victimC });
          }
        }
      }
      return moves;
    }

    function checkBaseMoveValidity(board, r1, c1, r2, c2, playerColor, currentTurnNum, ignoreRepeatRule = false) {
      if (r1 === r2 && c1 === c2) {
        return { valid: false, reason: "Vous devez déplacer la pièce sur une autre case." };
      }

      const piece = board[r1][c1];
      if (!piece) return { valid: false, reason: "Aucune pièce sélectionnée." };
      if (getPieceColor(piece) !== playerColor) {
        return { valid: false, reason: "Ce n'est pas votre pièce !" };
      }

      const target = board[r2][c2];
      const enemyColor = playerColor === 'white' ? 'black' : 'white';

      if (target && target.toLowerCase() === 'k') {
        return {
          valid: false,
          reason: "👑 Interdit de capturer le Roi ! Vous devez le mettre Échec et Mat."
        };
      }

      if (!ignoreRepeatRule && lastMovedDest[playerColor]) {
        if (lastMovedDest[playerColor].r === r1 && lastMovedDest[playerColor].c === c1) {
          return {
            valid: false,
            reason: "🔄 Interdit de déplacer la même pièce deux tours de suite !"
          };
        }
      }

      const epMoves = getAvailableEnPassantMoves(board, playerColor);
      const matchingEP = epMoves.find(function(m) {
        return m.fromR === r1 && m.fromC === c1 && m.toR === r2 && m.toC === c2;
      });
      if (matchingEP) {
        return { valid: true, isEnPassant: true, epData: matchingEP };
      }

      if (target && getPieceColor(target) === playerColor) {
        const enemyKing = findKing(board, enemyColor);
        if (enemyKing) {
          const fromOwnHalf = playerColor === 'white' ? (r1 >= 4) : (r1 <= 3);
          const distToEnemyKing = Math.max(Math.abs(r2 - enemyKing.r), Math.abs(c2 - enemyKing.c));
          if (fromOwnHalf && distToEnemyKing <= 1) {
            return {
              valid: false,
              reason: "🛡️ Zone de téléportation limitée : Interdit d'atterrir à côté du Roi adverse depuis votre moitié de terrain !"
            };
          }
        }
        return { valid: true, isSwap: true };
      }

      const enemyKing = findKing(board, enemyColor);
      if (enemyKing) {
        const fromOwnHalf = playerColor === 'white' ? (r1 >= 4) : (r1 <= 3);
        const distToEnemyKing = Math.max(Math.abs(r2 - enemyKing.r), Math.abs(c2 - enemyKing.c));
        if (fromOwnHalf && distToEnemyKing <= 1) {
          return {
            valid: false,
            reason: "🛡️ Zone de téléportation limitée : Interdit d'atterrir à côté du Roi adverse depuis votre moitié de terrain !"
          };
        }
      }

      const type = piece.toLowerCase();

      if (type === 'k') {
        const absDr = Math.abs(r2 - r1);
        const absDc = Math.abs(c2 - c1);
        const isTwoSquares = (absDr === 2 && absDc === 0) ||
                             (absDr === 0 && absDc === 2) ||
                             (absDr === 2 && absDc === 2);
        if (!isTwoSquares) {
          return {
            valid: false,
            reason: "👑 Règle du Roi : Il doit SEULEMENT se déplacer de 2 cases exactement (en ligne droite ou diagonale, saut autorisé) !"
          };
        }
        return { valid: true };
      }

      if (type === 'n') {
        const dr = r2 - r1;
        const dc = c2 - c1;
        const isQueenLine = (dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc));
        if (!isQueenLine || !isPathClear(board, r1, c1, r2, c2)) {
          return {
            valid: false,
            reason: "🐴 Cavalier Inverse : Son saut en L est légal (donc interdit). Il se déplace uniquement comme une Dame (lignes droites/diagonales libres) !"
          };
        }
        return { valid: true };
      }

      if (isStandardLegalMove(board, r1, c1, r2, c2)) {
        return {
          valid: false,
          reason: "🚫 Coup LÉGAL interdit ! En Anarchy Chess, vous devez jouer un coup illégal."
        };
      }

      return { valid: true };
    }

    function isKingInAnarchyCheck(board, kingColor, currentTurnNum) {
      if (isRoyalShieldActive(kingColor, currentTurnNum)) {
        return false;
      }

      const kingPos = findKing(board, kingColor);
      if (!kingPos) return false;
      const attackerColor = kingColor === 'white' ? 'black' : 'white';

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (p && getPieceColor(p) === attackerColor) {
            const tempBoard = cloneBoard(board);
            tempBoard[kingPos.r][kingPos.c] = null;
            const checkMove = checkBaseMoveValidity(tempBoard, r, c, kingPos.r, kingPos.c, attackerColor, currentTurnNum, true);
            if (checkMove.valid) {
              return true;
            }
          }
        }
      }
      return false;
    }

    function simulateMove(board, r1, c1, r2, c2, moveMeta) {
      const nextBoard = cloneBoard(board);
      const movingPiece = nextBoard[r1][c1];
      const targetPiece = nextBoard[r2][c2];

      if (moveMeta && moveMeta.isEnPassant) {
        nextBoard[r2][c2] = movingPiece;
        nextBoard[r1][c1] = null;
        nextBoard[moveMeta.epData.victimR][moveMeta.epData.victimC] = null;
      } else if (moveMeta && moveMeta.isSwap) {
        nextBoard[r2][c2] = movingPiece;
        nextBoard[r1][c1] = targetPiece;
      } else {
        nextBoard[r2][c2] = movingPiece;
        nextBoard[r1][c1] = null;
      }
      return nextBoard;
    }

    function validateFullMove(board, r1, c1, r2, c2, playerColor, currentTurnNum) {
      const baseCheck = checkBaseMoveValidity(board, r1, c1, r2, c2, playerColor, currentTurnNum, false);
      if (!baseCheck.valid) return baseCheck;

      const simulated = simulateMove(board, r1, c1, r2, c2, baseCheck);
      const wasKingMove = board[r1][c1].toLowerCase() === 'k';
      const prevKingMoved = kingHasMoved[playerColor];
      if (wasKingMove) kingHasMoved[playerColor] = true;

      const stillInCheck = isKingInAnarchyCheck(simulated, playerColor, currentTurnNum);
      kingHasMoved[playerColor] = prevKingMoved;

      if (stillInCheck) {
        return {
          valid: false,
          reason: "⚠️ Votre Roi est en ÉCHEC ANARCHIQUE ! Vous devez parer la menace illégale ou esquiver de 2 cases."
        };
      }

      return baseCheck;
    }

    function hasAnyValidMove(board, playerColor, currentTurnNum) {
      for (let r1 = 0; r1 < 8; r1++) {
        for (let c1 = 0; c1 < 8; c1++) {
          const p = board[r1][c1];
          if (p && getPieceColor(p) === playerColor) {
            for (let r2 = 0; r2 < 8; r2++) {
              for (let c2 = 0; c2 < 8; c2++) {
                const res = validateFullMove(board, r1, c1, r2, c2, playerColor, currentTurnNum);
                if (res.valid) return true;
              }
            }
          }
        }
      }
      return false;
    }

    function applyEnPassantPenalty(board, playerColor) {
      const candidates = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (p && getPieceColor(p) === playerColor && p.toLowerCase() !== 'k') {
            candidates.push({ r, c, piece: p });
          }
        }
      }
      if (candidates.length === 0) return null;
      const victim = candidates[Math.floor(Math.random() * candidates.length)];
      board[victim.r][victim.c] = null;
      return victim;
    }

    function showMessage(msg, type = 'info') {
      const box = document.getElementById('messageBox');
      box.textContent = msg;
      box.className = 'p-3.5 rounded-lg border text-xs sm:text-sm min-h-[88px] flex items-center justify-center text-center font-medium transition leading-snug ';
      if (type === 'error') {
        box.className += 'bg-[#4a2623] border-[#e05a47] text-[#fbd5d2]';
      } else if (type === 'success') {
        box.className += 'bg-[#2a3b1c] border-[#81b64c] text-[#dff0ce]';
      } else if (type === 'warning') {
        box.className += 'bg-[#4a3819] border-[#f5c26b] text-[#fde8c3]';
      } else {
        box.className += 'bg-[#21201d] border-[#3d3b37] text-[#d6d5d2]';
      }
    }

    function updateSpectatorCounter() {
      const count = spectatorConns.filter(c => c && c.open).length;
      const hostCounter = document.getElementById('hostSpectatorCounter');
      if (hostCounter) {
        hostCounter.textContent = '👁️ ' + count + (count > 1 ? ' spectateurs' : ' spectateur');
      }
    }

    function updateUIHeaders() {
      let modeLabel = 'Local (1 écran)';
      if (gameMode === 'p2p') {
        modeLabel = myColor === 'spectator' ? '🔴 Stream Live' : 'En ligne (P2P)';
      }
      document.getElementById('displayRoom').textContent = modeLabel;
      document.getElementById('displayTurnNum').textContent = turnCount;

      let colorText = 'Blancs & Noirs';
      if (myColor === 'white') colorText = 'Blancs ♔';
      else if (myColor === 'black') colorText = 'Noirs ♚';
      else if (myColor === 'spectator') colorText = 'Spectateur 👁️';
      document.getElementById('displayColor').textContent = colorText;

      const turnEl = document.getElementById('displayTurn');
      turnEl.textContent = turn === 'white' ? 'Aux Blancs ♔' : 'Aux Noirs ♚';
      if (myColor === 'spectator') {
        turnEl.className = 'font-bold text-red-400 text-sm';
      } else {
        turnEl.className = (myColor === 'both' || turn === myColor)
          ? 'font-bold text-[#81b64c] text-sm'
          : 'font-bold text-[#f5c26b] text-sm';
      }

      // Afficher ou masquer le bandeau Stream
      const streamBanner = document.getElementById('streamBanner');
      const btnReset = document.getElementById('btnReset');
      if (myColor === 'spectator') {
        streamBanner.classList.remove('hidden');
        btnReset.disabled = true;
        btnReset.title = "Les spectateurs ne peuvent pas réinitialiser la partie";
        document.getElementById('boardCaption').textContent = "Mode Stream : Vous observez la partie en direct sans pouvoir déplacer les pièces.";
      } else {
        streamBanner.classList.add('hidden');
        btnReset.disabled = false;
        btnReset.title = "";
        document.getElementById('boardCaption').textContent = "Les cases grisées indiquent la pièce bloquée (jouée au tour précédent) ou la case de destination du Roi.";
      }

      // Badges de statut
      const badgesEl = document.getElementById('statusBadges');
      badgesEl.innerHTML = '';

      const whiteShield = isRoyalShieldActive('white', turnCount);
      const blackShield = isRoyalShieldActive('black', turnCount);

      if (whiteShield || blackShield) {
        const b = document.createElement('span');
        b.className = 'px-2 py-0.5 rounded bg-[#2a3b1c] border border-[#81b64c] text-[#dff0ce]';
        b.textContent = '🛡️ Bouclier Royal actif (< Tour 5)';
        badgesEl.appendChild(b);
      }

      const epAvailable = getAvailableEnPassantMoves(boardState, turn);
      if (epAvailable.length > 0 && !winner) {
        const b = document.createElement('span');
        b.className = 'px-2 py-0.5 rounded bg-[#4a3819] border border-[#f5c26b] text-[#fde8c3] font-bold animate-pulse';
        b.textContent = '⚠️ EN PASSANT OBLIGATOIRE !';
        badgesEl.appendChild(b);
      }

      if (!winner && isKingInAnarchyCheck(boardState, turn, turnCount)) {
        const b = document.createElement('span');
        b.className = 'px-2 py-0.5 rounded bg-[#4a2623] border border-[#e05a47] text-[#fbd5d2] font-bold';
        b.textContent = '🔥 ÉCHEC ANARCHIQUE !';
        badgesEl.appendChild(b);
      }
    }

    function initMatchState() {
      boardState = createInitialBoard();
      turn = 'white';
      turnCount = 1;
      winner = null;
      selectedSquare = null;
      kingHasMoved = { white: false, black: false };
      lastMovedDest = { white: null, black: null };
      enPassantTarget = null;
      resetRequestedByMe = false;
      document.getElementById('resetConfirmBox').classList.add('hidden');
    }

    // --- DIFFUSION RÉSEAU (Hôte <-> Noirs <-> Spectateurs Stream) ---
    function buildSyncPayload(msg, msgType) {
      return {
        type: 'sync',
        board: boardState,
        turn: turn,
        turnCount: turnCount,
        winner: winner,
        kingHasMoved: kingHasMoved,
        lastMovedDest: lastMovedDest,
        enPassantTarget: enPassantTarget,
        msg: msg,
        msgType: msgType || 'info',
        spectatorCount: spectatorConns.filter(c => c && c.open).length
      };
    }

    // L'hôte envoie l'état aux Noirs ET à tous les spectateurs Stream connectés
    function hostBroadcastToAll(payload) {
      if (blackConn && blackConn.open) {
        blackConn.send(payload);
      }
      spectatorConns = spectatorConns.filter(c => c && c.open);
      spectatorConns.forEach(spec => {
        spec.send(payload);
      });
      updateSpectatorCounter();
    }

    // --- MODE LOCAL ---
    function startLocalGame() {
      gameMode = 'local';
      myColor = 'both';
      initMatchState();

      document.getElementById('inviteBox').classList.add('hidden');
      document.getElementById('lobby').classList.add('hidden');
      document.getElementById('gameArea').classList.remove('hidden');

      updateUIHeaders();
      renderBoard();
      showMessage("Mode Local prêt ! Aux Blancs de jouer un coup illégal (Bouclier Royal actif jusqu'au tour 5).", "success");
    }

    // --- MODE MULTIJOUEUR P2P + STREAM ---
    function generateShortCode() {
      return 'chess-' + Math.random().toString(36).substring(2, 7);
    }

    function hostP2PGame() {
      const statusEl = document.getElementById('lobbyStatus');
      statusEl.textContent = "Création du salon en cours...";
      statusEl.classList.remove('hidden');

      const shortId = generateShortCode();
      peer = new Peer(shortId);

      peer.on('open', (id) => {
        statusEl.classList.add('hidden');
        gameMode = 'p2p';
        myColor = 'white';
        blackConn = null;
        spectatorConns = [];
        initMatchState();

        document.getElementById('myPeerIdDisplay').value = id;
        document.getElementById('inviteBox').classList.remove('hidden');
        document.getElementById('lobby').classList.add('hidden');
        document.getElementById('gameArea').classList.remove('hidden');

        updateSpectatorCounter();
        updateUIHeaders();
        renderBoard();
        showMessage("En attente du Joueur 2... Copiez le code ci-dessus et envoyez-lui !", "info");
      });

      peer.on('connection', (connection) => {
        connection.on('open', () => {
          // Si aucun Joueur 2 (Noirs) n'est connecté, cette connexion devient le Joueur 2 !
          if (!blackConn || !blackConn.open) {
            blackConn = connection;
            setupHostSideConnection(connection, 'black');
            connection.send({
              type: 'role_assigned',
              role: 'black',
              state: buildSyncPayload("🎉 Connecté ! Vous jouez les Noirs. En attente du 1er coup des Blancs.", "success")
            });
            showMessage("🎉 Le Joueur 2 (Noirs) est connecté ! À vous de jouer (Blancs).", "success");
          } else {
            // Les 2 joueurs sont déjà connectés -> Bascule automatique en ÉCRAN STREAM (Spectateur) !
            spectatorConns.push(connection);
            setupHostSideConnection(connection, 'spectator');
            connection.send({
              type: 'role_assigned',
              role: 'spectator',
              state: buildSyncPayload("📺 Partie en cours ! Vous êtes sur l'écran Stream en direct.", "info")
            });
            updateSpectatorCounter();
          }
        });
      });

      peer.on('error', (err) => {
        statusEl.textContent = "Erreur réseau : " + err.type;
      });
    }

    function setupHostSideConnection(connection, role) {
      connection.on('data', (data) => {
        // Un spectateur ne peut jamais envoyer d'actions de jeu
        if (role === 'spectator') return;

        if (data.type === 'sync') {
          boardState = data.board;
          turn = data.turn;
          turnCount = data.turnCount;
          winner = data.winner;
          kingHasMoved = data.kingHasMoved;
          lastMovedDest = data.lastMovedDest;
          enPassantTarget = data.enPassantTarget;
          selectedSquare = null;

          updateUIHeaders();
          renderBoard();
          if (data.msg) {
            showMessage(data.msg, data.msgType || "info");
          }

          // Relayer immédiatement l'état à tous les écrans Stream !
          hostBroadcastToAll(buildSyncPayload(data.msg, data.msgType));
        } else if (data.type === 'reset_request') {
          handleIncomingResetRequest();
        } else if (data.type === 'reset_response') {
          handleIncomingResetResponse(data.accepted);
        }
      });

      connection.on('close', () => {
        if (role === 'black') {
          blackConn = null;
          document.getElementById('resetConfirmBox').classList.add('hidden');
          resetRequestedByMe = false;
          showMessage("⚠️ Le Joueur 2 (Noirs) s'est déconnecté. Un remplaçant peut rejoindre avec le code !", "error");
        } else {
          spectatorConns = spectatorConns.filter(c => c !== connection);
          updateSpectatorCounter();
        }
      });
    }

    function joinP2PGame() {
      const hostId = document.getElementById('joinCodeInput').value.trim();
      const statusEl = document.getElementById('lobbyStatus');
      if (!hostId) {
        statusEl.textContent = "Veuillez entrer le code fourni par l'hôte.";
        statusEl.classList.remove('hidden');
        return;
      }

      statusEl.textContent = "Connexion au salon en cours...";
      statusEl.classList.remove('hidden');

      peer = new Peer();

      peer.on('open', () => {
        hostConn = peer.connect(hostId);
        hostConn.on('open', () => {
          statusEl.classList.add('hidden');
          setupClientSideConnection(hostConn);
        });
      });

      peer.on('error', (err) => {
        statusEl.textContent = "Impossible de joindre ce code. Vérifiez qu'il est exact.";
      });
    }

    function setupClientSideConnection(connection) {
      connection.on('data', (data) => {
        if (data.type === 'role_assigned') {
          gameMode = 'p2p';
          myColor = data.role; // 'black' ou 'spectator'
          initMatchState();

          if (data.state) {
            boardState = data.state.board;
            turn = data.state.turn;
            turnCount = data.state.turnCount;
            winner = data.state.winner;
            kingHasMoved = data.state.kingHasMoved;
            lastMovedDest = data.state.lastMovedDest;
            enPassantTarget = data.state.enPassantTarget;
          }

          document.getElementById('inviteBox').classList.add('hidden');
          document.getElementById('lobby').classList.add('hidden');
          document.getElementById('gameArea').classList.remove('hidden');

          updateUIHeaders();
          renderBoard();
          if (data.state && data.state.msg) {
            showMessage(data.state.msg, data.state.msgType || "info");
          }
        } else if (data.type === 'sync') {
          boardState = data.board;
          turn = data.turn;
          turnCount = data.turnCount;
          winner = data.winner;
          kingHasMoved = data.kingHasMoved;
          lastMovedDest = data.lastMovedDest;
          enPassantTarget = data.enPassantTarget;
          selectedSquare = null;

          if (typeof data.spectatorCount === 'number') {
            const badge = document.getElementById('spectatorCountBadge');
            if (badge) badge.textContent = '👁️ ' + data.spectatorCount + ' en direct';
          }

          updateUIHeaders();
          renderBoard();
          if (data.msg) {
            showMessage(data.msg, data.msgType || "info");
          }
        } else if (data.type === 'reset_request' && myColor === 'black') {
          handleIncomingResetRequest();
        } else if (data.type === 'reset_response' && myColor === 'black') {
          handleIncomingResetResponse(data.accepted);
        }
      });

      connection.on('close', () => {
        showMessage("⚠️ L'hôte (Blancs) a fermé le salon.", "error");
      });
    }

    // --- GESTION DU CLIC SUR UNE CASE ---
    function handleSquareClick(r, c) {
      // Bloquer toute interaction si on est sur l'écran Stream
      if (myColor === 'spectator') {
        showMessage("📺 Mode Stream : Vous regardez la partie en direct (impossible de jouer).", "info");
        return;
      }

      if (winner) {
        showMessage("La partie est terminée ! Demandez une réinitialisation.", "info");
        return;
      }

      if (gameMode === 'p2p') {
        const opponentOpen = (myColor === 'white') ? (blackConn && blackConn.open) : (hostConn && hostConn.open);
        if (!opponentOpen) {
          showMessage("⏳ Attendez que votre adversaire rejoigne la partie !", "error");
          return;
        }
        if (turn !== myColor) {
          showMessage("⏳ Attendez que votre adversaire joue son coup !", "error");
          return;
        }
      }

      const activePlayerColor = gameMode === 'local' ? turn : myColor;
      const clickedPiece = boardState[r][c];
      const isMyPiece = clickedPiece && getPieceColor(clickedPiece) === activePlayerColor;

      if (!selectedSquare) {
        if (isMyPiece) {
          if (lastMovedDest[activePlayerColor] &&
              lastMovedDest[activePlayerColor].r === r &&
              lastMovedDest[activePlayerColor].c === c) {
            showMessage("🔄 Cette pièce vient d'être jouée au tour précédent ! Choisissez une autre pièce.", "error");
            return;
          }
          selectedSquare = { r, c };
          renderBoard();
        } else {
          showMessage("Sélectionnez une pièce des " + (activePlayerColor === 'white' ? 'Blancs' : 'Noirs') + ".", "info");
        }
        return;
      }

      if (selectedSquare.r === r && selectedSquare.c === c) {
        selectedSquare = null;
        renderBoard();
        return;
      }

      const validation = validateFullMove(boardState, selectedSquare.r, selectedSquare.c, r, c, activePlayerColor, turnCount);
      if (!validation.valid) {
        showMessage(validation.reason, "error");
        selectedSquare = null;
        renderBoard();
        return;
      }

      const availableEP = getAvailableEnPassantMoves(boardState, activePlayerColor);
      let penaltyText = "";
      if (availableEP.length > 0 && !validation.isEnPassant) {
        const lost = applyEnPassantPenalty(boardState, activePlayerColor);
        if (lost) {
          penaltyText = " 💥 SANCTION EN PASSANT IGNORÉ : Votre pièce en " +
            String.fromCharCode(97 + lost.c) + (8 - lost.r) + " a été pulvérisée !";
        }
      }

      const movingPiece = boardState[selectedSquare.r][selectedSquare.c];
      const r1 = selectedSquare.r;
      const c1 = selectedSquare.c;

      boardState = simulateMove(boardState, r1, c1, r, c, validation);

      if (movingPiece.toLowerCase() === 'k') {
        kingHasMoved[activePlayerColor] = true;
      }

      lastMovedDest[activePlayerColor] = { r, c };

      if (movingPiece.toLowerCase() === 'p' && Math.abs(r - r1) === 2 && c === c1) {
        enPassantTarget = {
          targetR: (r1 + r) / 2,
          targetC: c1,
          victimR: r,
          victimC: c,
          byColor: activePlayerColor
        };
      } else {
        enPassantTarget = null;
      }

      const nextTurn = turn === 'white' ? 'black' : 'white';
      const nextTurnCount = turnCount + 1;
      turn = nextTurn;
      turnCount = nextTurnCount;
      selectedSquare = null;

      const enemyInCheck = isKingInAnarchyCheck(boardState, nextTurn, nextTurnCount);
      const enemyHasMoves = hasAnyValidMove(boardState, nextTurn, nextTurnCount);

      let msg = "";
      let msgType = "success";

      if (!enemyHasMoves) {
        if (enemyInCheck) {
          winner = activePlayerColor;
          msg = "🏆 ÉCHEC ET MAT ANARCHIQUE ! Victoire des " + (winner === 'white' ? 'BLANCS' : 'NOIRS') + " !" + penaltyText;
        } else {
          winner = 'draw';
          msg = "🤝 PAT ANARCHIQUE ! Plus aucun coup valide possible." + penaltyText;
          msgType = "warning";
        }
      } else if (enemyInCheck) {
        msg = "🔥 ÉCHEC AU ROI ! Aux " + (nextTurn === 'white' ? 'Blancs' : 'Noirs') + " de sauver leur Roi." + penaltyText;
        msgType = "warning";
      } else if (validation.isSwap) {
        msg = "🔄 Trahison ! Deux pièces alliées ont échangé leurs places." + penaltyText;
      } else if (validation.isEnPassant) {
        msg = "🥐 Google En Passant ! Capture obligatoire réussie." + penaltyText;
      } else {
        msg = "Coup validé ! Aux " + (nextTurn === 'white' ? 'Blancs' : 'Noirs') + "." + penaltyText;
        if (penaltyText) msgType = "warning";
      }

      updateUIHeaders();
      renderBoard();
      showMessage(msg, msgType);

      if (gameMode === 'p2p') {
        const payload = buildSyncPayload(msg, msgType);
        if (myColor === 'white') {
          hostBroadcastToAll(payload);
        } else if (myColor === 'black' && hostConn && hostConn.open) {
          hostConn.send(payload);
        }
      }
    }

    // --- ACCORD MUTUEL POUR RÉINITIALISER LA PARTIE ---
    function requestResetGame() {
      if (myColor === 'spectator') return;

      // En mode local, réinitialisation immédiate
      if (gameMode === 'local') {
        executeActualReset("Plateau réinitialisé !");
        return;
      }

      // En mode en ligne, vérifier si l'adversaire est connecté
      const opponentConn = (myColor === 'white') ? blackConn : hostConn;
      if (!opponentConn || !opponentConn.open) {
        executeActualReset("Plateau réinitialisé !");
        return;
      }

      if (resetRequestedByMe) {
        showMessage("⏳ Demande déjà envoyée. En attente de l'accord de votre adversaire...", "warning");
        return;
      }

      resetRequestedByMe = true;
      opponentConn.send({ type: 'reset_request' });
      showMessage("⏳ Demande de réinitialisation envoyée ! En attente de la réponse de l'adversaire...", "warning");
    }

    function handleIncomingResetRequest() {
      document.getElementById('resetConfirmBox').classList.remove('hidden');
      showMessage("📩 Votre adversaire propose de réinitialiser la partie.", "warning");
    }

    function respondToResetRequest(accepted) {
      document.getElementById('resetConfirmBox').classList.add('hidden');
      const opponentConn = (myColor === 'white') ? blackConn : hostConn;
      if (opponentConn && opponentConn.open) {
        opponentConn.send({ type: 'reset_response', accepted: accepted });
      }

      if (accepted) {
        executeActualReset("✅ Accord mutuel ! La partie a été réinitialisée.");
      } else {
        showMessage("❌ Vous avez refusé la réinitialisation. La partie continue !", "info");
      }
    }

    function handleIncomingResetResponse(accepted) {
      resetRequestedByMe = false;
      if (accepted) {
        executeActualReset("✅ Votre adversaire a accepté ! La partie a été réinitialisée.");
      } else {
        showMessage("❌ Votre adversaire a refusé de réinitialiser la partie.", "error");
      }
    }

    function executeActualReset(msgText) {
      initMatchState();
      updateUIHeaders();
      renderBoard();
      showMessage(msgText, "success");

      if (gameMode === 'p2p') {
        const payload = buildSyncPayload(msgText, "success");
        if (myColor === 'white') {
          hostBroadcastToAll(payload);
        } else if (myColor === 'black' && hostConn && hostConn.open) {
          hostConn.send(payload);
        }
      }
    }

    function quitGame() {
      if (blackConn) { blackConn.close(); blackConn = null; }
      if (hostConn) { hostConn.close(); hostConn = null; }
      spectatorConns.forEach(c => { if (c) c.close(); });
      spectatorConns = [];
      if (peer) { peer.destroy(); peer = null; }

      selectedSquare = null;
      winner = null;
      resetRequestedByMe = false;
      document.getElementById('resetConfirmBox').classList.add('hidden');
      document.getElementById('gameArea').classList.add('hidden');
      document.getElementById('lobby').classList.remove('hidden');
    }

    function renderBoard() {
      const boardEl = document.getElementById('board');
      boardEl.innerHTML = '';

      const flip = (gameMode === 'p2p' && myColor === 'black');
      const rows = flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
      const cols = flip ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
      const fileLetters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

      const activePlayerColor = (gameMode === 'local' || myColor === 'spectator') ? turn : myColor;
      const lockedPos = lastMovedDest[activePlayerColor];

      rows.forEach((r, rowIndex) => {
        cols.forEach((c, colIndex) => {
          const sq = document.createElement('div');
          const isLight = (r + c) % 2 === 0;
          const isSelected = selectedSquare && selectedSquare.r === r && selectedSquare.c === c;
          const isLocked = lockedPos && lockedPos.r === r && lockedPos.c === c && !winner;

          sq.style.backgroundColor = isSelected ? '#baca44' : (isLight ? '#eeeed2' : '#769656');
          sq.className = 'square flex items-center justify-center relative select-none ' +
            (myColor === 'spectator' ? 'cursor-default' : 'cursor-pointer');
          sq.addEventListener('click', () => handleSquareClick(r, c));

          if (isLocked) {
            const lockBadge = document.createElement('span');
            lockBadge.textContent = '🔒';
            lockBadge.title = 'Pièce jouée au tour précédent (bloquée ce tour)';
            lockBadge.className = 'absolute top-0.5 right-1 text-[10px] z-20 pointer-events-none opacity-80';
            sq.appendChild(lockBadge);
          }

          if (colIndex === 0) {
            const rankLabel = document.createElement('span');
            rankLabel.textContent = 8 - r;
            rankLabel.style.color = isSelected ? '#302e2b' : (isLight ? '#769656' : '#eeeed2');
            rankLabel.className = 'absolute top-0.5 left-1 text-[10px] sm:text-xs font-bold leading-none pointer-events-none';
            sq.appendChild(rankLabel);
          }

          if (rowIndex === 7) {
            const fileLabel = document.createElement('span');
            fileLabel.textContent = fileLetters[c];
            fileLabel.style.color = isSelected ? '#302e2b' : (isLight ? '#769656' : '#eeeed2');
            fileLabel.className = 'absolute bottom-0.5 right-1 text-[10px] sm:text-xs font-bold leading-none pointer-events-none';
            sq.appendChild(fileLabel);
          }

          if (selectedSquare && myColor !== 'spectator') {
            const selPiece = boardState[selectedSquare.r][selectedSquare.c];
            if (selPiece && selPiece.toLowerCase() === 'k') {
              const absDr = Math.abs(r - selectedSquare.r);
              const absDc = Math.abs(c - selectedSquare.c);
              const isKingValid = (absDr === 2 && absDc === 0) ||
                                  (absDr === 0 && absDc === 2) ||
                                  (absDr === 2 && absDc === 2);
              const target = boardState[r][c];
              if (isKingValid && (!target || target.toLowerCase() !== 'k')) {
                const dot = document.createElement('div');
                dot.className = 'w-4 h-4 rounded-full bg-black/30 pointer-events-none absolute z-20';
                sq.appendChild(dot);
              }
            }
          }

          const piece = boardState[r][c];
          if (piece) {
            const img = document.createElement('img');
            img.src = pieceAssets[piece];
            img.alt = piece;
            img.className = 'piece-img z-10' + (isLocked ? ' opacity-75' : '');
            sq.appendChild(img);
          }

          boardEl.appendChild(sq);
        });
      });
    }

    // Écouteurs d'événements
    document.getElementById('btnLocal').addEventListener('click', startLocalGame);
    document.getElementById('btnHostP2P').addEventListener('click', hostP2PGame);
    document.getElementById('btnJoinP2P').addEventListener('click', joinP2PGame);
    document.getElementById('btnReset').addEventListener('click', requestResetGame);
    document.getElementById('btnAcceptReset').addEventListener('click', () => respondToResetRequest(true));
    document.getElementById('btnDeclineReset').addEventListener('click', () => respondToResetRequest(false));
    document.getElementById('btnQuit').addEventListener('click', quitGame);
    document.getElementById('btnCopyCode').addEventListener('click', () => {
      const code = document.getElementById('myPeerIdDisplay').value;
      navigator.clipboard.writeText(code);
      document.getElementById('btnCopyCode').textContent = 'Copié !';
      setTimeout(() => { document.getElementById('btnCopyCode').textContent = 'Copier'; }, 2000);
    });
  </script>
</body>
</html>`;

app.get('/', (req, res) => {
  res.send(htmlPage);
});

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const PORT = 3000;

// Génération ou chargement d'un certificat HTTPS local auto-signé
function startServer() {
  const certDir = path.join(__dirname, 'certs');
  const keyPath = path.join(certDir, 'key.pem');
  const certPath = path.join(certDir, 'cert.pem');

  let credentials = null;

  try {
    if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
      credentials = {
        key: fs.readFileSync(keyPath, 'utf8'),
        cert: fs.readFileSync(certPath, 'utf8')
      };
    } else {
      const selfsigned = require('selfsigned');
      const attrs = [{ name: 'commonName', value: 'localhost' }];
      const pems = selfsigned.generate(attrs, { days: 365, keySize: 2048 });
      if (!fs.existsSync(certDir)) fs.mkdirSync(certDir);
      fs.writeFileSync(keyPath, pems.private);
      fs.writeFileSync(certPath, pems.cert);
      credentials = { key: pems.private, cert: pems.cert };
    }
  } catch (err) {
    console.log("⚠️ Module 'selfsigned' non installé. Lancez 'npm.cmd install' pour activer HTTPS.");
  }

  if (credentials) {
    const httpsServer = https.createServer(credentials, app);
    httpsServer.listen(PORT, '0.0.0.0', () => {
      console.log('==========================================================');
      console.log('🔒 SERVEUR ANARCHY CHESS HTTPS DÉMARRÉ (Sans Box) 🔒');
      console.log(`👉 Ouvrez : https://localhost:${PORT}`);
      console.log(`👉 Sur le réseau local : https://${getLocalIP()}:${PORT}`);
      console.log('ℹ️  Si le navigateur affiche un avertissement certificat local,');
      console.log('    cliquez sur "Avancé" -> "Continuer vers le site".');
      console.log('==========================================================');
    });
  } else {
    const httpServer = http.createServer(app);
    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log('==========================================================');
      console.log('♟️  SERVEUR ANARCHY CHESS DÉMARRÉ (HTTP) ♟️');
      console.log(`👉 Ouvrez : http://localhost:${PORT}`);
      console.log(`👉 Sur le réseau local : http://${getLocalIP()}:${PORT}`);
      console.log('==========================================================');
    });
  }
}

startServer();