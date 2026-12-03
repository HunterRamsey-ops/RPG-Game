using Atlas.RPG.Core;
using Atlas.RPG.Items.Containers;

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

namespace Atlas.RPG.Items.Armors;
public sealed class LeatherArmor : Atlas.RPG.Items.ArmorBase
{
    public LeatherArmor()
    {
        Type = ItemType.Armor; Name = "Leather Armor"; Weight = 3; Value = 100; Defense = 18;
    }
}
public sealed class Helm : Atlas.RPG.Items.ArmorBase
{
    public Helm()
    {
        Type = ItemType.Armor; Name = "Iron Helm"; Weight = 2; Value = 80; Defense = 12;
    }
}

namespace Atlas.RPG.Items.Potions;
public sealed class HealthPotion : Atlas.RPG.Items.PotionBase
{
    public HealthPotion()
    {
        Type = ItemType.Potion; Name = "Health Potion"; Weight = 1; Value = 25;
    }
    public override void Drink() { }
}

namespace Atlas.RPG.Items.Weapons;
public sealed class Sword : Atlas.RPG.Items.WeaponBase
{
    public Sword()
    {
        Type = ItemType.Weapon; Name = "Iron Sword"; Weight = 4; Value = 150; Damage = 14;
    }
}
