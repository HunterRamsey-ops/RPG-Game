namespace Atlas.RPG.Items;

/// <summary>
/// The category an item belongs to. Containers that are type restricted
/// (see <c>TypeRestrictedInventory</c>) use this value to decide what they accept.
/// </summary>
public enum ItemType
{
    Weapon,
    Armor,
    Potion
}
