# RPG Game

Riftbound is a cross-platform multiplayer RPG project.

## Platform targets

- PC and desktop browsers through the responsive web interface
- Android and iOS through the installable PWA interface
- Xbox, PlayStation, and Nintendo Switch through a future engine port
- Controller input is supported through the Web Gamepad API

## Run the web interface

Serve the repository root with any static web server, then open `index.html`.
The interface is installable and caches its core assets for offline use.

## Build the C# game core

```powershell
dotnet build .\src\Atlas.RPG\Atlas.RPG.csproj
dotnet run --project .\src\Atlas.RPG\Atlas.RPG.csproj
```

The C# project contains the combat, character, ability, inventory, and progression systems.
Platform-specific input is kept behind `IGameInput` so PC, mobile, and console adapters can reuse the same core.

## Character creation

Open **Create Character** in the game screen to choose from 100 original ancestries,
each with a distinct lore hook and three selectable opening-story paths. Appearance,
calling, weapons, armor, and other equipment choices update the preview and are saved
locally in the browser. The creator supports keyboard, touch, and responsive layouts.
