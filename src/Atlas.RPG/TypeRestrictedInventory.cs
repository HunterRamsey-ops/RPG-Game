using Atlas.RPG.Items;

namespace Atlas.RPG.Items.Containers;

public abstract class TypeRestrictedInventory : InventoryBase
{
    private readonly ItemType _allowedType;
    protected TypeRestrictedInventory(int capacity, ItemType allowedType) : base(capacity)
    {
        _allowedType = allowedType;
    }
    public override AddResult AddItem(ItemBase item)
    {
        if (item is null || item.Type != _allowedType) return AddResult.WrongType;
        return base.AddItem(item);
    }
}
