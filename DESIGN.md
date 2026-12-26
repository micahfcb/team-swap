# Team Swap design

**Job:** I open this to work out a hidden order of teams in about two minutes.

- **Screen:** one. Header sets the number of teams (3 to 10, default 5), sound, and league (default soccer). Changing either starts a new game.
- **Look:** a league table on a match night. Navy, pale blue, white cards, gold for the picked team, green only for solved. Cards stay light in dark mode so every logo stays readable.
- **Type:** Sofia Sans Condensed, weights 400 and 800.
- **Rules:** tap two teams to swap. The app shows only how many are correct, never which. A game never starts solved.
- **Motion:** the two teams slide to their new places in 260 ms. Reduced motion skips it.
- **Soccer list:** Champions League regulars, not one exact season.
- **Saved data:** `team-swap:v1` in localStorage.
