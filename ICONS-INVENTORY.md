# 🎨 ICONS INVENTORY — HubEats

> Inventaire complet de **toutes les icônes** utilisées dans HubEats (back-office
> web React + mobile Flutter), avec :
>
> - **Nom sémantique HubEats** : libellé à utiliser dans ton pack custom
> - **Lucide actuel** : nom de l'icône utilisée aujourd'hui (référence design)
> - **Contexte d'usage** : où elle apparaît dans le produit
> - **Métaphore suggérée** : direction de dessin pour rester cohérent
>
> **Style cible** : ligne fine (`strokeWidth: 1.5`), grille 24×24, terminaisons
> rondes (`stroke-linecap: round`, `stroke-linejoin: round`), pas de remplissage
> (sauf cas spéciaux marqués `solid`). Garder un poids visuel uniforme à 24px.

---

## 0. Conventions de nommage

Format : `Hub<Domaine><Sujet>` ou `Hub<Action><Cible>`. Tout en PascalCase.

- `HubDashboard`, `HubMenu`, `HubOrders` — vues principales
- `HubOrderConfirm`, `HubStockIn` — actions métier
- `HubBadgeLive`, `HubBadgeOff` — états/voyants

**Tailles standards** : `16px` (badge / inline), `20px` (nav / action), `24px`
(bouton standard), `28px` (heroes empty state), `48px` (illustrations vides).

---

## 1. Navigation principale (sidebar back-office)

| Sémantique HubEats | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubDashboard` | `LayoutDashboard` / `LayoutGrid` | Sidebar item "Tableau de bord" | 4 carrés en grille, l'un de couleur accent |
| `HubOrders` | `ShoppingBag` / `Inbox` | Sidebar item "Commandes" | Sac de courses ou tickets empilés |
| `HubMenu` | `UtensilsCrossed` / `Utensils` | Sidebar item "Menu" | Fourchette + couteau croisés |
| `HubStocks` | `Package` / `Layers` | Sidebar item "Stocks" | Carton/cube empilé |
| `HubExpenses` | `Receipt` / `Wallet` | Sidebar item "Dépenses" | Ticket de caisse avec ligne perforée |
| `HubUsers` | `Users` | Sidebar item "Utilisateurs" | Silhouette double |
| `HubNotificationsAdmin` | `Megaphone` / `Bell` | Sidebar item "Notifications admin" | Cloche ou porte-voix |
| `HubFlags` | `Flag` | Sidebar item "Feature flags" | Drapeau triangulaire |
| `HubAudit` | `ScrollText` | Sidebar item "Audit" | Rouleau de parchemin avec lignes |
| `HubMaintenance` | `Wrench` | Sidebar item "Maintenance" | Clé à molette |
| `HubProfile` | `User` (avatar) | Lien profil dans Topbar | Cercle + buste |

---

## 2. Actions CRUD universelles

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubActionCreate` | `Plus` | Bouton "Ajouter" / "Nouveau" | Croix verticale + horizontale |
| `HubActionEdit` | `Pencil` | Bouton "Modifier" | Crayon incliné |
| `HubActionDelete` | `Trash2` | Bouton "Supprimer" | Poubelle avec couvercle |
| `HubActionExport` | `Download` | Bouton "Exporter (CSV)" | Flèche descendante vers ligne |
| `HubActionUpload` | `Upload` | Upload image / fichier | Flèche montante vers ligne |
| `HubActionRefresh` | `RefreshCw` | Bouton "Actualiser" | Flèche circulaire 270° |
| `HubActionReset` | `RotateCcw` | Bouton "Effacer les filtres" | Flèche anti-horaire 360° |
| `HubActionSearch` | `Search` | Input recherche | Loupe |
| `HubActionFilter` | `Filter` / `SlidersHorizontal` | Bouton "Filtres avancés" | Entonnoir ou 3 curseurs |
| `HubActionSend` | `Send` | Bouton "Envoyer" (test push) | Avion en papier |
| `HubActionViewDetail` | `Eye` | Bouton "Voir le détail" | Œil ouvert |
| `HubActionHide` | `EyeOff` | Toggle "Masquer mot de passe" | Œil barré |
| `HubActionMore` | `MoreHorizontal` / `MoreVertical` | Menu contextuel | 3 points alignés |
| `HubActionCopy` | `Copy` | Copier dans presse-papier | 2 rectangles décalés |

---

## 3. Navigation interface

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubArrowLeft` | `ChevronLeft` | Pagination précédente | Chevron `<` |
| `HubArrowRight` | `ChevronRight` | Pagination suivante / "Ouvrir" | Chevron `>` |
| `HubArrowUp` | `ChevronUp` | Repli section | Chevron `^` |
| `HubArrowDown` | `ChevronDown` | Déploiement section / select | Chevron `v` |
| `HubSidebarCollapse` | `PanelLeftClose` / `ChevronsLeft` | Réduire sidebar | 2 chevrons gauche |
| `HubSidebarExpand` | `PanelLeftOpen` / `ChevronsRight` | Étendre sidebar | 2 chevrons droite |
| `HubGo` | `ArrowRight` | CTA "Continuer / Aller à" | Flèche horizontale |
| `HubSwap` | `ArrowLeftRight` | "Changer le statut" / mouvement | Double flèche opposée |
| `HubClose` | `X` | Fermer modal / dismiss | Croix `×` |
| `HubBack` | `ArrowLeft` | Retour en arrière | Flèche gauche |
| `HubDrag` | `GripVertical` | Handle drag&drop kanban | 6 points sur 2 colonnes |

---

## 4. États & feedback système

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubStateSuccess` | `CheckCircle2` | Toast succès, validation form | Rond plein avec check |
| `HubStateError` | `XCircle` | Erreur form, échec mutation | Rond plein avec croix |
| `HubStateWarning` | `AlertTriangle` | Stock bas, SLA dépassé | Triangle avec `!` |
| `HubStateInfo` | `AlertCircle` / `Info` | Bandeau d'info contextuelle | Rond avec `i` |
| `HubStateLoading` | `Loader2` | Bouton loading, skeleton | Cercle pointillé tournant |
| `HubStateNew` | `Sparkles` | Badge "Nouvelle commande" | 3 étoiles à 4 branches |
| `HubStateDone` | `Check` / `CheckCheck` | Item complété, "Tout marquer lu" | Coche simple ou double |
| `HubStateValidated` | `ShieldCheck` | Service opérationnel | Bouclier avec check intérieur |
| `HubStateAlert` | `ShieldAlert` | Service en maintenance | Bouclier avec `!` intérieur |
| `HubStateActivity` | `Activity` | Pulse / battement live | Tracé ECG |
| `HubStateMinus` | `MinusCircle` | Désactivé / off (diff audit) | Rond avec `−` |

---

## 5. Métier RESTAURANT (cœur du produit)

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubOrderTicket` | `ShoppingBag` | Commande dans Kanban / liste | Sac avec poignées |
| `HubCustomer` | `User` / `UserRound` | Client d'une commande | Buste + cercle tête |
| `HubKitchenStart` | `ChefHat` | Colonne Kanban "À démarrer" | Toque de chef |
| `HubKitchenCooking` | `Flame` | Colonne "En préparation" | Flamme stylisée |
| `HubKitchenReady` | `CircleCheck` / `CheckCircle2` | Colonne "Prêtes" | Cercle plein + check |
| `HubDelivery` | `Bike` | Type commande DELIVERY | Vélo / scooter simplifié |
| `HubTakeaway` | `ShoppingBag` / `Package` | Type commande TAKEAWAY | Sac à emporter |
| `HubChrono` | `Clock` | Temps écoulé depuis création | Horloge ronde |
| `HubSlaWarning` | `Clock` + `AlertTriangle` | Délai cuisine dépassé | Horloge avec `!` rouge |
| `HubMenuItem` | `UtensilsCrossed` | Item du menu | Couverts croisés |
| `HubMenuSupplement` | `PackagePlus` | Supplément menu | Boîte avec `+` |
| `HubImagePlaceholder` | `ImageOff` | Article sans photo | Cadre photo barré |
| `HubImageRemove` | `ImageMinus` | Retirer image article | Cadre photo avec `−` |
| `HubTopRank1` | `Trophy` | Top item #1 | Coupe à 2 anses |
| `HubTopRank2` | `Medal` | Top item #2 | Médaille ronde avec ruban |
| `HubTopRank3` | `Award` | Top item #3 | Étoile dans badge |

---

## 6. Finance & dépenses

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubFinanceCash` | `Banknote` / `CreditCard` | KPI revenu du jour | Billet ou carte |
| `HubFinanceMonth` | `BarChart3` | KPI cumul mois | Barres verticales |
| `HubFinanceYear` | `LineChart` | KPI cumul année | Ligne ascendante |
| `HubFinanceTotal` | `Landmark` | KPI cumul global | Bâtiment colonnes (banque) |
| `HubFinanceMargin` | `Percent` | Marge brute % | Symbole `%` |
| `HubFinanceWallet` | `Wallet` | Caisse / portefeuille | Portefeuille rectangulaire |
| `HubFinanceCoins` | `Coins` | Valeur inventaire | Pièces empilées |
| `HubFinanceTrendUp` | `TrendingUp` | Évolution positive | Ligne ascendante avec flèche |
| `HubFinanceTrendDown` | `TrendingDown` | Évolution négative / charges | Ligne descendante avec flèche |
| `HubFinanceInvoice` | `ReceiptText` / `Receipt` | N° facture | Ticket avec lignes texte |
| `HubFinanceSupplier` | `Building2` | Fournisseur | Immeuble 2 étages |
| `HubFinanceTag` | `Tag` | Catégorie dépense | Étiquette avec trou |
| `HubFinanceCategory` | `PieChart` | Répartition par catégorie | Cercle divisé en parts |

---

## 7. Stocks & mouvements

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubStockItem` | `Package` | Article inventaire | Carton fermé |
| `HubStockIn` | `ArrowDownToLine` | Mouvement entrée (réception) | Flèche bas vers trait |
| `HubStockOut` | `ArrowUpFromLine` | Mouvement sortie (consommation) | Flèche haut depuis trait |
| `HubStockAdjust` | `ClipboardEdit` | Mouvement ajustement | Presse-papiers + crayon |
| `HubStockWaste` | `Trash2` | Mouvement perte / casse | Poubelle (réutilise delete) |
| `HubStockAlert` | `AlertTriangle` | Stock sous seuil | Triangle warning |
| `HubStockHistory` | `History` | Bouton "Historique" | Horloge avec flèche anti-horaire |

---

## 8. Notifications & sons

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubBell` | `Bell` | Cloche Topbar (idle) | Cloche basique |
| `HubBellActive` | `BellRing` | Cloche avec count > 0 | Cloche avec ondes |
| `HubInbox` | `Inbox` | Boîte de réception vide | Bac à courrier |
| `HubBroadcast` | `Megaphone` | Action "Diffuser" | Porte-voix |
| `HubTopic` | `Hash` | Topic FCM | Dièse `#` |
| `HubSoundOn` | `Volume2` | Toggle son activé | Haut-parleur + 2 arcs |
| `HubSoundOff` | `VolumeX` | Toggle son désactivé | Haut-parleur + croix |
| `HubSoundTest` | `Play` | Tester un son | Triangle play |
| `HubNotifSettings` | `Settings2` / `Sliders` | Préférences notif | 3 curseurs ou roue dentée |

---

## 9. Connectivité & temps réel

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubLive` | `Radio` | Indicateur temps réel actif | Cercle avec ondes |
| `HubOffline` | `RadioReceiver` / `WifiOff` | Connexion WS perdue | Émetteur barré |
| `HubWifiOn` | `Wifi` | Status réseau | 3 arcs concentriques |
| `HubWifiOff` | `WifiOff` | Hors ligne | 3 arcs barrés |
| `HubLiveDot` | (custom) | Voyant pulsé verde/rosso | Cercle plein 8px |

---

## 10. Authentification & identité

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubLogin` | `LogIn` | Bouton "Se connecter" | Flèche entrant dans porte |
| `HubLogout` | `LogOut` | Bouton "Déconnexion" | Flèche sortant de porte |
| `HubUser` | `User` / `UserRound` | Avatar utilisateur générique | Buste + cercle tête |
| `HubRole` | `Shield` | Badge rôle | Bouclier vide |
| `HubRoleChange` | `UserCog` | Action "Modifier le rôle" | Buste + roue dentée |
| `HubUserDisable` | `UserX` | Désactiver compte | Buste + croix |
| `HubUserEnable` | `UserCheck` | Activer compte | Buste + check |
| `HubUserAdd` | `UserPlus` | Inscrire à un topic | Buste + plus |
| `HubUserRemove` | `UserMinus` | Désinscrire d'un topic | Buste + moins |
| `HubTeam` | `UsersRound` | Empty state utilisateurs | Trio en cercle |
| `HubLock` | `Lock` | Action protégée (RBAC) | Cadenas fermé |
| `HubMail` | `Mail` | Champ e-mail | Enveloppe |
| `HubPhone` | `Phone` | Champ téléphone | Combiné |
| `HubKey` | `Key` | Token / clé API | Clé classique |

---

## 11. Devices (mobile vs web)

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubDeviceIos` | `Apple` | Device iOS | Pomme (logo Apple) |
| `HubDeviceAndroid` | `Smartphone` | Device Android | Téléphone rectangulaire |
| `HubDeviceWeb` | `Monitor` / `Laptop` | Device navigateur web | Écran moniteur |
| `HubDeviceGeneric` | `Smartphone` | Mobile générique (fallback) | Téléphone simple |

---

## 12. Thème & langue

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubThemeLight` | `Sun` | Mode clair actif | Soleil 8 rayons |
| `HubThemeDark` | `Moon` | Mode sombre actif | Croissant lune |
| `HubLanguage` | `Languages` | Switcher locale | "A" + "あ" jumelés |
| `HubInstall` | `Download` (PWA install) | Bouton "Installer l'app" | Flèche dans corbeille |

---

## 13. Maintenance & système

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubMaintenance` | `Wrench` | Page maintenance / KPI | Clé à molette |
| `HubMaintenanceMode` | `Construction` | Plein écran maintenance | Cône orange/panneau |
| `HubSettings` | `Settings2` | Préférences générales | Roue dentée |

---

## 14. Audit & historique

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubAuditLog` | `ScrollText` | Page audit log | Parchemin lignes |
| `HubHistory` | `History` | Bouton "Historique" | Horloge + flèche retour |
| `HubVersion` | `History` + texte | Numéro version flag | (composé) |
| `HubChange` | `ArrowRight` | Diff "Avant → Après" | Flèche horizontale |

---

## 15. Map & GPS (mobile uniquement)

| Sémantique | Lucide | Usage | Métaphore |
|---|---|---|---|
| `HubLocationCustomer` | `Home` | Marker adresse client | Maison toit pointu |
| `HubLocationCourier` | `Bike` | Marker position livreur | Vélo |
| `HubLocationRestaurant` | `Store` / `Utensils` | Marker resto | Boutique avec auvent |
| `HubLocateMe` | `MyLocation` / `Crosshair` | FAB "Re-centrer carte" | Réticule de visée |
| `HubMap` | `Map` | Vue carte générale | Carte pliée |

---

## 16. Items composites (svg illustrations)

Pour les **empty states** et hero illustrations (taille 48×48 ou 64×64), tu peux
combiner ou créer des illustrations plus narratives (toujours en monochrome
`currentColor`) :

| Sémantique | Lucide proche | Usage |
|---|---|---|
| `HubEmptyOrders` | `ShoppingBag` (48px, opacity 30%) | Empty state "Aucune commande" |
| `HubEmptyMenu` | `UtensilsCrossed` (48px) | Empty state "Aucun article" |
| `HubEmptyStocks` | `Package` (48px) | Empty state "Aucun article en stock" |
| `HubEmptyExpenses` | `Receipt` (48px) | Empty state "Aucune dépense" |
| `HubEmptyDevices` | `Smartphone` (48px) | Empty state "Aucun appareil" |
| `HubEmptyAudit` | `ScrollText` (48px) | Empty state "Journal vide" |
| `HubEmptyNotifs` | `Inbox` (48px) | Cloche popover vide |
| `HubEmptyData` | `TrendingUp` (48px) | "Pas de données sur la période" |

---

## 17. Récap par taille recommandée

| Taille | Usage type | Exemples |
|---|---|---|
| **12px** | Inline texte, badge mini | `HubChrono`, `HubArrowRight` dans chips |
| **14px** | Métadonnées, hints, labels uppercase | `HubMail` dans Topbar |
| **16px** | Action standard dans boutons | `HubActionCreate`, `HubActionEdit` |
| **18-20px** | Sidebar nav, Topbar icons | `HubDashboard`, `HubBell` |
| **24px** | Card KPI icon center | `HubFinanceCash`, `HubKitchenCooking` |
| **40-48px** | Empty state hero | `HubEmptyOrders`, `HubMaintenance` (modal) |
| **64-96px** | Splash / Erreur 404 | `HubMaintenanceMode` |

---

## 18. Conseils création pack custom

1. **Démarre par les icônes Niveau 1** (la sidebar nav §1 + actions CRUD §2) →
   ce sont celles qui apparaissent le plus souvent
2. **Grille 24×24 stricte**, padding interne 2px (zone safe 20×20)
3. **strokeWidth: 1.5** pour cohérence avec le style "Linear / Vercel"
4. **Caps & joins** : `round` partout
5. **Export SVG** avec `viewBox="0 0 24 24"` + `stroke="currentColor"` →
   permet de garder `text-verde`, `text-rosso`, etc. directement en Tailwind
6. **Pas de fill** sauf cas "solid" rare (drapeau plein, médaille top 1)
7. **Cohérence visuelle** : choisis 3 motifs récurrents (ex : terminaisons
   arrondies, angles à 45°, espacement entre éléments à 2px) et applique-les
   partout

### Intégration React

Une fois tes SVG créés, tu peux créer un composant générique :

```tsx
// src/components/icons/HubIcon.tsx
import type { ReactNode, SVGProps } from 'react';

interface HubIconProps extends SVGProps<SVGSVGElement> {
  name: string; // 'HubDashboard', 'HubOrders', etc.
  size?: number;
}

const ICONS: Record<string, ReactNode> = {
  HubDashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  // … le reste
};

export function HubIcon({ name, size = 20, ...rest }: HubIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {ICONS[name]}
    </svg>
  );
}
```

Usage :

```tsx
<HubIcon name="HubDashboard" size={20} className="text-verde" />
```

### Migration progressive depuis Lucide

Remplace les imports `lucide-react` un fichier à la fois :

```tsx
// Avant
import { LayoutDashboard } from 'lucide-react';
<LayoutDashboard className="h-5 w-5" />

// Après
import { HubIcon } from '@/components/icons/HubIcon';
<HubIcon name="HubDashboard" size={20} />
```

---

## 19. Total à dessiner

**~110 icônes** au total dans le scope complet (web + mobile). Si tu démarres
juste avec le pack minimum viable pour le back-office :

- **Sidebar nav** : 11 icônes (§1)
- **Actions CRUD** : 14 icônes (§2)
- **Navigation UI** : 11 icônes (§3)
- **États** : 11 icônes (§4)
- **Métier resto** : 16 icônes (§5)
- **Finance** : 13 icônes (§6)
- **Stocks** : 7 icônes (§7)
- **Notifications** : 9 icônes (§8)
- **Connectivité** : 5 icônes (§9)
- **Auth & identité** : 14 icônes (§10)
- **Devices** : 4 icônes (§11)
- **Thème** : 4 icônes (§12)
- **Maintenance** : 3 icônes (§13)
- **Audit** : 4 icônes (§14)
- **Map** : 5 icônes (§15-mobile only)

**Pack minimum back-office web** (sans mobile/map) : **~95 icônes**.

Si tu veux livrer en sprints :
- **Sprint 1** (~25 icônes) : Sidebar nav + Actions CRUD + Navigation UI
- **Sprint 2** (~25 icônes) : États + Métier resto (cœur produit)
- **Sprint 3** (~25 icônes) : Finance + Stocks + Auth & identité
- **Sprint 4** (~20 icônes) : Notif + Connectivité + Thème + Audit + Devices + Maintenance

---

**Fin de l'inventaire.** Si tu veux que je sorte les SVG concrets pour quelques
icônes (au format "draft" prêt à ouvrir dans Figma / Illustrator), dis-moi
lesquelles tu veux que je commence à dessiner.
