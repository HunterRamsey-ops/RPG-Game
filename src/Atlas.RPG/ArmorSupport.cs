namespace Atlas.RPG.Items.Armors;

public sealed class LeatherArmor : Atlas.RPG.Items.ArmorBase
{
    public LeatherArmor()
    {
        Type = ItemType.Armor;
        Name = "Leather Armor";
        Weight = 3;
        Value = 100;
        Defense = 18;
    }
}

public sealed class Helm : Atlas.RPG.Items.ArmorBase
{
    public Helm()
    {
        Type = ItemType.Armor;
        Name = "Iron Helm";
        Weight = 2;
        Value = 80;
        Defense = 12;
    }
}
