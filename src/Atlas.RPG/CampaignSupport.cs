using Atlas.RPG.Characters;
using Atlas.RPG.Combat;
using Atlas.RPG.Core;

namespace Atlas.RPG;

public static class Campaign
{
    public static void Run()
    {
        Console.WriteLine("The party enters the Thornwall campaign.");

        var party = new List<Combatant>
        {
            PlayerCharacter.Create("Bryn", CharacterClasses.Warrior),
            PlayerCharacter.Create("Ivo", CharacterClasses.Mage)
        };

        var foes = new List<Combatant>
        {
            Bestiary.Skeleton(5),
            Bestiary.Skeleton(5),
            Bestiary.Necromancer(7)
        };

        var battle = new Battle(party, foes, seed: 4242);
        battle.Log.EchoToConsole = true;
        battle.Run();
        Console.WriteLine();
        Console.WriteLine(battle.Report());
    }
}
