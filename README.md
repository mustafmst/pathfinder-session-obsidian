# Pathfinder Session

**English** · [Polski](README.pl.md) · [Changelog](CHANGELOG.md)

Run Pathfinder 2e encounters directly in your Obsidian session notes. Search for a creature, import its stats from Archives of Nethys, and track initiative, HP, and effects for each token.

**Importing a new creature requires internet access.** See [Privacy and network use](#privacy-and-network-use).

## Session journal

1. Open a session note and run **Pathfinder Session: Start session**. The plugin remembers the file across restarts. You can browse other notes or start a session in a different file to change the destination.
2. Select a type, write the description and click **Add event** or press **Cmd/Ctrl+Enter**. Enter adds a line break. You can type links like `[[Karim]]`. The type resets to **Event** after saving.
3. **Open scratchpad** brings the panel back and focuses the text area. You can assign a hotkey to this command. **End session** unpins the file.

Entries go at the end of the `## Notes` or `## Notatki` section. The plugin creates a missing section and pauses saving if multiple headings match. The panel reads the last five entries directly from the file. Timestamps use local time at submission.

After entering initiative, click **Start combat** in the tracker to begin at the first turn of round 1. Every entry includes the current turn until you click **End combat**. Existing trackers default to combat logging off. Unpinning the session preserves the tracker state.

```markdown
## Notes

- `18:47` **Decision** — The party trusted [[Karim]].
- `19:30` **Combat** ⚔️ `R3 · Valeros` — Destroyed the bridge support.
```

## Installation and updates

1. Download `main.js`, `manifest.json`, and `styles.css` from [GitHub Releases](https://github.com/mustafmst/pathfinder-session-obsidian/releases). If you build from source, use the `dist/pathfinder-session/` folder.
2. Create `.obsidian/plugins/pathfinder-session/` in your vault and copy the three files into it. On macOS, press **⌘⇧.** in Finder to show hidden folders.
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

**The plugin makes one HTTPS GET request per confirmed creature import.** When you select a result or paste a valid link and click **Add**, the plugin downloads the stat block from Archives of Nethys. The bundled search index lacks the AC, HP and Perception values needed to populate the encounter table.

The request goes to `https://2e.aonprd.com/Monsters.aspx` or `https://2e.aonprd.com/NPCs.aspx`. The plugin includes the numeric `ID` and, when present, valid `Elite`, `Weak`, `PWL` and `NoRedirect` options. It strips other query parameters before sending the request. See [the import code](src/aon.js).

Search, the scratchpad, the turn tracker and saved encounters work offline. The plugin makes no background requests, sends no search terms, note contents or session data, and collects no telemetry. Clicking a creature’s name opens its source page separately in your browser.

Only the manual development command `make update-index` downloads the index from `elasticsearch.aonprd.com`.

## Players and turn order

Use **Insert player table** and **Add player** to enter character names, player names, initiative, and Perception modifiers. Edit these fields directly in the table. Conditions and persistent damage use the same dialogs as enemies. Use **Remove** at the end of the row to remove a row.

Use **Insert turn tracker** once per note. Use **Deactivate table** beside **Add enemy** to gray out an enemy table and exclude it from the tracker. **Activate table** brings it back. The note saves this setting for each table.

The tracker combines all player tables and active enemy tables in that note, skips blank initiative, and uses note order and then insertion order for ties. Clear initiative to exclude a participant. **Next turn** advances the round after the last participant. **Previous turn** goes back, and **Reset** returns to the start of round 1. The note stores the round and current turn.

The tracker shows the active character’s conditions and persistent damage next to their name. It hides empty fields. Hover over an underlined condition or persistent damage entry in the tracker for a short rules reminder. Click the effect to open its rules on Archives of Nethys in your browser. Custom conditions have no tooltip or link.

## Building from source

Use Node.js 26 LTS or later and Make. Packaging also requires `zip`.

| Command | Result |
| --- | --- |
| `make` or `make build` | Builds the plugin in `dist/pathfinder-session/`. You can also run `npm run build`. |
| `make lint` | Checks `styles.css` with Obsidian’s Stylelint rules for Electron 25 and later. npm downloads the tools on first use. Warnings and errors block releases. |
| `make test` | Builds the plugin and runs the JavaScript, version, and plugin ID checks and tests. |
| `make check` | Runs `make lint`, builds the plugin, checks JavaScript syntax, plugin ID and version consistency, and runs tests with a simulated Obsidian API. |
| `make package` | Runs `make check` and creates `dist/pathfinder-session.zip`. |
| `make release` | Runs `make check`, tags HEAD with the version in `manifest.json`, and pushes the tag to `origin`. |
| `make update-index` | Refreshes the Archives of Nethys index in `src/creatures.js`. Commit the updated index. |
| `make clean` | Removes the built plugin and ZIP archive. |

## Publishing a GitHub release

Set the same version in `manifest.json` and `package.json` using the `X.Y.Z` format without a `v` prefix. Refresh `package-lock.json` with `npm install --package-lock-only`. Commit the changes and push the release commit to GitHub. Then run the following command to tag that commit and push the tag.

```sh
make release
```

GitHub Actions verifies the tag, runs `npm ci` and `make check`, generates build provenance attestations, and publishes only `main.js`, `manifest.json`, and `styles.css`.

## License and credits

The plugin code uses the [MIT license](LICENSE). The index of names, levels, links and Legacy flags comes from [Archives of Nethys](https://2e.aonprd.com/Licenses.aspx). Third-party data is outside the scope of the MIT license. [Contact the maintainer](https://github.com/mustafmst/pathfinder-session-obsidian/issues).

Pathfinder Session uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo’s Community Use Policy (paizo.com/licenses/communityuse). We are expressly prohibited from charging you to use or access this content. Pathfinder Session is not published, endorsed, or specifically approved by Paizo. For more information about Paizo Inc. and Paizo products, visit paizo.com.
