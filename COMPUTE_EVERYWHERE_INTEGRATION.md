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
| **Module 2 : Transport HTTP** | ✅ Typecheck OK | HTTP JWT, timeout, erreurs 4xx/5xx; endpoint jobs absent du backend | `packages/core/src/compute/transport.ts` | Ce dépôt + API |
| **Module 3 : Outil Python OpenCode** | ✅ Typecheck OK | Tool natif permissionné, valide réservation; API job absente donc soumission échoue explicitement | `packages/opencode/src/tool/compute.ts` | Ce dépôt + API |
| **Module 4 : Suivi** | 🟡 Polling local | Poll status/logs avec cleanup subscription; endpoints correspondants absents | `packages/core/src/compute/ui.ts` | Ce dépôt + API |
| **Module 5 : Configuration CE** | 🟡 Partiel | Lit réservation et limites RAM/threads; création workspace désactivée (proxy/isolation à faire) | `packages/core/src/compute/config.ts` | Ce dépôt + API |

---

## 🌐 API ComputeEverywhere : endpoints prévus / disponibles

| Endpoint | Méthode | Description | Paramètres attendus | Exemple de réponse |
|----------|---------|-------------|---------------------|---------------------|
| `/api/sessions/` | GET | Lister les réservations/sessions du compte locataire | JWT utilisateur | Liste des sessions |
| `/api/sessions/{id}/access/` | POST | Prototyped, accès désactivé hors DEBUG jusqu’au proxy WSS audité | JWT propriétaire de la réservation | `503` en prod: proxy non configuré |
| `/api/compute/jobs/` | POST | Créer une demande pending (aucun worker/exécution) | `{ session_id, tool, input: { code, language } }` + JWT | `202` + job UUID |
| `/api/compute/jobs/{id}/` | GET | Lire statut, logs, sortie | JWT + job propriétaire | Job en attente (aucun worker) |
| `/api/compute/jobs/{id}/cancel/` | POST | Annuler un job pending | JWT + job propriétaire | Annulation en attente uniquement |
| `/api/compute/jobs/{id}/results/` | GET | Lire sortie et artifacts | JWT + job propriétaire | Sortie vide jusqu’au worker |
| `/api/agent/machines/{id}/compute-jobs/` | GET | Lister métadonnées pending pour l’hôte assigné | HMAC machine | Métadonnées seulement, aucun code |
| `/api/agent/machines/{id}/compute-jobs/{uuid}/claim/` | POST | Claim atomique expérimental; off par défaut, appelé par agent uniquement en dev local | HMAC machine + deux opt-ins | Claim token + code après vérification du worker local |
| `/api/agent/machines/{id}/compute-jobs/{uuid}/result/` | POST | Retour bounded d’un job claimé, expérimental off par défaut | HMAC machine + claim token | Statut terminal et sortie plafonnée |

---

## 🔐 Authentification

L’API du site authentifie le locataire via le JWT de compte ComputeEverywhere (pas de session workspace distincte pour l’instant). L’agent hôte garde son authentification HMAC séparée. Le transport client inclut :
```
Authorization: Bearer <token>
```

Le JWT est obtenu par la connexion normale au site (`POST /api/auth/login/`). Le secret `COMPUTEEVERYWHERE_API_TOKEN` est lu côté processus OpenCode; ne jamais le placer dans les sources, les arguments du modèle ou les logs. Le client refait l’authentification par appel; le refresh JWT doit être pris en charge par le stockage/flow de compte, pas simulé par une fausse session.

---

## 📝 Flux API jobs local (file d’attente, sans exécution)

### 1. Lister et valider une réservation
```http
GET /api/sessions/
Authorization: Bearer <JWT utilisateur>
```
L’API ne soumet que pour une réservation du compte avec `payment_status=paid`, `status=confirmed`, période active et `workspace_status=running`. `POST /api/sessions/<id>/access/` reste volontairement fermé en production tant que le proxy WSS n’est pas audité.

### 2. Créer un job pending
`POST /api/compute/jobs/` crée une demande en base avec statut `pending`, après contrôle du JWT, de la propriété, du paiement, de la période et du workspace. La réponse `202` contient le job et son UUID. Aucun worker n’est configuré; cela ne lance pas Python.

Contrat accepté :
```json
{"session_id": 123, "tool": "NotebookPython", "input": {"code": "print(2+2)", "language": "python"}}
```

### 3. Lire statut/résultat
`GET /api/compute/jobs/<id>/` retourne le job et les logs; `GET /api/compute/jobs/<id>/results/` retourne aussi `artifacts`. Seul le locataire propriétaire voit le job. Sans worker, statut reste `pending`, output est nul et logs/artifacts sont vides.

### 4. Annuler un job
`POST /api/compute/jobs/<id>/cancel/` marque un job `pending` comme `cancelled`. Requiert le JWT du propriétaire; toute autre identité obtient 404. Aucun job actif n’est exécutable actuellement.

### 5. Poll agent hôte (observation uniquement)
`GET /api/agent/machines/<id>/compute-jobs/` requiert le HMAC machine, un timestamp/signature frais et retourne jusqu’à 50 métadonnées de jobs pending liés à des réservations actives de cet hôte. Le code n’est pas inclus. C’est une observation seulement. Le pont claim/worker est désormais présent dans `poll_once`, mais exige les deux opt-ins et refuse les backends distants; l’agent ne lance rien en configuration par défaut.

---

## ⚠️ Points d'attention

1. **Proxy non configuré** :
   - L’accès workspace reste fermé en production tant que le proxy WSS n’est pas déployé et audité.
   - L’outil OpenCode ne crée pas de workspace et ne traite pas `proxy_not_configured` comme un succès.

2. **Sécurité** :
   - Le JWT du locataire est fourni par l’authentification du compte; les endpoints jobs doivent vérifier expiration, autorisation et propriété de réservation.
   - Ne jamais exposer les tokens dans les logs ou l'UI.

3. **Gestion des erreurs** :
   - Utiliser les `ComputeError` définis dans `contract.ts` pour uniformiser les erreurs.
   - Les erreurs doivent être **rejouables** (ex: `RETRYABLE_ERRORS`).

4. **Logs et monitoring** :
   - L’API retourne actuellement des logs stockés sur le job; le streaming temps réel attend un worker et un transport dédiés.
   - Utiliser des IDs uniques (`jobId`, `sessionId`) pour le tracing.

---

## 🛠️ Outils utiles

- **Postman/Insomnia** : Pour tester les endpoints CE avant intégration.
- **TypeScript** : Le contrat (`contract.ts`) est écrit en TS pour une meilleure typage et autocomplétion.
- **Jest** : Les tests doivent couvrir les cas nominaux et les erreurs.

---

## 📌 État client/API (13 décembre 2026)

- Le client OpenCode ajoute l’outil natif `compute_notebook_python` à la liste builtin seulement si `COMPUTEEVERYWHERE_API_TOKEN` est défini lors de l’initialisation du registre.
- Chaque invocation requiert l’autorisation OpenCode `compute`, un ID numérique et une réservation utilisateur payée + confirmée + workspace `running`. Taille script maximum : 64 Ko.
- Le transport lit `GET /api/sessions/` avec JWT puis peut créer/lire des jobs via `/api/compute/jobs/`.
- Les routes Django enregistrent les jobs en `pending` seulement : elles ne les envoient pas à un worker et n’exécutent aucun code. Le client ne fait aucun fallback local.
- `COMPUTEEVERYWHERE_API_BASE_URL` peut viser le backend de développement; `COMPUTEEVERYWHERE_API_TOKEN` doit être un JWT utilisateur ComputeEverywhere. Ne pas mettre ce secret dans le dépôt/config projet.
- Modules R/Bash sont désactivés. L’UI poll le détail, mais tant qu’aucun worker n’existe le statut reste `pending` et aucun résultat n’arrive.

## 📌 État réel et prochaines étapes

- Le client HTTP et l’outil OpenCode Python passent le typecheck; 11 tests du client/worker hôte passent. Ils couvrent surtout les gardes; aucun test Docker réel (`docker info` a expiré sur cette machine).
- L’API jobs est disponible localement comme file d’attente seulement. Le proxy WSS et le runtime locataire restent indisponibles; ne pas activer l’exécution locataire.
- L’endpoint agent signé `GET /api/agent/machines/<id>/compute-jobs/` expose seulement les métadonnées (jamais le code). `poll_once` peut ensuite appeler le pont worker local avec les deux opt-ins; sans eux, il n’effectue que l’observation. Couverture : HMAC/rejeu, séparation machine et tests de garde; pas encore de test Docker réel.
- Les routes expérimentales claim/résultat ont un claim atomique de 60 s, token hashé à usage unique et sorties bornées. Claim est désactivé par défaut côté Django; pour le prototype, l’agent ne l’appelle que si `COMPUTEEVERYWHERE_AGENT_JOB_CLAIM_ENABLED=true`, `COMPUTEEVERYWHERE_LOCAL_JOB_EXECUTION=true` et l’API est locale HTTP. Aucun test Docker réel n’a réussi et ce pont n’est pas validé pour exécuter du code non fiable.
- Le prototype `job_worker.py` exige une image préchargée. Le probe `docker info` a expiré sur cette machine; aucun job n’a donc été exécuté. Cela reste un prototype local non validé, pas un worker de production.
- Prochaine étape : valider le prototype avec Docker local fonctionnel, faire les tests d’isolation/annulation/nettoyage et une revue sécurité dans un environnement jetable; aucune donnée locataire ni notebook activé.
- Garder Notebook R/Bash désactivés; ne pas simuler les endpoints workspace/jobs.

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
