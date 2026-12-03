#include "RiftboundCraftingComponent.h"
#include "Net/UnrealNetwork.h"
#include <initializer_list>
#include <utility>

URiftboundCraftingComponent::URiftboundCraftingComponent()
{
    SetIsReplicatedByDefault(true);

    auto AddRecipe = [this](
        const TCHAR* Id,
        const TCHAR* Name,
        ERiftboundProfession Profession,
        int32 RequiredSkill,
        std::initializer_list<std::pair<const TCHAR*, int32>> Costs,
        const TCHAR* OutputId,
        int32 OutputCount,
        int32 Experience,
        bool bIsBuilding)
    {
        FRiftboundRecipe Recipe;
        Recipe.Id = FName(Id);
        Recipe.Name = FText::FromString(Name);
        Recipe.Profession = Profession;
        Recipe.RequiredSkill = RequiredSkill;
        for (const auto& Cost : Costs)
        {
            Recipe.Costs.Add(FName(Cost.first), Cost.second);
        }
        Recipe.OutputId = FName(OutputId);
        Recipe.OutputCount = OutputCount;
        Recipe.SkillExperience = Experience;
        Recipe.bIsBuildingRecipe = bIsBuilding;
        RecipeCatalog.Add(Recipe.Id, MoveTemp(Recipe));
    };

    AddRecipe(TEXT("ingot.iron"), TEXT("Smelt Iron Ingot"), ERiftboundProfession::Smithing, 1,
        { { TEXT("iron_ore"), 2 }, { TEXT("coal"), 1 } }, TEXT("iron_ingot"), 1, 15, false);
    AddRecipe(TEXT("weapon.iron_sword"), TEXT("Forge Iron Sword"), ERiftboundProfession::Smithing, 1,
        { { TEXT("iron_ingot"), 3 }, { TEXT("wood"), 1 } }, TEXT("weapon.iron_sword"), 1, 30, false);
    AddRecipe(TEXT("potion.health"), TEXT("Brew Healing Draught"), ERiftboundProfession::Alchemy, 1,
        { { TEXT("herb"), 2 }, { TEXT("crystal"), 1 } }, TEXT("potion.health"), 1, 20, false);
    AddRecipe(TEXT("armor.leather"), TEXT("Sew Leather Armor"), ERiftboundProfession::Tailoring, 1,
        { { TEXT("hide"), 4 }, { TEXT("thread"), 2 } }, TEXT("armor.leather"), 1, 25, false);
    AddRecipe(TEXT("build.wall.wood"), TEXT("Build Timber Wall"), ERiftboundProfession::Building, 1,
        { { TEXT("wood"), 8 } }, TEXT("structure.wood_wall"), 1, 20, true);
    AddRecipe(TEXT("build.foundation.stone"), TEXT("Build Stone Foundation"), ERiftboundProfession::Building, 2,
        { { TEXT("stone"), 12 } }, TEXT("structure.stone_foundation"), 1, 35, true);
    AddRecipe(TEXT("rune.fire"), TEXT("Inscribe Ember Rune"), ERiftboundProfession::Enchanting, 1,
        { { TEXT("crystal"), 2 }, { TEXT("coal"), 1 } }, TEXT("rune.ember"), 1, 25, false);
}

bool URiftboundCraftingComponent::AddResource(FName ResourceId, int32 Count)
{
    if (!GetOwner() || !GetOwner()->HasAuthority())
    {
        return false;
    }
    if (ResourceId.IsNone() || Count <= 0)
    {
        return false;
    }

    Inventory.FindOrAdd(ResourceId) += Count;
    return true;
}

bool URiftboundCraftingComponent::TryCraft(FName RecipeId, FText& OutFailure)
{
    return CraftInternal(RecipeId, false, OutFailure);
}

bool URiftboundCraftingComponent::TryBuild(FName RecipeId, FText& OutFailure)
{
    return CraftInternal(RecipeId, true, OutFailure);
}

void URiftboundCraftingComponent::RequestCraft(FName RecipeId)
{
    if (GetOwner() && GetOwner()->HasAuthority())
    {
        FText Failure;
        if (!TryCraft(RecipeId, Failure))
        {
            UE_LOG(LogTemp, Warning, TEXT("Craft %s failed: %s"), *RecipeId.ToString(), *Failure.ToString());
        }
        return;
    }
    ServerCraft(RecipeId);
}

void URiftboundCraftingComponent::ServerCraft_Implementation(FName RecipeId)
{
    FText Failure;
    if (!TryCraft(RecipeId, Failure))
    {
        UE_LOG(LogTemp, Warning, TEXT("Craft %s failed: %s"), *RecipeId.ToString(), *Failure.ToString());
    }
}

bool URiftboundCraftingComponent::CraftInternal(FName RecipeId, bool bRequireBuildingRecipe, FText& OutFailure)
{
    if (!GetOwner() || !GetOwner()->HasAuthority())
    {
        OutFailure = FText::FromString(TEXT("Crafting must be confirmed by the server."));
        return false;
    }

    const FRiftboundRecipe* Recipe = RecipeCatalog.Find(RecipeId);
    if (!Recipe || Recipe->bIsBuildingRecipe != bRequireBuildingRecipe)
    {
        OutFailure = FText::FromString(TEXT("That recipe is not available."));
        return false;
    }

    const int32 CurrentSkill = GetSkillLevel(Recipe->Profession);
    if (CurrentSkill < Recipe->RequiredSkill)
    {
        OutFailure = FText::FromString(FString::Printf(
            TEXT("Requires profession level %d (current: %d)."),
            Recipe->RequiredSkill,
            CurrentSkill));
        return false;
    }

    for (const TPair<FName, int32>& Cost : Recipe->Costs)
    {
        if (GetCount(Cost.Key) < Cost.Value)
        {
            OutFailure = FText::FromString(FString::Printf(
                TEXT("Not enough %s."),
                *Cost.Key.ToString()));
            return false;
        }
    }

    for (const TPair<FName, int32>& Cost : Recipe->Costs)
    {
        Inventory.FindOrAdd(Cost.Key) -= Cost.Value;
    }
    Inventory.FindOrAdd(Recipe->OutputId) += Recipe->OutputCount;
    SkillExperience.FindOrAdd(Recipe->Profession) += Recipe->SkillExperience;
    OutFailure = FText::GetEmpty();
    return true;
}

int32 URiftboundCraftingComponent::GetCount(FName ItemId) const
{
    return Inventory.FindRef(ItemId);
}

TArray<FRiftboundRecipe> URiftboundCraftingComponent::GetRecipes() const
{
    TArray<FRiftboundRecipe> Result;
    RecipeCatalog.GenerateValueArray(Result);
    Result.Sort([](const FRiftboundRecipe& Left, const FRiftboundRecipe& Right)
    {
        return Left.Id.ToString() < Right.Id.ToString();
    });
    return Result;
}

int32 URiftboundCraftingComponent::GetSkillLevel(ERiftboundProfession Profession) const
{
    return 1 + SkillExperience.FindRef(Profession) / 100;
}

bool URiftboundCraftingComponent::ConsumeItem(FName ItemId, int32 Count)
{
    if (!GetOwner() || !GetOwner()->HasAuthority() || ItemId.IsNone() || Count <= 0)
    {
        return false;
    }

    int32* ExistingCount = Inventory.Find(ItemId);
    if (!ExistingCount || *ExistingCount < Count)
    {
        return false;
    }
    *ExistingCount -= Count;
    return true;
}

void URiftboundCraftingComponent::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(URiftboundCraftingComponent, Inventory);
    DOREPLIFETIME(URiftboundCraftingComponent, SkillExperience);
}
