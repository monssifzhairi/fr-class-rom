# MONSSIF CLASSROOM — Rapport final de mise en production

Date : 2 décembre 2026

## 1. Résultats des tests finaux

- `npm test` : **19/19 tests réussis** (5 fichiers : Select, FileUpload, upload résilient, admin-users client + Edge Function).
- `npx tsc --noEmit` : OK (0 erreur).
- `npm run lint` : **0 erreur** (24 avertissements préexistants sans gravité).
- `npm run build` : OK.
- Scan secrets dans le code client : aucun secret, aucune clé service-role côté navigateur (utilisée uniquement dans l'Edge Function, côté serveur).
- Edge Function `admin-users` : **ACTIVE, version 2, `verify_jwt: true`** (vérifié sur le projet `fkqvcrrhfffhizsvmlex`).
- Base : profils présents — 1 admin, 1 enseignant, 2 élèves ; politiques RLS/Storage inchangées.
- Aucune migration appliquée, aucun changement de schéma/RLS/Storage. La migration `20261202000000_security_hardening.sql` reste une **proposition non appliquée**, en attente d'approbation séparée.
- Responsive et fonctionnalités : testés manuellement par le propriétaire sur la Preview (validés, y compris les envois de fichiers).

## 2. Intégration Git

- Pull request #7 fusionnée dans `main` avec un merge commit (historique préservé, aucun force-push).
- **Merge commit : `db8f1881f871b779255ce64fd47491c04fc6b2b6`**
- Artefacts temporaires de diagnostic CI retirés avant intégration (`f4c9e1f`).

## 3. Déploiement production

- Projet Vercel `monssif-classroom`, déploiement **`dpl_3sag2RqkXogV5Dm9rFrgvmcNZ6K2`**, commit `db8f188` (branche `main`).
- Statut : **READY / PROMOTED**, alias production assigné.
- URL : https://monssif-classroom.vercel.app (page de connexion servie, en français).
- Variables de production : `VITE_SUPABASE_URL` pointe sur le projet `fkqvcrrhfffhizsvmlex` (vérifié dans la configuration du projet).

## 4. Rôles (Admin / Enseignant / Élève)

- Backend vérifié : comptes des trois rôles présents, RLS active, `admin-users` v2 ACTIVE avec `verify_jwt`.
- Connexions authentifiées en production : **non exécutables par l'agent** — les mots de passe des comptes ont été changés par le propriétaire à la première connexion et ne sont pas accessibles. Vérification finale à faire par le propriétaire avec ses identifiants actuels (Admin, Enseignant, Élève).

## 5. Upload / download de fichiers

- Vérifié en réel avant production : 150 Ko, 1 Mo, 5 Mo et 20 Mo — upload Storage 200, insertion `submission_files` 201, URL signée + lecture 206, y compris en Chromium réel depuis l'origine de production.
- Correctif de résilience (réessais + récupération de réponse perdue) inclus dans le code déployé.
- En production : confirmer par un envoi réel d'un élève (voir §4 — identifiants requis).

## 6. Problèmes connus restants

1. **Vérification de connexion production par rôle** : à confirmer par le propriétaire (identifiants non disponibles pour l'agent).
2. **Objet orphelin réel** `.../1796248826722_f0n446_reda.pdf` (1,17 Mo, sans ligne `submission_files`) : donnée d'élève laissée en place ; suppression manuelle possible par l'administrateur.
3. **Migration de durcissement RLS** proposée et non appliquée : nécessite une approbation explicite séparée avant toute application.
4. Création d'un compte via Admin → Créer un compte : à confirmer une fois en production par le propriétaire (la fonction est déployée et son preflight vérifié ; le test authentifié exige un JWT admin valide).
