# Pathfinder Session

**English** · [Polski](README.pl.md)

Run Pathfinder 2e encounters directly in your Obsidian session notes. Search for a creature, import its stats from Archives of Nethys, and track initiative, HP, and effects for each token.

## Installation and updates

1. Download `pathfinder-session.zip` from [GitHub Releases](https://github.com/mustafmst/pathfinder-session-obsidian/releases) and extract it. If you build from source, use the `dist/pathfinder-session/` folder.
2. Copy the `pathfinder-session` folder into your vault’s `.obsidian/plugins/` directory. The files `main.js`, `manifest.json`, and `styles.css` should sit directly inside `.obsidian/plugins/pathfinder-session/`. On macOS, press **⌘⇧.** in Finder to show hidden folders.
3. In Obsidian 1.5.0 or later, allow community plugins and enable **Pathfinder Session**. Restart Obsidian if the plugin does not appear.

To update, disable the plugin, replace those three files, and enable it again.

## Your first encounter

The plugin interface is in Polish. The steps below use the labels you’ll see in Obsidian.

1. Place the cursor on a blank line in your session note. Open the command palette and select **Pathfinder Session: Wstaw tabelę potyczki** (Insert encounter table).
2. In Reading view or Live Preview, click **Dodaj przeciwnika** (Add enemy).
3. Type part of a creature’s English name, such as `goblin`, and select a result. The list shows up to 30 matches with their level, creature category, and Legacy label where applicable. You can also paste a stat block URL such as [Goblin Warrior](https://2e.aonprd.com/NPCs.aspx?ID=3024). The plugin accepts `Monsters.aspx` and `NPCs.aspx` links on `2e.aonprd.com`.
4. Click **Dodaj** (Add). The plugin imports the name, AC, HP, and Perception modifier, then rolls 1d20 plus Perception for initiative. If the stat block omits Perception, enter initiative manually.

## Running combat

The table sorts enemies by descending initiative. Click a creature’s name to open its original stat block.

| Column | How to use it |
| --- | --- |
| Token | Enter a label such as `red 2` to identify the miniature. |
| Inicjatywa (Initiative) | Enter a different result, for example after rolling Stealth. The table reorders automatically. |
| AC | Read the Armor Class imported from the stat block. |
| HP | Enter current HP directly or click **±** to apply a change. Enter `-12` for 12 damage or `+5` for 5 healing. HP stays between zero and maximum HP. |
| Status | Select a condition or add a custom one. Set values such as `Frightened 2` and add multiple effects before clicking **Zapisz** (Save). |
| Persistent Damage | Add a separate type and amount for each effect, such as `fire` with `1d6` and `bleed` with `3`. Click **Zapisz** to save the list. |
| Przyciski kontrolne (Controls) | **Kopiuj** (Copy) creates a fresh enemy with full HP, a new initiative roll, an empty token label, and no effects. **Usuń** (Remove) asks for confirmation. |

Resolve effects manually. For example, roll the damage for `1d6 fire` and subtract the result with **±**.

## Storage and offline use

Each encounter lives in its own `pf2-encounter` code block in the Markdown file. Current HP, initiative, and effects persist when you reopen the note. Use the plugin command to insert another table in the same note. Copying an entire block duplicates its ID and prevents edits from being saved.

Search uses a bundled local index. You can run saved encounters and copy enemies offline. Importing a new stat block requires a connection to Archives of Nethys.

## Building from source

Use Node.js 18 or later and Make. Packaging also requires `zip`.

| Command | Result |
| --- | --- |
| `make` or `make build` | Builds the plugin in `dist/pathfinder-session/`. You can also run `npm run build`. |
| `make check` | Builds the plugin and checks JavaScript syntax, plugin ID, and version consistency. |
| `make package` | Runs `make check` and creates `dist/pathfinder-session.zip`. |
| `make release` | Runs `make check`, tags HEAD with the version in `manifest.json`, and pushes the tag to `origin`. |
| `make update-index` | Refreshes the Archives of Nethys index in `src/creatures.js`. Commit the updated index. |
| `make clean` | Removes the built plugin and ZIP archive. |

## Publishing a GitHub release

Set the same version in `manifest.json` and `package.json` using the `X.Y.Z` format without a `v` prefix. Commit the changes and push the release commit to GitHub. Then run the following command to tag that commit and push the tag.

```sh
make release
```

GitHub Actions verifies the tag against the manifest, runs `make package`, and publishes a release with `main.js`, `manifest.json`, `styles.css`, and the ZIP archive for manual installation.
