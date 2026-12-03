using Atlas.RPG.Abilities;
using Atlas.RPG.Characters;
using Atlas.RPG.Combat;
using Atlas.RPG.Core;
using Atlas.RPG.Data;
using Atlas.RPG.Items;
using Atlas.RPG.Items.Armors;
using Atlas.RPG.Items.Potions;
using Atlas.RPG.Items.Weapons;

namespace Atlas.RPG;

/// <summary>
/// The demo entry point. Runs five self-contained demonstrations, then plays a
/// full scripted campaign across the world map.
/// </summary>
public static class Program
{
    public static void Main(string[] args)
    {
        Console.WriteLine("=================================================");
        Console.WriteLine("        ATLAS RPG — FULL SYSTEM DEMO");
        Console.WriteLine("=================================================");
        Console.WriteLine();

        DemoAbilityCatalog();
        DemoProgression();
        DemoCombat();
        DemoMagicAndPowers();
        DemoBattle();
        DemoAbilityValidation();

        Console.WriteLine();
        Console.WriteLine("=================================================");
        Console.WriteLine("        SCRIPTED CAMPAIGN");
        Console.WriteLine("=================================================");
        Console.WriteLine();

        Campaign.Run();
    }

    // ------------------------------------------------------------------
    private static void DemoAbilityCatalog()
    {
        Header("1. ABILITY CATALOG");

        var (skills, spells, powers) = AbilityCatalog.Breakdown();
        Console.WriteLine($"Registered abilities: {AbilityCatalog.Count}");
        Console.WriteLine($"  Skills (Stamina):      {skills}");
        Console.WriteLine($"  Spells (Mana):         {spells}");
        Console.WriteLine($"  Superpowers (Focus):   {powers}");
        Console.WriteLine();

        foreach (AbilityCategory category in Enum.GetValues<AbilityCategory>())
        {
            Console.WriteLine($"--- {category}s ---");
            foreach (Ability ability in AbilityCatalog.ByCategory(category))
            {
                Console.WriteLine("  " + ability.BookEntry);
            }
            Console.WriteLine();
        }
    }

    // ------------------------------------------------------------------
    private static void DemoProgression()
    {
        Header("2. LEVEL PROGRESSION");

        Console.WriteLine("Experience curve (XP needed to reach the next level):");
        foreach (int level in new[] { 1, 2, 5, 10, 20, 50, 99 })
        {
            Console.WriteLine($"  Level {level,2} -> {level + 1}: {GameRules.XpToNextLevel(level)} XP");
        }
        Console.WriteLine();

        PlayerCharacter hero = PlayerCharacter.Create("Bryn", CharacterClasses.Warrior);
        Console.WriteLine($"Created {hero.Name} the {hero.Class.Name} ({hero.Title})");
        Console.WriteLine($"  {hero.Attributes}");
        Console.WriteLine($"  HP {hero.MaxHealth:0}  MP {hero.MaxMana:0}  ST {hero.MaxStamina:0}");
        Console.WriteLine($"  Abilities: {string.Join(", ", hero.KnownAbilities.Select(a => a.Name))}");
        Console.WriteLine();

        Console.WriteLine("Awarding 50,000 XP...");
        int levels = hero.GainExperience(50_000);
        Console.WriteLine($"  Gained {levels} levels -> now level {hero.Level} ({hero.Title})");
        Console.WriteLine($"  {hero.Attributes}");
        Console.WriteLine($"  HP {hero.MaxHealth:0}  MP {hero.MaxMana:0}  ST {hero.MaxStamina:0}");
        Console.WriteLine($"  Unspent attribute points: {hero.UnspentAttributePoints}");

        hero.SpendAllPointsOn(AttributeType.Strength);
        Console.WriteLine($"  After spending all points on Strength: {hero.Attributes}");
        Console.WriteLine($"  Abilities now known: {hero.KnownAbilities.Count()}");
        foreach (Ability ability in hero.KnownAbilities)
        {
            Console.WriteLine($"    [{ability.Category}] {ability.Name} (Lv{ability.RequiredLevel})");
        }
        Console.WriteLine();
    }

    // ------------------------------------------------------------------
    private static void DemoCombat()
    {
        Header("3. COMBAT MATHS");

        var hero = PlayerCharacter.Create("Sable", CharacterClasses.Rogue);
        var target = PlayerCharacter.Create("Dummy", CharacterClasses.Warrior);

        Console.WriteLine($"{hero.Name}: ATK {hero.EffectiveAttack:0}  Crit {hero.CritChance:P0}  Dodge {hero.DodgeChance:P0}");
        Console.WriteLine($"{target.Name}: DEF {target.EffectiveDefense:0}  Reduction {target.DamageReduction:P0}  HP {target.MaxHealth:0}");
        Console.WriteLine();

        // Damage reduction is a soft curve: show what extra defense actually buys.
        Console.WriteLine("Damage reduction curve (defense -> % reduction):");
        foreach (double defense in new double[] { 0, 25, 50, 120, 240, 500 })
        {
            double reduction = defense / (defense + GameRules.DefenseSoftCapK);
            Console.WriteLine($"  {defense,5:0} defense -> {reduction:P1}");
        }
        Console.WriteLine();
        Console.WriteLine($"  At {GameRules.DefenseSoftCapK:0} defense you take exactly half damage, and it never reaches zero.");
        Console.WriteLine();

        // Resistances versus one ability.
        var skeleton = Bestiary.Skeleton(5);
        Console.WriteLine($"{skeleton.Name} resistances:");
        foreach (DamageType type in new[] { DamageType.Physical, DamageType.Fire, DamageType.Frost, DamageType.Poison, DamageType.Holy })
        {
            Console.WriteLine($"  {type,-10} {skeleton.Defenses[type]}");
        }
        Console.WriteLine();
    }

    // ------------------------------------------------------------------
    private static void DemoMagicAndPowers()
    {
        Header("4. MAGIC AND SUPERPOWERS");

        var dice = new Dice(4242);
        var mage = PlayerCharacter.Create("Ivo", CharacterClasses.Mage);
        mage.GainExperience(60_000);
        mage.SpendAllPointsOn(AttributeType.Intellect);

        var dragon = Bestiary.AncientDragon(20);
        dragon.RecalculateResources();

        Console.WriteLine($"Attacker: {mage.Name} Lv{mage.Level} ({mage.Class.Name})  SP {mage.EffectiveSpellPower:0}  Power {mage.EffectivePowerScaling:0}");
        Console.WriteLine($"Target:   {dragon.Name} Lv{dragon.Level} ({dragon.Archetype})  HP {dragon.MaxHealth:0}  DEF {dragon.EffectiveDefense:0}");
        Console.WriteLine();

        // Fire is absorbed, holy is a vulnerability: the same spell prints very differently.
        foreach (string id in new[] { "spell.fireball", "spell.frost_bolt", "spell.divine_judgment" })
        {
            Ability? ability = AbilityCatalog.Find(id);
            if (ability is null) continue;

            double preview = ability.PreviewDamage(mage);
            double afterResist = dragon.Defenses.Apply(ability.DamageType, preview);
            Console.WriteLine($"  {ability.Name,-20} base {preview,6:0} -> after resistance {afterResist,7:0} ({ability.DamageType})");
        }
        Console.WriteLine();

        Console.WriteLine("Executing an ultimate against the dragon:");
        Ability? meteor = AbilityCatalog.Find("power.arcane_singularity");
        if (meteor is not null)
        {
            var context = new AbilityContext
            {
                Caster = mage,
                Target = dragon,
                Dice = dice,
                Enemies = new[] { (Combatant)dragon },
                Allies = new[] { (Combatant)mage }
            };
            AbilityOutcome outcome = meteor.Execute(context);
            foreach (string line in context.Log) Console.WriteLine($"    {line}");
            Console.WriteLine($"  -> {outcome.Result}, {outcome.DamageDealt:0} damage dealt");
            Console.WriteLine($"  Dragon health: {dragon.Health:0}/{dragon.MaxHealth:0}");
        }
        Console.WriteLine();
    }

    // ------------------------------------------------------------------
    private static void DemoBattle()
    {
        Header("5. A FULL BATTLE");

        var party = new List<Combatant>
        {
            PlayerCharacter.Create("Bryn", CharacterClasses.Warrior),
            PlayerCharacter.Create("Ivo", CharacterClasses.Mage)
        };

        foreach (Combatant c in party) c.RecalculateResources();

        var foes = new List<Combatant>
        {
            Bestiary.Skeleton(5),
            Bestiary.Skeleton(5),
            Bestiary.Necromancer(7)
        };

        var battle = new Battle(party, foes, seed: 99);
        battle.Log.EchoToConsole = true;

        BattleOutcome outcome = battle.Run();

        Console.WriteLine();
        Console.WriteLine(battle.Report());
        Console.WriteLine();
    }

    // ------------------------------------------------------------------
    private static void DemoAbilityValidation()
    {
        Header("6. DATA INTEGRITY CHECK");

        List<string> problems = AbilityCatalog.Validate();

        if (problems.Count == 0)
        {
            Console.WriteLine("Every ability referenced by every class resolves, and every");
            Console.WriteLine("level-unlock table agrees with the ability's own level requirement.");
        }
        else
        {
            foreach (string problem in problems) Console.WriteLine("  PROBLEM: " + problem);
        }

        Console.WriteLine();
        Console.WriteLine("Class roster:");
        foreach (CharacterClass c in CharacterClasses.All)
        {
            Console.WriteLine($"  {c.Name,-9} {c.Description}");
            Console.WriteLine($"            Start: {string.Join(", ", c.StartingAbilities.Select(a => AbilityCatalog.Find(a)?.Name ?? a))}");
        }
        Console.WriteLine();
    }

    private static void Header(string title)
    {
        Console.WriteLine("-------------------------------------------------");
        Console.WriteLine(title);
        Console.WriteLine("-------------------------------------------------");
    }
}
