# MONSSIF CLASSROOM — Rapport de remédiation

Date : 2 décembre 2026 · Branche : `arena/0be8e37e-fr-class-rom` (base `b802e00`)

## Défauts confirmés et corrigés

1. **Listes déroulantes vides (critique)** — Le composant partagé `Select` passait des `<option>` natifs à Radix Select, qui ne les rend pas : aucun choix n'était sélectionnable dans toute l'application. Corrigé dans `src/components/ui.tsx` par conversion des `<option>` en `SelectItem` Radix, avec gestion de la valeur vide, des libellés et de `aria-label`. Test de régression : `src/__tests__/select.test.tsx`.
2. **Envoi de fichiers** — Statuts de réussite/échec mélangés, nouvel essai impossible, fichiers en double acceptés, soumission vide créée avant l'envoi, objets Storage orphelins après échec d'insertion. `FileUpload` réécrit : déduplication, retry des seuls échecs d'envoi, création paresseuse de la soumission, suppression de l'objet orphelin, nettoyage d'une soumission créée mais restée vide, compte-rendu partiel (envoyés/échoués). Tests : `src/__tests__/file-upload.test.tsx`.
3. **Paramètres globaux admin manquants** — Section ajoutée dans Réglages (admin uniquement) : nom de la classe, dépôts activés, taille max, extensions autorisées, persistés dans `app_settings`. Les limites globales sont appliquées dans le formulaire d'exposé et sur la page de dépôt.
4. **Plafond de taille incohérent** — Le plafond applicatif (500 Mo) dépassait la limite du bucket privé (200 MiB). Aligné à 200 Mo (`MAX_FILE_SIZE_MB_HARD_CAP`).
5. **Création d'utilisateurs (Edge Function `admin-users`)** — Validation stricte des entrées, vérification d'unicité avec gestion d'erreur, nettoyage d'un compte Auth orphelin (sans profil) avec nouvel essai, rollback Auth si le profil échoue, journal d'audit non bloquant, réinitialisation de mot de passe signalant un échec partiel, désactivation cohérente Auth + profil, interdiction de se retirer son propre rôle admin, vérification de la classe à la modification.
6. **Divers** — Thème « system » respecté avant le premier rendu et dans `applyThemeBeforePaint` ; barre de progression de l'intro devenue réactive ; erreurs de mise à jour du profil après changement de mot de passe propagées ; compte désactivé bloqué dans `ProtectedRoute` avec déconnexion ; navigation Classes alignée sur la garde de route (admin) ; prompt d'installation PWA corrigé (vrai `beforeinstallprompt`, nettoyage des timers) ; date limite convertie en heure locale (`toDateTimeLocal`) au lieu d'un découpage UTC ; badges « reviewed » lisibles (`text-primary`) ; tokens Tailwind v4 enregistrés (`@theme inline`) pour que `bg-background`, `text-foreground`, `border-border`, sidebar, etc. soient générés dans les 8 variantes de thème ; cibles tactiles ≥ 36–44 px et débordements mobiles corrigés sur les zones revues.

## Migration proposée — NON appliquée (approbation requise)

`supabase/migrations/20261202000000_security_hardening.sql` durcit les RLS : un élève ne peut plus modifier note/statut/date d'une soumission, les règles de dépôt (classe, actif, date limite, réglages globaux, taille, formats, chemin Storage) sont vérifiées côté base, les objets référencés ne sont plus supprimables par l'élève, et un compte désactivé perd immédiatement ses droits. **Elle n'a été ni appliquée ni déployée** : elle attend une revue et une approbation explicites. Aucune autre modification de schéma/RLS n'a été faite. La clé service-role n'est utilisée que côté Edge Function.

## Tests réellement exécutés

- `npm test` (Vitest) : **6/6 tests réussis** (Select + FileUpload).
- `npm run lint` (oxlint) : **0 erreur**, 24 avertissements préexistants (patterns `setState` dans `useEffect`).
- `npm run build` (`tsc -b && vite build`) : **réussi** (avertissement de taille de chunk > 500 kB préexistant).
- Serveur de développement : routes `/`, `/login`, `/dashboard` répondent HTTP 200.

## Limites / non vérifié

- **Aucun navigateur réel n'est disponible dans cet environnement** : pas de test Playwright ni de vérification visuelle aux largeurs 320–430 px, tablette et bureau. Les correctifs responsive sont revus par le code uniquement.
- **Réseau local vers Supabase bloqué** (échec TLS depuis le sandbox) : les flux authentifiés de bout en bout (connexion, création d'utilisateur via l'Edge Function déployée, upload/download réels) n'ont pas pu être exercés depuis ici. L'Edge Function modifiée n'est **pas déployée**.
- La vérification RLS par rôle a été faite côté base via le connecteur Supabase (contexte élève : seules ses données visibles).
- Déploiement Vercel Preview (branche, commit `802a330`) : état **READY** — https://monssif-classroom-git-arena-0be8e37e-fr-class-rom-monssif1.vercel.app (déploiement `dpl_stjkQG4o5iZaJq3vw8dm3VLfzB6J`). Aucun déploiement production n'a été fait.
