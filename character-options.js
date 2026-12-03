window.BACKGROUND_CATALOG = [
  {
    id: "noble",
    name: "Noble",
    origin: "You were raised among inherited titles, careful alliances, and promises made in public.",
    turningPoint: "You gave up a place at court to protect someone whose name carried no weight there.",
    lead: "a sealed invitation bearing your family mark",
    keepsake: "a signet whose crest has been deliberately scratched away",
    contact: "Envoy Maelin"
  },
  {
    id: "peasant",
    name: "Peasant",
    origin: "You learned the seasons by hand and knew the worth of a full storehouse before you could read.",
    turningPoint: "When a blight threatened your neighbors, you shared the last of your own seed grain.",
    lead: "a harvest ledger with one impossible entry",
    keepsake: "a small tool repaired too many times to replace",
    contact: "Mara at the Granary"
  },
  {
    id: "soldier",
    name: "Soldier",
    origin: "You served on a border where orders changed faster than the weather.",
    turningPoint: "You broke formation to bring home a wounded stranger from the other side.",
    lead: "a watchtower that has lit the wrong signal three nights running",
    keepsake: "a service pin from a company that no longer exists",
    contact: "Sergeant Ansel"
  },
  {
    id: "outlaw",
    name: "Outlaw",
    origin: "You survived beyond the law by learning which rules kept people safe and which only kept them small.",
    turningPoint: "You returned a stolen medicine pouch before its owner knew it was missing.",
    lead: "a wanted notice with your name crossed out and a new one written beneath it",
    keepsake: "a lockpick wrapped in a child's thank-you note",
    contact: "Rook of the Waystones"
  },
  {
    id: "scholar",
    name: "Scholar",
    origin: "You spent your early years chasing answers through archives that disagreed with one another.",
    turningPoint: "You destroyed your own best proof rather than let it expose an innocent witness.",
    lead: "a citation to a book removed from every catalog",
    keepsake: "a field journal with one page that will not stay blank",
    contact: "Archivist Renn"
  },
  {
    id: "artisan",
    name: "Artisan",
    origin: "You learned a craft at a crowded workbench, where every mistake had a cost and every repair told a story.",
    turningPoint: "You remade a rival's broken tool instead of claiming the commission for yourself.",
    lead: "a maker's mark found on an object no living craftsperson recognizes",
    keepsake: "a hand-sized unfinished piece from your first commission",
    contact: "Old Varo"
  },
  {
    id: "acolyte",
    name: "Acolyte",
    origin: "You grew up keeping a place for the grieving, the doubtful, and anyone who arrived after the doors were shut.",
    turningPoint: "You questioned a revered teaching when it was used to excuse someone's suffering.",
    lead: "a prayer answered in a voice your order does not know",
    keepsake: "a votive token from a shrine that has vanished",
    contact: "Sister Hal"
  },
  {
    id: "nomad",
    name: "Nomad",
    origin: "You were raised on the move, carrying home in shared recipes, familiar stars, and the people beside you.",
    turningPoint: "You changed your route to guide a rival caravan through a dangerous pass.",
    lead: "a trail marker set where no path appears on any map",
    keepsake: "a travel charm knotted by everyone in your first caravan",
    contact: "Guide Saff"
  },
  {
    id: "performer",
    name: "Performer",
    origin: "You learned to read a room before you learned to command one, and to make strangers feel seen.",
    turningPoint: "You changed the final verse of a popular ballad to restore the name of its forgotten hero.",
    lead: "a melody being played by someone who should never have heard it",
    keepsake: "a worn stage token signed by an audience member you never met",
    contact: "Cantor Maeve"
  },
  {
    id: "healer",
    name: "Healer",
    origin: "You learned care as a practice: steady hands, honest limits, and staying when the easy thing was to leave.",
    turningPoint: "You treated an enemy scout and asked them to carry a warning home.",
    lead: "a patient whose old wound has begun to glow",
    keepsake: "a well-used case of remedies with one empty compartment",
    contact: "Mender Pell"
  },
  {
    id: "sailor",
    name: "Sailor",
    origin: "You grew up with salt in your clothes and learned that a crew survives by trusting every hand on deck.",
    turningPoint: "You turned a ship around in a storm to search for a voice no one else could hear.",
    lead: "a tide chart marked with a coastline that has not been found",
    keepsake: "a bell-shell compass that points toward the last person you helped",
    contact: "Captain Orra"
  },
  {
    id: "exile",
    name: "Exile",
    origin: "You were sent away from a place you still remember in the smallest details.",
    turningPoint: "You chose not to answer an old injustice with another one.",
    lead: "a letter from home that knows where you have been",
    keepsake: "a familiar door key that fits no lock you have found",
    contact: "Keeper of Doors"
  }
];

const classArchetypes = [
  ["warrior", "Warrior"],
  ["rogue", "Rogue"],
  ["ninja", "Ninja"],
  ["ranger", "Ranger"],
  ["guardian", "Guardian"],
  ["berserker", "Berserker"],
  ["monk", "Monk"],
  ["paladin", "Paladin"],
  ["cleric", "Cleric"],
  ["healer", "Healer"],
  ["druid", "Druid"],
  ["shaman", "Shaman"],
  ["mage", "Mage"],
  ["sorcerer", "Sorcerer"],
  ["warlock", "Warlock"],
  ["bard", "Bard"],
  ["artificer", "Artificer"],
  ["summoner", "Summoner"],
  ["necromancer", "Necromancer"],
  ["warden", "Warden"]
];

const classDisciplines = [
  ["wildpath", "Wildpath"],
  ["ember", "Ember"],
  ["tide", "Tide"],
  ["stone", "Stone"],
  ["gale", "Gale"],
  ["gloam", "Gloam"],
  ["dawn", "Dawn"],
  ["rift", "Rift"],
  ["verdant", "Verdant"],
  ["starbound", "Starbound"]
];

window.CLASS_CATALOG = classArchetypes.flatMap(([archetypeId, archetype]) =>
  classDisciplines.map(([disciplineId, discipline]) => ({
    id: `${archetypeId}-${disciplineId}`,
    name: `${discipline} ${archetype}`,
    archetype,
    discipline
  }))
);
