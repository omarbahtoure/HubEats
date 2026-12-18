# HubEats  -  Back-office Admin

Console d'administration web pour **HubEats**, plateforme de commande pour
restaurant (dev + production réelle). Consomme l'API api-backend-microservice documentée dans
le Readme côté backend Spring Boot microservices.

> **Public visé** : STAFF (cuisine), ADMIN (manager du restaurant),
> SUPER_ADMIN (tech/ops). Les rôles `CLIENT` et `COURIER` sont **refusés**
> à la connexion web (ils ont leurs apps mobiles dédiées).

## Écosystème HubEats

HubEats est une marketplace de livraison de repas (Projet de Fin d'Année, ENIAD Berkane) : clients, restaurants et livreurs sur une plateforme de **9 microservices** Spring Boot (Spring Cloud Gateway, Eureka, RabbitMQ), avec suivi temps réel par WebSocket, résilience (Resilience4j), observabilité (Prometheus, Grafana) et conteneurisation Docker.

| Brique | Rôle |
|---|---|
| **Back-office admin** (ce dépôt) | React + TypeScript : cuisine, gestion du restaurant, supervision |
| [`restaurant-identity-service`](https://github.com/omarbahtoure/restaurant-identity-service) | Authentification, comptes, JWT RS256, rôles (RBAC) |
| API microservices | Commandes, paiements, livraisons, notifications (dépôt privé) |
| Application mobile | Flutter, clients et livreurs (dépôt privé) |

---

## Sommaire

1. [Démarrage rapide](#démarrage-rapide)
2. [Stack technique](#stack-technique)
3. [Architecture front ↔ BFF](#architecture-front--bff)
4. [Structure du projet](#structure-du-projet)
5. [Rôles & RBAC](#rôles--rbac)
6. [Pages disponibles](#pages-disponibles)
7. [Conventions clés](#conventions-clés)
8. [Système d'icônes custom](#système-dicônes-custom)
9. [Internationalisation (FR / EN / AR)](#internationalisation-fr--en--ar)
10. [Thème clair / sombre](#thème-clair--sombre)
11. [PWA](#pwa)
12. [Temps réel (WebSocket)](#temps-réel-websocket)
13. [Notifications & son](#notifications--son)
14. [Variables d'environnement](#variables-denvironnement)
15. [Comptes seed dev](#comptes-seed-dev)
16. [Scripts npm](#scripts-npm)
17. [Déploiement](#déploiement)
18. [CI/CD](#cicd)
19. [Conventions de commit](#conventions-de-commit)
20. [Troubleshooting](#troubleshooting)
21. [Documentation complémentaire](#documentation-complémentaire)

---

## Démarrage rapide

```powershell
npm install
npm run dev
```

Ouvrir <http://localhost:5173>.

Le BFF doit tourner localement (par défaut `http://localhost:8080`)  -  voir
`.env.development` pour l'URL exacte.

---

## Stack technique

| Catégorie | Choix |
|---|---|
| Framework | **React 19** + **TypeScript strict** |
| Bundler | **Vite 6** + `vite-plugin-pwa` (Workbox) |
| Styles | **Tailwind CSS 3** + CSS variables (HSL theme tokens) + `class-variance-authority` |
| Animations | **Framer Motion 12** (parcimonieux  -  pas de motion gratuite) |
| Server state | **TanStack Query v5** (caching, optimistic updates, refetchInterval) |
| UI state | **Zustand 5** (auth, sidebar, orders feed) |
| Forms | **React Hook Form** + **Zod** (`@hookform/resolvers`) |
| Charts | **Recharts** (Area, Pie/Donut, Bar) |
| Routing | **react-router-dom v7** |
| HTTP | **axios** avec intercepteur JWT + auto-refresh |
| Notifications UI | **react-hot-toast** |
| Audio | **Web Audio API** (sons synthétisés, pas de MP3) |
| Drag & drop | **HTML5 natif** (Kanban cuisine) |
| Icônes | **Lucide React** + pack PNG custom (`/icone_personaliser/`) |
| Dates | **date-fns** + `date-fns-tz` |

---

## Architecture front ↔ BFF

Le back-office ne parle **jamais** directement aux microservices Spring Boot.
Il passe systématiquement par le **BFF** (Back-end For Frontend) qui agrège,
filtre et adapte les réponses pour le web.

```
   ┌─────────────────────────┐
   │  Back-office (ce repo)  │
   │  React 19 + Vite        │
   │  axios + WebSocket      │
   └──────────┬──────────────┘
              │  HTTPS (REST)  +  WSS (events)
              ▼
   ┌─────────────────────────┐
   │   BFF  -  Spring Boot     │
   │   port 8080             │
   │   JWT RS256 auth        │
   └──────────┬──────────────┘
              │  Feign sync  +  RabbitMQ events
              ▼
   ┌────────────────────────────────────────────────────────┐
   │  Microservices :                                       │
   │  identity (auth + Google + reset password)             │
   │  catalog · order · stock · expense · flags · audit     │
   │  notification (email reset password, push, in-app)     │
   └────────────────────────────────────────────────────────┘

   Flow async (forgot password) :
   identity-service ──[event auth.password-reset-requested]──▶ RabbitMQ
                                                                 │
                                            notification-service ◀┘
                                            envoie l'email avec lien
                                            <FRONTEND_RESET_URL>?token=…
```

### Flux d'authentification

L'`identity-service` expose **3 modes de connexion** + un cycle de vie
token complet :

#### 1. Login classique (email / password)

1. `POST /api/v1/auth/login` → `{ accessToken, refreshToken, user }`
2. Tokens stockés dans `localStorage` (clés `hub_at` / `hub_rt`)
3. Intercepteur axios (`src/api/client.ts`) injecte `Authorization: Bearer …`
4. Sur **401**, intercepteur tente `POST /api/v1/auth/refresh` automatiquement,
   rejoue la requête, ou redirige vers `/login` si le refresh échoue
5. La connexion **WebSocket** transmet le JWT au handshake
6. `POST /api/v1/auth/logout` à la déconnexion (révoque le refresh token, idempotent)

#### 2. Login Google (OpenID Connect)

```
Front (Google Identity Services)
   │  obtient un ID Token JWT signé par Google
   ▼
POST /api/v1/auth/google { idToken }
   │  identity-service vérifie : signature, iss, aud, exp
   │  si email_verified=true ET user existe → lie le google_sub
   │  sinon → crée un nouveau user (authProvider=GOOGLE, password=null)
   ▼
AuthResponse (même format que /login)
```

- Côté front : intégrer **Google Identity Services** (`accounts.google.com/gsi/client`)
  et appeler `loginWithGoogle(idToken)` du module `src/api/auth.ts`
- Variable d'env requise : `VITE_GOOGLE_CLIENT_ID` (mêmes valeurs que côté
  back, format `xxx.apps.googleusercontent.com`)
- Le bouton "Continuer avec Google" vit dans `LoginPage`
- ⚠ Si `GOOGLE_CLIENT_ID` côté back est vide, l'endpoint renvoie 503 →
  désactiver le bouton ou afficher un message clair

#### 3. Forgot / Reset password

```
[Étape 1 — demande de reset]
LoginPage → "Mot de passe oublié ?"
  │
  ▼
POST /api/v1/auth/forgot-password { email }
  → 204 systématique (anti-énumération de comptes)
  → identity-service publie l'event RabbitMQ : auth.password-reset-requested
  → notification-service consomme et envoie le mail (Mailpit/Mailgun)
  → contenu du mail : lien vers FRONTEND_RESET_URL?token=<uuid>

[Étape 2 — application du nouveau password]
Utilisateur clique sur le lien → ouvre /reset-password?token=…
  │
  ▼
ResetPasswordPage parse le query param → appelle :
POST /api/v1/auth/reset-password { token, newPassword }
  → 204 si OK : password mis à jour, TOUTES les sessions révoquées
  → 400 si token expiré / déjà utilisé / invalide
```

**À retenir côté front** :

- `FRONTEND_RESET_URL` (back) doit pointer vers `<host>/reset-password`
- TTL du token : 15 min par défaut (configurable côté back)
- One-shot : le token est invalidé après usage (`used_at`)
- Les users `GOOGLE` purs (sans password local) ne reçoivent pas de mail
  → réponse 204 silencieuse, pas d'erreur affichée à l'utilisateur

### Endpoints `identity-service` côté front

| Endpoint | Module front | Fonction |
|---|---|---|
| `POST /api/v1/auth/login` | `src/api/auth.ts` | `login(email, password)` |
| `POST /api/v1/auth/refresh` | `src/api/auth.ts` | `refreshTokens()` (intercepteur axios) |
| `POST /api/v1/auth/logout` | `src/api/auth.ts` | `logout()` |
| `POST /api/v1/auth/forgot-password` | `src/api/auth.ts` | `requestPasswordReset(email)` |
| `POST /api/v1/auth/reset-password` | `src/api/auth.ts` | `resetPassword(token, newPassword)` |
| `POST /api/v1/auth/google` | `src/api/auth.ts` | `loginWithGoogle(idToken)` |
| `GET  /api/v1/users/me` | `src/api/auth.ts` | `getMe()` |

### Découpage `src/api/`

Chaque domaine BFF = un fichier (`orders.ts`, `stocks.ts`, …). Convention :

- Fonctions nommées `getX`, `createX`, `updateX`, `deleteX`, `listX`
- Toujours typer le retour avec les types DTO de `src/api/types.ts`
- Normaliser les réponses arrays (le BFF a parfois renvoyé `{total: N}`
  au lieu de `[]`  -  voir `filterOrders`, `getDashboardExpenses` pour le
  pattern défensif avec `Array.isArray` + fallback `Object.entries`)

---

## Structure du projet

```
src/
├── api/              # Couche HTTP par domaine (1 fichier = 1 ressource)
│   ├── client.ts     # axios instance + intercepteurs JWT
│   ├── auth.ts
│   ├── dashboard.ts
│   ├── orders.ts
│   ├── menu.ts
│   ├── stocks.ts
│   ├── supplements.ts
│   ├── expenses.ts
│   ├── users.ts
│   ├── notifications.ts
│   ├── flags.ts
│   ├── maintenance.ts
│   ├── audit.ts
│   └── types.ts      # Types DTO partagés (Role, OrderStatus, etc.)
│
├── components/
│   ├── ui/           # Primitives DS (Button, Card, Dialog, Input, …)
│   ├── shared/       # Composants transverses (MetricCard, ThemeToggle, …)
│   ├── layout/       # AppLayout, Sidebar, Topbar
│   ├── icons/        # CustomIcon.tsx (rendu PNG mask/image)
│   ├── orders/       # KitchenView, OrderKitchenCard, OrderTimeline, …
│   ├── stocks/       # StockFormDialog, MovementDialog, MovementsHistoryDialog
│   ├── menu/         # SupplementsManagerDialog, SupplementsCountBadge
│   ├── expenses/     # ExpenseFormDialog, ExpensesByCategoryChart
│   ├── flags/        # FlagCard
│   ├── dashboard/    # RevenueChart, TopItemsChart, StatusDonutChart
│   └── ErrorBoundary.tsx
│
├── config/
│   ├── env.ts        # Lecture .env (jamais d'URL hardcodée)
│   └── rbac.ts       # Matrice de rôles + helpers (hasPermission, …)
│
├── hooks/            # useAuth, useTheme, useLocalStorage, useNewOrderAlert, …
├── i18n/             # fr.json, en.json, ar.json + t() helper + RTL
├── lib/              # cn, format (prix/dates), audio, order-numbering,
│                     # lucide-custom (wrapper PNG ↔ Lucide), schemas (Zod), …
├── pages/            # 1 page = 1 route
├── stores/           # Zustand stores (auth, orders-feed, ui)
├── styles/
│   └── globals.css   # Tokens HSL + dark mode overrides centralisés
├── App.tsx           # Router + guards
└── main.tsx          # Bootstrap (QueryClient, providers)
```

---

## Rôles & RBAC

| Rôle | Back-office | Périmètre |
|------|:-----------:|-----------|
| `CLIENT` | Non | App mobile client |
| `COURIER` | Non | App mobile livreur |
| `STAFF` | Oui (limité) | Commandes, menu (CRUD plats), mouvements stock |
| `ADMIN` | Oui (manager) | Restaurant complet : stocks, dépenses, users, exports CSV |
| `SUPER_ADMIN` | Oui (complet) | Tout ADMIN + flags, audit log, maintenance services |

La matrice fine vit dans **[`src/config/rbac.ts`](src/config/rbac.ts)** :

- `ROUTE_ACCESS`  -  droit d'accéder à une route
- `PERMISSIONS`  -  capacités fines (`exportCsv`, `stocksDelete`, `featureFlags`, …)
- `hasPermission(role, 'exportCsv')`  -  helper utilisé dans les pages pour
  conditionner boutons / exports
- `getNavItemsForRole(role)`  -  filtre la sidebar
- `getDefaultHome(role)`  -  redirection post-login (`STAFF` → `/orders`, sinon `/dashboard`)

Le routeur (`App.tsx`) wrappe chaque page dans un `<RouteGuard>` qui
redirige vers `/access-denied` si le rôle n'est pas autorisé.

---

## Pages disponibles

| Route | Composant | Rôles | Description |
|---|---|---|---|
| `/login` | `LoginPage` | public | Connexion email/password + bouton **"Continuer avec Google"** + lien **"Mot de passe oublié ?"** + feedback erreur visuel |
| `/forgot-password` | `ForgotPasswordPage` | public | Formulaire email → `POST /auth/forgot-password`. Affiche une confirmation neutre (204 systématique côté back, anti-énumération) |
| `/reset-password` | `ResetPasswordPage` | public | Page atterrissage du lien email. Parse `?token=…`, formulaire nouveau password + confirmation → `POST /auth/reset-password`. Toutes les sessions actives sont révoquées après succès |
| `/dashboard` | `DashboardPage` | ADMIN, SUPER_ADMIN | 4 KPI (CA jour/mois, panier moyen, marge), revenue chart 30j, top items, donut statuts, widget dépenses, santé stocks |
| `/orders` | `OrdersPage` | tous | Toggle **Liste** ↔ **Cuisine** (Kanban 3 colonnes PAID/PREPARING/READY drag & drop), filtres avancés (date, montant, tri), recherche par **N° séquentiel** (`N°0042`) ou UUID, drawer timeline détaillée, dialog annulation avec motif |
| `/menu` | `MenuPage` | tous | CRUD plats avec image, soft delete, dialog suppléments lié au plat |
| `/stocks` | `StocksPage` | ADMIN, SUPER_ADMIN (delete = SUPER_ADMIN) | CRUD stocks + 4 types de mouvements (IN / OUT / ADJUSTMENT / WASTE) + historique + alertes seuil bas (refetch 60s) |
| `/expenses` | `ExpensesPage` | ADMIN, SUPER_ADMIN | CRUD dépenses + 4 KPI + donut par catégorie + filtres + export CSV |
| `/users` | `UsersPage` | ADMIN, SUPER_ADMIN | Recherche nom/téléphone, filtre rôle, actions admin (block / promote / delete) |
| `/notifications-admin` | `NotificationsAdminPage` | tous | 3 sections : test push device, broadcast multi-rôles, gestion topics |
| `/flags` | `FlagsPage` | SUPER_ADMIN | CRUD feature flags + WS live (LiveDot), cache partagé avec `/maintenance` |
| `/audit` | `AuditLogPage` | SUPER_ADMIN | Journal d'audit avec diff lisible + détail JSON, filtres avancés |
| `/maintenance` | `MaintenancePage` | SUPER_ADMIN | Toggle services en maintenance (préfixe `maintenance.*` des flags). SUPER_ADMIN bypass son propre filtre |
| `/profile` | `ProfilePage` | tous | Identité + préférences notifications + devices enregistrés |

> Les pages sans route (`PlaceholderPage`, `NotFoundPage`, `AccessDeniedPage`,
> `MaintenanceModePage`) gèrent les états systèmes.

---

## Conventions clés

### Identifiant utilisateur

Côté front, le canonical est **`userEmail`** (mappé depuis `email` API au
moment du parsing). Aucune utilisation directe de `id` numérique dans les
composants.

### Couleurs (Italian Touch DS)

| Token | Hex | Usage |
|---|---|---|
| `verde` | `#009246` | Primaire (succès, actif) |
| `bianco` | `#FFFFFF` | Surfaces (light) |
| `rosso` | `#CE2B37` | Danger, alertes critiques |
| `nero` | `#1A1A1A` | Texte principal, surfaces dark |
| `grigio-{50…900}` | échelle gris neutre | Bordures, fonds, textes secondaires |

Les variantes `light` / `dark` (ex. `verde-light`, `rosso-dark`) sont définies
dans `tailwind.config.ts`.

### Pas de "motion IA"

- **Pas de** `animate-pulse` infini, glow permanent, particles, sparkles sans raison
- Les animations existent uniquement quand elles ont un sens sémantique :
  - Apparition d'une nouvelle commande (`useNewOrderAlert`)
  - Transition active de la sidebar (`layoutId="active-nav-bg"`)
  - Drag & drop cuisine

### Ombres quasi-nulles

- Light mode : alpha `0.03–0.05`
- Dark mode : aucune ombre
- Exception : `shadow-verde` / `shadow-rosso` à alpha `0.15` pour les CTA

---

## Système d'icônes custom

Le projet utilise un **wrapper "drop-in"** autour de `lucide-react` :

### `src/components/icons/CustomIcon.tsx`

Composant bas-niveau qui rend un PNG depuis `public/icone_personaliser/` :

- Mode **`image`** (défaut)  -  affiche le PNG avec ses couleurs natives
- Mode **`mask`**  -  utilise `mask-image` + `currentColor` pour hériter de
  `text-verde`, `text-rosso`, `dark:text-*`, etc.
- Prop **`zoom`** (défaut `1.35`)  -  scale interne pour compenser la marge
  transparente des PNG source
- Respecte les classes Tailwind `h-X w-X` si présentes, sinon utilise `size`

### `src/lib/lucide-custom.tsx`

Re-export complet de `lucide-react`, avec override pour chaque icône qui a
un PNG équivalent :

```tsx
// Avant
import { Bell, Wallet } from 'lucide-react';

// Après (rien d'autre à changer)
import { Bell, Wallet } from '@/lib/lucide-custom';
```

Gère aussi les typos de noms de fichiers : `ChevronRigh.png → ChevronRight`,
`Historique.png → History`, `Userplus.png → UserPlus`, etc.

### Ajouter une nouvelle icône PNG

1. Déposer `MonIcone.png` dans `public/icone_personaliser/`
2. Ajouter dans `src/lib/lucide-custom.tsx` :
   ```tsx
   export const MonIcone = makePngIcon('MonIcone');
   ```
3. Importer : `import { MonIcone } from '@/lib/lucide-custom';`

---

## Internationalisation (FR / EN / AR)

- Fichiers : `src/i18n/{fr,en,ar}.json`
- Helper : `t('clef.imbriquee')` avec fallback chain
  **active → fr → clé brute**
- Sélecteur : `LocaleSwitcher` dans la Topbar
- **RTL automatique** pour `ar` (le `<html dir="…">` est ajusté côté
  bootstrap)

---

## Thème clair / sombre

Le mode est piloté centralement via **CSS variables** dans
[`src/styles/globals.css`](src/styles/globals.css)  -  pas besoin de patcher
chaque composant.

```css
:root        { --bg-page: 0 0% 98%;  --bg-surface: 0 0% 100%; ... }
.dark        { --bg-page: 0 0% 6%;   --bg-surface: 0 0% 9%;   ... }
html .bg-bianco { background-color: hsl(var(--bg-surface)); }
html .text-nero { color: hsl(var(--text-base)); }
```

- Toggle : `ThemeToggle` (Topbar)  -  light / dark / system
- Persistance : `localStorage`
- Écoute du changement système : `window.matchMedia('(prefers-color-scheme: dark)')`

---

## PWA

Configurée via `vite-plugin-pwa` (Workbox) :

- Manifest avec icônes HubEats (drapeau italien splash)
- Service Worker précache des assets statiques
- **Bypass** sur les chemins `/api` et `/ws` (jamais cachés)
- Prompt d'installation : `InstallPwaPrompt`

---

## Temps réel (WebSocket)

- Connexion JWT-authentifiée (`/ws`) ouverte au login
- Indicateur visuel : `WsStatusIndicator` dans la Topbar
- Events :
  - **Nouvelle commande** → glow + bip dans `OrdersPage`, toast custom
  - **Flag changé** → invalidation du cache `['flags', 'admin-list']` → MAJ
    instantanée de `/flags` ET `/maintenance`

---

## Notifications & son

- **5 profils de son synthétisés** (Web Audio API) : `chime`, `ding`,
  `bell`, `notif`, `drum`  -  aucun MP3 téléchargé
- Sélecteur : `SoundToggle` (popover dans Topbar) avec preview + bouton
  "Simuler une nouvelle commande" pour tester
- Préférences stockées par utilisateur (back) + cache `localStorage`
- Toast `react-hot-toast` custom (`NewOrderToast`) avec deep link `/orders/:id`

---

## Variables d'environnement

Lecture centralisée dans **[`src/config/env.ts`](src/config/env.ts)**  -  ne
**jamais** lire `import.meta.env` directement ailleurs.

| Fichier | Usage |
|---|---|
| `.env.development` | URLs API / WS local (bind sur 8080 par défaut) |
| `.env.production` | URLs prod (à configurer avant build) |

### Variables disponibles

| Variable | Obligatoire | Description |
|---|:---:|---|
| `VITE_API_BASE` | ✔ | URL HTTPS du BFF (ex : `http://localhost:8080` en dev) |
| `VITE_WS_BASE` | ✔ | URL WebSocket (`ws://` en dev, `wss://` en prod) |
| `VITE_GOOGLE_CLIENT_ID` | ⚠ | Client ID OAuth Google (`xxx.apps.googleusercontent.com`). Doit être identique à celui configuré côté `identity-service`. Vide ⇒ bouton "Continuer avec Google" désactivé sur la `LoginPage` |

> Pour obtenir le `GOOGLE_CLIENT_ID` : [Google Cloud Console](https://console.cloud.google.com/)
> → Credentials → OAuth client ID → Web application. Ajouter l'origin
> `http://localhost:5173` (dev) et l'origin de prod en "Authorized JavaScript origins".

---

## Comptes seed dev

Si le back est en mode dev avec les seeds activés :

| Email | Rôle | Mot de passe |
|---|---|---|
| `superadmin@test.com` | SUPER_ADMIN | `password123` |
| `admin@test.com` | ADMIN | `password123` |
| `staff@test.com` | STAFF | `password123` |
| `user@test.com` | CLIENT |  -  *refusé sur le web* |
| `courier@test.com` | COURIER |  -  *refusé sur le web* |

---

## Scripts npm

| Commande | Effet |
|---|---|
| `npm run dev` | Vite dev server (HMR) sur port 5173 |
| `npm run build` | `tsc -b` puis build de production (`dist/`) |
| `npm run preview` | Sert le build de prod localement |
| `npm run lint` | ESLint sur tout `src/` |

---

## Notes pour les contributeurs

- **Strict TS** : pas de `any` implicite, pas de `// @ts-ignore` sans
  commentaire
- **PowerShell** : pas de `&&` (utiliser `;` ou des lignes séparées)
- **Pas de git operations automatiques** : le développeur gère ses
  commits / branches lui-même
- **i18n d'abord** : tout nouveau texte UI doit passer par `t('…')` et
  exister dans `fr.json` au minimum
- **RBAC d'abord** : tout nouveau bouton sensible doit passer par
  `hasPermission(role, '…')`

---

## Déploiement

### Build de production

```powershell
npm run build
```

Génère un dossier `dist/` contenant :

- `index.html` + assets hashés (JS / CSS / fonts)
- `manifest.webmanifest` + `sw.js` (PWA / Workbox)
- Icônes (`favicon.svg`, `hubEats.svg`, `icone_personaliser/*`)

**À configurer avant le build prod** : `.env.production` avec les bonnes
URLs `VITE_API_URL` / `VITE_WS_URL`.

### Servir le build

| Option | Commande / config |
|---|---|
| Aperçu local | `npm run preview` (port 4173) |
| Nginx | `root /var/www/hubeats-admin/dist;` + fallback SPA `try_files $uri /index.html;` |
| Caddy | `try_files {path} /index.html` + `header Cache-Control "public, max-age=31536000, immutable"` sur `/assets/*` |
| **Docker** | Voir section [Docker](#docker) ci-dessous (image multi-stage prête à l'emploi) |

### Docker

Le repo fournit une stack Docker production-ready :

| Fichier | Rôle |
|---|---|
| `Dockerfile` | Build multi-stage `node:20-alpine` → `nginx:1.27-alpine` |
| `nginx.conf` | Config nginx durcie (SPA fallback, cache immutable, no-cache SW, CSP, headers sécu) |
| `.dockerignore` | Exclut `node_modules`, `dist`, `.git`, docs… |
| `docker-compose.yml` | Compose de base (dev/staging — pointe sur `host.docker.internal` par défaut) |
| `docker-compose.prod.yml` | Override prod (URLs requises, logs JSON, restart always, expose sur `127.0.0.1` derrière reverse proxy) |

#### Build & run en local

```powershell
# Build + run en pointant sur le BFF du host (ports 8080 / 8087)
docker compose up --build

# Accès : http://localhost:8081
```

#### Build & run en prod

```bash
# Sur le serveur, après avoir cloné le repo :
VITE_API_BASE=https://api.restaurant-x.ma \
VITE_WS_BASE=wss://realtime.restaurant-x.ma \
HUBEATS_VERSION=v1.0.0 \
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

#### Points clés de la stack Docker

- **Vars VITE_*** sont injectées au **build** (Vite les inline) → changer
  d'environnement = `--build` obligatoire
- Image runtime : **~25 MB** (alpine nginx + dist)
- **Read-only filesystem** + `no-new-privileges` + tmpfs pour `/var/cache/nginx`
- **Healthcheck** sur `/healthz` (endpoint nginx léger)
- Limites : 0.5 CPU, 128 MB RAM (large pour servir du statique)
- En prod : expose sur `127.0.0.1:8081` → reverse proxy Traefik/Caddy/Nginx
  s'occupe du TLS Let's Encrypt et du routage par domaine

### Points d'attention prod

- **Service Worker** : invalider le cache au déploiement (Workbox le fait
  automatiquement grâce à `registerType: 'autoUpdate'`)
- **CORS** : le BFF doit autoriser l'origine du back-office
- **HTTPS obligatoire** pour la PWA (sauf `localhost`)
- **Headers de sécurité** recommandés : `Content-Security-Policy`,
  `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`

---

## CI/CD

**Pas encore configuré** dans ce repo. Structure recommandée si tu ajoutes
GitHub Actions :

```yaml
# .github/workflows/ci.yml
name: CI
on: [pull_request, push]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm run build
```

Pour le déploiement (selon ton infra) :

- **VPS / Nginx** : SSH + `rsync dist/ user@host:/var/www/...`
- **Vercel / Netlify** : auto sur push `main` (zero config)
- **Docker / k8s** : push image vers ton registry, déploiement via Helm
  ou Argo CD

---

## Conventions de commit

Format **Conventional Commits** (compatible avec l'auto-générateur de
changelog) :

```
<type>(<scope optionnel>): <résumé impératif court>

<corps optionnel : pourquoi, pas comment>

<footer optionnel : BREAKING CHANGE: …, Closes #42>
```

### Types utilisés

| Type | Quand |
|---|---|
| `feat` | Nouvelle fonctionnalité utilisateur |
| `fix` | Correction de bug |
| `refactor` | Réorganisation sans changer le comportement |
| `style` | Mise en forme (Tailwind, indent)  -  pas de logique |
| `docs` | README, JSDoc, commentaires |
| `chore` | Maintenance (deps, config build) |
| `perf` | Amélioration de performance mesurable |
| `test` | Ajout / modif de tests |
| `i18n` | Ajout / modif de traductions |

### Exemples

```
feat(orders): vue Kanban cuisine avec drag & drop natif
fix(stocks): data.filter crash quand le BFF renvoie {total: N}
refactor(icons): wrapper lucide-custom drop-in pour PNG perso
docs(readme): section déploiement + CI/CD
i18n(ar): ajout 18 clés manquantes orders.advanced.*
```

### Scopes courants

`auth`, `orders`, `menu`, `stocks`, `expenses`, `users`, `flags`,
`audit`, `maintenance`, `dashboard`, `notifications`, `icons`,
`theme`, `i18n`, `rbac`, `pwa`, `ws`.

---

## Troubleshooting

### `data.filter is not a function`

Le BFF a renvoyé un objet `{total: N}` au lieu d'un array (cas Java `Map`
sérialisé). Vérifier que l'appel passe par un helper qui fait :

```ts
if (Array.isArray(data)) return data;
return Object.entries(data).map(([k, v]) => ({ ... }));
```

Voir `filterOrders` et `getDashboardExpenses` pour la référence.

### Caractères français cassés (`é → Ã©`)

Mojibake UTF-8 → Windows-1252. Cause typique : un script PowerShell qui
lit un fichier sans préciser `-Encoding UTF8` puis le réécrit. Fix
référence dans l'historique git : lire en UTF-8, encoder en cp1252,
re-décoder en UTF-8, écrire **sans BOM** via :

```powershell
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText($path, $fixed, $utf8NoBom)
```

### `401` en boucle après login

L'intercepteur tente un refresh  -  si le refresh token est expiré ou
invalide, ça redirige vers `/login`. Vérifier :

1. `localStorage.getItem('hub_rt')` existe
2. Le BFF accepte ton refresh token (vérifier le ttl côté `auth-service`)
3. Les horloges client / serveur sont synchrones (JWT `exp`)

### Icône PNG cassée dans la sidebar

Le PNG attendu n'existe pas dans `public/icone_personaliser/`. Vérifier :

1. Le nom du fichier (sensible à la casse sous Linux)
2. La déclaration dans `src/lib/lucide-custom.tsx` (`makePngIcon('NomExact')`)
3. Le mapping dans `src/components/layout/Sidebar.tsx`

### Maintenance bloque même le SUPER_ADMIN

Sécurité : le `MaintenanceGuard` doit **bypasser** SUPER_ADMIN. Si tu es
bloqué, te déconnecter via la page `MaintenanceModePage` qui propose un
logout explicite.

### Service Worker ne s'invalide pas

Le navigateur garde l'ancien SW. En dev : DevTools → Application →
Service Workers → "Unregister" + Cmd+Shift+R. En prod : Workbox gère
`registerType: 'autoUpdate'` mais le client doit recharger la page.

### "Continuer avec Google" → erreur 401 / 503

- **401** : email pas vérifié côté Google **ou** un compte LOCAL existe
  déjà avec ce même email sans `email_verified=true`. Cas attendu (sécu) —
  l'utilisateur doit se connecter en email/password puis lier Google plus tard.
- **503** : `GOOGLE_CLIENT_ID` est vide côté `identity-service`. Vérifier
  la variable d'env côté back. Côté front, l'absence de
  `VITE_GOOGLE_CLIENT_ID` doit déjà désactiver le bouton (UX préventive).

### Email de reset password jamais reçu

Vérifier dans l'ordre :

1. Le compte est-il bien `LOCAL` (pas `GOOGLE`) ? Un user Google pur ne
   reçoit pas de mail (réponse 204 silencieuse côté back).
2. `notification-service` consomme-t-il bien la queue
   `notification.password-reset-requested` ? (vérifier les logs)
3. En dev, ouvrir **Mailpit UI** : <http://localhost:8025>
4. En prod : vérifier `MAILGUN_DOMAIN` / `MAILGUN_API_KEY` côté notif

### Token de reset expiré / invalide

- TTL : 15 min par défaut. Au-delà → demander un nouveau lien.
- One-shot : si le token a déjà été utilisé (`used_at` posé), il est
  invalide même dans le TTL → demander un nouveau lien.
- Vérifier que le query param `?token=` est bien transmis tel quel
  (attention au double-decode si reverse proxy entre les deux).

---

## Documentation complémentaire

Tous les documents de référence vivent dans `docs/` (ignorés par Docker) :

| Fichier | Contenu |
|---|---|
| [`docs/BACKEND-FOR-FRONTEND-AI.md`](docs/BACKEND-FOR-FRONTEND-AI.md) | Contrat BFF complet : endpoints REST, DTOs, codes d'erreur, WS events |
| [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) | Italian Touch DS : palette, typo, composants, tokens HSL |
| [`docs/ICONS-INVENTORY.md`](docs/ICONS-INVENTORY.md) | Inventaire des 110+ icônes (Lucide + pack PNG custom) avec usage par page |
| [`docs/PROMPT-DASHBOARD-FRONT.md`](docs/PROMPT-DASHBOARD-FRONT.md) | Prompt de référence pour générer / faire évoluer le back-office |
| [`docs/MOBILE-DESIGN-SYSTEM.md`](docs/MOBILE-DESIGN-SYSTEM.md) | DS Flutter mobile (CLIENT + COURIER) — pendant du DS web |
| [`docs/PROMPT-MOBILE-MAQUETTES.md`](docs/PROMPT-MOBILE-MAQUETTES.md) | Prompt pour sessions Claude parallèles générant les maquettes Flutter |

> Ces docs servent de **source de vérité** quand le code et les attentes
> divergent. Si tu modifies un endpoint BFF, mets à jour
> `BACKEND-FOR-FRONTEND-AI.md` dans la foulée.
