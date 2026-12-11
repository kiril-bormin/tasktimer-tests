# Backend TaskTimer

L’API Express utilise MongoDB. Voir le [démarrage local](../README.md#démarrage-local) pour la configuration et les [commandes de test dans le rapport](../docs/Rapport.md#61-commandes) pour lancer les tests.

| Méthode | Route | Réponse en cas de succès |
| --- | --- | --- |
| GET | `/api/tasks` | `200` et la liste des tâches |
| POST | `/api/tasks` | `201` et la tâche créée |
| PUT | `/api/tasks/:id` | `200` et la tâche modifiée |
| DELETE | `/api/tasks/:id` | `204` |

`POST` et `PUT` attendent un titre non vide et une priorité `low`, `medium` ou `high`. La description est facultative et vaut `""` si elle est absente. Les dates sont gérées par le serveur.
