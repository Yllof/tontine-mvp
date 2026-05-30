# Tontine MVP

Application de gestion de tontine (épargne rotative) pour le Togo.
Stack : React 18 + Vite + Tailwind · Node.js + Express + better-sqlite3.

## Lancement rapide

```bash
# Terminal 1 — Backend
cd ~/Documents/Tontine/tontine-mvp/backend
npm install
node seed.js     # initialise la base + démo (6 membres, 3 cycles)
node index.js    # API → http://localhost:4000

# Terminal 2 — Frontend
cd ~/Documents/Tontine/tontine-mvp/frontend
npm install
npm run dev      # UI → http://localhost:5173
```

Le frontend proxifie `/api` et `/uploads` vers `http://localhost:4000`.

---

## Tester sur votre téléphone (PWA)

1. Assurez-vous que téléphone et ordinateur sont sur le **même réseau WiFi**.
2. Trouvez votre IP locale :
   - **Mac** : `ifconfig | grep "inet " | grep -v 127.0.0.1`
   - **Windows** : `ipconfig` → « Adresse IPv4 »
3. Ouvrez sur votre téléphone :
   ```
   http://VOTRE_IP:5173
   ```
4. Pour installer en app native :
   - **iOS Safari** : Partager → **Sur l'écran d'accueil**
   - **Android Chrome** : Menu ⋮ → **Installer l'application**

> **Conseil** : Pour une installation PWA plus fiable (surtout iOS), utilisez le build de production :
> ```bash
> cd frontend && npm run build && npm run preview
> # Ouvrir http://VOTRE_IP:4173 sur le téléphone
> ```

---

## Intégration FedaPay (paiement réel)

1. Créez un compte sandbox sur [app.fedapay.com](https://app.fedapay.com)
2. Récupérez votre clé sandbox → **Dashboard → API Keys**
3. Créez `backend/.env` depuis `.env.example` :
   ```bash
   cp backend/.env.example backend/.env
   # Puis éditez .env
   ```
   ```env
   PAYMENT_MODE=fedapay
   FEDAPAY_SECRET_KEY=sk_sandbox_xxxxxxxxxxxx
   FEDAPAY_ENV=sandbox
   APP_URL=http://localhost:4000
   ```
4. Redémarrez le backend — le bouton "Mobile" dans les cycles proposera désormais FedaPay.

**Webhooks en dev local** (pour recevoir les confirmations automatiques) :
```bash
# Installez ngrok si besoin : https://ngrok.com
ngrok http 4000
# Copiez l'URL ngrok (ex: https://abc123.ngrok.io)
# Mettez APP_URL=https://abc123.ngrok.io dans .env
# Configurez https://abc123.ngrok.io/api/payments/webhook dans votre dashboard FedaPay
```

Sans ngrok, le statut se met à jour manuellement via le bouton **"Vérifier statut"** dans le cycle (polling toutes les 10s tant qu'un paiement est en attente).

---

## Fonctionnalités

| Fonctionnalité | Détail |
|---|---|
| **Groupes** | Nom, montant XOF, fréquence (weekly/monthly), date de début |
| **Membres KYC** | Nom, téléphone +228, pièce d'identité, photo · statuts actif/suspendu/en attente |
| **Ordre de passage** | Drag-and-drop + boutons ↑↓ · tirage Fisher-Yates · rotation sans doublon |
| **Cotisations** | Collecté / attendu / manquant / taux % par cycle |
| **Paiement mobile** | MockProvider (dev) · FedaPay sandbox · FloozProvider · TMoneyProvider |
| **Rappels** | J-3, J-1, J-jour · cron 09h00 · déclenchement manuel |
| **Dashboard** | Ring de progression, cagnotte, bénéficiaire, stats globales |
| **Export CSV** | Rapport complet par cycle |
| **PWA** | Service worker Workbox, offline fallback, manifest, installable |

---

## API principale

| Méthode | Endpoint | Description |
|---|---|---|
| GET | `/api/groups` | Liste des groupes |
| POST | `/api/groups` | Créer un groupe |
| GET | `/api/groups/:id` | Détail + membres + cycles |
| GET | `/api/groups/:id/summary` | Stats dashboard |
| POST | `/api/groups/:id/shuffle` | Tirage aléatoire |
| POST | `/api/groups/:id/reorder` | Réordonner (`{order:[...ids]}`) |
| POST | `/api/members` | Créer membre (multipart + photo) |
| PATCH | `/api/members/:id` | Modifier membre |
| POST | `/api/cycles` | Créer le cycle suivant (`{group_id}`) |
| GET | `/api/cycles/:id` | Détail d'un cycle |
| GET | `/api/cycles/:id/export` | Export CSV |
| POST | `/api/cycles/:id/payout` | Marquer versé |
| POST | `/api/contributions/:id/mark-paid` | Marquer payé manuellement |
| POST | `/api/payments/initiate` | Initier paiement (`{contribution_id, provider}`) |
| GET | `/api/payments/:id/status` | Vérifier statut (live FedaPay check) |
| POST | `/api/payments/webhook` | Webhook FedaPay |
| POST | `/api/payments/callback` | Simuler callback (dev) |
| POST | `/api/reminders/send` | Rappel manuel |
| POST | `/api/reminders/process` | Traiter rappels dus |

---

## Schéma SQLite

Tables : `groups`, `members`, `cycles`, `contributions`, `payments`, `reminders`
Voir [backend/db.js](backend/db.js).

## Données de démonstration

`node seed.js` crée :
- 1 groupe « Tontine Famille Lomé » (mensuel, 25 000 FCFA)
- 6 membres (dont 1 en attente de KYC)
- 3 cycles clôturés entièrement payés + 1 cycle en cours (2/6 payés)
- Rappels planifiés pour le cycle en cours

---

## Structure du projet

```
tontine-mvp/
├── backend/
│   ├── index.js              # Express + cron
│   ├── db.js                 # Schéma SQLite
│   ├── seed.js               # Données de démo
│   ├── .env.example          # Variables d'environnement
│   ├── providers/
│   │   ├── MockProvider.js   # Confirmation instantanée
│   │   ├── FedaPayProvider.js# FedaPay sandbox/production
│   │   ├── FloozProvider.js  # Stub Flooz Togo
│   │   └── TMoneyProvider.js # Stub TMoney Togo
│   ├── routes/               # groups / members / cycles / contributions / payments / reminders
│   └── services/
│       └── reminderService.js
└── frontend/
    ├── public/
    │   ├── icons/icon.svg    # Icône PWA
    │   └── offline.html      # Page hors-ligne
    └── src/
        ├── components/       # Layout, Avatar, Badge, Modal, ProgressRing, Skeleton
        └── pages/            # Dashboard, Groups, GroupDetail, CycleDetail, Reminders
```
