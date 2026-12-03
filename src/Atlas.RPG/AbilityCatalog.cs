using Atlas.RPG.Abilities.Powers;
using Atlas.RPG.Abilities.Skills;
using Atlas.RPG.Abilities.Spells;
using Atlas.RPG.Core;
using Atlas.RPG.Characters;

namespace Atlas.RPG.Abilities;

/// <summary>
/// The single source of truth for every ability in the game. Classes, monsters and
/// level-unlock tables all refer to abilities by id, so a new ability becomes
/// available everywhere the moment it is registered here.
/// </summary>
public static class AbilityCatalog
{
    private static readonly Dictionary<string, Ability> _abilities = new(StringComparer.OrdinalIgnoreCase);

    static AbilityCatalog()
    {
        Register(
            // ---- Skills -------------------------------------------------
            new Cleave(),
            new ShieldWall(),
            new Execute(),
            new Berserk(),
            new Whirlwind(),
            new Backstab(),
            new Evade(),
            new PoisonBlade(),
            new Shadowstep(),
            new ThousandCuts(),
            new AimedShot(),
            new HuntersMark(),
            new Volley(),
            new RainOfArrows(),

            // ---- Spells -------------------------------------------------
            new Fireball(),
            new FrostBolt(),
            new ArcaneShield(),
            new ChainLightning(),
            new Meteor(),
            new TimeStop(),
            new Heal(),
            new Smite(),
            new Blessing(),
            new Resurrection(),
            new DivineJudgment(),
            new Sanctuary(),
            new NaturesGrasp(),
            new ShadowBolt(),
            new DrainLife(),
            new CurseOfWeakness(),
            new Hellfire(),
            new Doom(),

            // ---- Superpowers ---------------------------------------------
            new TitanSlam(),
            new Unbreakable(),
            new Assassinate(),
            new PhantomArmy(),
            new ArcaneSingularity(),
            new Miracle(),
            new BeastBond(),
            new WildHunt(),
            new SoulHarvest(),
            new DarkPact()
        );
    }

    private static void Register(params Ability[] abilities)
    {
        foreach (Ability ability in abilities)
        {
            _abilities[ability.Id] = ability;
        }
    }

    /// <summary>Every registered ability.</summary>
    public static IReadOnlyCollection<Ability> All => _abilities.Values;

    public static Ability? Find(string id) =>
        _abilities.TryGetValue(id, out Ability? ability) ? ability : null;

    public static IEnumerable<Ability> ByCategory(AbilityCategory category) =>
        _abilities.Values.Where(a => a.Category == category).OrderBy(a => a.RequiredLevel);

    public static IEnumerable<Ability> ForLevel(int level) =>
        _abilities.Values.Where(a => a.RequiredLevel <= level).OrderBy(a => a.RequiredLevel);

    public static int Count => _abilities.Count;

    /// <summary>Counts per category, used by the demo's summary output.</summary>
    public static (int Skills, int Spells, int Powers) Breakdown()
    {
        int skills = _abilities.Values.Count(a => a.Category == AbilityCategory.Skill);
        int spells = _abilities.Values.Count(a => a.Category == AbilityCategory.Spell);
        int powers = _abilities.Values.Count(a => a.Category == AbilityCategory.Power);
        return (skills, spells, powers);
    }

    /// <summary>Validates that every id referenced by a class actually exists.</summary>
    public static List<string> Validate()
    {
        var problems = new List<string>();

        foreach (CharacterClass characterClass in CharacterClasses.All)
        {
            foreach (string id in characterClass.StartingAbilities)
            {
                if (Find(id) is null) problems.Add($"{characterClass.Name} starts with unknown ability '{id}'");
            }

            foreach (var (level, ids) in characterClass.LevelUnlocks)
            {
                foreach (string id in ids)
                {
                    Ability? ability = Find(id);
                    if (ability is null) problems.Add($"{characterClass.Name} unlocks unknown ability '{id}' at level {level}");
                    else if (ability.RequiredLevel != level)
                    {
                        problems.Add($"{characterClass.Name} unlocks '{id}' at level {level} but it requires level {ability.RequiredLevel}");
                    }
                }
            }
        }

        return problems;
    }
}
