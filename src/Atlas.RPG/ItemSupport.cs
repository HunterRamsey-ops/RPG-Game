using Atlas.RPG.Core;

namespace Atlas.RPG.Items;

public enum EquipmentSlot { MainHand, Head, Chest, Hands, Legs, Feet, Trinket }

public abstract class ArmorBase : ItemBase
{
    public double Defense { get; set; }
    public IReadOnlyDictionary<AttributeType, int> AttributeBonuses { get; init; } =
        new Dictionary<AttributeType, int>();
}

public abstract class WeaponBase : ItemBase
{
    public double Damage { get; set; }
}

public abstract class PotionBase : ItemBase
{
    public abstract void Drink();
}

public static class ItemEquipment
{
    public static EquipmentSlot Slot(this ItemBase item) => item switch
    {
        ArmorBase armor when armor.Name.Contains("Helm") => EquipmentSlot.Head,
        ArmorBase => EquipmentSlot.Chest,
        WeaponBase => EquipmentSlot.MainHand,
        _ => EquipmentSlot.Trinket
    };
}
