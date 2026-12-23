# Hoop Side

Grille des matchs de Nationale 1 masculine : directs, replays, live stat, classement, clubs.

- `site/` : l'appli.
- `maj/` : le programme qui lit nm1.ffbb.com et écrit `site/data.json`.
- `.github/workflows/maj.yml` : lecture chaque heure et mise en ligne.
- `.github/workflows/soir.yml` : les jours de match, relit la FFBB toutes les 5 minutes jusqu'au dernier score.
- `maj/pages.mjs` : les pages de partage, une par affiche.

Mise en route : Settings, Pages, Source « GitHub Actions », puis Actions, « Mise a jour des matchs », Run workflow.

Facultatif : une clé YouTube Data API dans Settings, Secrets and variables, Actions, sous le nom `YT_KEY`. Elle sert à trouver les directs que la fédération n'a pas encore publiés.

Si la lecture échoue, l'appli garde les dernières données connues et un ticket (onglet Issues) est ouvert, puis fermé tout seul au retour à la normale.

## Droits

© 2026 Frank Cambus. Tous droits réservés, voir `LICENSE`. Projet personnel, sans lien officiel avec la FFBB.

Tests du robot : `node --test tests/audit.test.mjs` (fausse FFBB et faux YouTube, aucun accès au réseau).
