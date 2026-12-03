namespace Atlas.RPG.Core;

public enum ResourceType { Health, Mana, Stamina, Focus }
public enum AbilityCategory { Skill, Spell, Power }
public enum TargetType { Self, Enemy, Ally, AllEnemies, AllAllies }
public enum CostType { None, Mana, Stamina, Focus, Health }
public enum DamageType { Physical, Fire, Frost, Lightning, Poison, Holy, Arcane, Shadow, True }
public enum AbilityResult { Success, NotEnoughResource, Silenced, InvalidTarget, OnCooldown }
public enum StatusType
{
    Burning, Poisoned, Slowed, Stunned, Asleep, Silenced, Hasted,
    Fortified, Ascended, Regenerating, Meditating, Strengthened,
    Weakened, Vulnerable
}

public enum AttributeType { Strength, Dexterity, Vitality, Intellect, Wisdom, Charisma }

public sealed class AttributeSet
{
    private readonly Dictionary<AttributeType, int> _base = new();
    private readonly Dictionary<AttributeType, int> _bonuses = new();

    public AttributeSet()
    {
        foreach (AttributeType type in Enum.GetValues<AttributeType>())
        {
            _base[type] = 10;
            _bonuses[type] = 0;
        }
    }

    public int this[AttributeType type] => _base[type] + _bonuses[type];
    public void IncreaseBase(AttributeType type, int amount) => _base[type] += amount;
    public void AddBonus(AttributeType type, int amount) => _bonuses[type] += amount;
    public void ClearBonuses()
    {
        foreach (AttributeType type in Enum.GetValues<AttributeType>()) _bonuses[type] = 0;
    }
    public override string ToString() =>
        string.Join("  ", Enum.GetValues<AttributeType>().Select(t => $"{t} {this[t]}"));
}

public static class GameRules
{
    public const int MaxLevel = 99;
    public const int MaxBattleRounds = 200;
    public const int PointsPerLevel = 3;
    public const double AttackPerStrength = 2.2;
    public const double SpellPowerPerIntellect = 2.0;
    public const double PowerScalingPerCharisma = 1.5;
    public const double PowerScalingPerWisdom = 1.2;
    public const double DefensePerVitality = 1.8;
    public const double InitiativeSpeedWeight = 100;
    public const double InitiativeDexWeight = 1.5;
    public const double CritPerDexterity = 0.0025;
    public const double DodgePerDexterity = 0.0018;
    public const double StatusResistPerWisdom = 0.004;
    public const double MaxCritChance = 0.60;
    public const double MaxDodgeChance = 0.45;
    public const double MaxStatusResist = 0.75;
    public const double MaxDamageReduction = 0.75;
    public const double DefenseSoftCapK = 120;
    public const double BaseCarryWeight = 30;
    public const double CarryPerStrength = 2.5;
    public const double BaseHealth = 80;
    public const double HealthPerVitality = 12;
    public const double HealthPerLevel = 6;
    public const double BaseMana = 40;
    public const double ManaPerIntellect = 8;
    public const double ManaPerLevel = 3;
    public const double BaseStamina = 60;
    public const double StaminaPerVitality = 4;
    public const double StaminaPerDexterity = 2;
    public const double StaminaPerLevel = 2;
    public const double BaseFocus = 30;
    public const double FocusPerWisdom = 3;
    public const double FocusPerCharisma = 3;
    public const double DamageVariance = 0.10;
    public const double CritMultiplier = 1.5;

    public static int XpToNextLevel(int level) =>
        level >= MaxLevel ? 0 : (int)(100 * Math.Pow(level, 1.25));
}

public sealed class Dice
{
    private readonly Random _random;
    public int Seed { get; }
    public Dice(int? seed = null)
    {
        Seed = seed ?? Random.Shared.Next();
        _random = new Random(Seed);
    }
    public double Vary(double value, double variance) =>
        value * (1.0 - variance + _random.NextDouble() * variance * 2.0);
    public bool Chance(double probability) =>
        _random.NextDouble() < Math.Clamp(probability, 0, 1);
}

public sealed class StatusEffect
{
    public required StatusType Type { get; init; }
    public required string Name { get; init; }
    public int Duration { get; set; }
    public double Magnitude { get; init; }
    public DamageType TickDamageType { get; init; } = DamageType.True;
    public string SourceName { get; init; } = string.Empty;
    public bool IsHarmful => Type is StatusType.Burning or StatusType.Poisoned or
        StatusType.Slowed or StatusType.Stunned or StatusType.Asleep or
        StatusType.Silenced or StatusType.Weakened or StatusType.Vulnerable;
    public bool DealsTickDamage => Type is StatusType.Burning or StatusType.Poisoned;
    public void Merge(StatusEffect effect)
    {
        Duration = Math.Max(Duration, effect.Duration);
    }
}

public sealed class DamageProfile
{
    private readonly Dictionary<DamageType, double> _values = new();
    public DamageProfile()
    {
        foreach (DamageType type in Enum.GetValues<DamageType>()) _values[type] = 1;
    }
    public double this[DamageType type]
    {
        get => _values.GetValueOrDefault(type, 1);
        set => _values[type] = value;
    }
    public double Apply(DamageType type, double amount)
    {
        double value = this[type];
        return value <= 0 ? amount : amount * value;
    }
}

public enum CombatLogEntryKind { System, Action, Damage, Healing, Death, Victory, Defeat, LevelUp, Loot }

public sealed class CombatLog
{
    public bool EchoToConsole { get; set; }
    private readonly List<(int Round, CombatLogEntryKind Kind, string Actor, string Message)> _entries = new();
    public void Add(int round, CombatLogEntryKind kind, string actor, string message)
    {
        _entries.Add((round, kind, actor, message));
        if (EchoToConsole) Console.WriteLine($"[{round}] {actor}: {message}");
    }
    public void Action(int round, string actor, string message) => Add(round, CombatLogEntryKind.Action, actor, message);
    public void System(string message)
    {
        _entries.Add((0, CombatLogEntryKind.System, "System", message));
        if (EchoToConsole) Console.WriteLine(message);
    }
    public void RoundStart(int round, string message) => Add(round, CombatLogEntryKind.System, "System", message);
}
