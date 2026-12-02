# Lobby

Le lobby personnel de Zeyn : une PWA qui regroupe tous les sites GitHub Pages actifs et les gros projets (Critical, Blourr, ZeynFreelance, Calibre, Abysse) en un seul endroit.

HTML, CSS et JS natifs, sans dépendance ni étape de build. Hébergé sur GitHub Pages.

## Ce qu'il y a dedans

- **Accueil** : salutation selon l'heure, statistiques, projets phares, favoris, récemment ouverts, derniers envois.
- **Projets** : une fiche par gros projet avec points forts, stack, raccourcis (dépôt, commits, Actions, issues, réglages Pages, Supabase), derniers commits en direct, **tâches** et **notes** enregistrées sur l'appareil.
- **Apps** : les 21 sites actifs avec capture d'écran, filtres par catégorie, tri (mis à jour, plus ouverts, A → Z, plus rapides), statut en ligne et latence. Menu ⋯ (ou clic droit / appui long) : épingler, partager, masquer, fiche.
- **Activité** : contributions des 13 dernières semaines, langages, fil d'activité GitHub, tous les dépôts, et **détection automatique** des nouveaux sites GitHub Pages pas encore dans le lobby.
- **Réglages** : prénom, 6 thèmes de couleurs, fond animé, **code d'accès** (verrou à l'ouverture et après un délai en arrière-plan), liens perso, apps masquées, export / import de sauvegarde.
- **Palette de commandes** : `⌘K` / `Ctrl+K` ou `/` pour ouvrir n'importe quelle app (`⇧↵` ouvre son dépôt) ou lancer une action.
- **Raccourcis clavier** : `1`–`5` onglets, `L` verrouiller, `Échap` fermer.
- **PWA** : installable, fonctionne hors ligne, raccourcis d'app (appui long sur l'icône) vers Critical, Blourr, ZeynFreelance et Projets.

## Ajouter un site

Une ligne dans `APPS` (ou un projet dans `PROJECTS`) de `js/data.js`, puis une capture `shots/<id>.webp` (390 × 720).
Sans capture, la tuile affiche l'initiale. Les nouveaux sites Pages sont aussi proposés tout seuls dans l'onglet Activité.

Après chaque modification, augmente `VERSION` dans `sw.js` pour que l'app installée se mette à jour.

## Notes

- Toutes les données perso (favoris, notes, tâches, code) restent dans le navigateur, sous des clés `lobby.*` : `zeynzer.github.io` est partagé avec tes autres apps, donc rien n'est mélangé.
- Le code d'accès cache le lobby aux regards ; il est vérifié sur l'appareil (empreinte SHA-256 salée) et ne protège pas les sites eux-mêmes, qui restent publics.
- L'API GitHub est appelée sans jeton (60 requêtes / heure) et mise en cache 15 minutes.

## Tester en local

```
python3 -m http.server 8000   # puis http://localhost:8000
```
