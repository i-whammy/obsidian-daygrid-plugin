# Changelog

## 0.3.3

- Fixed: a heatmap could still jump to its oldest days when Obsidian took its block off the page and put it back at once, or while you were scrolling sideways.

## 0.3.2

- Removed the current streak from the year view.
- Fixed: after you scrolled down a long note and back, a heatmap could show its oldest days.

## 0.3.1

- The heatmap is now as large as the text of your note, and it follows the font size you set in Obsidian. Scroll sideways to see the days that do not fit.
- Removed the number of days done. The current streak stays in the year view.
- Fixed: a heatmap sometimes opened at its oldest days instead of today.

## 0.3.0

- **Renamed to Daygrid** (plugin ID `daygrid`). It was called Habit Stamps (`habit-stamps`) up to 0.2.1.
- **Breaking:** the code block is now `daygrid`. Change `habit-stamps` to `daygrid` in your notes.
- **Breaking:** the CSS classes and variables now start with `daygrid`. Change them in your CSS snippets.
- Obsidian treats Daygrid as a separate plugin, so set your settings again. You can then remove Habit Stamps.

## 0.2.1

- Fixed the type warnings from the community review. Nothing changes in how the plugin works.

## 0.2.0

- **Renamed to Habit Stamps** (plugin ID `habit-stamps`), because the previous name and ID were already in use in the community directory.
- **Breaking:** the code block is now `habit-stamps`. Change `habit-heatmap` to `habit-stamps` in your notes.
- If you installed 0.1.0 by hand, delete its `habit-heatmap` plugin folder and set your settings again.

## 0.1.0

Initial release.

- **`habit-heatmap` code block**: shows habits from your daily notes as a done or not done heatmap, as one table per month or one grid per habit for a year.
- Reads plain task checkboxes and properties. A property can have a condition, such as at least 8000 steps.
- Follows the folder and date format of the **Daily notes** core plugin.
- **Insert heatmap block** command in the command palette.
