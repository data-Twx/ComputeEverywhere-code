# Cheat Sheet : Intégration avec l'API ComputeEverywhere

Ce document est un **pense-bête** pour le développeur qui intégrera l'API ComputeEverywhere (CE) dans le projet.

---

## 🔧 Objectifs
- Permettre aux tâches agentiques d'être sous-traitées via l'API CE.
- Préparer le code pour une intégration **modulaire** et **sélective** (seul le notebook Python est géré côté client).
- Assurer la compatibilité avec l'API CE (ComputeEverywhere API spec).

---

## 📦 Modules à intégrer (priorité : Module 1 → Module 5)

| Module | Statut | Description | Fichiers clés | Responsable |
|--------|--------|-------------|---------------|-------------|
| **Module 1 : Contrat** | ✅ Fait | Définition des interfaces et types pour les jobs de calcul. | `packages/core/src/compute/contract.ts` | Ce dépôt |
| **Module 2 : Transport HTTP** | ⏳ À faire | Gestion des requêtes HTTP signées vers l'API CE. | `packages/core/src/compute/transport.ts` | Dev API CE |
| **Module 3 : Outils Compute** | ⏳ À faire | Implémentation des outils de calcul (ex: notebook Python, notebook R, etc.). | `packages/core/src/compute/tools.ts` | Dev API CE |
| **Module 4 : UI Temps Réel** | ⏳ À faire | Abonnement aux logs, résultats, et statut des jobs. | `packages/core/src/compute/ui.ts` | Dev API CE |
| **Module 5 : Configuration CE** | ⏳ À faire | Gestion des sessions, workspaces, et paramètres CE. | `packages/core/src/compute/config.ts` | Dev API CE |

---

## 🌐 API ComputeEverywhere : Endpoints clés

| Endpoint | Méthode | Description | Paramètres attendus | Exemple de réponse |
|----------|---------|-------------|---------------------|---------------------|
| `/sessions/access` | POST | Créer une session CE. | `{ agentId, workspaceId, meta? }` | `{ sessionId, token, expiresAt }` |
| `/workspace` | POST | Créer un workspace CE. | `{ name, computeConfig }` | `{ workspaceId, status, computeConfig }` |
| `/compute/jobs` | POST | Créer un job de calcul. | `{ sessionId, input, meta? }` | `{ jobId, status, createdAt }` |
| `/compute/jobs/{id}` | GET | Récupérer un job. | `jobId` | `{ job: ComputeJob, logs? }` |
| `/compute/jobs/{id}/cancel` | POST | Annuler un job. | `jobId` | `{ success: boolean }` |

---

## 🔐 Authentification

L'API CE utilise des **tokens signés** (JWT ou similaire).
Le transport doit inclure l'en-tête :
```
Authorization: Bearer <token>
```

**Où obtenir le token ?**
- Via `/sessions/access` (retourne `{ token, expiresAt }`).
- Le token doit être **rafraîchi** avant expiration (vérifier `expiresAt`).

---

## 📝 Exemple de flux agentique (notebook Python)

### 1. Créer une session CE
```python
# Python (pseudo-code)
response = requests.post(
    "https://api.computeeverywhere.com/sessions/access",
    json={"agentId": "agent-123", "workspaceId": "ws-456"},
    headers={"Content-Type": "application/json"}
)
session = response.json()
```

### 2. Lancer un job de calcul
```python
job = requests.post(
    "https://api.computeeverywhere.com/compute/jobs",
    json={
        "sessionId": session["sessionId"],
        "input": {"code": "print(2+2)", "language": "python"}
    },
    headers={"Authorization": f"Bearer {session['token']}"}
).json()
```

### 3. Récupérer le résultat
```python
result = requests.get(
    f"https://api.computeeverywhere.com/compute/jobs/{job['id']}",
    headers={"Authorization": f"Bearer {session['token']}"}
).json()

if result["job"]["status"] == "completed":
    print("Résultat :", result["job"]["output"])
```

### 4. Annuler un job (si timeout ou erreur)
```python
requests.post(
    f"https://api.computeeverywhere.com/compute/jobs/{job['id']}/cancel",
    headers={"Authorization": f"Bearer {session['token']}"}
)
```

---

## ⚠️ Points d'attention

1. **Proxy non configuré** :
   - Le notebook Python doit être câblé sur `/sessions/access` et `/workspace`, mais **ne pas gérer `proxy_not_configured`** pour l'instant.
   - La configuration du proxy est du ressort du **dev API CE**.

2. **Sécurité** :
   - Toujours valider les tokens et vérifier les `expiresAt`.
   - Ne jamais exposer les tokens dans les logs ou l'UI.

3. **Gestion des erreurs** :
   - Utiliser les `ComputeError` définis dans `contract.ts` pour uniformiser les erreurs.
   - Les erreurs doivent être **rejouables** (ex: `RETRYABLE_ERRORS`).

4. **Logs et monitoring** :
   - Les logs doivent être **streamés en temps réel** (Module 4).
   - Utiliser des IDs uniques (`jobId`, `sessionId`) pour le tracing.

---

## 🛠️ Outils utiles

- **Postman/Insomnia** : Pour tester les endpoints CE avant intégration.
- **TypeScript** : Le contrat (`contract.ts`) est écrit en TS pour une meilleure typage et autocomplétion.
- **Jest** : Les tests doivent couvrir les cas nominaux et les erreurs.

---

## 📌 Prochaines étapes (pour le dev API CE)

1. **Module 2 : Transport HTTP**
   - Implémenter `packages/core/src/compute/transport.ts` avec :
     - `fetchWithRetry()` pour gérer les timeouts et retries.
     - `signRequest()` pour signer les requêtes avec le token CE.

2. **Module 3 : Outils Compute**
   - Implémenter `packages/core/src/compute/tools.ts` avec :
     - `NotebookPythonTool` (handler pour exécuter du code Python).
     - `NotebookRTool` (handler pour exécuter du code R).

3. **Module 4 : UI Temps Réel**
   - Implémenter `packages/core/src/compute/ui.ts` avec :
     - `subscribeToJob()` pour abonner l'UI aux logs et résultats.
     - `unsubscribe()` pour nettoyer les abonnements.

4. **Module 5 : Configuration CE**
   - Implémenter `packages/core/src/compute/config.ts` avec :
     - `createSession()` et `createWorkspace()`.
     - Gestion des `computeConfig` (limites CPU, mémoire, GPU).

---

## 📂 Arborescence du module `compute/`

```
packages/core/src/compute/
├── contract.ts          # Module 1 : Contrat (interfaces/types)
├── transport.ts         # Module 2 : Transport HTTP
├── tools.ts             # Module 3 : Outils Compute
├── ui.ts                # Module 4 : UI Temps Réel
└── config.ts            # Module 5 : Configuration CE
```

---

## 🔄 Workflow de développement

1. **Fork** : `data-Twx/ComputeEverywhere-code` (branche `2.0`).
2. **Cloner** : `git clone git@github.com:data-Twx/ComputeEverywhere-code.git` (ou HTTPS).
3. **Créer une branche** : `git checkout -b feature/compute-everywhere-modules`.
4. **Implémenter un module** → **Pousser** → **PR** → **Review**. 
5. **Itérer** module par module (1 → 5).

---

## 🤝 Collaboration

- **Ce dépôt** : Contient le contrat (`contract.ts`) et ce cheat sheet.
- **Dev API CE** : Doit implémenter les Modules 2-5 et intégrer l'API CE.
- **Documentation** : Toujours mettre à jour ce fichier après chaque implémentation.

---

## 📞 Contact

Pour toute question sur l'intégration API CE :
- Contacter le **dev API CE** (à désigner).
- Référer à la **spec officielle de l'API ComputeEverywhere**. 

---

*Ce document doit être mis à jour après chaque intégration de module.*
