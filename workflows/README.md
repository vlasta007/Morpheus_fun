# Morpheus Automation: Tasks & Workflows

Exports of Morpheus **Tasks** and **Workflows** (Library → Automation), so they can be
version-controlled and re-imported.

- `tasks/`: one file per task (JSON/YAML export, or the script plus a small definition file)
- `workflows/`: provisioning and operational workflow definitions that reference those tasks

Tip: the `morpheus` CLI can list and export these (`morpheus tasks get <name> --json`,
`morpheus workflows get <name> --json`).

(This is not `.github/workflows/`, which holds the GitHub Actions CI.)
