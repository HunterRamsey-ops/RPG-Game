using Atlas.RPG.Items;

namespace Atlas.RPG.Items.Containers;

/// <summary>
/// The default container: it cares only about capacity.
/// </summary>
public class Chest : InventoryBase
{
    public Chest(int capacity) : base(capacity)
    {
    }
}
