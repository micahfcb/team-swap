# Team Swap design

**Job:** I open this to work out a hidden order of teams in about two minutes.

- **Idea:** a premium sticker album. Every logo is a die-cut sticker with a white border that follows its shape. The stickers are the one bold element, so the interface around them is only field color, white, and dark ink.
- **Screen:** one. Header (3 to 10 teams, default 5; sound; league, default soccer), score, the horizontal line of slots, orders already tried, New game.
- **The line:** always horizontal. On a phone, 6 or more teams wrap to a second line, because one line would make stickers too small to tap. From 600 px wide it is always one line.
- **Color:** each league owns the whole field: soccer blue, NBA burnt orange, NFL green, with that sport's line markings at 10% white. Dark mode uses deeper versions.
- **Type:** Sofia Sans Condensed, weights 400, 700, and 900.
- **Rules:** tap two teams to swap. The app shows only how many are correct, never which. A game never starts solved.
- **Motion:** the picked sticker lifts. Two swapped stickers trade places on opposite arcs in 340 ms. Solving runs one foil shine along the line. Reduced motion skips movement.
- **Stickers:** made by `scripts/stickers.py` from 500 px logos, scaled to equal visual weight.
- **Soccer list:** Champions League regulars, not one exact season.
- **Saved data:** `team-swap:v1` in localStorage.
