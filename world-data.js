window.RIFTBOUND_BIOMES = [
  {
    id: "plains",
    name: "Plains",
    description: "Open grasslands, old roadways, and storm fronts visible from miles away.",
    ambience: "plains",
    music: "lofi"
  },
  {
    id: "jungle",
    name: "Jungle",
    description: "Layered rain canopy, river temples, and paths reclaimed between one dawn and the next.",
    ambience: "jungle",
    music: "classical"
  },
  {
    id: "mountains",
    name: "Mountains",
    description: "Knife-edge passes, high forges, and ledges where the weather changes without warning.",
    ambience: "mountains",
    music: "metal"
  },
  {
    id: "arctic",
    name: "Arctic",
    description: "Blue ice shelves, aurora-lit camps, and long white crossings that hide old roads.",
    ambience: "arctic",
    music: "trance"
  },
  {
    id: "desert",
    name: "Desert",
    description: "Glass dunes, buried cisterns, and shade routes marked by patient travelers.",
    ambience: "desert",
    music: "classical"
  },
  {
    id: "wetlands",
    name: "Wetlands",
    description: "Reed mazes, lantern bogs, and half-sunken causeways above a living root network.",
    ambience: "wetlands",
    music: "lofi"
  },
  {
    id: "ocean",
    name: "Ocean",
    description: "Tidal roads, reef shelves, and deepwater passages leading to realms absent from every chart.",
    ambience: "ocean",
    music: "trance"
  }
];

const realmRoots = [
  { name: "Thornwall", biome: "plains" },
  { name: "Amber Steppe", biome: "plains" },
  { name: "Lanterngrass", biome: "plains" },
  { name: "Jade Canopy", biome: "jungle" },
  { name: "Rainshadow", biome: "jungle" },
  { name: "Ironspine", biome: "mountains" },
  { name: "Cloudbreak", biome: "mountains" },
  { name: "Frostmere", biome: "arctic" },
  { name: "Glass Tundra", biome: "arctic" },
  { name: "Sunglass", biome: "desert" },
  { name: "Copper Dune", biome: "desert" },
  { name: "Morrowfen", biome: "wetlands" },
  { name: "Reedwater", biome: "wetlands" },
  { name: "Tideglass", biome: "ocean" },
  { name: "Abyssal Crown", biome: "ocean", underwater: true }
];

const realmSuffixes = [
  "Reach",
  "Hollow",
  "Refuge",
  "March",
  "Gardens",
  "Archive",
  "Crossings",
  "Watch",
  "Veil",
  "Gate"
];

const treasureKinds = [
  "Aster-etched compass",
  "Pearl of the first tide",
  "Wayfarer's silver bell",
  "Unbroken sunstone",
  "Rootbound reliquary",
  "Songglass vial",
  "Star-iron keepsake",
  "Forgotten royal seal",
  "Moonlit map fragment",
  "Cinderwake coffer"
];

const surfaceOceanRootIndex = realmRoots.findIndex((root) => root.name === "Tideglass");
let realmSequence = 0;

window.RIFTBOUND_REALMS = realmRoots.flatMap((root, rootIndex) => {
  const biome = window.RIFTBOUND_BIOMES.find((entry) => entry.id === root.biome);
  return realmSuffixes.map((suffix, suffixIndex) => {
    realmSequence += 1;
    const number = String(realmSequence).padStart(3, "0");
    const name = rootIndex === 0 && suffixIndex === 0 ? root.name : `${root.name} ${suffix}`;
    const surfaceRealmId = root.underwater
      ? `realm-${String(surfaceOceanRootIndex * realmSuffixes.length + suffixIndex + 1).padStart(3, "0")}`
      : null;
    return {
      id: `realm-${number}`,
      name,
      biome: root.biome,
      description: `${biome.description} ${name} is remembered for its ${suffix.toLocaleLowerCase()} and the people who keep its roads open.`,
      x: (realmSequence - 1) % 15,
      y: Math.floor((realmSequence - 1) / 15),
      isUnderwater: Boolean(root.underwater),
      surfaceRealmId,
      treasure: `${treasureKinds[(realmSequence - 1) % treasureKinds.length]} of ${name}`
    };
  });
});

window.RIFTBOUND_MOUNTS = [
  { id: "courser", name: "Highland courser", type: "Land", note: "A sure-footed horse for open roads and long crossings." },
  { id: "warhorse", name: "Ironclad warhorse", type: "Land", note: "A trained horse built for the press of battle." },
  { id: "moonstag", name: "Moonstag", type: "Fantasy", note: "A quiet antlered spirit that follows old forest paths." },
  { id: "direwolf", name: "Direwolf", type: "Fantasy", note: "A swift companion for cold trails and wild country." },
  { id: "dragon", name: "Ember drake", type: "Sky", note: "A young dragon capable of carrying a rider above rough ground." },
  { id: "griffin", name: "Wind griffin", type: "Sky", note: "A keen-eyed winged mount suited to mountain air." },
  { id: "roc", name: "Giant roc", type: "Sky", note: "A great bird whose wide wings cross valleys in a few beats." },
  { id: "longboat", name: "Wayfarer's longboat", type: "Sea", note: "A shallow-draft boat for rivers, lakes, and sheltered coasts." },
  { id: "sloop", name: "Tideway sloop", type: "Sea", note: "A sturdy sailing vessel for open-water routes." },
  { id: "submersible", name: "Abyssal submersible", type: "Deepwater", note: "A pressure-sealed craft for reaching hidden ocean realms." }
];

window.RIFTBOUND_AUDIO = {
  music: {
    metal: "./assets/audio/music/metal.wav",
    lofi: "./assets/audio/music/lofi.wav",
    trance: "./assets/audio/music/trance.wav",
    classical: "./assets/audio/music/classical.wav"
  },
  ambience: {
    jungle: "./assets/audio/ambience/jungle.wav",
    plains: "./assets/audio/ambience/plains.wav",
    mountains: "./assets/audio/ambience/mountains.wav",
    arctic: "./assets/audio/ambience/arctic.wav",
    desert: "./assets/audio/ambience/desert.wav",
    wetlands: "./assets/audio/ambience/wetlands.wav",
    ocean: "./assets/audio/ambience/ocean.wav"
  },
  effects: {
    atlasOpen: "./assets/audio/sfx/atlas-open.wav",
    realmSelect: "./assets/audio/sfx/realm-select.wav",
    travel: "./assets/audio/sfx/travel.wav",
    dive: "./assets/audio/sfx/dive.wav",
    treasure: "./assets/audio/sfx/treasure.wav",
    mount: "./assets/audio/sfx/mount.wav"
  }
};
