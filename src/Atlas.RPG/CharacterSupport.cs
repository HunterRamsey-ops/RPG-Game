using Atlas.RPG.Core;

namespace Atlas.RPG.Characters;

public sealed class CharacterClass
{
    public required string Name { get; init; }
    public required string Description { get; init; }
    public IReadOnlyDictionary<AttributeType, double> Growth { get; init; } =
        new Dictionary<AttributeType, double>();
    public IReadOnlyCollection<string> StartingAbilities { get; init; } = Array.Empty<string>();
    public IReadOnlyDictionary<int, IReadOnlyCollection<string>> LevelUnlocks { get; init; } =
        new Dictionary<int, IReadOnlyCollection<string>>();

    public AttributeSet CreateAttributeSet()
    {
        var attributes = new AttributeSet();
        foreach (var pair in Growth)
        {
            attributes.IncreaseBase(pair.Key, (int)(pair.Value * 2));
        }
        return attributes;
    }
    public IEnumerable<string> AbilitiesAtLevel(int level) =>
        StartingAbilities.Concat(LevelUnlocks.Where(p => p.Key <= level).SelectMany(p => p.Value));
}

public static class CharacterClasses
{
    private static CharacterClass Class(string name, string description, AttributeType primary,
        params string[] abilities) => new()
        {
            Name = name,
            Description = description,
            Growth = new Dictionary<AttributeType, double> { [primary] = 1.2 },
            StartingAbilities = abilities,
            LevelUnlocks = new Dictionary<int, IReadOnlyCollection<string>>
            {
                [3] = name switch
                {
                    "Warrior" => new[] { "skill.execute" },
                    "Rogue" => new[] { "skill.poison_blade" },
                    "Mage" => new[] { "spell.arcane_shield" },
                    "Cleric" => new[] { "spell.blessing" },
                    "Warlock" => new[] { "spell.curse_of_weakness" },
                    _ => Array.Empty<string>()
                },
                [5] = name switch
                {
                    "Warrior" => new[] { "skill.berserk" },
                    "Rogue" => new[] { "skill.shadowstep" },
                    "Mage" => new[] { "spell.chain_lightning" },
                    "Ranger" => new[] { "skill.volley" },
                    "Cleric" => new[] { "spell.resurrection" },
                    "Warlock" => new[] { "spell.hellfire" },
                    _ => Array.Empty<string>()
                },
                [8] = name switch
                {
                    "Warrior" => new[] { "power.titan_slam" },
                    "Rogue" => new[] { "power.assassinate" },
                    "Mage" => new[] { "spell.meteor" },
                    "Ranger" => new[] { "power.beast_bond" },
                    "Cleric" => new[] { "spell.divine_judgment" },
                    "Warlock" => new[] { "power.soul_harvest" },
                    _ => Array.Empty<string>()
                },
                [12] = name switch
                {
                    "Warrior" => new[] { "skill.whirlwind" },
                    "Rogue" => new[] { "skill.thousand_cuts" },
                    "Mage" => new[] { "spell.time_stop" },
                    "Ranger" => new[] { "skill.rain_of_arrows" },
                    "Cleric" => new[] { "spell.sanctuary" },
                    "Warlock" => new[] { "spell.doom" },
                    _ => Array.Empty<string>()
                }
            }
        };

    public static readonly CharacterClass Warrior = Class("Warrior", "Heavy armor and relentless melee.", AttributeType.Strength,
        "skill.cleave", "skill.shield_wall");
    public static readonly CharacterClass Rogue = Class("Rogue", "Speed, precision and debilitating strikes.", AttributeType.Dexterity,
        "skill.backstab", "skill.evade");
    public static readonly CharacterClass Mage = Class("Mage", "Arcane power and elemental devastation.", AttributeType.Intellect,
        "spell.fireball", "spell.frost_bolt");
    public static readonly CharacterClass Ranger = Class("Ranger", "Ranged pressure and battlefield control.", AttributeType.Dexterity,
        "skill.aimed_shot", "skill.hunters_mark");
    public static readonly CharacterClass Cleric = Class("Cleric", "Holy damage and restorative magic.", AttributeType.Wisdom,
        "spell.heal", "spell.smite");
    public static readonly CharacterClass Warlock = Class("Warlock", "Shadow magic and forbidden bargains.", AttributeType.Charisma,
        "spell.shadow_bolt", "spell.drain_life");

    public static IReadOnlyCollection<CharacterClass> All =>
        new[] { Warrior, Rogue, Mage, Ranger, Cleric, Warlock };
}
