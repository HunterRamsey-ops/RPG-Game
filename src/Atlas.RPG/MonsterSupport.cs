using Atlas.RPG.Abilities;
using Atlas.RPG.Core;

namespace Atlas.RPG.Characters;

public sealed class Monster : Combatant
{
    private readonly Dictionary<string, double> _cooldowns = new(StringComparer.OrdinalIgnoreCase);
    public string Archetype { get; init; } = "Monster";
    public int ExperienceReward { get; init; } = 25;
    public IReadOnlyCollection<Ability> Abilities { get; init; } = Array.Empty<Ability>();

    public static Monster Create(string name, int level, string archetype)
    {
        var monster = new Monster
        {
            Name = name,
            Archetype = archetype,
            ExperienceReward = level * 18
        };
        monster.Level = level;
        monster.Attributes.IncreaseBase(AttributeType.Strength, level);
        monster.Attributes.IncreaseBase(AttributeType.Dexterity, level);
        monster.Attributes.IncreaseBase(AttributeType.Vitality, level);
        monster.Attributes.IncreaseBase(AttributeType.Intellect, level);
        monster.RecalculateResources();
        return monster;
    }

    public Combatant ChooseTarget(IReadOnlyList<Combatant> enemies, Dice dice)
    {
        var alive = enemies.Where(e => e.IsAlive).ToList();
        if (alive.Count == 0) return enemies[0];
        return alive[dice.Seed % alive.Count];
    }

    public Ability? ChooseAbility(Dice dice)
    {
        var usable = Abilities.Where(a => !_cooldowns.TryGetValue(a.Id, out double turns) || turns <= 0).ToList();
        return usable.Count == 0 ? null : usable[dice.Seed % usable.Count];
    }

    public void StartCooldown(Ability ability, int turns) => _cooldowns[ability.Id] = turns;
    public IEnumerable<Items.ItemBase> RollLoot(Dice dice)
    {
        if (dice.Chance(0.35))
        {
            yield return new Items.Weapons.Sword();
        }
    }
    public void TickCooldowns()
    {
        foreach (string id in _cooldowns.Keys.ToList())
        {
            double remaining = _cooldowns[id] - 1;
            if (remaining <= 0) _cooldowns.Remove(id);
            else _cooldowns[id] = remaining;
        }
    }
}

public static class Bestiary
{
    public static Monster Skeleton(int level)
    {
        var monster = Monster.Create("Skeleton", level, "Undead");
        monster.Defenses[DamageType.Poison] = 0.25;
        monster.Defenses[DamageType.Holy] = 1.35;
        monster.RecalculateResources();
        return monster;
    }
    public static Monster Necromancer(int level)
    {
        var monster = Monster.Create("Necromancer", level, "Caster");
        monster.Defenses[DamageType.Shadow] = 0.20;
        monster.Defenses[DamageType.Holy] = 1.50;
        monster.RecalculateResources();
        return monster;
    }
    public static Monster AncientDragon(int level)
    {
        var monster = Monster.Create("Ancient Dragon", level, "Dragon");
        monster.Defenses[DamageType.Fire] = -1;
        monster.Defenses[DamageType.Holy] = 1.50;
        monster.RecalculateResources();
        return monster;
    }
}
