# MONSSIF CLASSROOM

**One class. All projects. One place.**

Plateforme mobile-first de dépôt des exposés (présentations) pour une classe de lycée marocaine.
Les élèves déposent leurs fichiers, l’enseignant corrige et commente, l’administrateur gère les comptes, les sujets, les dates limites et le stockage — le tout depuis une seule interface.

Interface en **français** (bascule **العربية** avec RTL), thèmes **clair / sombre / système**, expérience pensée pour Android et iPhone.

---

## Fonctionnalités

### Élève
- Tableau de bord personnel (progression, notes, retards)
- Liste des exposés avec dates limites et compte à rebours
- Dépôt de fichiers (PDF, PPT/PPTX, DOC/DOCX, TXT, JPG/PNG/WEBP/GIF, MP4/MOV) avec progression d’envoi
- Remplacement de la soumission avant la date limite
- Aperçu intégré (PDF, images, vidéo, texte) et téléchargement
- Historique des soumissions + note et retour de l’enseignant
- Paramètres du compte, changement de mot de passe, thème et langue

### Enseignant
- Vue d’ensemble (élèves, exposés, soumissions, manquants, en retard)
- Toutes les soumissions avec recherche (élève / sujet) et filtres (rendu / corrigé / en retard / manquant)
- Téléchargement individuel ou **multiple en ZIP**
- Correction : note /20 + commentaire, marquage « corrigé »
- Création et gestion des exposés (date limite, taille max, formats autorisés)

### Administrateur
- Création de comptes (individuel ou **import en masse**), identifiants temporaires générés
- Désactivation / réactivation, réinitialisation du mot de passe, modification du rôle et de la classe, suppression
- Gestion des classes et des exposés
- Statistiques de soumission et **suivi du stockage utilisé**
- Paramètres globaux : taille max par fichier, extensions autorisées, activation des dépôts
- Journal d’audit des actions administratives

---

## Comptes de démarrage (bootstrap)

> ⚠️ **Changez ces mots de passe dès la première connexion** — le changement est obligatoire.

| Rôle | Identifiant | Mot de passe temporaire |
|---|---|---|
| Administrateur | `admin` | `Admin2025!` |
| Enseignant | `professeur` | `Prof2025!` |
| Élève (démo) | `eleve.demo` | `Eleve2025!` |

Il n’y a **pas d’inscription publique** : seuls les comptes créés par l’administrateur peuvent se connecter.

---

## Architecture

```
fr-class-rom/
├── src/
│   ├── lib/            # Supabase client, types, constantes, upload (progression), ZIP
│   ├── contexts/       # Auth, Thème (clair/sombre/système), Langue (FR/AR + RTL)
│   ├── components/     # UI kit, Layout (sidebar + nav mobile), Upload, Aperçu, formulaires
│   ├── pages/          # Login, dashboards (3 rôles), exposés, soumissions, utilisateurs…
│   └── i18n/           # Dictionnaires FR / AR
├── supabase/
│   ├── migrations/     # Schéma SQL complet (tables, RLS, storage, triggers)
│   └── functions/      # Edge Function `admin-users` (gestion sécurisée des comptes)
├── .env.example
├── vercel.json
└── README.md
```

**Stack** : React 19 + TypeScript + Vite + Tailwind CSS v4 · Supabase (PostgreSQL, Auth, Storage, Edge Functions) · React Router · Lucide · JSZip.

### Authentification par identifiant
Supabase Auth exige un e-mail. La plateforme utilise un **e-mail synthétique** `<identifiant>@classroom.local` :
1. L’élève saisit son identifiant + mot de passe.
2. Le frontend appelle la fonction SQL `resolve_username_email()` (SECURITY DEFINER, comptes actifs uniquement).
3. `signInWithPassword()` avec l’e-mail résolu.
4. Le profil (`must_change_password`) force le changement de mot de passe à la première connexion.

Les mots de passe sont hachés en **bcrypt** par Supabase Auth — aucun mot de passe en clair n’est stocké.
L’inscription publique est **désactivée** (`disable_signup = true`).

### Gestion des comptes (Edge Function `admin-users`)
La création de comptes nécessite la clé `service_role`, qui **ne quitte jamais le serveur** :
- La fonction vérifie le JWT, charge le profil et exige le rôle `admin`.
- Actions : `create_user`, `create_users_bulk`, `reset_password`, `set_active` (bannissement Supabase), `update_profile`, `delete_user`.
- Chaque action écrit une ligne dans `audit_logs`.
- `verify_jwt = true` : la fonction rejette toute requête non authentifiée.

### Stockage privé
- Bucket `submissions` **privé** (`public = false`, limite 200 Mo côté bucket).
- Politiques sur `storage.objects` : dépôt uniquement dans le dossier `{user_id}/…`, lecture limitée à soi-même (ou enseignant/admin).
- Accès uniquement par **URLs signées** (1 h) — aucun lien public.
- Validation côté client : extension + MIME + taille (limite configurable par exposé et globalement).

---

## Base de données

| Table | Rôle |
|---|---|
| `classes` | Classes (une classe par défaut) |
| `profiles` | Utilisateurs : `username` unique, `display_name`, `role`, `class_id`, `is_active`, `must_change_password` |
| `assignments` | Exposés : titre, description, `deadline`, `max_file_size_mb`, `allowed_extensions[]`, `is_active` |
| `submissions` | Une soumission par (exposé, élève) : `status`, `grade`, `submitted_at` |
| `submission_files` | Fichiers : nom, chemin de stockage, taille, MIME, extension |
| `feedback` | Correction : note + commentaire (une par soumission) |
| `audit_logs` | Journal des actions administratives |
| `app_settings` | Paramètres globaux (taille max, extensions, dépôts activés) |

### Sécurité (Row Level Security)
- **Élèves** : lecture/écriture de leurs propres soumissions et fichiers uniquement.
- **Enseignant** : lecture de toutes les soumissions de sa classe, correction, gestion des exposés.
- **Admin** : gestion complète des données de la classe.
- **Anti-escalade** : trigger `prevent_privilege_escalation` — seuls les admins peuvent modifier `role`, `class_id`, `is_active`, `username`.
- **Dates limites** : trigger `enforce_submission_deadline` — blocage des dépôts après la date limite (hors enseignant/admin), statut `late` automatique.
- `audit_logs` : lecture admin uniquement ; écritures via la clé service (Edge Function).
- Fonctions d’aide `SECURITY DEFINER` (`current_user_role()`, `is_admin()`, …) pour éviter la récursion RLS.

---

## Installation & lancement local

### Prérequis
- Node.js 20+ et npm
- Un projet Supabase (déjà créé : `monssif-classroom`, région `eu-west-1`)

### 1. Variables d’environnement
```bash
cp .env.example .env
```
Puis renseignez dans `.env` :
```env
VITE_SUPABASE_URL=https://fkqvcrrhfffhizsvmlex.supabase.co
VITE_SUPABASE_ANON_KEY=<clé anon du projet>
```
> La clé `service_role` n’est **jamais** mise dans le frontend. Elle est déjà configurée dans l’Edge Function Supabase.

### 2. Base de données
La migration `supabase/migrations/20261201000000_initial_schema.sql` est déjà appliquée au projet Supabase.
Pour un nouveau projet :
```bash
# Via le dashboard Supabase → SQL Editor, ou via la CLI Supabase
supabase db push
```

### 3. Lancer
```bash
npm install
npm run dev        # http://localhost:5173
```

### 4. Vérifications
```bash
npx tsc -b         # contrôle de types
npm run build      # build de production
```

---

## Déploiement Vercel

1. Poussez le code sur GitHub.
2. Sur [Vercel](https://vercel.com) : **Add New → Project** → importez le dépôt.
   - Framework : **Vite** (détecté automatiquement ; `vercel.json` est fourni).
   - Build command : `npm run build` · Output : `dist`.
3. Ajoutez les variables d’environnement (Production + Preview) :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Dans Supabase → **Authentication → URL Configuration**, ajoutez l’URL Vercel à `Site URL` et `Redirect URLs`.
5. Redéployez.

> ⚠️ Ne déployez pas en production sans relecture. Les variables ci-dessus sont publiques (clé anon) — la clé `service_role` reste côté Supabase uniquement.

---

## Limites connues & notes

- **Vidéos volumineuses** : la limite bucket est de 200 Mo/fichier et la limite applicative par défaut de 50 Mo (configurable jusqu’à 500 Mo). Les limites réelles dépendent du plan Supabase (quota de stockage, bande passante) — vérifiez-les dans le dashboard Supabase avant d’autoriser de grosses vidéos.
- **PPT/DOC** : l’aperçu intégré n’est pas possible pour les formats Office ; le téléchargement reste disponible.
- **ZIP multi-soumissions** : les fichiers sont récupérés via URLs signées puis archivés côté navigateur (JSZip). Pour de très gros volumes, téléchargez par petits lots.
- **Comptes de démarrage** : à changer immédiatement (voir tableau ci-dessus), puis supprimez le compte démo `eleve.demo` si souhaité.

---

## Tests effectués

- ✅ `npx tsc -b` — aucune erreur de type
- ✅ `npm run build` — build de production réussi
- ✅ Migration SQL appliquée ; 8 tables + bucket privé vérifiés
- ✅ `resolve_username_email()` : résolution insensible à la casse, `null` pour les inconnus
- ✅ Hachage bcrypt vérifié (`crypt()` correspond aux mots de passe de démarrage)
- ✅ RLS : un élève ne voit que sa propre soumission (1/2) ; l’enseignant voit tout (2/2)
- ✅ Anti-escalade : `UPDATE profiles SET role='admin'` par un élève → rejeté par le trigger
- ✅ Date limite : dépôt après expiration → rejeté par le trigger
- ✅ RLS : insertion d’une soumission pour un autre élève → violation RLS
- ✅ Edge Function `admin-users` déployée (`ACTIVE`, `verify_jwt = true`)
- ✅ Serveur de dev : routes `/`, `/login`, `/dashboard` en 200 (SPA)
- ✅ Scan des secrets : aucune clé `service_role` dans le dépôt

> Les tests de connexion et d’envoi de fichiers de bout en bout s’effectuent dans le navigateur (le sandbox n’a pas d’accès réseau direct à `*.supabase.co`). Connectez-vous avec les comptes de démarrage pour les valider.
