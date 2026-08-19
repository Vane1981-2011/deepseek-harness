# Agent Note: Common-location quick navigation in the in-app directory browser

Status: proposed

English | [中文](2026-08-19-directory-picker-common-locations.zh.md)

## Problem

The `-browse` in-app directory dialog ([directory-picker capability seam](../../implemented/architecture/2026-07-28-directory-picker-capability-seam.md)) opens only at the host home directory. Reaching Desktop, Documents, or Downloads means walking from home one level at a time or typing a path by hand; the native OS chooser exposes exactly these locations one click away in its own sidebar, so the in-app surface is strictly worse on the most common first jump. No current mechanism lists them, and only the host knows them reliably per platform.

## Proposal

Add a **common-locations quick-nav** to the `browse` capability and its in-app dialog.

- **Host primitive:** extend the `browse` capability with `commonLocations(signal?)` returning `CommonDirectory[]` — a new minimal `{ kind: 'home' | 'desktop' | 'documents' | 'downloads'; path: string }` type (the `kind` key drives client localization; reusing `DirectoryEntry` would drag a meaningless `hidden` flag onto the wire). The backend derives home, desktop, documents, and downloads per platform from `homedir()`, filters to directories that exist, and returns them in that fixed order. Platform knowledge stays in the backend; the client never joins path segments.
- **Wire:** a new `host.listCommonLocations` RPC served only under the `browse` capability (the same `directory-picker-unavailable` fence as `host.listDirectory`), with schema, rpc-map entry, and handler.
- **Client service:** `IWorkspaces.listCommonLocations()` mirroring `listDirectory`.
- **Client surface:** a left sidebar (~168px) in the dialog lists the locations with labels localized per `kind`, highlights the location whose path equals the current level path, and clicking navigates through the existing selection-anchored `navigate(path)` landing — a failed jump surfaces the dialog's existing alert. The Miller columns keep their width beside it.

Cross-platform: each location is `homedir()` plus the standard name (`%USERPROFILE%\<Name>` on Windows, `~/<Name>` on macOS/Linux); missing directories are omitted. Windows known-folder redirection (OneDrive-moved Desktop/Documents) is a documented limitation, not a new dependency.

Failure posture: a `commonLocations` failure on open degrades to a dialog without the sidebar (listing and navigation are unaffected); a clicked location that fails to list uses the existing alert. No new error codes.

## Extension seam: file filtering and multi-select

Recorded as deferred extension points, not built: `list(path?)` gains an optional `options` argument for a name/type filter (backward compatible), and the flow owner's `onPicked(path)` / the dialog's `onOpen(path)` are the multi-select seam — a future `mode` plus `onPicked(paths[])` changes those signatures together. Both are named in the README's Known Limitations and cross-linked from this note, so the seam is explicit without speculative code or unused contract changes.

## Alternatives considered

- **Fold common locations into every `DirectoryListing`.** Rejected: they are a host-global fact unrelated to the listed level; repeating them per listing is redundant and semantically wrong.
- **Add them to the `host.describe` snapshot.** Rejected: `describe` is the general host snapshot; a dedicated RPC keeps directory-picker concerns on the picker seam and matches `listDirectory`/`createDirectory`.
- **User-configurable bookmarks.** Rejected for now: they need durable storage plus a pin surface, and no consumer exists; the fixed standard set meets the stated need. A bookmarks extension adds a second primitive later without disturbing this one.
- **A chips row instead of a sidebar.** Rejected: common locations are a primary jump target, so a persistent sidebar is more discoverable than a header row that competes with the breadcrumb, and it matches the OS-chooser mental model.

## Acceptance criteria

- The `browse` capability exposes `commonLocations()` returning `{ kind, path }[]` filtered to existing directories, deterministic under injected home/platform for tests.
- `host.listCommonLocations` is served only under the browse capability and schema-validated.
- `IWorkspaces.listCommonLocations()` mirrors it; the dialog renders the sidebar, highlights the current location, and clicking navigates through the existing landing.
- A `commonLocations` failure hides the sidebar without blocking the dialog.
- The existing [capability-seam note](../../implemented/architecture/2026-07-28-directory-picker-capability-seam.md) is updated to include `commonLocations()` in the `browse` shape.
- Host unit tests cover cross-platform derivation and existence filtering; component tests cover sidebar render/click/degrade; `pnpm run test:gui` green; `DSH_SNAPSHOT=replay pnpm run test:web` green (visible output change).

## Risks

- Windows OneDrive-redirected Desktop/Documents resolve to `%USERPROFILE%` names that may not exist, so those entries are omitted — a documented limitation until a native known-folder probe pays for itself.
- The sidebar narrows the Miller columns on the fixed 680px dialog; the existing short/narrow clamp keeps it usable.
- "Common" is fixed to the standard set; deployments wanting arbitrary pinned folders need the deferred bookmarks extension.
