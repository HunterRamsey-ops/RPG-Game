using Atlas.RPG.Abilities;
using Atlas.RPG.Core;
using Atlas.RPG.Items;
using Atlas.RPG.Items.Containers;

namespace Atlas.RPG.Characters;

/// <summary>
/// A player-controlled hero: a class, a level, experience, an ability book,
/// a set of equipment slots, and an inventory.
/// </summary>
public class PlayerCharacter : Combatant
{
    private readonly Dictionary<string, Ability> _spellbook = new();
    private readonly Dictionary<EquipmentSlot, ItemBase?> _equipment = new();
    private readonly Dictionary<ResourceType, Dictionary<string, double>> _cooldowns = new();

    public required CharacterClass Class { get; init; }

    public int Experience { get; private set; }
    public int UnspentAttributePoints { get; private set; }

    // ---- Progression events ----------------------------------------------
    public event Action<PlayerCharacter, int>? LeveledUp;
    public event Action<PlayerCharacter, Ability>? AbilityLearned;

    public IReadOnlyDictionary<string, Ability> Spellbook => _spellbook;
    public IReadOnlyDictionary<EquipmentSlot, ItemBase?> Equipment => _equipment;

    public InventoryBase Inventory { get; init; } = new Chest(20);

    /// <summary>Experience needed to reach the next level.</summary>
    public int ExperienceToNextLevel => GameRules.XpToNextLevel(Level);

    /// <summary>Progress toward the next level, 0..1.</summary>
    public double LevelProgress =>
        Level >= GameRules.MaxLevel ? 1.0 : Math.Clamp((double)Experience / ExperienceToNextLevel, 0, 1);

    /// <summary>Titles earned by level, purely for flavour.</summary>
    public string Title => Level switch
    {
        >= 80 => "the Ascended",
        >= 60 => "Mythic",
        >= 40 => "Legend",
        >= 25 => "Champion",
        >= 15 => "Veteran",
        >= 8 => "Adventurer",
        >= 4 => "Sellsword",
        _ => "Novice"
    };

    public PlayerCharacter()
    {
        foreach (EquipmentSlot slot in Enum.GetValues<EquipmentSlot>())
        {
            _equipment[slot] = null;
        }
        foreach (ResourceType type in Enum.GetValues<ResourceType>())
        {
            _cooldowns[type] = new Dictionary<string, double>();
        }
    }

    /// <summary>
    /// Builds a fresh character of the given class, applying starting attributes,
    /// resources and class abilities.
    /// </summary>
    public static PlayerCharacter Create(string name, CharacterClass characterClass)
    {
        var hero = new PlayerCharacter
        {
            Name = name,
            Class = characterClass,
            Attributes = characterClass.CreateAttributeSet()
        };

        hero.RecalculateResources();
        hero.LearnClassAbilities();
        return hero;
    }

    // ---- Equipment --------------------------------------------------------

    /// <summary>Equips an item, returning whatever was displaced.</summary>
    public ItemBase? Equip(ItemBase item)
    {
        EquipmentSlot slot = item.Slot();
        ItemBase? displaced = _equipment[slot];
        _equipment[slot] = item;
        ClearAttributeBonuses();
        return displaced;
    }

    public ItemBase? Unequip(EquipmentSlot slot)
    {
        ItemBase? removed = _equipment[slot];
        _equipment[slot] = null;
        ClearAttributeBonuses();
        return removed;
    }

    private void ClearAttributeBonuses()
    {
        // Recompute the bonus pool from scratch so equipment swaps never double-apply.
        Attributes.ClearBonuses();
        foreach (ItemBase? item in _equipment.Values)
        {
            if (item is null) continue;
            if (item is ArmorBase armor)
            {
                foreach (var (attribute, amount) in armor.AttributeBonuses)
                {
                    Attributes.AddBonus(attribute, amount);
                }
            }
        }
    }

    /// <summary>Total attack including equipped weapon damage.</summary>
    public override double AttackPower
    {
        get
        {
            double value = base.AttackPower;
            if (_equipment[EquipmentSlot.MainHand] is WeaponBase weapon)
            {
                value += weapon.Damage * 2;
            }
            return value;
        }
    }

    /// <summary>Total defense including worn armor.</summary>
    public override double Defense
    {
        get
        {
            double value = base.Defense;
            foreach (ItemBase? item in _equipment.Values)
            {
                if (item is ArmorBase armor) value += armor.Defense;
            }
            return value;
        }
    }

    /// <summary>Total weight of everything carried, gear included.</summary>
    public double CarriedWeight =>
        Inventory.GetItems().Sum(i => i.Weight)
        + _equipment.Values.Where(i => i is not null).Sum(i => i!.Weight);

    public bool IsOverloaded => CarriedWeight > CarryWeight;

    // ---- Abilities --------------------------------------------------------

    /// <summary>Everything the class grants at the current level.</summary>
    public void LearnClassAbilities()
    {
        foreach (string id in Class.AbilitiesAtLevel(Level))
        {
            TryLearn(id);
        }
    }

    /// <summary>Learns an ability, respecting the level requirement. Returns true if newly learned.</summary>
    public bool TryLearn(string abilityId)
    {
        Ability? ability = AbilityCatalog.Find(abilityId);
        if (ability is null) return false;
        if (ability.RequiredLevel > Level) return false;
        if (_spellbook.ContainsKey(ability.Id)) return false;

        _spellbook[ability.Id] = ability;
        AbilityLearned?.Invoke(this, ability);
        return true;
    }

    public IEnumerable<Ability> KnownAbilities =>
        _spellbook.Values.OrderBy(a => a.Category).ThenBy(a => a.RequiredLevel);

    /// <summary>Abilities usable right now: off cooldown, affordable and not silenced.</summary>
    public IEnumerable<Ability> UsableAbilities(Combatant? target)
    {
        foreach (Ability ability in KnownAbilities)
        {
            if (IsOnCooldown(ability)) continue;
            if (ability.CostType != CostType.None && !CanAfford(ability)) continue;
            if (ability.Category == AbilityCategory.Spell && HasStatus(StatusType.Silenced)) continue;
            yield return ability;
        }
    }

    public bool CanAfford(Ability ability) => ability.CostType switch
    {
        CostType.None => true,
        CostType.Mana => Mana >= ability.Cost,
        CostType.Stamina => Stamina >= ability.Cost,
        CostType.Focus => Focus >= ability.Cost,
        CostType.Health => Health > ability.Cost,
        _ => true
    };

    public bool IsOnCooldown(Ability ability) =>
        ability.Cooldown > 0 && GetCooldown(ability) > 0;

    public int GetCooldown(Ability ability) => ability.Cooldown <= 0
        ? 0
        : _cooldowns[ResourceType.Focus].TryGetValue(ability.Id, out double turns)
            ? (int)Math.Ceiling(turns)
            : 0;

    /// <summary>
    /// Ticks every cooldown down by one turn, ignoring the ability identity because
    /// cooldowns are tracked on the character, not the ability object.
    /// </summary>
    public void TickCooldowns()
    {
        foreach (var (id, turns) in _cooldowns[ResourceType.Focus].ToList())
        {
            double remaining = turns - 1;
            if (remaining <= 0) _cooldowns[ResourceType.Focus].Remove(id);
            else _cooldowns[ResourceType.Focus][id] = remaining;
        }
    }

    public void StartCooldown(Ability ability) => StartCooldown(ability, ability.Cooldown);

    public void StartCooldown(Ability ability, int turns)
    {
        if (turns <= 0) return;
        _cooldowns[ResourceType.Focus][ability.Id] = turns;
    }

    // ---- Experience and levelling ----------------------------------------

    /// <summary>
    /// Awards experience, levelling up as many times as the amount warrants.
    /// Returns the number of levels gained.
    /// </summary>
    public int GainExperience(int amount)
    {
        if (amount <= 0 || Level >= GameRules.MaxLevel) return 0;

        Experience += amount;
        int levelsGained = 0;

        while (Level < GameRules.MaxLevel && Experience >= ExperienceToNextLevel)
        {
            Experience -= ExperienceToNextLevel;
            Level++;
            levelsGained++;
            ApplyLevelUp();
            LeveledUp?.Invoke(this, Level);
        }

        return levelsGained;
    }

    private void ApplyLevelUp()
    {
        // Class growth is applied automatically; the rest is the player's to spend.
        foreach (var (attribute, perLevel) in Class.Growth)
        {
            int whole = (int)perLevel;
            if (whole > 0) Attributes.IncreaseBase(attribute, whole);

            // Fractional growth accumulates: a 0.6 growth gives +1 every 5 levels.
            double fractional = perLevel - whole;
            if (fractional > 0 && Level * fractional % 1.0 < fractional) Attributes.IncreaseBase(attribute, 1);
        }

        UnspentAttributePoints += GameRules.PointsPerLevel;
        RecalculateResources(refill: false);
        LearnClassAbilities();
    }

    /// <summary>Spends one unspent point on an attribute.</summary>
    public bool SpendAttributePoint(AttributeType attribute)
    {
        if (UnspentAttributePoints <= 0) return false;
        Attributes.IncreaseBase(attribute, 1);
        UnspentAttributePoints--;
        RecalculateResources(refill: false);
        return true;
    }

    /// <summary>Dumps every unspent point into one attribute. Handy for auto-builds.</summary>
    public void SpendAllPointsOn(AttributeType attribute)
    {
        while (SpendAttributePoint(attribute)) { }
    }

    // ---- Presentation -----------------------------------------------------

    /// <summary>The character sheet, as the player sees it.</summary>
    public string Sheet()
    {
        var lines = new List<string>
        {
            $"=== {Name}, {Title} ===",
            $"{Class.Name}  Level {Level}  XP {Experience}/{ExperienceToNextLevel}",
            $"HP {Health:0}/{MaxHealth:0}   MP {Mana:0}/{MaxMana:0}   ST {Stamina:0}/{MaxStamina:0}   FOC {Focus:0}/{MaxFocus:0}",
            $"ATK {EffectiveAttack:0}   SPL {EffectiveSpellPower:0}   DEF {EffectiveDefense:0}   SPD {Speed:0}",
            $"Crit {CritChance:P0}   Dodge {DodgeChance:P0}   Resist {StatusResistance:P0}",
            $"Carry {CarriedWeight:0.#}kg / {CarryWeight:0.#}kg",
            Attributes.ToString(),
            $"Statuses: {StatusSummary()}"
        };

        var equipped = _equipment.Where(kv => kv.Value is not null).ToList();
        lines.Add(equipped.Count == 0
            ? "Equipped: (nothing)"
            : "Equipped: " + string.Join(", ", equipped.Select(kv => $"{kv.Key}={kv.Value!.Name}")));

        return string.Join(Environment.NewLine, lines);
    }
}
