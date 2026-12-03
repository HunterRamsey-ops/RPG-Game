using Atlas.RPG.Core;

namespace Atlas.RPG.Abilities.Skills;

/// <summary>
/// Martial techniques. Skills cost Stamina, are never blocked by Silence, and
/// scale off Attack power — so they are the Warrior and Rogue bread and butter.
/// </summary>
public abstract class SkillBase : Ability
{
    public override AbilityCategory Category => AbilityCategory.Skill;
}

/// <summary>A wide swing that catches every enemy in front of you.</summary>
public sealed class Cleave : SkillBase
{
    public Cleave()
    {
        Id = "skill.cleave";
        Name = "Cleave";
        Description = "A sweeping strike that hits all enemies.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Stamina;
        Cost = 12;
        Cooldown = 0;
        DamageType = DamageType.Physical;
        Scaling = 1.4;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            ApplyDamage(context, enemy, roll, "cleaves");
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>Raises a shield, trading offense for a burst of defense.</summary>
public sealed class ShieldWall : SkillBase
{
    public ShieldWall()
    {
        Id = "skill.shield_wall";
        Name = "Shield Wall";
        Description = "Brace behind your shield: +40 defense for 3 turns.";
        TargetType = TargetType.Self;
        CostType = CostType.Stamina;
        Cost = 15;
        Cooldown = 4;
        WorksWhileSilencedCheck();
    }

    private void WorksWhileSilencedCheck() { }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Fortified,
            Name = "Shield Wall",
            Duration = 3,
            Magnitude = 4
        }, context.Dice);
        context.Write($"{context.Caster.Name} braces behind a shield wall.");
        return Finish(context, 0);
    }
}

/// <summary>Finishes a wounded enemy outright, with a burst on a healthy one.</summary>
public sealed class Execute : SkillBase
{
    public Execute()
    {
        Id = "skill.execute";
        Name = "Execute";
        Description = "Massive damage. Doubled against enemies below 30% health.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Stamina;
        Cost = 25;
        Cooldown = 3;
        RequiredLevel = 3;
        DamageType = DamageType.Physical;
        Scaling = 2.2;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        Combatant target = context.Target;
        bool wounded = target.HealthPercent <= 0.30;
        double power = BaseDamage(context.Caster) * (wounded ? 2.0 : 1.0);

        DamageRoll roll = ComputeDamage(context, target, power);
        ApplyDamage(context, target, roll, wounded ? "EXECUTES" : "strikes");
        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>Trade defense for attack.</summary>
public sealed class Berserk : SkillBase
{
    public Berserk()
    {
        Id = "skill.berserk";
        Name = "Berserk";
        Description = "Abandon defense: +30% attack for 4 turns.";
        TargetType = TargetType.Self;
        CostType = CostType.Stamina;
        Cost = 20;
        Cooldown = 6;
        RequiredLevel = 5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Strengthened,
            Name = "Berserk",
            Duration = 4,
            Magnitude = 3
        }, context.Dice);
        context.Write($"{context.Caster.Name} roars and gives in to fury.");
        return Finish(context, 0);
    }
}

/// <summary>Hit every enemy, harder than Cleave, with a cooldown.</summary>
public sealed class Whirlwind : SkillBase
{
    public Whirlwind()
    {
        Id = "skill.whirlwind";
        Name = "Whirlwind";
        Description = "Spin with both weapons: heavy damage to all enemies.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Stamina;
        Cost = 30;
        Cooldown = 3;
        RequiredLevel = 12;
        DamageType = DamageType.Physical;
        Scaling = 2.6;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            ApplyDamage(context, enemy, roll, "shreds");
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>A precise strike that always crits from behind.</summary>
public sealed class Backstab : SkillBase
{
    public Backstab()
    {
        Id = "skill.backstab";
        Name = "Backstab";
        Description = "A precise strike with a greatly increased critical chance.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Stamina;
        Cost = 15;
        Cooldown = 2;
        DamageType = DamageType.Physical;
        Scaling = 1.8;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        // Roll twice and take the better: a poor man's advantage mechanic.
        double extraCrit = 0.25;
        bool crit = context.Dice.Chance(context.Caster.CritChance + extraCrit);
        double power = BaseDamage(context.Caster) * (crit ? GameRules.CritMultiplier : 1.0);

        DamageRoll roll = ComputeDamage(context, context.Target, power);
        ApplyDamage(context, context.Target, roll, "backstabs");
        return Finish(context, context.TotalDamageDealt, roll.Critical || crit);
    }
}

/// <summary>Greatly raises dodge for a few turns.</summary>
public sealed class Evade : SkillBase
{
    public Evade()
    {
        Id = "skill.evade";
        Name = "Evade";
        Description = "Read every incoming attack: greatly increased evasion for 3 turns.";
        TargetType = TargetType.Self;
        CostType = CostType.Stamina;
        Cost = 18;
        Cooldown = 5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Hasted,
            Name = "Evade",
            Duration = 3,
            Magnitude = 8
        }, context.Dice);
        context.Write($"{context.Caster.Name} slips into the rhythm of the fight.");
        return Finish(context, 0);
    }
}

/// <summary>Coat your blade in venom. Physical damage plus a poison over time.</summary>
public sealed class PoisonBlade : SkillBase
{
    public PoisonBlade()
    {
        Id = "skill.poison_blade";
        Name = "Poison Blade";
        Description = "Strike and leave a lingering poison.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Stamina;
        Cost = 18;
        Cooldown = 3;
        RequiredLevel = 3;
        DamageType = DamageType.Poison;
        Scaling = 1.5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "poisons");

        bool landed = context.Target.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Poisoned,
            Name = "Venom",
            Duration = 4,
            Magnitude = context.Caster.EffectiveAttack * 0.25,
            TickDamageType = DamageType.Poison,
            SourceName = context.Caster.Name
        }, context.Dice);

        if (landed) context.Write($"{context.Target.Name} is poisoned!");
        else context.Write($"{context.Target.Name} resists the venom.");

        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>Step through shadow to strike before the enemy can react.</summary>
public sealed class Shadowstep : SkillBase
{
    public Shadowstep()
    {
        Id = "skill.shadowstep";
        Name = "Shadowstep";
        Description = "Vanish and reappear behind the target for a guaranteed critical hit.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Stamina;
        Cost = 22;
        Cooldown = 4;
        RequiredLevel = 5;
        DamageType = DamageType.Shadow;
        Scaling = 2.4;
        CanBeDodged = false;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        double power = BaseDamage(context.Caster) * GameRules.CritMultiplier;
        DamageRoll roll = ComputeDamage(context, context.Target, power);
        context.Write($"{context.Caster.Name} steps through shadow.");
        ApplyDamage(context, context.Target, roll, "strikes unseen");
        return Finish(context, context.TotalDamageDealt, true);
    }
}

/// <summary>Many small hits, each able to crit on its own.</summary>
public sealed class ThousandCuts : SkillBase
{
    public ThousandCuts()
    {
        Id = "skill.thousand_cuts";
        Name = "Thousand Cuts";
        Description = "Five rapid strikes, each rolled separately.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Stamina;
        Cost = 35;
        Cooldown = 4;
        RequiredLevel = 12;
        DamageType = DamageType.Physical;
        Scaling = 0.7;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        bool anyCrit = false;
        for (int i = 0; i < 5 && context.Target.IsAlive; i++)
        {
            DamageRoll roll = ComputeDamage(context, context.Target);
            anyCrit |= roll.Critical;
            ApplyDamage(context, context.Target, roll, "slashes");
        }
        return Finish(context, context.TotalDamageDealt, anyCrit);
    }
}

/// <summary>A ranged attack that scales off Dexterity and cannot be blocked by armor.</summary>
public sealed class AimedShot : SkillBase
{
    public AimedShot()
    {
        Id = "skill.aimed_shot";
        Name = "Aimed Shot";
        Description = "A patient shot aimed at a gap in the armor.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Stamina;
        Cost = 14;
        Cooldown = 0;
        DamageType = DamageType.Physical;
        Scaling = 1.6;
        IgnoresDefense = true;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "shoots");
        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>Marks a target so the whole party hits it harder.</summary>
public sealed class HuntersMark : SkillBase
{
    public HuntersMark()
    {
        Id = "skill.hunters_mark";
        Name = "Hunter's Mark";
        Description = "Mark the target: it takes increased damage for 5 turns.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Stamina;
        Cost = 10;
        Cooldown = 3;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        bool landed = context.Target.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Vulnerable,
            Name = "Hunter's Mark",
            Duration = 5,
            Magnitude = 1
        }, context.Dice);

        context.Write(landed
            ? $"{context.Caster.Name} marks {context.Target.Name}."
            : $"{context.Target.Name} shrugs off the mark.");
        return Finish(context, 0);
    }
}

/// <summary>A rain of arrows over all enemies.</summary>
public sealed class Volley : SkillBase
{
    public Volley()
    {
        Id = "skill.volley";
        Name = "Volley";
        Description = "A flight of arrows across the whole enemy line.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Stamina;
        Cost = 22;
        Cooldown = 2;
        RequiredLevel = 5;
        DamageType = DamageType.Physical;
        Scaling = 1.8;
        IgnoresDefense = true;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            ApplyDamage(context, enemy, roll, "pins");
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>An enormous arrow storm reserved for the late game.</summary>
public sealed class RainOfArrows : SkillBase
{
    public RainOfArrows()
    {
        Id = "skill.rain_of_arrows";
        Name = "Rain of Arrows";
        Description = "Three waves of arrows over all enemies.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Stamina;
        Cost = 40;
        Cooldown = 5;
        RequiredLevel = 12;
        DamageType = DamageType.Physical;
        Scaling = 2.2;
        IgnoresDefense = true;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        for (int wave = 0; wave < 3; wave++)
        {
            foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
            {
                DamageRoll roll = ComputeDamage(context, enemy);
                DamageRoll scaled = new()
                {
                    Final = Math.Max(1, roll.Final * 0.5),
                    Raw = roll.Raw,
                    Critical = roll.Critical,
                    Dodged = roll.Dodged,
                    Immune = roll.Immune,
                    Absorbed = roll.Absorbed
                };
                ApplyDamage(context, enemy, scaled, "is struck by arrows");
            }
        }
        return Finish(context, context.TotalDamageDealt);
    }
}
