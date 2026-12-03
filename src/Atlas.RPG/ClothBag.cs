using Atlas.RPG.Items;
using Atlas.RPG.Items.Containers;

namespace Atlas.RPG.Items.Containers.Implementations;

/// <summary>
/// A small bag that can carry 5kg before it gives out.
/// </summary>
public class ClothBag : WeightRestrictedInventory
{
    public const double BagMaxWeight = 5.0;

    public ClothBag(int capacity) : base(capacity, BagMaxWeight)
    {
    }

    public ClothBag() : this(6)
    {
    }
}
