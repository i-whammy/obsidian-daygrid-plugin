# Daygrid

An Obsidian plugin that shows the habits you record in daily notes as a heatmap. Each day is either done or not done.

Records stay plain Markdown and YAML in your notes. The plugin only reads them, and it needs no other plugin.

## Record habits in your daily note

Use a task, a property, or both:

```markdown
---
steps: 8200
wake: 06:40
---
- [x] Reading
- [ ] Stretching
```

## Show them on any page

Run **Insert heatmap block** from the command palette, or write:

````markdown
```daygrid
view: month
habits:
  - Reading
  - Stretching
  - name: 8,000 steps
    property: steps
    min: 8000
  - name: Up by 7
    property: wake
    max: 07:00
```
````

Click a day to open its daily note. The heatmap is as large as the text of your note; scroll sideways to see the days that do not fit.

### Block options

| Key | Meaning | Default |
| --- | --- | --- |
| `habits` | The habits to show. Required | |
| `view` | `year` (one grid per habit) or `month` (one table for all) | `year` |
| `year` | A calendar year, such as `2026` | the last 12 months |
| `month` | A month, such as `2026-12` | this month |
| `color` | Any CSS color for done days | your accent color |

### Habit options

A habit is a name, or a map with these keys:

| Key | Meaning |
| --- | --- |
| `name` | The label. Also the task text and property name to look for, unless you set them below |
| `task` | Task text to look for, or a list of them |
| `property` | Property to look for, or a list of them |
| `min`, `max` | The day is done when the number or time is within these limits |
| `is` | The day is done when the property has this value, or one of a list |
| `color` | Any CSS color for this habit |

### What counts as done

- **Tasks:** `- [x]`. The text must match the habit. Tags, block ids, inline fields and the dates and symbols of the Tasks plugin are ignored.
- **Properties without a condition:** `true`, a number above 0, or any text except words such as `false` and `no`.
- **Both:** the day is done when either says so.

## Settings

**Settings → Community plugins → Daygrid**

- **Daily notes folder** and **Date format**: leave them empty to follow the **Daily notes** core plugin.
- **First day of the week**

## Development

```bash
pnpm install       # the pnpm version is set by packageManager in package.json
pnpm run dev       # watch build
pnpm run build     # type-check + production build
pnpm run lint
pnpm test          # unit tests (vitest)
pnpm run test:e2e  # tests in the real app; on a machine without a display: xvfb-run -a pnpm run test:e2e
```

`node test/make-demo-vault.mjs <new folder>` writes a vault with six months of sample notes.
