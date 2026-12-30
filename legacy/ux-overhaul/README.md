# FORGE 3D — Workout Coach

A one-file workout planner and logger. A 3D body shows how recovered each muscle is, and the app builds your week, suggests the weight for every set from what you logged last time, and keeps your records.

## Use it

Open `index.html` in any modern browser, on a phone or a computer. There is nothing to install or build.

- **First run:** answer five quick questions (goal, days per week, where you train, experience, kg or lb) and tap **Build my plan**. Already have a routine? Tap **I have my own routine** and paste it.
- **Today:** shows the next workout with target weights. Tap **Start session**, then for each set adjust weight and reps with the **−/+** buttons, rate it **Easy / Good / Hard**, and tap **Log**. A rest timer appears at the bottom with the next set, and beeps and vibrates when rest is over. **Finish & save** shows a summary with time, volume, XP and any new personal records.
- **Plan:** goal, days, session length, split and units up top; focus muscles, injuries, favorite lifts and training style under **More options**. Changes save as you make them; tap **Generate new week** to apply them.
- **Progress:** estimated 1RM trend per lift, personal records, a strength score, weekly sets per muscle and a bodyweight log.
- **Gyms:** equipment, bar weight and plates for each place you train, plus a plate calculator that draws the bar.
- **Log:** every session (tap to expand or delete), CSV export, and a full backup you can restore on another device.

## Where your data lives

- Opened as a Claude artifact, data syncs to your Claude account.
- Opened anywhere else (a file, GitHub Pages, any web host), data is saved in that browser's local storage.
- **Log → Download backup** saves everything to a JSON file; **Restore from file** loads it back.

Data saved by earlier versions is picked up automatically and stays in kilograms. Switching units on the Plan tab converts your gyms, plates, history and bodyweight.

## Features

- Split-based plans: Upper/Lower, Push/Pull/Legs, Full Body, Bro split, heavy/light Recovery split, or your own custom split.
- Progressive overload: next weights come from your last session, your estimated 1RM, your effort ratings and whether you hit the rep range.
- Automatic deload every fifth week, or on demand.
- Recovery model per muscle, shown on the 3D body and in a readiness list.
- Plate-aware weight rounding for each gym's real plates and dumbbell jumps.
- Routine import from pasted text, with common names and abbreviations (RDL, OHP, pull-ups, skull crushers and more).
- Kilograms or pounds.
- Keyboard and screen-reader friendly controls, mobile bottom navigation, and reduced motion when the device asks for it.

## Tests

The `tests` folder runs the whole app in jsdom (no browser needed) and checks onboarding, logging, saving, reloading, records, unit conversion, gyms, import, delete and backup restore.

```
cd tests
npm install
npm test
```
