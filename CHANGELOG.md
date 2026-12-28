# Changelog

All notable changes to Pathfinder Session are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [Unreleased]

## [0.5.1] - 2026-12-28

### Changed

- Building from source now requires Node.js 26 or later. The release workflow uses the latest Node.js 26 LTS patch.
- Release checks now block tagging and publishing on CSS warnings or errors from Obsidian’s Stylelint configuration.

### Fixed

- Replaced the turn tracker’s partially supported dotted text decoration with a dotted border for older Obsidian versions.

## [0.5.0] - 2026-12-28

### Added

- Hover over a standard condition or persistent damage in the turn tracker to see a rules summary in English or Polish. Click the effect to open its rules on Archives of Nethys.

## [0.4.0] - 2026-12-18

### Added

- Pin a session note and record timestamped events from the sidebar scratchpad while browsing other notes. The scratchpad shows the last five entries.
- Start and end combat in the tracker to include the round and active character in journal entries.
- See the active character’s conditions and persistent damage alongside their name in the tracker.

## [0.3.2] - 2026-12-17

### Added

- Build provenance attestations for all three plugin files and a dependency lockfile for build verification.

### Removed

- The ZIP archive from GitHub releases. For manual installation, download `main.js`, `manifest.json`, and `styles.css` individually.

## [0.3.1] - 2026-12-15

### Changed

- Turn controls now appear below the round and active character and wrap in narrow panes.

## [0.3.0] - 2026-12-14

### Added

- Player tables with character and player names, initiative, Perception, conditions, and persistent damage.
- A shared turn order and round counter across all tables in a note. Advance, go back, or reset to the first turn.
- Exclude individual enemies or entire enemy tables from turn order without clearing initiative.

## [0.2.1] - 2026-12-13

### Added

- MIT license and documentation of network use and privacy.

### Changed

- Creature imports now parse downloaded pages in a separate document and discard scripts, styles, and templates before reading stats.

## [0.2.0] - 2026-12-13

### Added

- English interface alongside Polish, with automatic language selection based on Obsidian’s locale.
- English documentation with a link to the Polish guide.

## [0.1.0] - 2026-12-13

### Added

- Enemy encounter tables saved directly in Markdown notes for offline play.
- Offline creature search and stat imports from Archives of Nethys, with automatic initiative rolls using Perception.
- Per-enemy tracking of AC, HP, initiative, conditions, and persistent damage.

[Unreleased]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.5.1...HEAD
[0.5.1]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.5.0...0.5.1
[0.5.0]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.4.0...0.5.0
[0.4.0]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.3.2...0.4.0
[0.3.2]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.3.1...0.3.2
[0.3.1]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.3.0...0.3.1
[0.3.0]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.2.1...0.3.0
[0.2.1]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.2.0...0.2.1
[0.2.0]: https://github.com/mustafmst/pathfinder-session-obsidian/compare/0.1.0...0.2.0
[0.1.0]: https://github.com/mustafmst/pathfinder-session-obsidian/releases/tag/0.1.0
