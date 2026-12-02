# Diagnostic — Échec d'envoi au-delà d'environ 150 Ko

## Cause exacte identifiée

**Il n'existe aucune limite de ~150 Ko** — ni dans le code, ni dans Supabase :

- Validation front (`src/lib/constants.ts`) : `maxSizeMb * 1024 * 1024`, aucune
  conversion erronée, plafond 200 Mo.
- Bucket `submissions` (projet `fkqvcrrhfffhizsvmlex`) : privé,
  `file_size_limit = 209715200` (200 Mio), 12 types MIME autorisés.
- `app_settings.max_file_size_mb = 50` ; les devoirs sont à 50 Mo.
- Politiques Storage et `submission_files` : basées sur la propriété
  (`auth.uid()`), aucun critère de taille.

La cause réelle est la **fragilité de l'envoi sur connexion lente/instable**,
combinée à l'absence totale de reprise dans l'ancien code :

1. Preuve directe : un objet réel de **1 172 738 octets**
   (`.../1796248826722_f0n446_reda.pdf`, élève `monssif`, 2026-12-02) est
   présent dans Storage **sans ligne `submission_files`**. Le nom embarque
   l'horodatage de départ (22:00:26) et Storage l'a enregistré à 22:02:02 :
   l'envoi a duré **~96 secondes pour 1,17 Mo**. Le serveur a donc bien reçu
   le fichier, mais le flux s'est interrompu avant l'enregistrement des
   métadonnées (réponse perdue / coupure / fermeture), laissant un objet
   orphelin et un envoi « échoué » pour l'élève.
2. Plus le fichier est gros, plus l'envoi dure et plus la probabilité de
   coupure augmente — d'où le seuil apparent « ~150 Ko OK, 1 Mo échoue »
   (150 Ko ≈ 12 s au débit observé, 1 Mo ≈ 96 s).
3. L'ancien `uploadFileWithProgress` n'avait **ni réessai, ni vérification**
   après erreur réseau : la première coupure = échec définitif.

Objet orphelin réel : laissé en place volontairement (donnée d'un élève
réel) — à traiter manuellement par l'administrateur si souhaité.

## Reproductions effectuées (projet réel, compte test temporaire supprimé depuis)

| Test | 150 Ko | 1 Mo | 5 Mo | 20 Mo |
|---|---|---|---|---|
| HTTP brut authentifié (même requête que l'app) | ✅ 200 | ✅ 200 | ✅ 200 | ✅ 200 |
| Insertion `submission_files` | ✅ 201 | ✅ 201 | ✅ 201 | ✅ 201 |
| URL signée + lecture | ✅ 206 | ✅ 206 | ✅ 206 | ✅ 206 |
| Chromium réel, origine production, SW actif (XHR de l'app) | ✅ 200 | ✅ 200 | ✅ 200 | ✅ 200 |

Détails : journaux de reproduction conservés dans l’historique Git de la branche (commits `1a5c03e` et `f5d9747`).

## Correctif implémenté (`src/lib/upload.ts`)

Aucun changement d'UI, d'auth, de rôles, de RLS ou de politiques :

- **Jusqu'à 3 tentatives** d'envoi (délai 1 s puis 3 s) sur erreur réseau,
  timeout ou erreur serveur 5xx ; le chemin unique + `X-Upsert` rendent la
  réémission sans danger.
- **Vérification de complétion** : après une erreur réseau, on contrôle si
  l'objet existe déjà dans le bucket avec la taille exacte ; si oui, l'envoi
  est considéré réussi (cas « réponse perdue ») et les métadonnées sont
  enregistrées normalement — plus d'orphelin silencieux dans ce cas.
- **Erreurs françaises claires** : 413 → « Fichier trop volumineux pour le
  serveur… » ; 400 type MIME → « Type de fichier refusé par le serveur… » ;
  401/403 → « Session expirée ou envoi non autorisé… » ; réseau épuisé →
  « Erreur réseau pendant l'envoi malgré plusieurs tentatives… ».
  Les erreurs client (4xx) échouent immédiatement, sans réessai inutile.
- La limite affichée (50 Mo par devoir, plafond 200 Mo) correspond bien à
  la limite réelle du bucket (200 Mio) : rien à corriger côté affichage.

## Tests

- Nouveau `src/__tests__/upload.test.ts` (6 tests) : succès immédiat,
  réponse perdue mais objet présent, réessai après coupure, 413 et 400
  MIME en français sans réessai, abandon propre après 3 erreurs réseau.
- Suite complète : **19/19 tests**, `tsc` OK, lint 0 erreur, build OK.

## Actions manuelles Dashboard

Aucune configuration Supabase à modifier (limites déjà correctes).
Optionnel : supprimer l'objet orphelin `reda.pdf` signalé ci-dessus.

## Déploiement

Preview uniquement — pas de merge `main`, pas de production.
Preview (commit `ee3d0b7`, déploiement `dpl_2KJtAMtXhBEscnERofWi4wuk5cmu`, READY) :
https://monssif-classroom-git-arena-0be8e37e-fr-class-rom-monssif1.vercel.app
