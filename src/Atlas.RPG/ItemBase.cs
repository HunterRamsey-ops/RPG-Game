namespace Atlas.RPG.Items;

/// <summary>
/// The root of every item in the game world. Abstract because an item is always
/// something more specific: a weapon, a piece of armor, or a potion.
/// </summary>
public abstract class ItemBase
{
    public ItemType Type { get; set; }
    public string Name { get; set; } = "Unnamed Item";
    public string Description { get; set; } = string.Empty;
    public double Weight { get; set; }
    public decimal Value { get; set; }

    /// <summary>
    /// One tidy line describing the item, used by InventoryBase.ListContents().
    /// </summary>
    public override string ToString()
    {
        return $"{Type} | {Name} | {Weight:0.##}kg | {Value:C}";
    }
}
