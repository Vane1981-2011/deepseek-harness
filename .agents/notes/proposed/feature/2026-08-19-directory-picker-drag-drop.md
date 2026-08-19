# Agent Note: Drag-to-select in the in-app directory browser

Status: proposed

English | [中文](2026-08-19-directory-picker-drag-drop.zh.md)

## Problem

The `-browse` directory dialog ([directory-picker capability seam](../../implemented/architecture/2026-07-28-directory-picker-capability-seam.md)) reaches a folder only by walking the tree or typing a path. An operator with the folder already open in the OS file manager expects to drag it into the dialog and have it selected, but browsers never expose the absolute path of a dropped item through the `File` API — `File.path` is absent for security. The path is available as the dropped item's `file://` URI on the `dataTransfer` (the `text/uri-list` type), reliably on macOS (Finder into Blink/WebKit) and best-effort elsewhere. A dropped FILE should select its parent directory, and that resolution must stay host-side: decoding `file://` to a path is platform-fragile on the client (Windows drive letters and UNC forms), and the client must not manipulate path segments.

## Proposal

Add **drag-to-select** to the browse dialog, backed by one host resolution primitive.

- **Host primitive:** extend the `browse` capability with `resolveDirectory(location, signal?)` returning `{ directory: string }`. `location` is a `file://` URI or a fully qualified path; the backend decodes a URI with Node's `fileURLToPath` (cross-platform), rejects a not-fully-qualified path with `directory-unreadable`, `stat`s it, and returns the location itself when it is a directory, its `dirname` when it is a file. All path/URI handling stays host-side.
- **Wire:** `host.resolveDirectory` RPC served only under the `browse` capability (same fence as `host.listDirectory`).
- **Client service:** `IWorkspaces.resolveDirectory()` mirroring `listDirectory`.
- **Client surface:** the dialog is a drop target. `dragover` calls `preventDefault` with `dropEffect` `copy`; `drop` reads `text/uri-list` (fallback `text/plain`, then `text/x-moz-url`), takes the first non-comment line's leading `file://` URI, sends it to `resolveDirectory`, then lands the returned directory through the existing `navigate(path)` landing. A resolution failure surfaces the dialog's existing alert; a non-`file://` drop (an in-browser drag) is ignored.

## Alternatives considered

- **Client-side URI decode plus dirname slice.** Rejected: Windows `file:///C:/…` and UNC decode is platform-fragile, and clients must not manipulate path segments; Node's `fileURLToPath` owns that correctly on the host.
- **Reuse `list` for the dropped path.** Rejected: `list(file)` fails with `directory-unreadable` and cannot resolve the file's parent.
- **File System Access handles (`webkitGetAsEntry` / `showDirectoryPicker`).** Rejected: handles reveal names and contents, never the absolute path the host needs to register a workspace.

## Acceptance criteria

- The `browse` capability exposes `resolveDirectory()` returning the location (directory) or its parent (file), deterministic under a temp-dir fixture for tests.
- `host.resolveDirectory` is served only under the browse capability and schema-validated.
- `IWorkspaces.resolveDirectory()` mirrors it; the dialog accepts a `file://` drop and navigates to the returned directory; a non-`file://` drop is ignored; a resolution failure surfaces the existing alert.
- Host tests cover URI (file/dir) and path (file/dir) resolution and the not-fully-qualified fence; component tests cover drop → navigate and the ignored non-`file://` drop; `pnpm run test:gui` green; `DSH_SNAPSHOT=replay pnpm run test:web` green.

## Risks

- `text/uri-list` is populated reliably only on macOS (best-effort on Windows/Linux); the limitation is documented, and the path editor remains the cross-platform fallback.
- A dropped symlink resolves through `stat` (follows the link), matching the browse backend's existing symlink policy.
- The drop surface adds no security concern: the host resolves and validates the path exactly like the path editor, and `workspace.create` canonicalizes at adoption.
