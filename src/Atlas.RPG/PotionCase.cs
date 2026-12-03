using Atlas.RPG.Items;
using Atlas.RPG.Items.Containers;

namespace Atlas.RPG.Items.Containers.Implementations;

/// <summary>
/// A felt-lined case that will not accept anything but potions.
/// </summary>
public class PotionCase : TypeRestrictedInventory
{
    public PotionCase(int capacity) : base(capacity, ItemType.Potion)
    {
    }

    public PotionCase() : this(4)
    {
    }
}
