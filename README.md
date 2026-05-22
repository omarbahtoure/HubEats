# HubEats-Back-office admin

Dashboard d'administration (React + Vite + TypeScript) consommant l'API BFF documentée dans `BACKEND-FOR-FRONTEND-AI.md`.

## Démarrage

```powershell
npm install
npm run dev
```

Ouvrir http://localhost:5173

## Rôles et accès web

| Rôle | Back-office | Périmètre |
|------|:-----------:|-----------|
| **CLIENT** | Non | App mobile client |
| **COURIER** | Non | App mobile livreur |
| **STAFF** | Oui (limité) | Commandes, menu |
| **ADMIN** | Oui (manager) | Restaurant, suivi, exports-pas flags / maintenance technique |
| **SUPER_ADMIN** | Oui (complet) | Technique : flags, audit, maintenance services |

La matrice détaillée est dans [`src/config/rbac.ts`](src/config/rbac.ts).

Comptes seed dev : `admin@test.com`, `superadmin@test.com`, `staff@test.com` (si créé côté back)-mot de passe `password123`.  
`user@test.com` (CLIENT) et `courier@test.com` (COURIER) sont **refusés** à la connexion web.

## Variables d'environnement

| Fichier | Usage |
|---|---|
| `.env.development` | API / WS local |
| `.env.production` | URLs prod |

Lecture via [`src/config/env.ts`](src/config/env.ts)-jamais d'URL hardcodée.

## Identifiant utilisateur

Côté front : **`userEmail`** (mappé depuis `email` API).
