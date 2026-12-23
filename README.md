# TaskTimer

Application de gestion de tâches avec Vue, Express et MongoDB.

## Démarrage local

Prérequis pour reproduire les vérifications du projet : Node.js 22 ou 24, npm et MongoDB pour le lancement manuel.

1. Dans `backend`, lance `npm ci`, copie `.env.example` en `.env` et démarre ta base MongoDB locale. Par défaut, l’API utilise `mongodb://127.0.0.1:27017/tasktimer`.
2. Dans `backend`, lance `npm run dev` pour démarrer l’API sur le port 3000.
3. Dans `frontend`, lance `npm ci`, puis `npm run dev` et ouvre l’adresse indiquée par Vite (port 5173 par défaut).

Les suites automatisées démarrent leur propre MongoDB temporaire. Le premier lancement peut télécharger MongoDB et Chromium.

- [Rapport complet (Markdown)](docs/Rapport.md) et [Rapport final (PDF)](docs/Rapport.pdf)
- [Stratégie et plan de test (`TESTING.md`)](TESTING.md)
- [Preuves d’exécution](docs/preuves/)
