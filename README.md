# Morpheus_fun

A collection of HPE Morpheus Software development work: plugins, scripts, workflows,
blueprints and whatever comes next. Some of it is useful, some of it is just for fun.

## Repository layout

```
Morpheus_fun/
├── plugins/                 Morpheus plugins (each one a standalone Gradle project)
│   └── Santa_console_curtain/   🎅 Santa opens a theater curtain in front of the VM console
├── scripts/                 Scripts for Morpheus Tasks or for automating Morpheus from outside
│   ├── bash/
│   ├── python/
│   ├── powershell/
│   └── groovy/
├── workflows/               Morpheus Automation: Task and Workflow definitions (exports)
│   ├── tasks/
│   └── workflows/
├── blueprints/              App blueprints
│   ├── morpheus/            Morpheus-native blueprint YAML
│   ├── terraform/
│   └── kubernetes/
├── docs/                    Notes, how-tos and ideas
└── .github/workflows/       GitHub Actions CI (builds the plugin jars)
```

> **Two kinds of "workflows":** `workflows/` holds **Morpheus** automation workflows.
> `.github/workflows/` holds **GitHub Actions** CI pipelines for this repo.

## Plugins

| Plugin | What it does | Status |
|---|---|---|
| [Santa_console_curtain](plugins/Santa_console_curtain) | Hides the VM console behind a red theater curtain, which Santa pulls open | 🚧 v0.1.0, first test build |

### Building a plugin

You need **JDK 11 or 17**. Each plugin ships with its own Gradle wrapper:

```bash
cd plugins/Santa_console_curtain
./gradlew shadowJar          # Windows: gradlew.bat shadowJar
# -> build/libs/santa-console-curtain-<version>-all.jar
```

Upload the `-all.jar` in Morpheus under **Administration → Integrations → Plugins → Add**.

You can also skip the local build. Every push builds all plugins in GitHub Actions
(**Actions** tab → latest run → *Artifacts*). Pushing a tag such as
`Santa_console_curtain-v0.1.0` creates a GitHub Release with the jar attached.

## Conventions

- Plugins: one folder per plugin under `plugins/`, each with its own `README.md` and Gradle wrapper.
- Scripts: put a short comment header at the top saying what the script does, its inputs, and the Morpheus version it was tested on.
- Never commit credentials, API tokens or appliance URLs with secrets. Use Morpheus Cypher (`<%=cypher.read('secret/...')%>`) instead.

## Useful references

- Plugin API and samples: https://github.com/HewlettPackard/morpheus-plugin-core
- Plugin developer docs: https://developer.morpheusdata.com
- Plugin code generator and tutorial: https://developer.hpe.com/blog/morpheus-plugin-tutorial-how-to-build-and-compile/
