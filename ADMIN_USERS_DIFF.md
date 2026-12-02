# Revue déploiement admin-users — diff exact

Base déployée v1 = version transpilée de b802e00 (vérifié via get_edge_function : logique identique ligne à ligne).
Diff source : b802e00..HEAD sur supabase/functions/admin-users/index.ts

```diff
diff --git a/supabase/functions/admin-users/index.ts b/supabase/functions/admin-users/index.ts
index dbcd1a6..8fb510d 100644
--- a/supabase/functions/admin-users/index.ts
+++ b/supabase/functions/admin-users/index.ts
@@ -43,13 +43,32 @@ async function audit(
   targetId: string,
   details: Record<string, unknown>,
 ) {
-  await service.from('audit_logs').insert({
-    actor_id: actorId,
-    action,
-    target_type: targetType,
-    target_id: targetId,
-    details,
-  });
+  try {
+    await service.from('audit_logs').insert({
+      actor_id: actorId,
+      action,
+      target_type: targetType,
+      target_id: targetId,
+      details,
+    });
+  } catch (e) {
+    // Auditing must never turn a successful operation into a failure.
+    console.error('audit log insert failed:', e);
+  }
+}
+
+async function findAuthUserByEmail(service: any, email: string) {
+  // listUsers is paginated; scan a reasonable number of pages for the
+  // synthetic classroom address instead of assuming it is on page one.
+  for (let page = 1; page <= 20; page += 1) {
+    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 200 });
+    if (error) throw error;
+    const users = data?.users ?? [];
+    const match = users.find((u: any) => u.email?.toLowerCase() === email.toLowerCase());
+    if (match) return match;
+    if (users.length < 200) return null;
+  }
+  return null;
 }
 
 async function verifyAdmin(req: Request, service: any): Promise<{ userId: string } | { error: Response }> {
@@ -79,39 +98,101 @@ async function createSingleUser(
   actorId: string,
   input: { username?: string; display_name?: string; role?: string; class_id?: string | null; temp_password?: string },
 ) {
-  const username = (input.username ?? '').trim().toLowerCase();
-  const displayName = (input.display_name ?? '').trim();
-  const role = input.role ?? 'student';
-  const classId = input.class_id ?? null;
+  const username =
+    typeof input.username === 'string' ? input.username.trim().toLowerCase() : '';
+  const displayName = typeof input.display_name === 'string' ? input.display_name.trim() : '';
+  const role = typeof input.role === 'string' ? input.role : 'student';
+  const classId = typeof input.class_id === 'string' && input.class_id ? input.class_id : null;
 
   if (!USERNAME_RE.test(username)) {
     return { error: 'Nom d’utilisateur invalide (3-30 caractères : lettres, chiffres, . _ -).' };
   }
-  if (!displayName) return { error: 'Le nom affiché est requis.' };
+  if (!displayName || displayName.length > 120) {
+    return { error: 'Le nom affiché est requis (120 caractères maximum).' };
+  }
   if (!VALID_ROLES.includes(role)) return { error: 'Rôle invalide.' };
   if (classId) {
-    const { data: cls } = await service.from('classes').select('id').eq('id', classId).single();
+    const { data: cls, error: classError } = await service
+      .from('classes')
+      .select('id')
+      .eq('id', classId)
+      .maybeSingle();
+    if (classError) return { error: 'Impossible de vérifier la classe. Réessayez.' };
     if (!cls) return { error: 'Classe introuvable.' };
   }
 
-  const { data: existing } = await service.from('profiles').select('id').eq('username', username).maybeSingle();
+  const { data: existing, error: existingError } = await service
+    .from('profiles')
+    .select('id')
+    .eq('username', username)
+    .maybeSingle();
+  if (existingError) return { error: 'Impossible de vérifier l’identifiant. Réessayez.' };
   if (existing) return { error: 'Ce nom d’utilisateur est déjà utilisé.' };
 
-  const tempPassword = input.temp_password?.trim() || generateTempPassword();
-  if (tempPassword.length < 8) return { error: 'Le mot de passe temporaire doit contenir au moins 8 caractères.' };
+  const tempPassword =
+    (typeof input.temp_password === 'string' ? input.temp_password.trim() : '') ||
+    generateTempPassword();
+  if (tempPassword.length < 8) {
+    return { error: 'Le mot de passe temporaire doit contenir au moins 8 caractères.' };
+  }
 
+  const email = syntheticEmail(username);
   const { data: created, error: createError } = await service.auth.admin.createUser({
-    email: syntheticEmail(username),
+    email,
     password: tempPassword,
     email_confirm: true,
     user_metadata: { username, display_name: displayName },
   });
-  if (createError || !created?.user) {
-    return { error: createError?.message ?? 'Impossible de créer le compte.' };
+
+  let authUserId = created?.user?.id ?? null;
+
+  if (createError || !authUserId) {
+    const alreadyExists =
+      createError?.message?.toLowerCase().includes('already') ||
+      createError?.message?.toLowerCase().includes('déjà');
+    if (!alreadyExists) {
+      return { error: createError?.message ?? 'Impossible de créer le compte.' };
+    }
+
+    // A previous failed request may have left an auth user without a profile.
+    // Only clean it up after confirming that no profile references it.
+    try {
+      const orphan = await findAuthUserByEmail(service, email);
+      if (!orphan) return { error: 'Ce compte existe déjà. Contactez l’administrateur.' };
+      const { data: linkedProfile } = await service
+        .from('profiles')
+        .select('id')
+        .eq('id', orphan.id)
+        .maybeSingle();
+      if (linkedProfile) {
+        return { error: 'Ce nom d’utilisateur est déjà utilisé.' };
+      }
+      const { error: deleteError } = await service.auth.admin.deleteUser(orphan.id);
+      if (deleteError) {
+        return { error: 'Impossible de nettoyer un compte incomplet. Contactez l’administrateur.' };
+      }
+      const retry = await service.auth.admin.createUser({
+        email,
+        password: tempPassword,
+        email_confirm: true,
+        user_metadata: { username, display_name: displayName },
+      });
+      if (retry.error || !retry.data?.user) {
+        return { error: retry.error?.message ?? 'Impossible de créer le compte.' };
+      }
+      authUserId = retry.data.user.id;
+    } catch (e) {
+      console.error('orphan cleanup failed:', e);
+      return { error: 'Ce compte existe déjà mais est incomplet. Contactez l’administrateur.' };
+    }
+  }
+
+  if (!authUserId) {
+    return { error: 'Impossible de créer le compte.' };
   }
 
   const { error: profileError } = await service.from('profiles').insert({
-    id: created.user.id,
+    id: authUserId,
     username,
     display_name: displayName,
     role,
@@ -120,13 +201,19 @@ async function createSingleUser(
     must_change_password: true,
   });
   if (profileError) {
-    await service.auth.admin.deleteUser(created.user.id);
+    const { error: rollbackError } = await service.auth.admin.deleteUser(authUserId);
+    if (rollbackError) {
+      console.error('rollback failed for auth user', authUserId, rollbackError);
+      return {
+        error: `Profil non créé : ${profileError.message}. Le compte Auth n’a pas pu être supprimé automatiquement.`,
+      };
+    }
     return { error: `Profil non créé : ${profileError.message}` };
   }
 
-  await audit(service, actorId, 'user.create', 'profile', created.user.id, { username, role });
+  await audit(service, actorId, 'user.create', 'profile', authUserId, { username, role });
   return {
-    user: { id: created.user.id, username, display_name: displayName, role, class_id: classId },
+    user: { id: authUserId, username, display_name: displayName, role, class_id: classId },
     temp_password: tempPassword,
   };
 }
@@ -186,9 +273,17 @@ Deno.serve(async (req) => {
       if (tempPassword.length < 8) return json({ error: 'Mot de passe trop court (8 caractères min).' }, 400);
       const { error } = await service.auth.admin.updateUserById(userId, { password: tempPassword });
       if (error) return json({ error: error.message }, 400);
-      await service.from('profiles').update({ must_change_password: true }).eq('id', userId);
+      const { error: profileError } = await service
+        .from('profiles')
+        .update({ must_change_password: true })
+        .eq('id', userId);
       await audit(service, actorId, 'user.reset_password', 'profile', userId, {});
-      return json({ temp_password: tempPassword });
+      return json({
+        temp_password: tempPassword,
+        warning: profileError
+          ? 'Mot de passe réinitialisé, mais le changement obligatoire n’a pas pu être enregistré.'
+          : undefined,
+      });
     }
 
     if (action === 'set_active') {
@@ -201,7 +296,11 @@ Deno.serve(async (req) => {
       const { error: banError } = await service.auth.admin.updateUserById(userId, {
         ban_duration: isActive ? 'none' : '876000h',
       });
-      if (banError) return json({ error: banError.message }, 400);
+      if (banError) {
+        // Keep Auth and profile state consistent.
+        await service.from('profiles').update({ is_active: !isActive }).eq('id', userId);
+        return json({ error: banError.message }, 400);
+      }
       await audit(service, actorId, isActive ? 'user.reactivate' : 'user.disable', 'profile', userId, {});
       return json({ ok: true });
     }
@@ -216,10 +315,26 @@ Deno.serve(async (req) => {
         patch.display_name = name;
       }
       if (body.role !== undefined) {
-        if (!VALID_ROLES.includes(String(body.role))) return json({ error: 'Rôle invalide.' }, 400);
-        patch.role = String(body.role);
+        const nextRole = String(body.role);
+        if (!VALID_ROLES.includes(nextRole)) return json({ error: 'Rôle invalide.' }, 400);
+        if (userId === actorId && nextRole !== 'admin') {
+          return json({ error: 'Vous ne pouvez pas retirer votre propre rôle administrateur.' }, 400);
+        }
+        patch.role = nextRole;
+      }
+      if (body.class_id !== undefined) {
+        const nextClassId = body.class_id || null;
+        if (nextClassId) {
+          const { data: cls, error: classError } = await service
+            .from('classes')
+            .select('id')
+            .eq('id', nextClassId)
+            .maybeSingle();
+          if (classError) return json({ error: 'Impossible de vérifier la classe.' }, 400);
+          if (!cls) return json({ error: 'Classe introuvable.' }, 400);
+        }
+        patch.class_id = nextClassId;
       }
-      if (body.class_id !== undefined) patch.class_id = body.class_id || null;
       if (Object.keys(patch).length === 0) return json({ error: 'Aucune modification.' }, 400);
       const { error } = await service.from('profiles').update(patch).eq('id', userId);
       if (error) return json({ error: error.message }, 400);
```

---

## Analyse pour revue (2 décembre 2026)

### Imports / dépendances de la version dépôt
- Un seul import : `createClient` depuis `https://esm.sh/@supabase/supabase-js@2` (ligne 8).
- Aucun autre fichier, aucun import local, aucun `import_map`, aucun `config.toml` dans le dépôt.
- Variables d'environnement lues au runtime (injectées par la plateforme, jamais modifiées par un déploiement de fonction) : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- APIs plateforme utilisées : `Deno.serve`, `crypto.getRandomValues`, `fetch` (via supabase-js).

### Raison suspectée de l'échec de boot v1
- Fait prouvé : la passerelle répond `503 BOOT_ERROR` ("Function failed to start") au preflight — le code v1 n'est jamais exécuté (voir `probe-results.txt`).
- Fait vérifié localement : le source v1 (commit `b802e00`, dont le corps déployé est la transpilation) et le source dépôt passent tous deux le contrôle de syntaxe (`node --check` avec suppression des types). L'échec de boot n'est donc pas une erreur de syntaxe du code applicatif.
- Hypothèse principale (non prouvable sans les logs Dashboard de la fonction, inaccessibles via le connecteur) : l'artefact v1 a été créé par un envoi de corps brut transpilé à la main (nom "Admin Users Management", version 1, jamais testé par un appel réel) ; ce mode de création ne produit pas le bundle (eszip) qu'un `supabase functions deploy` génère, notamment la résolution/mise en cache de l'import distant `esm.sh` au déploiement — le worker échoue alors au démarrage.
- Conséquence honnête : le nouveau source a la même structure de boot (même import unique, même `Deno.serve`). Il ne "corrige" pas le boot par son code ; c'est le redéploiement propre (bundle CLI) qui remplace l'artefact défectueux. Option de durcissement possible avant déploiement : basculer l'import vers `npm:@supabase/supabase-js@2` (support natif du runtime, sans fetch esm.sh au boot). À décider lors de l'approbation.
- Après déploiement, revérification prévue : la même sonde doit montrer `OPTIONS → 200` avec en-têtes CORS, faute de quoi nous ne déclarerons pas le correctif réussi.

### Récupération d'orphelin — suppression d'un compte valide ?
Chemin concerné (`createSingleUser`, uniquement si `createUser` répond "déjà enregistré") :
1. Recherche de l'utilisateur Auth par e-mail synthétique `<username>@classroom.local` (`findAuthUserByEmail`, paginé).
2. Vérification `profiles WHERE id = orphan.id` : **si un profil existe, retour d'erreur immédiat, aucune suppression.**
3. Suppression uniquement si aucun profil n'a cet `id` — donc un compte Auth sans profil, inutilisable (aucun rôle, aucune classe, connexion bloquée faute de profil).
4. Le rollback après échec d'insertion du profil ne supprime que l'`authUserId` créé quelques lignes plus haut dans la même requête.

Limite résiduelle identifiée à la revue : l'erreur de la requête de l'étape 2 n'est pas vérifiée (`data` vaudrait `null` en cas d'échec réseau transitoire, ce qui autoriserait à tort la suppression). Correctif proposé (3 lignes, avant tout déploiement) : vérifier `linkedError` et abandonner la récupération en cas d'erreur. Fenêtre de course théorique également : un profil inséré entre l'étape 2 et la suppression (créations concurrentes du même identifiant) — probabilité très faible, même correctif par re-vérification juste avant suppression si souhaité.

### Périmètre exact du déploiement (si approuvé)
- Une seule fonction : `admin-users`, projet `fkqvcrrhfffhizsvmlex` ; nouvelle version du code uniquement.
- `verify_jwt` conservé à `true` explicitement.
- Aucun changement : schéma base de données, migrations, politiques RLS, secrets, configuration Auth, autres fonctions (il n'en existe aucune autre), bucket Storage.
- Le déploiement ne crée/supprime aucun compte ; les actions de la fonction ne s'exécutent qu'à l'appel d'un admin authentifié.

---

## Addendum — durcissement récupération orphelin (revue)

```diff
diff --git a/supabase/functions/admin-users/index.ts b/supabase/functions/admin-users/index.ts
index 8fb510d..61fb1c4 100644
--- a/supabase/functions/admin-users/index.ts
+++ b/supabase/functions/admin-users/index.ts
@@ -159,11 +159,16 @@ async function createSingleUser(
     try {
       const orphan = await findAuthUserByEmail(service, email);
       if (!orphan) return { error: 'Ce compte existe déjà. Contactez l’administrateur.' };
-      const { data: linkedProfile } = await service
+      const { data: linkedProfile, error: linkedError } = await service
         .from('profiles')
         .select('id')
         .eq('id', orphan.id)
         .maybeSingle();
+      // A failed lookup proves nothing: abort recovery rather than risk
+      // deleting a valid Auth account whose profile could not be read.
+      if (linkedError) {
+        return { error: 'Impossible de vérifier l’existence du profil. Réessayez.' };
+      }
       if (linkedProfile) {
         return { error: 'Ce nom d’utilisateur est déjà utilisé.' };
       }
```

Tests comportementaux ajoutés : `src/__tests__/admin-users-function.test.ts` (le vrai source de la fonction, seuls l'import supabase-js et `Deno` étant substitués) — profil trouvé / profil absent / échec de la requête. Suite complète : 13/13, lint 0 erreur, build OK.
