using Atlas.RPG.Core;

namespace Atlas.RPG.Abilities.Powers;

/// <summary>
/// Superpowers. These cost Focus, ignore most defenses, and scale off a blend of
/// Charisma and Wisdom — the "force of will" stat. They are the payoff for a
/// high-level or high-Charisma build, and they are meant to feel unfair.
/// </summary>
public abstract class PowerBase : Ability
{
    public override AbilityCategory Category => AbilityCategory.Power;

    /// <summary>Superpowers shrug off ordinary defense.</summary>
    protected PowerBase()
    {
        IgnoresDefense = true;
    }
}

/// <summary>A warrior's ultimate: smash the ground and stagger everything.</summary>
public sealed class TitanSlam : PowerBase
{
    public TitanSlam()
    {
        Id = "power.titan_slam";
        Name = "Titan Slam";
        Description = "Drive your weapon into the earth. Devastating damage to all enemies, and a stun.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Focus;
        Cost = 30;
        Cooldown = 8;
        RequiredLevel = 8;
        DamageType = DamageType.Physical;
        Scaling = 3.0;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Write($"{context.Caster.Name} raises a fist like a falling mountain.");
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            ApplyDamage(context, enemy, roll, "shatters");

            enemy.ApplyStatus(new StatusEffect
            {
                Type = StatusType.Stunned,
                Name = "Staggered",
                Duration = 1,
                Magnitude = 1
            }, context.Dice);
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>A warrior's ultimate: become briefly unkillable.</summary>
public sealed class Unbreakable : PowerBase
{
    public Unbreakable()
    {
        Id = "power.unbreakable";
        Name = "Unbreakable";
        Description = "Refuse to fall. Massive defense, regeneration and immunity to harm for 3 turns.";
        TargetType = TargetType.Self;
        CostType = CostType.Focus;
        Cost = 45;
        Cooldown = 12;
        RequiredLevel = 18;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Ascended,
            Name = "Unbreakable",
            Duration = 3,
            Magnitude = 1
        }, context.Dice);
        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Regenerating,
            Name = "Unbreakable",
            Duration = 3,
            Magnitude = context.Caster.MaxHealth * 0.10
        }, context.Dice);

        context.Write($"{context.Caster.Name} becomes unbreakable.");
        return Finish(context, 0);
    }
}

/// <summary>A rogue's ultimate: end a weakened target outright.</summary>
public sealed class Assassinate : PowerBase
{
    public Assassinate()
    {
        Id = "power.assassinate";
        Name = "Assassinate";
        Description = "Execution at its purest. Enormous damage that grows as the target weakens.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Focus;
        Cost = 35;
        Cooldown = 7;
        RequiredLevel = 8;
        DamageType = DamageType.True;
        Scaling = 3.5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        double missing = 1.0 - context.Target.HealthPercent;
        double power = BaseDamage(context.Caster) * (1.0 + missing * 2.0);

        DamageRoll roll = ComputeDamage(context, context.Target, power);
        ApplyDamage(context, context.Target, roll, "assassinates");

        // True damage means the only thing that can survive this is having enough health.
        return Finish(context, context.TotalDamageDealt, true);
    }
}

/// <summary>A rogue's ultimate: a crowd of illusions that attacks alongside you.</summary>
public sealed class PhantomArmy : PowerBase
{
    public PhantomArmy()
    {
        Id = "power.phantom_army";
        Name = "Phantom Army";
        Description = "Summon four shadows of yourself. Each strikes an enemy for heavy true damage.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Focus;
        Cost = 55;
        Cooldown = 14;
        RequiredLevel = 18;
        DamageType = DamageType.True;
        Scaling = 1.6;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Write("Four figures step out of your shadow.");
        for (int i = 0; i < 4; i++)
        {
            Combatant? target = context.Enemies.FirstOrDefault(e => e.IsAlive);
            if (target is null) break;

            DamageRoll roll = ComputeDamage(context, target);
            ApplyDamage(context, target, roll, "is surrounded and cut by");
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>A mage's ultimate: collapse space into a point.</summary>
public sealed class ArcaneSingularity : PowerBase
{
    public ArcaneSingularity()
    {
        Id = "power.arcane_singularity";
        Name = "Arcane Singularity";
        Description = "Fold the battlefield into a point of nothing. Catastrophic arcane damage to all enemies.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Focus;
        Cost = 60;
        Cooldown = 15;
        RequiredLevel = 18;
        DamageType = DamageType.Arcane;
        Scaling = 4.5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Write("Space folds inward.");
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            ApplyDamage(context, enemy, roll, "is unmade by");
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>A cleric's ultimate: heal everything, harm everything else.</summary>
public sealed class Miracle : PowerBase
{
    public Miracle()
    {
        Id = "power.miracle";
        Name = "Miracle";
        Description = "Full heal for the party and holy fire for the enemy, at once.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Focus;
        Cost = 50;
        Cooldown = 14;
        RequiredLevel = 18;
        DamageType = DamageType.Holy;
        Scaling = 2.5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        foreach (Combatant ally in context.Allies.Where(a => a.IsAlive))
        {
            ally.FullRestore();
        }
        context.Write("A light washes over the party. Wounds close.");

        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            ApplyDamage(context, enemy, roll, "is seared by");
        }

        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>A ranger's ultimate: bond with a beast that fights beside you.</summary>
public sealed class BeastBond : PowerBase
{
    public BeastBond()
    {
        Id = "power.beast_bond";
        Name = "Beast Bond";
        Description = "Call your companion to fight alongside you. Grants attack and speed for 6 turns.";
        TargetType = TargetType.Self;
        CostType = CostType.Focus;
        Cost = 30;
        Cooldown = 10;
        RequiredLevel = 8;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Strengthened,
            Name = "Beast Bond",
            Duration = 6,
            Magnitude = 4
        }, context.Dice);
        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Hasted,
            Name = "Beast Bond",
            Duration = 6,
            Magnitude = 6
        }, context.Dice);

        context.Write("A great cat pads out of the treeline to fight beside you.");
        return Finish(context, 0);
    }
}

/// <summary>A ranger's ultimate: the wild hunt arrives.</summary>
public sealed class WildHunt : PowerBase
{
    public WildHunt()
    {
        Id = "power.wild_hunt";
        Name = "The Wild Hunt";
        Description = "Every hunter of the forest answers. Repeated true damage to all enemies.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Focus;
        Cost = 55;
        Cooldown = 14;
        RequiredLevel = 18;
        DamageType = DamageType.True;
        Scaling = 2.0;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Write("Horns sound in the deep wood.");
        for (int wave = 0; wave < 3; wave++)
        {
            foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
            {
                DamageRoll roll = ComputeDamage(context, enemy, BaseDamage(context.Caster) * 0.5);
                ApplyDamage(context, enemy, roll, "is ridden down by");
            }
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>A warlock's ultimate: harvest every soul on the field.</summary>
public sealed class SoulHarvest : PowerBase
{
    public SoulHarvest()
    {
        Id = "power.soul_harvest";
        Name = "Soul Harvest";
        Description = "Rip vitality from all enemies and take it for yourself.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Focus;
        Cost = 35;
        Cooldown = 8;
        RequiredLevel = 8;
        DamageType = DamageType.Shadow;
        Scaling = 2.2;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        double total = 0;
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            total += ApplyDamage(context, enemy, roll, "has their soul torn by");
        }

        if (total > 0)
        {
            double healed = total * 0.5;
            context.Caster.Restore(ResourceType.Health, healed);
            context.TotalHealingDone += healed;
            context.Write($"{context.Caster.Name} harvests {healed:0} health from the fallen.");
        }

        return Finish(context, total);
    }
}

/// <summary>A warlock's ultimate: pay everything for one ruinous spell.</summary>
public sealed class DarkPact : PowerBase
{
    public DarkPact()
    {
        Id = "power.dark_pact";
        Name = "Dark Pact";
        Description = "Trade half your remaining health for unlimited power: Ascension for 4 turns.";
        TargetType = TargetType.Self;
        CostType = CostType.Health;
        Cost = 1;   // the real price is charged in Resolve, as a fraction
        Cooldown = 12;
        RequiredLevel = 18;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        double price = context.Caster.Health * 0.5;
        context.Caster.Drain(ResourceType.Health, price);
        context.Write($"{context.Caster.Name} pays {price:0} health for a dark pact.");

        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Ascended,
            Name = "Dark Pact",
            Duration = 4,
            Magnitude = 1
        }, context.Dice);

        return Finish(context, 0);
    }
}
