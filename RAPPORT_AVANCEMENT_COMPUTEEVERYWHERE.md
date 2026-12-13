# Rapport d'avancement complet : ComputeEverywhere-code
**Date** : 13 décembre 2026
**Statut au 13 décembre 2026** : intégration locale sur branche `2.0`; typecheck OpenCode et 28 tests backend réussis. API jobs en file `pending`; claim/résultat et worker Docker sont doublement opt-in, local-only, et non validés avec Docker réel. Pas d’exécution locataire validée ni de fallback sur PC locataire; R/Bash et notebook locataire désactivés.

---

## ✅ Module 1 : Contrat Compute (`packages/core/src/compute/contract.ts`)
**Fichier** : [packages/core/src/compute/contract.ts](https://github.com/data-Twx/ComputeEverywhere-code/blob/2.0/packages/core/src/compute/contract.ts)
**Statut** : 🟡 Contrat session aligné sur l’API Django; le job est stocké en file d’attente et les champs claim expérimentaux existent, sans worker.

### Contenu
- `ComputeJob` décrit les champs du job JSON; détail et résultats sont enveloppés dans `{job, logs}` et `{job, artifacts}`.
- `ComputeEverywhereSession` représente les données de réservation consommées depuis l’API Django.
- `ComputeError`/`COMPUTE_ERRORS` normalisent les erreurs remontées par le client.

### Exemple d'utilisation
Le modèle `ComputeJob` est servi par Django. Les ressources restent au statut `pending` tant qu’aucun worker d’exécution n’existe.

---

## 🚧 Module 2 : Transport HTTP (`packages/core/src/compute/transport.ts`)
**Statut** : 🟡 Client HTTP JWT et mapping d’erreurs implémentés; API locale de file d’attente présente, worker distant absent

### Fonctionnalités locales
- Client HTTP JWT Bearer, timeout configurable et mapping des erreurs 4xx/5xx.
- `getRenterSession(id)` consomme `GET /api/sessions/` et filtre la réservation du compte authentifié.
- Types du client alignés sur POST job direct et wrappers de détail/résultats de l’API.
- L’API locale expose POST/GET collection, détail, résultats et annulation; le client TypeScript suit les wrappers JSON actuels. Aucun worker ne prend les jobs en charge.
- Le JWT de locataire est distinct du HMAC utilisé exclusivement par l’agent hôte. L’outil est enregistré seulement si le token est présent quand le registre est initialisé.

### Payload accepté par l’API locale
```json
{
  "session_id": 123,
  "tool": "NotebookPython",
  "input": {"code": "print(2+2)", "language": "python"}
}
```


---

## 🚧 Module 3 : Outil Python OpenCode (`packages/opencode/src/tool/compute.ts`)
**Statut** : 🟡 Intégré localement et protégé par permission/session; création API disponible en file d’attente, sans exécuteur distant

### Fonctionnalités
- Un outil OpenCode `compute_notebook_python` est enregistré dans le ToolRegistry (visible seulement si `COMPUTEEVERYWHERE_API_TOKEN` est défini).
- Il demande la permission OpenCode `compute`, valide l’ID numérique, limite le script à 64 Ko et vérifie que la réservation est payée, confirmée et au statut workspace `running` avant d’essayer la soumission.
- R et Bash distants restent désactivés (aucun runtime disponible).

### Fonctionnement actuel / limite
L’outil est inclus dans la liste builtin du ToolRegistry uniquement si `COMPUTEEVERYWHERE_API_TOKEN` existe au moment de l’initialisation du registre. Il vérifie le JWT sur `GET /api/sessions/`, exige une réservation payée/confirmée/running et demande l’autorisation outil `compute`; taille code plafonnée à 64 Ko. Puis il tente `POST /api/compute/jobs/`. Les routes locataire stockent une demande pending. Le bridge worker est invoqué seulement avec les deux opt-ins et une API localhost; aucun Docker réel n’a pu être lancé ici, donc aucun calcul/résultat n’est validé. Pas de fallback local.

### Contrat API locale (file d’attente seulement)
`POST /api/compute/jobs/` répond `202` et stocke un job `pending`; aucun worker ne l’exécute. Le payload accepté est `{ "session_id": 123, "tool": "NotebookPython", "input": {"code": "print(2+2)", "language": "python"} }`.

---

## 🚧 Module 4 : Suivi de job (`packages/core/src/compute/ui.ts`)
**Statut** : 🟡 Polling HTTP local toutes les 2 s et cleanup implémentés; endpoint détail disponible, aucun SSE ni worker

### Fonctionnalités
- Le client effectue un polling HTTP du détail de job toutes les 2 secondes.
- Callback reçoit statut, logs et output quand l’API retourne ces champs.
- unsubscribe ferme le polling et libère le timer; reconnexion/retry et SSE restent à faire quand un endpoint stream sera disponible.

**Limite** : l’API détail est disponible; en l’absence de worker les jobs restent `pending` et aucun log/résultat n’arrive. Aucun endpoint SSE n’est exposé.

---

## 🚧 Module 5 : Configuration CE (`packages/core/src/compute/config.ts`)
**Statut** : ⚠️ Lecture d’une réservation existante et calcul client des limites CPU/RAM/temps; la création workspace reste fermée car l’API et le proxy WSS ne sont pas déployés.

### Fonctionnalités
- `getSession(reservationId)` lit une réservation déjà possédée par le JWT du locataire.
- Le module actuel expose `validateConfig`; la récupération des limites réelles d’une réservation reste à implémenter.
- Aucune création workspace/session n’est simulée par OpenCode.
```

---

## 📄 Fichier d'intégration : `COMPUTE_EVERYWHERE_INTEGRATION.md`
**Fichier** : [COMPUTE_EVERYWHERE_INTEGRATION.md](https://github.com/data-Twx/ComputeEverywhere-code/blob/2.0/COMPUTE_EVERYWHERE_INTEGRATION.md)
**Statut** : ⚠️ Guide actualisé localement (modifications non commitées).

### Contenu
1. **Authentification** : JWT utilisateur via `COMPUTEEVERYWHERE_API_TOKEN`.
2. **Flux actuel** : réservation existante → permission OpenCode → création d’un job `pending` (sans exécution).
3. **Endpoints actuels/projetés** :

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/api/sessions/` | GET | Lister les réservations du compte locataire (implémenté). |
| `/api/sessions/{id}/access/` | POST | Accès workspace fermé en production tant que proxy WSS non audité. |
| `/api/compute/jobs/` | GET/POST | Lister ou créer un job `pending` (aucun worker). |
| `/api/compute/jobs/{id}/` | GET | Détail et logs, propriétaire uniquement. |
| `/api/compute/jobs/{id}/results/` | GET | Détail et artifacts (actuellement vides). |
| `/api/compute/jobs/{id}/cancel/` | POST | Annuler un job pending. |
| `/api/agent/machines/{id}/compute-jobs/` | GET signé | Lister métadonnées pending pour l’agent machine; code jamais inclus. |

4. **Bonnes pratiques** : timeouts, validation des entrées/sorties, logs des erreurs.

---

## 🚀 Marche à suivre pour finaliser le travail

### Environnement local utilisé
```powershell
bun install --frozen-lockfile --ignore-scripts
cd packages/opencode
bun typecheck
```
Le typecheck doit être exécuté depuis `packages/opencode`.

### Vérifications
- `bun typecheck` depuis `packages/opencode` : réussi.
- Worker local : `python -m unittest -v test_compute_jobs test_job_worker test_agent_worker` — 11 tests réussis; `python -m compileall -q .` réussi depuis le client hôte. Aucun conteneur réel lancé; `docker info` a expiré pendant la vérification locale.
- `git diff --check` dans `ComputeEverywhere-code` : aucune erreur d’espacement.
- Tests backend Django : 28 tests réussis, dont HMAC/rejeu, visibilité machine-scopée, claim off par défaut, prise atomique à usage unique, reprise après expiration et bornes de résultat.
- `manage.py check` et `makemigrations --check --dry-run` réussis.
- Aucun test d’exécution de job possible sans worker distant.

### Prochaines étapes worker — exécution locataire toujours désactivée
- L’endpoint agent HMAC `GET /api/agent/machines/<id>/compute-jobs/` liste les métadonnées des jobs pending. Avec deux opt-ins et un backend local, `poll_once` peut réclamer le job et appeler le prototype Docker; par défaut, il n’exécute rien.
- Claim (lease 60 s) et résultat borné sont désactivés par défaut côté API (`COMPUTEEVERYWHERE_AGENT_JOB_CLAIM_ENABLED=false`); l’agent exige aussi `COMPUTEEVERYWHERE_LOCAL_JOB_EXECUTION=true` et un backend local.
- `poll_once` appelle `job_worker.py` si les deux opt-ins sont présents et l’API est localhost HTTP; il exige l’image préchargée. Le probe Docker a expiré, donc aucun job réel n’a été exécuté et le prototype n’est pas validé.
- Avant tout essai : utiliser une VM de développement jetable avec image préchargée et jobs non sensibles; vérifier limite RAM/CPU, timeout, sortie bornée, terminaison/conteneur résiduel et reprise du claim expiré.
- Faire la revue sécurité de Docker sur Windows/WSL2, du code Python non fiable, des accès fichiers, du daemon Docker et de l’auth HMAC. Aucun flag ne doit être activé en production et aucun notebook locataire n’est ouvert.

### 4️⃣ Tester l'intégration
Les routes API peuvent être testées localement (création, isolation par utilisateur, validation et annulation pending); le test de bout en bout d’exécution reste bloqué par l’absence de worker. Ne jamais assimiler un job pending à un calcul terminé.

### 5️⃣ Documenter les changements
- Mettre à jour `COMPUTE_EVERYWHERE_INTEGRATION.md` après chaque implémentation.
- Documenter les erreurs possibles et leurs solutions.

---

## 📂 Structure des fichiers
```
ComputeEverywhere-code/
├── packages/
│   └── core/
│       └── src/
│           └── compute/
│               ├── contract.ts      # Module 1 : Contrat (interfaces/types)
│               ├── transport.ts     # Module 2 : HTTP JWT du locataire
│               ├── tools.ts         # Module 3 : adaptateur cœur désactivé; tool OpenCode distinct
│               ├── ui.ts            # Module 4 : polling HTTP local; endpoint absent
│               └── config.ts        # Module 5 : lecture réservation / limites
├── COMPUTE_EVERYWHERE_INTEGRATION.md  # Guide d'intégration et bonnes pratiques
└── RAPPORT_AVANCEMENT_COMPUTEEVERYWHERE.md  # Ce document
```

---

## 🔗 Liens utiles
- [Fork ComputeEverywhere-code (branche 2.0)](https://github.com/data-Twx/ComputeEverywhere-code/tree/2.0)
- [Dépôt amont : anomalyco/opencode (vscode-v1.0.1)](https://github.com/anomalyco/opencode/tree/vscode-v1.0.1)

---

## 📌 Rappel des priorités
| Module | Priorité | Statut | Prochaine dépendance |
|--------|----------|--------|----------------------|
| **1. Contrat** | ⭐ | 🟡 Contrat client provisoire | Valider réponse avec API jobs |
| **2. Transport HTTP** | ⭐ | ✅ Client/typecheck | Endpoints Django jobs |
| **3. Outil Python OpenCode** | ⭐⭐⭐ | 🟡 Permissionné, sans exécution disponible | Backend job + worker distant |
| **4. Suivi** | ⭐⭐ | 🟡 Polling local | Endpoint état/logs |
| **5. Configuration CE** | ⭐⭐ | 🟡 Lecture réservation seulement | Proxy WSS/workspace audités |

---

## ⚠️ Blocages réels
1. Les endpoints jobs Django (création, état, résultats, annulation) et leur contrôle de propriété n’existent pas.
2. Aucun worker/agent ne récupère et exécute le job; ne pas lancer un runtime locataire avant isolation testée.
3. Proxy WSS et accès notebook restent fermés jusqu’à revue de sécurité et validation du cycle de suppression.

---

## 💡 Ordre de travail recommandé
1. Ajouter les endpoints Django jobs et leurs tests d’autorisation/validation.
2. Implémenter la file/prise en charge par l’agent hôte, sans exécuter le code dans le serveur web.
3. Valider isolation du conteneur, logs/sortie plafonnés, timeout et annulation.
4. Faire le test de bout en bout uniquement après revue sécurité; ne jamais basculer en exécution locale.

---
**Prochaine étape** : implémenter localement puis valider les endpoints `/api/compute/jobs/` (création, état, résultats, annulation) côté API Django; avant leur livraison, le tool OpenCode retourne explicitement les erreurs API et n’exécute aucun code localement.
