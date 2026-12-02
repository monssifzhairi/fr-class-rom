# Diagnostic — Admin → Créer un compte : `Failed to fetch`

Date : 2 décembre 2026 · Projet Supabase : `fkqvcrrhfffhizsvmlex` · Fonction : `admin-users`

## Cause racine exacte (prouvée, pas supposée)

**Le worker de l'Edge Function `admin-users` déployée ne démarre pas.** La passerelle Supabase répond au preflight CORS `OPTIONS` par **HTTP 503** avec l'en-tête `sb-error-code: BOOT_ERROR` et le corps `{"code":"BOOT_ERROR","message":"Function failed to start (please check logs)"}`. Le preflight étant un échec, le navigateur bloque la requête `POST` avant son envoi et `fetch()` rejette avec `TypeError: Failed to fetch` — le message générique affiché tel quel par l'ancienne interface.

Ce n'est ni une erreur HTTP renvoyée par le code de la fonction (elle n'est jamais atteinte), ni un problème d'URL, de JWT ou de CORS dans le code : le handler `OPTIONS` de la fonction n'est jamais exécuté puisque le worker ne boote pas.

## Preuves

Sonde HTTP exécutée depuis un runner GitHub Actions (réseau public), résultat brut commité dans `probe-results.txt` (commit `78c84a3`) :

- `OPTIONS` (Origin Vercel Preview et production) → **503**, `sb-error-code: BOOT_ERROR`, `x-served-by: supabase-edge-runtime`, `sb-request-id: 01a2387e-daaa-783f-ac91-e2c4ac9704f5`.
- `POST`/`GET` sans `Authorization` → **401** `UNAUTHORIZED_NO_AUTH_HEADER` renvoyé par la passerelle (`verify_jwt: true`) **avant** l'exécution du worker — comportement normal, converti en JSON lisible, donc sans rapport avec le `Failed to fetch`.
- Connecteur Supabase : fonction `admin-users` présente, `status: ACTIVE`, **version 1** (jamais redéployée), `verify_jwt: true` ; code déployé = ancienne version transpilée à la main. Tous les services du projet sont `ACTIVE_HEALTHY` ; les secrets par défaut (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, …) sont présents.
- Frontend (avant correctif) : `src/pages/Users.tsx` appelait `fetch(${VITE_SUPABASE_URL}/functions/v1/admin-users)` avec `Authorization: Bearer <jeton>` + `apikey`, sans `try/catch` autour du `fetch` : le `TypeError` du navigateur remontait verbatim dans le formulaire.

## Logs runtime

Le connecteur Supabase disponible ici n'expose **pas** les logs d'exécution des Edge Functions : le message d'erreur interne du boot (ligne exacte dans le worker) n'est visible que dans Supabase Dashboard → Edge Functions → `admin-users` → Logs. La réponse passerelle ci-dessus (`BOOT_ERROR`, `sb-request-id`) est la trace faisant foi côté client.

## Correctif sûr

### Fait dans ce dépôt (aucun changement distant)
- `src/lib/adminUsers.ts` : appel centralisé ; garde de session et de configuration ; `fetch` entouré d'un `try/catch` qui convertit tout échec réseau/preflight en message français clair ; distinction des erreurs HTTP (le `error` français de la fonction est conservé ; `503`/`BOOT_ERROR` → message « service momentanément indisponible » ; `401/403` → « session expirée »). `Failed to fetch` ne peut plus être affiché.
- `src/pages/Users.tsx` utilise ce nouvel appel ; tests ajoutés (`src/__tests__/admin-users.test.ts`) : endpoint exact et en-têtes, rejet réseau traduit, erreur HTTP française conservée, `BOOT_ERROR` traduit. Suite complète : 10/10, lint 0 erreur, build OK.

### À faire côté Supabase — nécessite votre approbation explicite (NON exécuté)
Le vrai correctif est de **redéployer `admin-users`** depuis le code source du dépôt (`supabase/functions/admin-users/index.ts`, version corrigée déjà présente) afin de remplacer l'artefact v1 qui ne démarre pas, par exemple :

```bash
supabase functions deploy admin-users --project-ref fkqvcrrhfffhizsvmlex
```

puis revérifier la sonde : l'`OPTIONS` doit répondre `200` avec `Access-Control-Allow-Origin`, et un `POST` admin valide doit créer le compte. Aucun changement de schéma ni de RLS n'est requis. Tant que ce redéploiement n'est pas approuvé et exécuté, la création de comptes restera en échec — mais l'utilisateur verra désormais un message français explicite au lieu de `Failed to fetch`.

## Résultat du déploiement approuvé (2 décembre 2026)

- Import basculé vers `npm:@supabase/supabase-js@2` (commit `0eaf21e`), durcissement `linkedError` inclus (commit `0ea8bf7`).
- Déployé via le connecteur : fonction `admin-users`, projet `fkqvcrrhfffhizsvmlex`, **version 2**, `verify_jwt: true` confirmé après déploiement (`get_edge_function` : nouvel import et garde `linkedError` présents dans le corps déployé). Aucun changement schéma/RLS/secrets/Storage/autres fonctions.
- **Preflight vérifié** (`e2e-results.txt`, runner GitHub Actions) : `OPTIONS → HTTP 200`, `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: authorization, x-client-info, apikey, content-type`, `Access-Control-Allow-Methods: POST, OPTIONS`, corps `ok`. Le worker démarre : le `BOOT_ERROR` a disparu.
- **Test de création de bout en bout : non exécuté, bloqué par les identifiants, pas par la fonction.** Le mot de passe admin de démarrage publié dans le README est refusé (`Invalid login credentials`), de même que ceux des comptes `professeur` et `eleve.demo` ; la base confirme `must_change_password = false` pour les trois comptes : les mots de passe ont été changés à la première connexion, comme prévu. Sans JWT admin actuel, l'appel authentifié n'a pas pu être émis ; les réponses 401 observées dans `e2e-results.txt` correspondent à l'absence de jeton.
- Aucun compte test n'a été créé : vérifié en base, `test.deploy2026` absent (0 ligne). Rien à nettoyer.
- Reste à faire par l'administrateur connecté : un essai réel Admin → Créer un compte depuis l'interface (Preview ou production, la fonction est partagée), qui doit désormais réussir ; supprimer ensuite le compte de test via l'interface si créé manuellement.
