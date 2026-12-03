using Atlas.RPG.Items;

namespace Atlas.RPG.Items.Containers;

/// <summary>
/// A container that also cares how heavy its contents are. Subclasses choose the
/// limit; this class enforces it and keeps the running total in sync.
/// </summary>
public abstract class WeightRestrictedInventory : InventoryBase
{
    /// <summary>Total weight of everything currently inside.</summary>
    protected double _currentWeight;

    /// <summary>Total weight this container will tolerate.</summary>
    protected double _maxWeight;

    protected WeightRestrictedInventory(int capacity, double maxWeight) : base(capacity)
    {
        _maxWeight = maxWeight;
    }

    public double CurrentWeight => _currentWeight;
    public double MaxWeight => _maxWeight;
    public double RemainingWeight => _maxWeight - _currentWeight;

    /// <summary>
    /// REFUSES the item if it would push us over the limit, otherwise delegates to
    /// InventoryBase to store it and only then updates the running weight. That order
    /// matters: if the base class fails, we must not have added the weight.
    /// </summary>
    public override AddResult AddItem(ItemBase item)
    {
        if (item is null) return AddResult.WrongType;

        if (_currentWeight + item.Weight > _maxWeight)
        {
            return AddResult.Overweight;
        }

        AddResult result = base.AddItem(item);

        if (result == AddResult.Success)
        {
            _currentWeight += item.Weight;
        }

        return result;
    }

    /// <summary>
    /// Delegates to the base class and only subtracts weight if the removal actually
    /// happened.
    /// </summary>
    public override bool RemoveItem(ItemBase item)
    {
        if (item is null) return false;

        bool removed = base.RemoveItem(item);

        if (removed)
        {
            _currentWeight -= item.Weight;
            if (_currentWeight < 0) _currentWeight = 0;
        }

        return removed;
    }

    /// <summary>Adds a weight readout under the standard listing.</summary>
    public override void ListContents()
    {
        base.ListContents();
        Console.WriteLine($"-- Weight: {_currentWeight:0.##}kg / {_maxWeight:0.##}kg --");
    }
}
