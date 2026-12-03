namespace Atlas.RPG.Items.Containers;

/// <summary>
/// The foundation for anything that can hold items. Abstract because a container is
/// always a specific kind of container: a Chest, a ClothBag, a PotionCase.
/// </summary>
public abstract class InventoryBase
{
    private readonly ItemBase?[] _items;

    /// <summary>How many items the container can physically hold.</summary>
    protected int Capacity { get; set; }

    /// <summary>Number of occupied slots.</summary>
    public int Count { get; private set; }

    public bool IsFull => Count >= Capacity;

    protected InventoryBase(int capacity)
    {
        Capacity = capacity;
        _items = new ItemBase?[capacity];
    }

    /// <summary>
    /// Adds an item if there is room. Returns an AddResult describing the outcome,
    /// including the reason for a failure. Virtual so subclasses can layer extra rules
    /// on top and then delegate back here.
    /// </summary>
    public virtual AddResult AddItem(ItemBase item)
    {
        if (item is null) return AddResult.WrongType;
        if (IsFull) return AddResult.ContainerFull;

        for (int i = 0; i < _items.Length; i++)
        {
            if (_items[i] is null)
            {
                _items[i] = item;
                Count++;
                return AddResult.Success;
            }
        }

        return AddResult.ContainerFull;
    }

    /// <summary>
    /// Removes an item if it is present. Virtual so subclasses can adjust their own
    /// bookkeeping (for example, weight) after the base class has done the removal.
    /// </summary>
    public virtual bool RemoveItem(ItemBase item)
    {
        for (int i = 0; i < _items.Length; i++)
        {
            if (ReferenceEquals(_items[i], item))
            {
                _items[i] = null;
                Count--;
                return true;
            }
        }

        return false;
    }

    /// <summary>All items currently stored, in slot order.</summary>
    public IEnumerable<ItemBase> GetItems()
    {
        foreach (ItemBase? item in _items)
        {
            if (item is not null) yield return item;
        }
    }

    /// <summary>
    /// Prints the container listing in the sample format:
    /// Contents
    /// =================
    /// Armor | Leather Armor | 3kg | $ 100
    /// Virtual so a subclass can brand its header or add a total line.
    /// </summary>
    public virtual void ListContents()
    {
        Console.WriteLine("Contents");
        Console.WriteLine("=================");

        foreach (ItemBase item in GetItems())
        {
            Console.WriteLine(item);
        }
    }

    /// <summary>Empty every slot.</summary>
    public void Clear()
    {
        for (int i = 0; i < _items.Length; i++)
        {
            _items[i] = null;
        }
        Count = 0;
    }

    public override string ToString() => $"{GetType().Name} ({Count}/{Capacity})";
}
