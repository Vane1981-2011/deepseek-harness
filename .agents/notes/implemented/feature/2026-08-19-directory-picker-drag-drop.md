# Agent Note: Drag-to-select in the in-app directory browser

Status: implemented

English | [中文](2026-08-19-directory-picker-drag-drop.zh.md)

## Problem

The `-browse` directory dialog ([directory-picker capability seam](../../implemented/architecture/2026-07-28-directory-picker-capability-seam.md)) reaches a folder only by walking the tree or typing a path. An operator with the folder already open in the OS file manager expects to drag it into the dialog and have it selected, but browsers never expose the absolute path of a dropped item through the `File` API — `File.path` is absent for security. The path is available as the dropped item's `file://` URI on the `dataTransfer` (the `text/uri-list` type), reliably on macOS (Finder into Blink/WebKit) and best-effort elsewhere. A dropped FILE should select its parent directory, and that resolution must stay host-side: decoding `file://` to a path is platform-fragile on the client (Windows drive letters and UNC forms), and the client must not manipulate path segments.

## Decision

The browse dialog carries **drag-to-select**, backed by one host resolution primitive.

- **Host primitive:** the `browse` capability carries `resolveDirectory(location, signal?)` returning `{ directory: string }`. `location` is a `file://` URI or a fully qualified path; the backend decodes a URI with Node's `fileURLToPath` (cross-platform), rejects a not-fully-qualified path with `directory-unreadable`, `stat`s it, and returns the location itself when it is a directory, its `dirname` when it is a file. All path/URI handling stays host-side.
- **Wire:** a `host.resolveDirectory` RPC served only under the `browse` capability (the same fence as `host.listDirectory`), with schema, rpc-map entry, and handler.
- **Client service:** `IWorkspaces.resolveDirectory(location, signal?)` returns the directory path as a `string` and mirrors `listDirectory`.
- **Client surface:** the dialog is a drop target. `dragover` calls `preventDefault` with `dropEffect` `copy`; `drop` reads `text/uri-list` (fallback `text/x-moz-url`, then `text/plain`), takes the first non-comment line's leading URI token, keeps it only when it starts with `file://`, sends it to `resolveDirectory`, then lands the returned directory through the existing `navigate(path)` landing. A resolution failure surfaces the dialog's existing alert; a non-`file://` drop (an in-browser drag) is ignored.

## Alternatives considered

- **Client-side URI decode plus dirname slice.** Rejected: Windows `file:///C:/…` and UNC decode is platform-fragile, and clients must not manipulate path segments; Node's `fileURLToPath` owns that correctly on the host.
- **Reuse `list` for the dropped path.** Rejected: `list(file)` fails with `directory-unreadable` and cannot resolve the file's parent.
- **File System Access handles (`webkitGetAsEntry` / `showDirectoryPicker`).** Rejected: handles reveal names and contents, never the absolute path the host needs to register a workspace.

## Consequences

- The wire, host, and client surface each grew by one resolution primitive — `host.resolveDirectory`, `resolveDirectory(location, signal?)` on the `browse` capability, `IWorkspaces.resolveDirectory()`, and the drop zone that consumes them — so a dropped item travels end to end from OS drag to directory selection.
- `text/uri-list` is populated reliably only on macOS (best-effort on Windows/Linux), so the drop is macOS-reliable and the path editor remains the cross-platform fallback.
- A dropped symlink resolves through `stat` (follows the link), matching the browse backend's existing symlink policy.
- The drop surface adds no security concern: the host resolves and validates the path exactly like the path editor, and `workspace.create` canonicalizes at adoption.
