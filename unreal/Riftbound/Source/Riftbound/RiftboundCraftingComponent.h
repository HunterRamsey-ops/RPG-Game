#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "RiftboundContentCatalog.h"
#include "RiftboundCraftingComponent.generated.h"

USTRUCT(BlueprintType)
struct RIFTBOUND_API FRiftboundRecipe
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FName Id;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FText Name;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    ERiftboundProfession Profession = ERiftboundProfession::Smithing;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    int32 RequiredSkill = 1;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    TMap<FName, int32> Costs;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FName OutputId;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    int32 OutputCount = 1;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    int32 SkillExperience = 10;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    bool bIsBuildingRecipe = false;
};

UCLASS(ClassGroup=(Riftbound), meta=(BlueprintSpawnableComponent))
class RIFTBOUND_API URiftboundCraftingComponent : public UActorComponent
{
    GENERATED_BODY()

public:
    URiftboundCraftingComponent();

    UFUNCTION(BlueprintCallable, Category="Riftbound|Inventory")
    bool AddResource(FName ResourceId, int32 Count);

    UFUNCTION(BlueprintCallable, Category="Riftbound|Crafting")
    bool TryCraft(FName RecipeId, FText& OutFailure);

    UFUNCTION(BlueprintCallable, Category="Riftbound|Crafting")
    void RequestCraft(FName RecipeId);

    UFUNCTION(Server, Reliable)
    void ServerCraft(FName RecipeId);

    UFUNCTION(BlueprintCallable, Category="Riftbound|Building")
    bool TryBuild(FName RecipeId, FText& OutFailure);

    UFUNCTION(BlueprintPure, Category="Riftbound|Inventory")
    int32 GetCount(FName ItemId) const;

    UFUNCTION(BlueprintPure, Category="Riftbound|Crafting")
    TArray<FRiftboundRecipe> GetRecipes() const;

    UFUNCTION(BlueprintPure, Category="Riftbound|Crafting")
    int32 GetSkillLevel(ERiftboundProfession Profession) const;

    UFUNCTION(BlueprintCallable, Category="Riftbound|Inventory")
    bool ConsumeItem(FName ItemId, int32 Count);

    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;

private:
    bool CraftInternal(FName RecipeId, bool bRequireBuildingRecipe, FText& OutFailure);

    UPROPERTY(Replicated, BlueprintReadOnly, Category="Riftbound|Inventory", meta=(AllowPrivateAccess="true"))
    TMap<FName, int32> Inventory;

    UPROPERTY(Replicated, BlueprintReadOnly, Category="Riftbound|Crafting", meta=(AllowPrivateAccess="true"))
    TMap<ERiftboundProfession, int32> SkillExperience;

    UPROPERTY()
    TMap<FName, FRiftboundRecipe> RecipeCatalog;
};
