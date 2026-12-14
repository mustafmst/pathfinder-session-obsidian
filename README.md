# Pathfinder Session

**English** · [Polski](README.pl.md)

Run Pathfinder 2e encounters directly in your Obsidian session notes. Search for a creature, import its stats from Archives of Nethys, and track initiative, HP, and effects for each token.

## What’s new in 0.3.0

Track players alongside enemies with a shared round counter and turn order in each note. Record each player’s Perception modifier and pause individual enemies or entire encounters without clearing initiative.

## Installation and updates

1. Download `pathfinder-session.zip` from [GitHub Releases](https://github.com/mustafmst/pathfinder-session-obsidian/releases) and extract it. If you build from source, use the `dist/pathfinder-session/` folder.
2. Copy the `pathfinder-session` folder into your vault’s `.obsidian/plugins/` directory. The files `main.js`, `manifest.json`, and `styles.css` should sit directly inside `.obsidian/plugins/pathfinder-session/`. On macOS, press **⌘⇧.** in Finder to show hidden folders.
3. In Obsidian 1.5.0 or later, allow community plugins and enable **Pathfinder Session**. Restart Obsidian if the plugin does not appear.

To update, disable the plugin, replace those three files, and enable it again.

## Your first encounter

The plugin follows Obsidian’s interface language. Polish and English are available, with English as the fallback. Creature and condition names use the English Pathfinder terminology.

1. Place the cursor on a blank line in your session note. Open the command palette and select **Pathfinder Session: Insert encounter table**.
2. In Reading view or Live Preview, click **Add enemy**.
3. Type part of a creature’s English name, such as `goblin`, and select a result. The list shows up to 30 matches with their level, creature category, and Legacy label where applicable. You can also paste a stat block URL such as [Goblin Warrior](https://2e.aonprd.com/NPCs.aspx?ID=3024). The plugin accepts `Monsters.aspx` and `NPCs.aspx` links on `2e.aonprd.com`.
4. Click **Add**. The plugin imports the name, AC, HP, and Perception modifier, then rolls 1d20 plus Perception for initiative. If the stat block omits Perception, enter initiative manually.

## Running combat

The table sorts enemies by descending initiative. Click a creature’s name to open its original stat block.

| Column | How to use it |
| --- | --- |
| Token | Enter a label such as `red 2` to identify the miniature. |
| Initiative | Enter a different result, for example after rolling Stealth. The table reorders automatically. |
| AC | Read the Armor Class imported from the stat block. |
| HP | Enter current HP directly or click **±** to apply a change. Enter `-12` for 12 damage or `+5` for 5 healing. HP stays between zero and maximum HP. |
| Conditions | Select a condition or add a custom one. Set values such as `Frightened 2` and add multiple effects before clicking **Save**. |
| Persistent damage | Add a separate type and amount for each effect, such as `fire` with `1d6` and `bleed` with `3`. Click **Save** to save the list. |
| Actions | **Deactivate** skips this enemy in turn order. **Activate** restores it with its saved initiative. **Copy** creates a fresh enemy with full HP, a new initiative roll, an empty token label, and no effects. **Remove** asks for confirmation. |

Resolve effects manually. For example, roll the damage for `1d6 fire` and subtract the result with **±**.

## Storage and offline use

Each encounter lives in its own `pf2-encounter` code block in the Markdown file. Current HP, initiative, and effects persist when you reopen the note. Use the plugin command to insert another table in the same note. Copying an entire block duplicates its ID and prevents edits from being saved.

Search uses a bundled local index. You can run saved encounters and copy enemies offline. Importing a new stat block requires a connection to Archives of Nethys.

## Privacy and network use

Search runs locally. Importing a creature sends an HTTPS request to `2e.aonprd.com` with the stat block ID and selected options such as Elite. Clicking a creature’s name opens its page in your browser. The plugin never sends note contents, encounter state or typed search terms. It requires no account and collects no telemetry.

Only the manual development command `make update-index` downloads the index from `elasticsearch.aonprd.com`.

## Players and turn order

Use **Insert player table** and **Add player** to enter character names, player names, initiative, and Perception modifiers. Edit these fields directly in the table. Conditions and persistent damage use the same dialogs as enemies. Use **Remove** at the end of the row to remove a row.

Use **Insert turn tracker** once per note. Use **Deactivate table** beside **Add enemy** to gray out an enemy table and exclude it from the tracker. **Activate table** brings it back. The note saves this setting for each table.

The tracker combines all player tables and active enemy tables in that note, skips blank initiative, and uses note order and then insertion order for ties. Clear initiative to exclude a participant. **Next turn** advances the round after the last participant. **Previous turn** goes back, and **Reset** returns to the start of round 1. The note stores the round and current turn.

## Building from source

Use Node.js 18 or later and Make. Packaging also requires `zip`.

| Command | Result |
| --- | --- |
| `make` or `make build` | Builds the plugin in `dist/pathfinder-session/`. You can also run `npm run build`. |
| `make check` | Builds the plugin, checks JavaScript syntax, plugin ID and version consistency, and runs tests with a simulated Obsidian API. |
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

## License and credits

The plugin code uses the [MIT license](LICENSE). The index of names, levels, links and Legacy flags comes from [Archives of Nethys](https://2e.aonprd.com/Licenses.aspx). Third-party data is outside the scope of the MIT license. [Contact the maintainer](https://github.com/mustafmst/pathfinder-session-obsidian/issues).

Pathfinder Session uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo’s Community Use Policy (paizo.com/licenses/communityuse). We are expressly prohibited from charging you to use or access this content. Pathfinder Session is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit paizo.com.
