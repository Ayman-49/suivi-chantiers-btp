# Rapport de vérification — tâches et incidents

## Vérifications exécutées

- `npm.cmd run lint` — réussi le 21 décembre 2026.
- Revue statique des chemins entre les services mobiles et les routes PHP — effectuée.

## Vérifications restantes

Les tests d’intégration nécessitent PHP, MySQL, le schéma importé et un jeton Bearer valide. Ils ne sont pas marqués comme réussis ici.

- [ ] Vérifier la syntaxe PHP des trois fichiers de l’API avec `php -l`.
- [ ] Tester la liste des tâches avec chaque filtre de statut.
- [ ] Tester la création d’une tâche et les avancements 0, intermédiaire et 100.
- [ ] Tester la liste des incidents avec chaque filtre de gravité.
- [ ] Tester le signalement d’un incident et sa résolution par un chef puis par un ouvrier.
- [ ] Vérifier qu’un ouvrier peut résoudre un incident et ne peut modifier qu’une tâche qui lui est assignée.
- [ ] Vérifier les réponses 401, 403, 404 et 422.
- [ ] Tester filtres et résolution sur Android avec XAMPP sur le réseau local.
