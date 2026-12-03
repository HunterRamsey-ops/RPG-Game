using Atlas.RPG.Abilities;
using Atlas.RPG.Characters;
using Atlas.RPG.Core;

namespace Atlas.RPG.Combat;

/// <summary>
/// The battle engine. Turn-based, initiative-ordered, and fully deterministic
/// given a seed. It knows nothing about the console: everything it produces goes
/// into a <see cref="CombatLog"/>, which is what makes the same engine usable
/// with an AI opponent, a scripted demo, or a real UI.
/// </summary>
public sealed class Battle
{
    private readonly List<Combatant> _party;
    private readonly List<Combatant> _foes;
    private readonly Dice _dice;

    public CombatLog Log { get; } = new();
    public int Round { get; private set; }
    public bool IsOver { get; private set; }
    public BattleOutcome Outcome { get; private set; } = BattleOutcome.Ongoing;

    /// <summary>Total rounds fought. Used for the after-action report.</summary>
    public int RoundsFought => Round;

    /// <summary>Experience and loot produced by this battle.</summary>
    public int ExperienceAwarded { get; private set; }
    public List<Items.ItemBase> Loot { get; } = new();

    public Battle(IEnumerable<Combatant> party, IEnumerable<Combatant> foes, int? seed = null)
    {
        _party = party.ToList();
        _foes = foes.ToList();
        _dice = new Dice(seed);

        Log.System($"Battle begins: {string.Join(", ", _party.Select(p => p.Name))} vs {string.Join(", ", _foes.Select(f => f.Name))}");
        Log.System($"Seed {_dice.Seed}");
    }

    // ---- Turn order -------------------------------------------------------

    /// <summary>
    /// Everyone still alive, ordered by initiative. Haste and slow statuses shift
    /// the order, which is the mechanical point of those statuses.
    /// </summary>
    private List<Combatant> BuildTurnOrder()
    {
        var order = _party.Concat(_foes).Where(c => c.IsAlive).ToList();

        order.Sort((a, b) =>
        {
            double aSpeed = a.Speed + a.StatusBonus(StatusType.Hasted) - a.StatusBonus(StatusType.Slowed) * 2;
            double bSpeed = b.Speed + b.StatusBonus(StatusType.Hasted) - b.StatusBonus(StatusType.Slowed) * 2;
            int compare = bSpeed.CompareTo(aSpeed);
            return compare != 0 ? compare : a.Name.CompareTo(b.Name);   // deterministic tie-break
        });

        return order;
    }

    // ---- Main loop --------------------------------------------------------

    /// <summary>
    /// Runs the whole battle to completion. Returns the outcome.
    /// </summary>
    public BattleOutcome Run()
    {
        while (!IsOver && Round < GameRules.MaxBattleRounds)
        {
            Round++;
            Log.RoundStart(Round, $"--- Round {Round} ---");

            foreach (Combatant actor in BuildTurnOrder())
            {
                if (IsOver) break;
                if (!actor.IsAlive) continue;

                TakeTurn(actor);
                CheckForEnd();
            }
        }

        if (!IsOver)
        {
            Outcome = BattleOutcome.Draw;
            IsOver = true;
            Log.System("The battle grinds to a stalemate after 200 rounds.");
        }

        AwardSpoils();
        return Outcome;
    }

    /// <summary>Runs one turn for one combatant.</summary>
    private void TakeTurn(Combatant actor)
    {
        // Status ticks (damage over time, regeneration, expiry) happen at turn start.
        foreach (string message in actor.TickStatuses(_dice))
        {
            Log.Action(Round, actor.Name, message);
        }

        if (!actor.IsAlive)
        {
            Log.Add(Round, CombatLogEntryKind.Death, actor.Name, $"{actor.Name} succumbs.");
            return;
        }

        // Lockouts.
        if (actor.HasStatus(StatusType.Stunned))
        {
            Log.Action(Round, actor.Name, $"{actor.Name} is stunned and cannot act.");
            return;
        }

        if (actor.HasStatus(StatusType.Asleep))
        {
            Log.Action(Round, actor.Name, $"{actor.Name} is asleep.");
            return;
        }

        // Cooldowns tick down for whoever owns any.
        if (actor is PlayerCharacter player) player.TickCooldowns();
        if (actor is Monster monster) monster.TickCooldowns();

        if (actor is PlayerCharacter hero)
        {
            ActAsPlayer(hero);
        }
        else if (actor is Monster foe)
        {
            ActAsMonster(foe);
        }
    }

    // ---- Player turns -----------------------------------------------------

    /// <summary>
    /// A player turn driven by a supplied policy. The demo passes a scripted
    /// policy; a real game would pass a UI-driven one. Same engine either way.
    /// </summary>
    private void ActAsPlayer(PlayerCharacter hero)
    {
        IReadOnlyList<Combatant> enemies = _foes;
        IReadOnlyList<Combatant> allies = _party;

        Combatant? target = enemies.FirstOrDefault(e => e.IsAlive);
        if (target is null) return;

        Ability? chosen = PlayerPolicy?.Invoke(hero, enemies, allies, _dice, this)
                          ?? hero.UsableAbilities(target).OrderByDescending(a => a.Scaling).FirstOrDefault();

        if (chosen is null)
        {
            Log.Action(Round, hero.Name, $"{hero.Name} has nothing left to do.");
            return;
        }

        // Retarget area and ally spells at something sensible.
        Combatant actualTarget = chosen.TargetType switch
        {
            TargetType.Self => hero,
            TargetType.Ally or TargetType.AllAllies => allies.FirstOrDefault(a => a.IsAlive) ?? hero,
            _ => target
        };

        ExecuteAbility(hero, chosen, actualTarget, enemies, allies);
    }

    /// <summary>
    /// Supplied by the caller to decide what a player character does. Returning
    /// null falls back to "strongest affordable ability".
    /// </summary>
    public Func<PlayerCharacter, IReadOnlyList<Combatant>, IReadOnlyList<Combatant>, Dice, Battle, Ability?>? PlayerPolicy { get; set; }

    // ---- Monster turns ----------------------------------------------------

    private void ActAsMonster(Monster foe)
    {
        IReadOnlyList<Combatant> enemies = _party;
        IReadOnlyList<Combatant> allies = _foes;

        Combatant? target = foe.ChooseTarget(enemies, _dice);
        if (target is null) return;

        Ability? chosen = foe.ChooseAbility(_dice);

        if (chosen is null)
        {
            // Out of everything: a desperate basic attack.
            Log.Action(Round, foe.Name, $"{foe.Name} lashes out in desperation.");
            BasicAttack(foe, target);
            return;
        }

        Combatant actualTarget = chosen.TargetType switch
        {
            TargetType.Self => foe,
            TargetType.Ally or TargetType.AllAllies => allies.FirstOrDefault(a => a.IsAlive) ?? foe,
            TargetType.AllEnemies => target,
            _ => target
        };

        ExecuteAbility(foe, chosen, actualTarget, enemies, allies);
    }

    // ---- Shared execution -------------------------------------------------

    /// <summary>
    /// Runs an ability for any combatant, handles the outcome, applies cooldowns
    /// and writes the log. One pathway, so players and monsters obey identical rules.
    /// </summary>
    private void ExecuteAbility(Combatant actor, Ability ability, Combatant target,
        IReadOnlyList<Combatant> enemies, IReadOnlyList<Combatant> allies)
    {
        var context = new AbilityContext
        {
            Caster = actor,
            Target = target,
            Dice = _dice,
            Enemies = enemies.Where(e => e.IsAlive).ToList(),
            Allies = allies.Where(a => a.IsAlive).ToList()
        };

        AbilityOutcome outcome = ability.Execute(context);

        if (outcome.Result != AbilityResult.Success)
        {
            string reason = outcome.Result switch
            {
                AbilityResult.NotEnoughResource => "lacks the resources for",
                AbilityResult.Silenced => "is silenced and cannot cast",
                AbilityResult.InvalidTarget => "has no valid target for",
                _ => "cannot use"
            };
            Log.Action(Round, actor.Name, $"{actor.Name} {reason} {ability.Name}.");
            return;
        }

        foreach (string line in outcome.Log)
        {
            CombatLogEntryKind kind = line.Contains("damage", StringComparison.OrdinalIgnoreCase)
                ? CombatLogEntryKind.Damage
                : line.Contains("heal", StringComparison.OrdinalIgnoreCase)
                    ? CombatLogEntryKind.Healing
                    : CombatLogEntryKind.Action;
            Log.Add(Round, kind, actor.Name, line);
        }

        // Cooldown bookkeeping lives on the actor, since abilities are stateless singletons.
        if (ability.Cooldown > 0)
        {
            if (actor is PlayerCharacter p) p.StartCooldown(ability);
            else if (actor is Monster m) m.StartCooldown(ability, ability.Cooldown);
        }

        // Report any deaths caused.
        foreach (Combatant c in _party.Concat(_foes))
        {
            if (!c.IsAlive && !_reportedDeaths.Contains(c))
            {
                _reportedDeaths.Add(c);
                Log.Add(Round, CombatLogEntryKind.Death, c.Name, $"{c.Name} falls!");
            }
        }
    }

    private readonly HashSet<Combatant> _reportedDeaths = new();

    /// <summary>
    /// A plain weapon attack, available to everyone and costing nothing. This is
    /// the fallback that keeps a battle moving when resources run dry.
    /// </summary>
    public void BasicAttack(Combatant actor, Combatant target)
    {
        double baseDamage = actor.EffectiveAttack * _dice.Vary(1.0, GameRules.DamageVariance);

        if (_dice.Chance(target.DodgeChance))
        {
            Log.Add(Round, CombatLogEntryKind.Action, actor.Name, $"{target.Name} dodges {actor.Name}'s attack.");
            return;
        }

        bool crit = _dice.Chance(actor.CritChance);
        if (crit) baseDamage *= GameRules.CritMultiplier;

        double afterResist = target.Defenses.Apply(DamageType.Physical, baseDamage);
        double final = afterResist <= 0 ? afterResist : afterResist * (1.0 - target.DamageReduction);
        if (afterResist > 0) final = Math.Max(1, final);

        double applied = target.ApplyDamage(final, DamageType.Physical);
        string critText = crit ? " CRITICAL HIT!" : "";
        Log.Add(Round, CombatLogEntryKind.Damage, actor.Name,
            $"{actor.Name} attacks {target.Name} for {applied:0} physical damage.{critText}");

        if (!target.IsAlive && !_reportedDeaths.Contains(target))
        {
            _reportedDeaths.Add(target);
            Log.Add(Round, CombatLogEntryKind.Death, target.Name, $"{target.Name} falls!");
        }
    }

    // ---- Resolution -------------------------------------------------------

    private void CheckForEnd()
    {
        if (_foes.All(f => !f.IsAlive))
        {
            Outcome = BattleOutcome.Victory;
            IsOver = true;
            Log.Add(Round, CombatLogEntryKind.Victory, "System", "Victory!");
        }
        else if (_party.All(p => !p.IsAlive))
        {
            Outcome = BattleOutcome.Defeat;
            IsOver = true;
            Log.Add(Round, CombatLogEntryKind.Defeat, "System", "Defeat.");
        }
    }

    /// <summary>
    /// Hands out experience from defeated monsters, rolls loot, and levels up any
    /// player character that crosses a threshold.
    /// </summary>
    private void AwardSpoils()
    {
        if (Outcome != BattleOutcome.Victory) return;

        int totalXp = _foes.OfType<Monster>().Sum(m => m.ExperienceReward);
        ExperienceAwarded = totalXp;

        var heroes = _party.OfType<PlayerCharacter>().Where(p => p.IsAlive).ToList();
        if (heroes.Count == 0) return;

        int share = totalXp / heroes.Count;
        Log.System($"Experience: {totalXp} XP split {heroes.Count} ways ({share} each).");

        foreach (PlayerCharacter hero in heroes)
        {
            int levels = hero.GainExperience(share);
            if (levels > 0)
            {
                Log.Add(Round, CombatLogEntryKind.LevelUp, hero.Name,
                    $"{hero.Name} reaches level {hero.Level}!");
            }
        }

        foreach (Monster foe in _foes.OfType<Monster>())
        {
            foreach (Items.ItemBase item in foe.RollLoot(_dice))
            {
                Loot.Add(item);
                Log.Add(Round, CombatLogEntryKind.Loot, foe.Name, $"{foe.Name} drops {item.Name}.");
            }
        }
    }

    /// <summary>A compact after-action report.</summary>
    public string Report()
    {
        var lines = new List<string>
        {
            $"Outcome: {Outcome}",
            $"Rounds: {RoundsFought}",
            $"Experience awarded: {ExperienceAwarded}",
            $"Loot: {(Loot.Count == 0 ? "(nothing)" : string.Join(", ", Loot.Select(l => l.Name)))}",
            "Survivors:"
        };

        foreach (Combatant c in _party)
        {
            lines.Add($"  {c.Name}: {(c.IsAlive ? $"{c.Health:0}/{c.MaxHealth:0} HP" : "defeated")}");
        }

        return string.Join(Environment.NewLine, lines);
    }
}

/// <summary>How a battle ended.</summary>
public enum BattleOutcome
{
    Ongoing,
    Victory,
    Defeat,
    Draw
}
