namespace Atlas.RPG.Platform;

public enum GameAction
{
    MoveUp,
    MoveDown,
    MoveLeft,
    MoveRight,
    AbilityOne,
    AbilityTwo,
    AbilityThree,
    AbilityFour,
    Ultimate,
    Interact,
    Menu
}

public interface IGameInput
{
    bool IsPressed(GameAction action);
    float Horizontal { get; }
    float Vertical { get; }
}
