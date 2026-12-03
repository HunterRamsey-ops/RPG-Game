namespace Atlas.RPG.Items.Containers;

/// <summary>
/// Every reason an AddItem() call can succeed or fail. Returning an enum instead of a
/// bool lets the caller react to *why* a thing did not fit.
/// </summary>
public enum AddResult
{
    Success,
    ContainerFull,
    Overweight,
    WrongType
}
