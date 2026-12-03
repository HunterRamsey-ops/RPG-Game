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
                [3] = new[] { name == "Ranger" ? "skill.hunters_mark" : "skill.execute" },
                [5] = new[] { name == "Mage" ? "spell.meteor" : "skill.whirlwind" },
                [8] = name switch
                {
                    "Rogue" => new[] { "power.assassinate" },
                    "Warrior" => new[] { "power.titan_slam" },
                    "Mage" => new[] { "power.arcane_singularity" },
                    _ => new[] { "power.unbreakable" }
                },
                [12] = new[] { name == "Mage" ? "spell.time_stop" : "skill.thousand_cuts" }
            }
        };

    public static readonly CharacterClass Warrior = Class("Warrior", "Heavy armor and relentless melee.", AttributeType.Strength,
        "skill.cleave", "skill.shield_wall");
    public static readonly CharacterClass Rogue = Class("Rogue", "Speed, precision and debilitating strikes.", AttributeType.Dexterity,
        "skill.backstab", "skill.evade");
    public static readonly CharacterClass Mage = Class("Mage", "Arcane power and elemental devastation.", AttributeType.Intellect,
        "spell.fireball", "spell.frost_bolt");
    public static readonly CharacterClass Ranger = Class("Ranger", "Ranged pressure and battlefield control.", AttributeType.Dexterity,
        "skill.aimed_shot", "skill.volley");
    public static readonly CharacterClass Cleric = Class("Cleric", "Holy damage and restorative magic.", AttributeType.Wisdom,
        "spell.heal", "spell.smite");
    public static readonly CharacterClass Warlock = Class("Warlock", "Shadow magic and forbidden bargains.", AttributeType.Charisma,
        "spell.shadow_bolt", "spell.drain_life");

    public static IReadOnlyCollection<CharacterClass> All =>
        new[] { Warrior, Rogue, Mage, Ranger, Cleric, Warlock };
}
