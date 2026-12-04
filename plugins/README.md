# Plugins

Each subfolder is a standalone Morpheus plugin, built as a Gradle "fat jar" (`shadowJar`).

| Plugin | Provider types | Plugin API | Min. Morpheus |
|---|---|---|---|
| [Santa_console_curtain](Santa_console_curtain) | `GlobalUIComponentProvider` | 1.2.x | 8.0.0 |

## Adding a new plugin

1. Generate a skeleton with the Morpheus Plugin Code Generator, or copy an existing plugin folder.
2. Put it under `plugins/<PluginName>/` with its own `gradlew` wrapper.
3. CI picks it up automatically: any `plugins/*/build.gradle` gets built.

API version rule of thumb: Plugin API `1.2.x` → Morpheus `8.0.x`, `1.3.x` → `8.1.x` and later.
