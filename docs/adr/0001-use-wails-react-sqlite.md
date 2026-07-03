# Use Wails, React, and SQLite for the desktop app

NexumFlow is a personal Windows app that needs a Go backend, local storage, and a polished dashboard UI. We chose Wails with React/TypeScript and SQLite because it keeps Go as the application backend while allowing a modern fintech-style interface, charts, and richer form flows than a pure Go widget toolkit would comfortably provide.

## Considered Options

- **Wails + React/TypeScript**: best fit for visual quality, charts, and Go method bindings.
- **Fyne**: simpler pure-Go desktop packaging, but less flexible for the requested dashboard experience.
- **Tauri + Go sidecar**: visually capable, but adds Rust and sidecar complexity that weakens Go as the main language.
