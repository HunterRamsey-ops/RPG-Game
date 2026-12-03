namespace Atlas.RPG.Items.Weapons;

public sealed class Sword : Atlas.RPG.Items.WeaponBase
{
    public Sword()
    {
        Type = ItemType.Weapon;
        Name = "Iron Sword";
        Weight = 4;
        Value = 150;
        Damage = 14;
    }
}
