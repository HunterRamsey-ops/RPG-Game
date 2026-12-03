using Atlas.RPG.Core;

namespace Atlas.RPG.Abilities.Spells;

/// <summary>
/// Arcane, divine and profane magic. Spells cost Mana, are shut down by Silence,
/// and scale off Spell power.
/// </summary>
public abstract class SpellBase : Ability
{
    public override AbilityCategory Category => AbilityCategory.Spell;

    /// <summary>Every spell has a school, which drives flavour and monster resistances.</summary>
    public abstract SpellSchool School { get; }
}

/// <summary>The traditions of magic.</summary>
public enum SpellSchool
{
    Arcane,
    Fire,
    Frost,
    Lightning,
    Nature,
    Divine,
    Shadow
}

/// <summary>A direct blast of fire.</summary>
public sealed class Fireball : SpellBase
{
    public override SpellSchool School => SpellSchool.Fire;

    public Fireball()
    {
        Id = "spell.fireball";
        Name = "Fireball";
        Description = "Hurl a ball of flame that leaves the target burning.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 20;
        Cooldown = 0;
        DamageType = DamageType.Fire;
        Scaling = 1.9;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "scorches");

        context.Target.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Burning,
            Name = "Burning",
            Duration = 3,
            Magnitude = context.Caster.EffectiveSpellPower * 0.3,
            TickDamageType = DamageType.Fire,
            SourceName = context.Caster.Name
        }, context.Dice);

        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>Cheap, reliable frost damage that slows.</summary>
public sealed class FrostBolt : SpellBase
{
    public override SpellSchool School => SpellSchool.Frost;

    public FrostBolt()
    {
        Id = "spell.frost_bolt";
        Name = "Frost Bolt";
        Description = "A shard of ice that chills and slows the target.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 12;
        Cooldown = 0;
        DamageType = DamageType.Frost;
        Scaling = 1.4;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "chills");

        context.Target.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Slowed,
            Name = "Chilled",
            Duration = 2,
            Magnitude = 1
        }, context.Dice);

        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>A shield of force that absorbs incoming punishment.</summary>
public sealed class ArcaneShield : SpellBase
{
    public override SpellSchool School => SpellSchool.Arcane;

    public ArcaneShield()
    {
        Id = "spell.arcane_shield";
        Name = "Arcane Shield";
        Description = "A lattice of force: +defense and damage resistance for 4 turns.";
        TargetType = TargetType.Self;
        CostType = CostType.Mana;
        Cost = 18;
        Cooldown = 5;
        RequiredLevel = 3;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Caster.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Fortified,
            Name = "Arcane Shield",
            Duration = 4,
            Magnitude = 6
        }, context.Dice);
        context.Write($"A lattice of force settles around {context.Caster.Name}.");
        return Finish(context, 0);
    }
}

/// <summary>Lightning that leaps between enemies.</summary>
public sealed class ChainLightning : SpellBase
{
    public override SpellSchool School => SpellSchool.Lightning;

    public ChainLightning()
    {
        Id = "spell.chain_lightning";
        Name = "Chain Lightning";
        Description = "Lightning that arcs to every enemy, losing power with each jump.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Mana;
        Cost = 30;
        Cooldown = 2;
        RequiredLevel = 5;
        DamageType = DamageType.Lightning;
        Scaling = 1.7;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        double falloff = 1.0;
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy, BaseDamage(context.Caster) * falloff);
            ApplyDamage(context, enemy, roll, "electrocutes");
            falloff *= 0.75;
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>The signature spell: enormous damage to everything, on a long cooldown.</summary>
public sealed class Meteor : SpellBase
{
    public override SpellSchool School => SpellSchool.Fire;

    public Meteor()
    {
        Id = "spell.meteor";
        Name = "Meteor";
        Description = "Call a burning rock down on the battlefield. Massive damage to all enemies.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Mana;
        Cost = 55;
        Cooldown = 6;
        RequiredLevel = 8;
        DamageType = DamageType.Fire;
        Scaling = 3.2;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        context.Write("The sky darkens.");
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            ApplyDamage(context, enemy, roll, "is crushed by the meteor");

            context.Target.ApplyStatus(new StatusEffect
            {
                Type = StatusType.Burning,
                Name = "Meteor Fire",
                Duration = 3,
                Magnitude = context.Caster.EffectiveSpellPower * 0.4,
                TickDamageType = DamageType.Fire
            }, context.Dice);
        }
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>Stop time. Every enemy loses their next turns.</summary>
public sealed class TimeStop : SpellBase
{
    public override SpellSchool School => SpellSchool.Arcane;

    public TimeStop()
    {
        Id = "spell.time_stop";
        Name = "Time Stop";
        Description = "Freeze the battlefield: all enemies are stunned for 2 turns.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Mana;
        Cost = 70;
        Cooldown = 10;
        RequiredLevel = 12;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            // Time Stop is a lockout, not a debuff: resistance is deliberately easy to beat.
            enemy.ApplyStatus(new StatusEffect
            {
                Type = StatusType.Stunned,
                Name = "Time Stopped",
                Duration = 2,
                Magnitude = 1
            }, new Dice(context.Dice.Seed + 7919));
        }
        context.Write("Time grinds to a halt.");
        return Finish(context, 0);
    }
}

/// <summary>Healing.</summary>
public sealed class Heal : SpellBase
{
    public override SpellSchool School => SpellSchool.Divine;

    public Heal()
    {
        Id = "spell.heal";
        Name = "Heal";
        Description = "Mend an ally's wounds.";
        TargetType = TargetType.Ally;
        CostType = CostType.Mana;
        Cost = 18;
        Cooldown = 0;
        Scaling = 1.8;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        double amount = context.Caster.EffectiveSpellPower * Scaling + FlatPower;
        amount = context.Dice.Vary(amount, GameRules.DamageVariance);
        context.Target.Restore(ResourceType.Health, amount);
        context.TotalHealingDone += amount;
        context.Write($"{context.Caster.Name} heals {context.Target.Name} for {amount:0} health.");
        return Finish(context, 0);
    }
}

/// <summary>Holy damage.</summary>
public sealed class Smite : SpellBase
{
    public override SpellSchool School => SpellSchool.Divine;

    public Smite()
    {
        Id = "spell.smite";
        Name = "Smite";
        Description = "Call down radiant judgment on a single enemy.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 14;
        Cooldown = 0;
        DamageType = DamageType.Holy;
        Scaling = 1.6;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "smites");
        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>A party-wide blessing.</summary>
public sealed class Blessing : SpellBase
{
    public override SpellSchool School => SpellSchool.Divine;

    public Blessing()
    {
        Id = "spell.blessing";
        Name = "Blessing";
        Description = "Bless every ally: +attack and +defense for 4 turns.";
        TargetType = TargetType.AllAllies;
        CostType = CostType.Mana;
        Cost = 25;
        Cooldown = 5;
        RequiredLevel = 3;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        foreach (Combatant ally in context.Allies.Where(a => a.IsAlive))
        {
            ally.ApplyStatus(new StatusEffect
            {
                Type = StatusType.Strengthened,
                Name = "Blessing",
                Duration = 4,
                Magnitude = 2
            }, context.Dice);
            ally.ApplyStatus(new StatusEffect
            {
                Type = StatusType.Fortified,
                Name = "Blessing",
                Duration = 4,
                Magnitude = 3
            }, context.Dice);
        }
        context.Write($"{context.Caster.Name} blesses the party.");
        return Finish(context, 0);
    }
}

/// <summary>Bring a fallen ally back.</summary>
public sealed class Resurrection : SpellBase
{
    public override SpellSchool School => SpellSchool.Divine;

    public Resurrection()
    {
        Id = "spell.resurrection";
        Name = "Resurrection";
        Description = "Return a fallen ally to life at half health.";
        TargetType = TargetType.Ally;
        CostType = CostType.Mana;
        Cost = 60;
        Cooldown = 12;
        RequiredLevel = 5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        if (context.Target.IsAlive)
        {
            context.Write($"{context.Target.Name} is still standing.");
            return Finish(context, 0);
        }

        context.Target.Revive(0.5);
        context.Write($"{context.Target.Name} draws breath again!");
        return Finish(context, 0);
    }
}

/// <summary>Heavy holy damage that ignores shadow defenses but costs a lot.</summary>
public sealed class DivineJudgment : SpellBase
{
    public override SpellSchool School => SpellSchool.Divine;

    public DivineJudgment()
    {
        Id = "spell.divine_judgment";
        Name = "Divine Judgment";
        Description = "A pillar of light. Enormous holy damage that ignores defense.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 50;
        Cooldown = 6;
        RequiredLevel = 8;
        DamageType = DamageType.Holy;
        Scaling = 3.4;
        IgnoresDefense = true;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "is judged by");
        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>A sanctuary that heals the party over time.</summary>
public sealed class Sanctuary : SpellBase
{
    public override SpellSchool School => SpellSchool.Divine;

    public Sanctuary()
    {
        Id = "spell.sanctuary";
        Name = "Sanctuary";
        Description = "Consecrate the ground: the whole party regenerates for 5 turns.";
        TargetType = TargetType.AllAllies;
        CostType = CostType.Mana;
        Cost = 45;
        Cooldown = 8;
        RequiredLevel = 12;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        foreach (Combatant ally in context.Allies.Where(a => a.IsAlive))
        {
            ally.ApplyStatus(new StatusEffect
            {
                Type = StatusType.Regenerating,
                Name = "Sanctuary",
                Duration = 5,
                Magnitude = context.Caster.EffectiveSpellPower * 0.6
            }, context.Dice);
        }
        context.Write("Consecrated ground glows beneath the party.");
        return Finish(context, 0);
    }
}

/// <summary>Nature magic that roots an enemy in place.</summary>
public sealed class NaturesGrasp : SpellBase
{
    public override SpellSchool School => SpellSchool.Nature;

    public NaturesGrasp()
    {
        Id = "spell.natures_grasp";
        Name = "Nature's Grasp";
        Description = "Roots and thorns: damage plus a heavy slow.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 16;
        Cooldown = 3;
        RequiredLevel = 3;
        DamageType = DamageType.Poison;
        Scaling = 1.5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "entangles");

        context.Target.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Slowed,
            Name = "Rooted",
            Duration = 3,
            Magnitude = 2
        }, context.Dice);

        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>Cheap shadow damage.</summary>
public sealed class ShadowBolt : SpellBase
{
    public override SpellSchool School => SpellSchool.Shadow;

    public ShadowBolt()
    {
        Id = "spell.shadow_bolt";
        Name = "Shadow Bolt";
        Description = "A dart of pure darkness.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 11;
        Cooldown = 0;
        DamageType = DamageType.Shadow;
        Scaling = 1.5;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "blights");
        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}

/// <summary>Damage the enemy and heal yourself by the same amount.</summary>
public sealed class DrainLife : SpellBase
{
    public override SpellSchool School => SpellSchool.Shadow;

    public DrainLife()
    {
        Id = "spell.drain_life";
        Name = "Drain Life";
        Description = "Steal health from the target and take it for your own.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 20;
        Cooldown = 2;
        DamageType = DamageType.Shadow;
        Scaling = 1.7;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        double dealt = ApplyDamage(context, context.Target, roll, "drains");

        if (dealt > 0)
        {
            context.Caster.Restore(ResourceType.Health, dealt);
            context.TotalHealingDone += dealt;
            context.Write($"{context.Caster.Name} siphons {dealt:0} health.");
        }

        return Finish(context, dealt, roll.Critical);
    }
}

/// <summary>Weaken an enemy's offense.</summary>
public sealed class CurseOfWeakness : SpellBase
{
    public override SpellSchool School => SpellSchool.Shadow;

    public CurseOfWeakness()
    {
        Id = "spell.curse_of_weakness";
        Name = "Curse of Weakness";
        Description = "Reduce the target's damage output for 5 turns.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 15;
        Cooldown = 4;
        RequiredLevel = 3;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        bool landed = context.Target.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Weakened,
            Name = "Curse of Weakness",
            Duration = 5,
            Magnitude = 2
        }, context.Dice);

        context.Write(landed
            ? $"{context.Target.Name} is cursed."
            : $"{context.Target.Name} resists the curse.");
        return Finish(context, 0);
    }
}

/// <summary>A big, expensive fire spell that pays for itself in health.</summary>
public sealed class Hellfire : SpellBase
{
    public override SpellSchool School => SpellSchool.Fire;

    public Hellfire()
    {
        Id = "spell.hellfire";
        Name = "Hellfire";
        Description = "Burning blood magic. Heavy damage to all enemies — and to you.";
        TargetType = TargetType.AllEnemies;
        CostType = CostType.Health;
        Cost = 20;
        Cooldown = 4;
        RequiredLevel = 5;
        DamageType = DamageType.Fire;
        Scaling = 2.4;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        foreach (Combatant enemy in context.Enemies.Where(e => e.IsAlive).ToList())
        {
            DamageRoll roll = ComputeDamage(context, enemy);
            ApplyDamage(context, enemy, roll, "immolates");
        }
        context.Write($"{context.Caster.Name} pays in blood.");
        return Finish(context, context.TotalDamageDealt);
    }
}

/// <summary>A delayed death sentence.</summary>
public sealed class Doom : SpellBase
{
    public override SpellSchool School => SpellSchool.Shadow;

    public Doom()
    {
        Id = "spell.doom";
        Name = "Doom";
        Description = "Mark the target for death. Heavy shadow damage every turn for 5 turns.";
        TargetType = TargetType.Enemy;
        CostType = CostType.Mana;
        Cost = 40;
        Cooldown = 7;
        RequiredLevel = 12;
        DamageType = DamageType.Shadow;
        Scaling = 0.8;
    }

    protected override AbilityOutcome Resolve(AbilityContext context)
    {
        DamageRoll roll = ComputeDamage(context, context.Target);
        ApplyDamage(context, context.Target, roll, "dooms");

        context.Target.ApplyStatus(new StatusEffect
        {
            Type = StatusType.Burning,      // reused as a generic damage-over-time
            Name = "Doom",
            Duration = 5,
            Magnitude = context.Caster.EffectiveSpellPower * 0.8,
            TickDamageType = DamageType.Shadow
        }, context.Dice);

        return Finish(context, context.TotalDamageDealt, roll.Critical);
    }
}
