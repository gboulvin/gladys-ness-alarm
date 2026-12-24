# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-05

### Added

- First version of the Ness Alarm integration, created from the Gladys JavaScript template.
- Local connection to Ness D8x/D16x panels (ASCII protocol over TCP, with automatic reconnection).
- An alarm panel device (arm away, arm home, alarm triggered) and one device per zone (opening or motion sensor).
- Scene triggers: alarm triggered, arming changed, panel connection changed.
- Scene actions: arm or disarm, send a panic, refresh the zones.
- Dashboard widget with the panel status and arm, disarm and panic buttons.
- "Test the connection" button, and descriptions and texts in English, French, German and Spanish.

### Removed

- The demo devices, weather provider and demo texts of the template.

[Unreleased]: https://github.com/gboulvin/gladys-ness-alarm/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-ness-alarm/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-ness-alarm/releases/tag/v1.1.0
