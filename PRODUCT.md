# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Homelab and single-board computer (SBC) owners or administrators (Armbian, Raspberry Pi, Orange Pi) managing personal files, documents, and media from both desktop and mobile browsers.

## Product Purpose

CloudNest provides a fast, lightweight, self-hosted personal cloud storage and file manager web application. Success means reliable large-file transfers (chunked & resumable), effortless browsing and inline previewing of media/documents/code, and low memory/CPU overhead suitable for resource-constrained SBC hardware.

## Positioning

A zero-framework, single-command-deploy personal cloud built specifically for Armbian/Linux SBCs—combining automatic `/media` and `/mnt` storage discovery, 2 MB chunked resumable uploads, and a clean file manager UI without the bloat of heavy cloud suites.

## Operating Context

- **Target Hardware & OS:** Armbian / Linux SBCs deployed as a `systemd` service (`deploy-armbian.sh` / `uninstall-armbian.sh`), with a Windows `mock_storage/` development fallback.
- **Core Workflows:** Session authentication (PBKDF2 + bearer token), storage device browsing, file CRUD (create folder, rename, copy, move, delete, properties, ZIP folder download), drag-and-drop batch chunked uploads, inline media/code/PDF previewing, public share link generation, and system settings (`hide_root_storage`, password change).
- **SSOT & Engineering Docs:** `promt.md`, `WORKFLOW_GUIDELINES.md`, `CURRENT_STATE.md`, `PHASE_HISTORY.md`, `README.md`.

## Capabilities and Constraints

- **Frontend Constraint:** Pure vanilla HTML, CSS, and JavaScript (zero frontend frameworks) to keep footprint minimal on SBCs.
- **Backend & Storage:** Node.js + Express (`server/index.js`) with `better-sqlite3` (WAL mode, foreign keys) for sessions, upload tracking, settings, and share links.
- **Security Protocol:** Mandatory defense-in-depth per `WORKFLOW_GUIDELINES.md` (strict `path.resolve` + `.startsWith` traversal guards, `execFile`/`spawn` instead of `exec`, no arbitrary file execution, Helmet headers, CORS, and API rate limiting).
- **Header Standard:** All created or modified JS, CSS, HTML, and Shell files must include the standardized `@file` / `@description` / `@module` / `@dependencies` / `@author` metadata header.

## Brand Commitments

- **Product Name:** CloudNest (`Armbian OS` badge).
- **Existing Assets:** Glassmorphic dark-mode UI (`public/css/main.css`, `public/css/components.css`), FontAwesome 6 icons, Google Fonts (`Inter`, `Outfit`, `JetBrains Mono`), and custom `ModalDialog` system (`public/js/components/modalDialog.js`).

## Evidence on Hand

- Runnable Express + SPA codebase in `server/` and `public/`.
- Automated deployment (`deploy-armbian.sh`) and clean uninstaller (`uninstall-armbian.sh`).
- Undecided / not present: no external user testimonials, benchmarks, or marketing site copy exist; future work must not fabricate them.

## Product Principles

1. **SBC-First Efficiency:** Keep runtime memory, bundle size, and dependencies lean so low-power ARM boards stay responsive.
2. **Resilient Transfers:** Never lose progress on large uploads; chunked, resumable transfers and clear queue feedback are core.
3. **Security by Default:** Every path, upload, and command boundary enforces strict validation and least privilege.
4. **Cohesive Native-Free Craft:** All UI feedback, dialogs, and previews belong to one unified, responsive interface without jarring browser-native popups.

