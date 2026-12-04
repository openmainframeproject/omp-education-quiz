# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Server-side certification exam: 20 questions, 80% pass threshold, answer keys stay on the server.
- Persistent libSQL/SQLite session store so sessions survive restarts.
- `PG_MAX_CONNECTIONS` setting for PostgreSQL pool sizing.
- HTML sanitization layer for GitBook markdown and proxied pages.

### Changed

- Admin badge export now requires `ADMIN_SECRET`; a logged-in session alone is not sufficient.
- Progress sync is additive and only accepts validated GitBook URLs.
- Registration enforces an 8-character password minimum and no longer reveals whether an email exists.
- Quiz completion is only recorded when every question is answered correctly.
- Rendered images preserve aspect ratio and responsive `srcset`/`sizes`.

### Fixed

- PostgreSQL pool initialization no longer stays stuck after a failed connection.
- Badge claims are deduplicated under concurrent requests and require a passing exam.
- GitBook file-card HTML and generated file URLs are safely escaped.

### Security

- Added Content-Security-Policy and related security headers.
- Added SSRF protection with a GitBook host allowlist, redirect limits, and fetch timeouts.
- Removed internal error details from API responses and hardened authentication rate limiting.
