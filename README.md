# RPG Game

Riftbound is a cross-platform multiplayer RPG project.

## Platform targets

- PC through the responsive web interface and the Unreal prototype
- Android and iOS through the installable PWA interface, with Unreal mobile targets scaffolded
- Xbox, PlayStation, and Nintendo Switch as future Unreal ports requiring platform SDK access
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

## Unreal Engine prototype

An Unreal Engine 5 C++ prototype lives in [`unreal/Riftbound`](./unreal/Riftbound).
Open `Riftbound.uproject` in an installed Unreal Engine 5.4+ version with the
Visual Studio C++ game-development workload, allow it to generate project files,
build the `RiftboundEditor` target, then press **Play**. The project creates a
small procedural graybox biome at runtime; it uses only Unreal's built-in basic
meshes and is intended to prove gameplay loops, not represent final art.

Prototype controls: WASD / left stick to move, mouse / right stick to look,
Space / gamepad south button to jump, V / gamepad menu to switch camera,
M / left shoulder to cycle movement profiles, Shift / left-stick click to
sprint, E / gamepad west button to gather or talk, Q / gamepad east button for
Rift Bolt, R / right trigger for Mending Light, X / left trigger for Dreamstep,
Z / gamepad view to refresh cooldowns, I to smelt an ingot, C / right shoulder
to forge a sword, P to brew a potion, L to sew leather armor, O to inscribe a
rune, and B / gamepad north button to build a timber wall. The default starter
inventory is provided to exercise the recipes; resource nodes can be harvested
nearby. Unreal's virtual joystick is enabled for mobile movement/look; dedicated
touch action and menu controls still need to be built.

The Unreal slice includes replicated character movement and inventory state,
a dedicated-server target, wandering NPCs and hostile creatures, first-/third-
person cameras, four movement profiles, recipe costs and profession XP, a
data-driven spell seed catalog, and deterministic weapon-design combinations.
It is **not yet** a production MMO backend: account/world persistence, large-
scale server sharding, final character/creature/terrain assets, animations,
voice/dialogue systems, mobile performance tuning, and platform certification
remain future work. Console builds additionally require the relevant licensed
platform SDKs and Unreal access.

## Post-story sandbox

The browser campaign begins with three of five rift fragments recovered. Travel
to the two marked realms, then seal the Hollow Gate to unlock **The Living
Frontier**. After the finale, the main objective and enemy clear from the scene;
the world remains open for non-linear atlas exploration, biome-based gathering,
crafting, repeatable local bounties, and homestead expansion. Materials, crafted
items, renown, visited realms, story completion, and building tiers persist in
local browser storage. Press **E** or use the touch interact control to gather
while roaming. This is a playable browser prototype, not a connected MMO service.

## Character creation

Open **Create Character** in the game screen to choose from 100 original ancestries,
each with a distinct lore hook and three selectable opening-story paths. Twelve
backgrounds combine with each ancestry to generate 1,200 distinct origin stories.
Choose from 200 archetype-and-discipline callings and freely multiclass; the first
selected calling is primary. Appearance includes selectable facial expressions, and
weapons, armor, and other equipment update the preview. Character profiles are saved
locally, with existing version-1 profiles still supported. The creator supports
keyboard, touch, and responsive layouts.

## World atlas, mounts, and audio

Open **World Atlas** to browse the 150 cataloged realms across plains, jungle,
mountains, arctic, desert, wetlands, and ocean biomes. The browser map is a
playable exploration wireframe: select a realm, choose a mount or vessel, travel,
and search for a realm-specific hidden cache. Ten underwater realms begin
uncharted; diving from an ocean surface reveals its paired deepwater realm, where
additional caches can be recovered. Visiting a realm unlocks a persistent fast-travel
waypoint. Each selection also generates a deterministic shaded-relief map with
biome-specific colors, elevation contours, rivers, a route, and a location marker.
These browser maps are procedural illustrations, not satellite data or production
3D terrain. Regional weather advances with the world clock and follows biome
patterns from fair skies through heavy rain, hail, snow, and severe events,
including tornadoes, hurricanes, tsunamis, earthquakes, volcanic eruptions, and
sinkholes. Storm visuals are procedural; unsafe conditions pause gathering and
bounties. Expedition discoveries and the clock are saved locally. The Unreal
prototype remains a separate graybox slice.

The browser world viewport now renders a layered, biome-aware landscape with
procedural terrain, atmospheric lighting, surface detail, and underwater
scenery. It is still a 2D illustration rather than photorealistic 3D; the Unreal
prototype remains the intended path for production-scale real-time rendering.

The Living Frontier now tracks original Wayfinding, Fieldcraft, Artifice, and
Deepwater mastery. Exploring new realms, gathering, bounties, crafting, building,
and recovering deepwater caches grant insight; higher ranks improve gathering,
crafting costs, contract rewards, or oxygen capacity. Deepwater dives have a
two-minute oxygen reserve at the first rank and return the player to the surface
when depleted. Existing version-1 campaign saves migrate with all previous
progress intact.

The atlas includes original synthesized metal, lo-fi, trance, and classical-style
music loops, seven biome ambiences, and six short exploration sound effects.
All audio was synthesized for Riftbound without third-party samples or borrowed
compositions, so no external music permissions or attribution are required.
See [`assets/audio/CREDITS.txt`](./assets/audio/CREDITS.txt).
