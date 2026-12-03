using Atlas.RPG.Core;

namespace Atlas.RPG.Core;

/// <summary>
/// The context handed to an ability when it executes. Abilities never reach into
/// global state; everything they need is here, which makes them independently
/// testable and lets any one be swapped without touching the engine.
/// </summary>
public sealed class AbilityContext
{
    public required Combatant Caster { get; init; }
    public required Combatant Target { get; init; }
    public required Dice Dice { get; init; }

    /// <summary>Everything hostile to the caster, for area-of-effect abilities.</summary>
    public IReadOnlyList<Combatant> Enemies { get; init; } = Array.Empty<Combatant>();

    /// <summary>Everything friendly to the caster.</summary>
    public IReadOnlyList<Combatant> Allies { get; init; } = Array.Empty<Combatant>();

    /// <summary>Whatever the ability chose to report back to the log.</summary>
    public List<string> Log { get; } = new();

    /// <summary>Total damage dealt, for lifesteal and drain effects.</summary>
    public double TotalDamageDealt { get; set; }

    /// <summary>Total healing done.</summary>
    public double TotalHealingDone { get; set; }

    public void Write(string message) => Log.Add(message);
}

/// <summary>
/// The result of one ability execution.
/// </summary>
public sealed class AbilityOutcome
{
    public required AbilityResult Result { get; init; }
    public List<string> Log { get; init; } = new();
    public double DamageDealt { get; init; }
    public double HealingDone { get; init; }
    public bool KilledTarget { get; init; }
    public bool WasCritical { get; init; }

    public static AbilityOutcome Failed(AbilityResult result) => new() { Result = result };
}

/// <summary>
/// Base for every skill, spell and superpower. The abstract surface is small:
/// pay a cost, wait out a cooldown, then resolve an effect.
/// </summary>
public abstract class Ability
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = "Unnamed Ability";
    public string Description { get; init; } = string.Empty;

    public abstract AbilityCategory Category { get; }

    /// <summary>Character level required before this can be learned.</summary>
    public int RequiredLevel { get; init; } = 1;

    /// <summary>What the ability is allowed to point at.</summary>
    public TargetType TargetType { get; init; } = TargetType.Enemy;

    /// <summary>Which pool it draws from.</summary>
    public CostType CostType { get; init; } = CostType.None;

    /// <summary>How much it draws.</summary>
    public double Cost { get; init; }

    /// <summary>Turns before it can be used again.</summary>
    public int Cooldown { get; init; }

    /// <summary>Which damage type the ability's damage is treated as.</summary>
    public DamageType DamageType { get; init; } = DamageType.Physical;

    /// <summary>
    /// Ability power as a fraction of the caster's relevant power stat.
    /// 1.0 for a basic attack, 3.0 for a signature spell, 6.0+ for an ultimate.
    /// </summary>
    public double Scaling { get; init; } = 1.0;

    /// <summary>Flat power added after scaling, before mitigation.</summary>
    public double FlatPower { get; init; }

    /// <summary>True if a physical dodge check should apply to this ability.</summary>
    public bool CanBeDodged { get; init; } = true;

    /// <summary>True if a critical hit can occur.</summary>
    public bool CanCrit { get; init; } = true;

    /// <summary>Superpowers ignore most defenses. Ultimates should feel like it.</summary>
    public bool IgnoresDefense { get; init; }

    /// <summary>True if the ability can be cast while Silenced. Melee skills can.</summary>
    public bool WorksWhileSilenced => Category != AbilityCategory.Spell;

    /// <summary>A one-line summary for the ability book UI.</summary>
    public string BookEntry =>
        $"[{Category}] Lv{RequiredLevel} {Name} | {CostType} {Cost:0.#} | CD {Cooldown} | {Description}";

    // ---- Cost helpers -----------------------------------------------------

    protected double Power(Combatant caster) => Category switch
    {
        AbilityCategory.Spell => caster.EffectiveSpellPower,
        AbilityCategory.Power => caster.EffectivePowerScaling,
        _ => caster.EffectiveAttack
    };

    /// <summary>
    /// The base damage this ability will attempt, before dodge, crit, resistance
    /// and defense. Subclasses can override for exotic formulas.
    /// </summary>
    protected virtual double BaseDamage(Combatant caster) =>
        Power(caster) * Scaling + FlatPower;

    /// <inheritdoc cref="BaseDamage"/>
    public double PreviewDamage(Combatant caster) => BaseDamage(caster);

    // ---- Execution --------------------------------------------------------

    /// <summary>
    /// Runs the ability. Handles cost, cooldown-agnostic checks and target validity;
    /// subclasses implement <see cref="Resolve"/> for their actual effect.
    /// </summary>
    public AbilityOutcome Execute(AbilityContext context)
    {
        Combatant caster = context.Caster;

        if (!caster.IsAlive) return AbilityOutcome.Failed(AbilityResult.InvalidTarget);

        if (caster.HasStatus(StatusType.Stunned) || caster.HasStatus(StatusType.Asleep))
        {
            return AbilityOutcome.Failed(AbilityResult.InvalidTarget);
        }

        if (!WorksWhileSilenced && caster.HasStatus(StatusType.Silenced))
        {
            return AbilityOutcome.Failed(AbilityResult.Silenced);
        }

        if (CostType != CostType.None && !caster.Has(ToResource(CostType), Cost))
        {
            return AbilityOutcome.Failed(AbilityResult.NotEnoughResource);
        }

        if (!IsValidTarget(caster, context.Target))
        {
            return AbilityOutcome.Failed(AbilityResult.InvalidTarget);
        }

        if (CostType != CostType.None) caster.Spend(ToResource(CostType), Cost);

        AbilityOutcome outcome = Resolve(context);
        return outcome;
    }

    private static ResourceType ToResource(CostType cost) => cost switch
    {
        CostType.Mana => ResourceType.Mana,
        CostType.Stamina => ResourceType.Stamina,
        CostType.Focus => ResourceType.Focus,
        CostType.Health => ResourceType.Health,
        _ => ResourceType.Stamina
    };

    private bool IsValidTarget(Combatant caster, Combatant target) => TargetType switch
    {
        TargetType.Self => ReferenceEquals(caster, target) || target is not null,
        TargetType.Enemy or TargetType.AllEnemies => !ReferenceEquals(caster, target) && target.IsAlive,
        TargetType.Ally or TargetType.AllAllies => target is not null,
        _ => target is not null
    };

    /// <summary>The ability's actual effect. Implemented by every concrete ability.</summary>
    protected abstract AbilityOutcome Resolve(AbilityContext context);

    // ---- Shared combat maths ---------------------------------------------

    /// <summary>
    /// The full damage pipeline, in the canonical order:
    /// dodge -> base damage -> crit -> resistances -> defense -> floor.
    /// Every damaging ability routes through here so the rules are consistent.
    /// </summary>
    protected DamageRoll ComputeDamage(AbilityContext context, Combatant target, double? baseOverride = null)
    {
        Combatant caster = context.Caster;
        double baseDamage = baseOverride ?? BaseDamage(caster);
        baseDamage = context.Dice.Vary(baseDamage, GameRules.DamageVariance);

        if (CanBeDodged && context.Dice.Chance(target.DodgeChance))
        {
            return new DamageRoll { Dodged = true, Final = 0, Raw = baseDamage };
        }

        bool crit = CanCrit && context.Dice.Chance(caster.CritChance);
        if (crit) baseDamage *= GameRules.CritMultiplier;

        // Resistance / vulnerability / immunity.
        double afterResist = target.Defenses.Apply(DamageType, baseDamage);
        if (afterResist == 0)
        {
            return new DamageRoll { Immune = true, Final = 0, Raw = baseDamage, Critical = crit };
        }

        if (afterResist < 0)
        {
            // Absorb: the target heals instead of taking damage.
            return new DamageRoll { Absorbed = true, Final = afterResist, Raw = baseDamage, Critical = crit };
        }

        // Defense, unless the ability is one of the rare ones that ignores it.
        double final = afterResist;
        if (!IgnoresDefense)
        {
            double reduction = target.DamageReduction;
            if (reduction < 0)
            {
                // Negative reduction means a penalty: the target takes extra damage.
                final *= 1.0 + Math.Abs(reduction);
            }
            else
            {
                final *= 1.0 - reduction;
            }
        }

        return new DamageRoll
        {
            Final = Math.Max(1, final),   // a landed hit always does at least 1
            Raw = baseDamage,
            Critical = crit
        };
    }

    /// <summary>Applies a computed damage roll and writes the log line.</summary>
    protected double ApplyDamage(AbilityContext context, Combatant target, DamageRoll roll, string verb)
    {
        if (roll.Dodged)
        {
            context.Write($"{target.Name} dodges {Name}!");
            return 0;
        }

        if (roll.Immune)
        {
            context.Write($"{target.Name} is immune to {DamageType} damage!");
            return 0;
        }

        if (roll.Absorbed)
        {
            double healed = target.ApplyDamage(roll.Final, DamageType);
            context.Write($"{target.Name} absorbs {Math.Abs(roll.Final):0} {DamageType} damage and is healed!");
            context.TotalHealingDone += Math.Abs(healed);
            return 0;
        }

        double applied = target.ApplyDamage(roll.Final, DamageType);
        string critText = roll.Critical ? " CRITICAL HIT!" : "";
        context.Write($"{context.Caster.Name} {verb} {target.Name} for {applied:0} {DamageType} damage.{critText}");
        context.TotalDamageDealt += applied;
        return applied;
    }

    protected AbilityOutcome Finish(AbilityContext context, double damage, bool wasCrit = false) => new()
    {
        Result = AbilityResult.Success,
        Log = context.Log,
        DamageDealt = context.TotalDamageDealt,
        HealingDone = context.TotalHealingDone,
        WasCritical = wasCrit
    };
}

/// <summary>The intermediate result of one damage calculation.</summary>
public sealed class DamageRoll
{
    public double Raw { get; init; }
    public double Final { get; init; }
    public bool Critical { get; init; }
    public bool Dodged { get; init; }
    public bool Immune { get; init; }
    public bool Absorbed { get; init; }
}
