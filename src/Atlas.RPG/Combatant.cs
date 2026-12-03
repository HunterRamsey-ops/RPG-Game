using Atlas.RPG.Core;

namespace Atlas.RPG.Core;

/// <summary>
/// Everything that can fight: player characters, monsters, summons.
/// This is the heart of the game — resources, attributes, statuses, and the
/// derived-stat maths that combat reads.
/// </summary>
public abstract class Combatant
{
    private readonly Dictionary<ResourceType, double> _resources = new();
    private readonly List<StatusEffect> _statuses = new();

    public required string Name { get; set; }

    /// <summary>Emitted when resources change, so a UI can react.</summary>
    public event Action<Combatant>? Changed;

    public int Level { get; protected set; } = 1;
    public AttributeSet Attributes { get; init; } = new();

    /// <summary>Resistances, vulnerabilities and immunities.</summary>
    public DamageProfile Defenses { get; } = new();

    /// <summary>Maximum, current unit of every resource pool.</summary>
    public IReadOnlyDictionary<ResourceType, double> Resources => _resources;

    public IReadOnlyList<StatusEffect> Statuses => _statuses;
    public bool IsAlive => Health > 0;
    public bool IsDefeated => !IsAlive;

    // ---- Convenience accessors -------------------------------------------
    public double Health => Get(ResourceType.Health);
    public double MaxHealth => Max(ResourceType.Health);
    public double Mana => Get(ResourceType.Mana);
    public double MaxMana => Max(ResourceType.Mana);
    public double Stamina => Get(ResourceType.Stamina);
    public double MaxStamina => Max(ResourceType.Stamina);
    public double Focus => Get(ResourceType.Focus);
    public double MaxFocus => Max(ResourceType.Focus);

    protected Combatant()
    {
        foreach (ResourceType type in Enum.GetValues<ResourceType>())
        {
            _resources[type] = 0;
            _max[type] = 0;
        }
    }

    private readonly Dictionary<ResourceType, double> _max = new();

    // ---- Attribute-derived stats -----------------------------------------
    public int Strength => Attributes[AttributeType.Strength];
    public int Dexterity => Attributes[AttributeType.Dexterity];
    public int Vitality => Attributes[AttributeType.Vitality];
    public int Intellect => Attributes[AttributeType.Intellect];
    public int Wisdom => Attributes[AttributeType.Wisdom];
    public int Charisma => Attributes[AttributeType.Charisma];

    /// <summary>Raw physical attack power before modifiers.</summary>
    public virtual double AttackPower =>
        Strength * GameRules.AttackPerStrength + Level;

    /// <summary>Raw magical spell power before modifiers.</summary>
    public virtual double SpellPower =>
        Intellect * GameRules.SpellPowerPerIntellect + Level;

    /// <summary>Scaling for superpowers, drawn from force of will and personality.</summary>
    public virtual double PowerScaling =>
        Charisma * GameRules.PowerScalingPerCharisma
        + Wisdom * GameRules.PowerScalingPerWisdom
        + Level;

    /// <summary>Defense before modifiers.</summary>
    public virtual double Defense => Vitality * GameRules.DefensePerVitality;

    /// <summary>Turn order weight.</summary>
    public virtual double Speed =>
        GameRules.InitiativeSpeedWeight + Dexterity * GameRules.InitiativeDexWeight;

    public double CritChance => Math.Min(
        GameRules.MaxCritChance,
        Dexterity * GameRules.CritPerDexterity + StatusBonus(StatusType.Hasted) * 0.001);

    public double DodgeChance => Math.Min(
        GameRules.MaxDodgeChance,
        Dexterity * GameRules.DodgePerDexterity + StatusBonus(StatusType.Hasted) * 0.002);

    public double StatusResistance =>
        Math.Min(GameRules.MaxStatusResist, Wisdom * GameRules.StatusResistPerWisdom);

    /// <summary>
    /// Soft-capped damage reduction. Never reaches 100%, so no build is untouchable.
    /// </summary>
    public double DamageReduction
    {
        get
        {
            double defense = EffectiveDefense;
            if (defense <= 0) return -0.5;    // negative defense means you take extra
            double reduction = defense / (defense + GameRules.DefenseSoftCapK);
            return Math.Min(GameRules.MaxDamageReduction, reduction);
        }
    }

    /// <summary>Defense after status and gear modifiers.</summary>
    public virtual double EffectiveDefense
    {
        get
        {
            double value = Defense;
            value += StatusBonus(StatusType.Fortified) * 10;
            value += StatusBonus(StatusType.Ascended) * 15;
            return value;
        }
    }

    /// <summary>Attack power after status modifiers.</summary>
    public virtual double EffectiveAttack
    {
        get
        {
            double value = AttackPower;
            value *= 1.0 + StatusBonus(StatusType.Strengthened) * 0.10;
            value *= 1.0 - StatusBonus(StatusType.Weakened) * 0.15;
            value *= 1.0 + StatusBonus(StatusType.Ascended) * 0.20;
            if (value < 1) value = 1;
            return value;
        }
    }

    public virtual double EffectiveSpellPower
    {
        get
        {
            double value = SpellPower;
            value *= 1.0 + StatusBonus(StatusType.Ascended) * 0.20;
            value *= 1.0 - StatusBonus(StatusType.Weakened) * 0.10;
            if (value < 1) value = 1;
            return value;
        }
    }

    public virtual double EffectivePowerScaling
    {
        get
        {
            double value = PowerScaling;
            value *= 1.0 + StatusBonus(StatusType.Ascended) * 0.25;
            if (value < 1) value = 1;
            return value;
        }
    }

    /// <summary>Carrying capacity in kilograms.</summary>
    public double CarryWeight =>
        GameRules.BaseCarryWeight + Strength * GameRules.CarryPerStrength;

    /// <summary>How angry/hurt a character is, 0..1. Drives UI and some abilities.</summary>
    public double HealthPercent => MaxHealth <= 0 ? 0 : Health / MaxHealth;

    // ---- Resources --------------------------------------------------------

    public double Max(ResourceType type) => Math.Max(1, _max[type]);
    public double Get(ResourceType type) => _resources[type];

    protected void SetMax(ResourceType type, double value)
    {
        _max[type] = Math.Max(0, value);
        if (_resources[type] > _max[type]) _resources[type] = _max[type];
    }

    /// <summary>Recomputes every pool from attributes and level. Called on spawn and level up.</summary>
    public void RecalculateResources(bool refill = true)
    {
        double oldHealthMax = Max(ResourceType.Health);
        double oldHealth = Health;

        SetMax(ResourceType.Health,
            GameRules.BaseHealth + Vitality * GameRules.HealthPerVitality + Level * GameRules.HealthPerLevel);
        SetMax(ResourceType.Mana,
            GameRules.BaseMana + Intellect * GameRules.ManaPerIntellect + Level * GameRules.ManaPerLevel);
        SetMax(ResourceType.Stamina,
            GameRules.BaseStamina + Vitality * GameRules.StaminaPerVitality
            + Dexterity * GameRules.StaminaPerDexterity + Level * GameRules.StaminaPerLevel);
        SetMax(ResourceType.Focus,
            GameRules.BaseFocus + Wisdom * GameRules.FocusPerWisdom + Charisma * GameRules.FocusPerCharisma);

        if (refill)
        {
            foreach (ResourceType type in Enum.GetValues<ResourceType>())
            {
                _resources[type] = Max(type);
            }
        }
        else
        {
            // Preserve the character's missing-health fraction across a level up,
            // so gaining a level never feels like a free heal.
            if (oldHealthMax > 0)
            {
                double ratio = oldHealth / oldHealthMax;
                _resources[ResourceType.Health] = Max(ResourceType.Health) * ratio;
            }
        }

        Changed?.Invoke(this);
    }

    public bool Has(ResourceType type, double amount) => Get(type) >= amount;

    /// <summary>Spends an amount. Returns false and changes nothing if too expensive.</summary>
    public bool Spend(ResourceType type, double amount)
    {
        if (amount <= 0) return true;
        if (!Has(type, amount)) return false;
        _resources[type] -= amount;
        Changed?.Invoke(this);
        return true;
    }

    /// <summary>Restores a resource, capped at its maximum.</summary>
    public void Restore(ResourceType type, double amount)
    {
        if (amount <= 0) return;
        _resources[type] = Math.Min(Max(type), _resources[type] + amount);
        Changed?.Invoke(this);
    }

    /// <summary>Drains a resource without caring about the cap.</summary>
    public void Drain(ResourceType type, double amount)
    {
        if (amount <= 0) return;
        _resources[type] = Math.Max(0, _resources[type] - amount);
        Changed?.Invoke(this);
    }

    /// <summary>Full restore of every pool, used between battles.</summary>
    public void FullRestore()
    {
        foreach (ResourceType type in Enum.GetValues<ResourceType>())
        {
            _resources[type] = Max(type);
        }
        _statuses.Clear();
        Changed?.Invoke(this);
    }

    // ---- Statuses ---------------------------------------------------------

    /// <summary>
    /// Applies a status, rolling against status resistance. Returns true when it lands.
    /// </summary>
    public bool ApplyStatus(StatusEffect effect, Dice dice)
    {
        // Ascended characters shrug off everything except pure damage.
        if (HasStatus(StatusType.Ascended) && effect.IsHarmful) return false;

        // Wisdom resists; pure lockouts (stun) are harder to resist than debuffs.
        double resistChance = effect.Type is StatusType.Stunned or StatusType.Asleep
            ? StatusResistance * 0.5
            : StatusResistance;

        if (effect.IsHarmful && dice.Chance(resistChance)) return false;

        StatusEffect? existing = _statuses.FirstOrDefault(s => s.Type == effect.Type);
        if (existing is not null)
        {
            existing.Merge(effect);
        }
        else
        {
            _statuses.Add(effect);
        }

        Changed?.Invoke(this);
        return true;
    }

    public bool HasStatus(StatusType type) => _statuses.Any(s => s.Type == type);
    public StatusEffect? FindStatus(StatusType type) => _statuses.FirstOrDefault(s => s.Type == type);

    /// <summary>Summed magnitude of one status type. Used by the derived-stat maths.</summary>
    public double StatusBonus(StatusType type) =>
        _statuses.Where(s => s.Type == type).Sum(s => s.Magnitude);

    /// <summary>Removes one status type entirely.</summary>
    public bool RemoveStatus(StatusType type)
    {
        int removed = _statuses.RemoveAll(s => s.Type == type);
        if (removed > 0) Changed?.Invoke(this);
        return removed > 0;
    }

    /// <summary>Clears only the harmful statuses.</summary>
    public int CleanseHarmful()
    {
        int removed = _statuses.RemoveAll(s => s.IsHarmful);
        if (removed > 0) Changed?.Invoke(this);
        return removed;
    }

    /// <summary>
    /// Runs one status tick: damage over time, regeneration, then duration decay.
    /// Returns a description of what happened for the combat log.
    /// </summary>
    public List<string> TickStatuses(Dice dice)
    {
        var messages = new List<string>();

        foreach (StatusEffect status in _statuses.ToList())
        {
            if (status.DealsTickDamage)
            {
                // Damage over time ignores defense but respects resistances.
                double raw = status.Magnitude;
                double final = Defenses.Apply(status.TickDamageType, raw);
                ApplyDamage(final, DamageType.True);    // already mitigated above
                messages.Add($"{Name} suffers {Math.Abs(final):0} {status.TickDamageType} damage from {status.Name}.");
            }

            switch (status.Type)
            {
                case StatusType.Regenerating:
                    Restore(ResourceType.Health, status.Magnitude);
                    messages.Add($"{Name} regenerates {status.Magnitude:0} health.");
                    break;
                case StatusType.Meditating:
                    Restore(ResourceType.Mana, status.Magnitude);
                    messages.Add($"{Name} recovers {status.Magnitude:0} mana.");
                    break;
            }

            status.Duration--;
        }

        int expired = _statuses.RemoveAll(s => s.Duration <= 0);
        if (expired > 0) Changed?.Invoke(this);

        return messages;
    }

    // ---- Damage -----------------------------------------------------------

    /// <summary>
    /// Applies already-final damage. Negative values heal, which is how absorb
    /// resistances work. Returns the amount actually applied.
    /// </summary>
    public double ApplyDamage(double amount, DamageType type)
    {
        if (amount == 0) return 0;

        double applied;
        if (amount < 0)
        {
            Restore(ResourceType.Health, -amount);
            applied = amount;
        }
        else
        {
            double before = Health;
            _resources[ResourceType.Health] = Math.Max(0, Health - amount);
            applied = before - _resources[ResourceType.Health];
        }

        // Damage wakes a sleeper. That is the classic rule.
        if (applied > 0 && HasStatus(StatusType.Asleep))
        {
            RemoveStatus(StatusType.Asleep);
        }

        Changed?.Invoke(this);
        return applied;
    }

    /// <summary>Instant death, bypassing everything. Used by execution effects.</summary>
    public void Kill()
    {
        _resources[ResourceType.Health] = 0;
        Changed?.Invoke(this);
    }

    public void Revive(double healthFraction = 0.5)
    {
        _resources[ResourceType.Health] = Max(ResourceType.Health) * healthFraction;
        _statuses.RemoveAll(s => s.IsHarmful);
        Changed?.Invoke(this);
    }

    /// <summary>A short status readout for the combat log.</summary>
    public string StatusSummary()
    {
        if (_statuses.Count == 0) return "-";
        return string.Join(", ", _statuses.Select(s => $"{s.Name}({s.Duration})"));
    }

    public override string ToString() => $"{Name} Lv{Level} [{Health:0}/{MaxHealth:0} HP]";
}
