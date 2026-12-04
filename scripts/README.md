# Scripts

Scripts used as Morpheus Tasks (Shell, Python, PowerShell, Groovy) or for driving Morpheus
from outside (REST API, `morpheus` CLI).

| Folder | Use for |
|---|---|
| `bash/` | Shell Script tasks, CLI automation |
| `python/` | Python tasks, API clients |
| `powershell/` | PowerShell tasks for Windows targets |
| `groovy/` | Groovy Script tasks that run on the appliance |

Start each script with a short header:

```
# Name:        <what it is>
# Description: <what it does>
# Inputs:      <inputs or Morpheus variables used, e.g. <%=instance.name%>>
# Tested on:   Morpheus <version>
```
