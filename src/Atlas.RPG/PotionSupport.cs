namespace Atlas.RPG.Items.Potions;

public sealed class HealthPotion : Atlas.RPG.Items.PotionBase
{
    public HealthPotion()
    {
        Type = ItemType.Potion;
        Name = "Health Potion";
        Weight = 1;
        Value = 25;
    }

    public override void Drink() { }
}
