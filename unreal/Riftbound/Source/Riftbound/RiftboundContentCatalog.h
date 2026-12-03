#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "RiftboundContentCatalog.generated.h"

UENUM(BlueprintType)
enum class ERiftboundMovementProfile : uint8
{
    Balanced,
    Agile,
    Armored,
    Stealth
};

UENUM(BlueprintType)
enum class ERiftboundMagicSchool : uint8
{
    Pyromancy,
    Cryomancy,
    Stormcalling,
    Geomancy,
    Hydromancy,
    Aeromancy,
    Verdancy,
    Shadowcraft,
    Radiance,
    Restoration,
    Chronomancy,
    Graviturgy,
    Runecraft,
    Bloodcraft,
    Spiritcalling,
    Voidbinding,
    Dreamweaving,
    Riftcraft
};

UENUM(BlueprintType)
enum class ERiftboundProfession : uint8
{
    Smithing,
    Woodworking,
    Alchemy,
    Tailoring,
    Enchanting,
    Cooking,
    Building
};

UENUM(BlueprintType)
enum class ERiftboundAbilityEffect : uint8
{
    Damage,
    HealSelf,
    Blink,
    RefreshCooldowns
};

USTRUCT(BlueprintType)
struct RIFTBOUND_API FRiftboundAbilityDefinition
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FName Id;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FText Name;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    ERiftboundMagicSchool School = ERiftboundMagicSchool::Riftcraft;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FName ResourceId = TEXT("mana");

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    ERiftboundAbilityEffect Effect = ERiftboundAbilityEffect::Damage;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    float ResourceCost = 10.0f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    float CooldownSeconds = 1.0f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    float Power = 15.0f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    bool bIsSpell = true;
};

USTRUCT(BlueprintType)
struct RIFTBOUND_API FRiftboundWeaponDesign
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FName Archetype;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FName Material;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FName Affinity;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    FName Trait;

    UPROPERTY(EditAnywhere, BlueprintReadOnly)
    int32 Seed = 0;

    UFUNCTION(BlueprintPure)
    FText GetDisplayName() const;
};

class RIFTBOUND_API FRiftboundContentCatalog
{
public:
    static const TArray<FRiftboundAbilityDefinition>& GetStarterAbilities();
    static FRiftboundWeaponDesign RollWeapon(int32 Seed);
};

UCLASS()
class RIFTBOUND_API URiftboundContentLibrary : public UBlueprintFunctionLibrary
{
    GENERATED_BODY()

public:
    UFUNCTION(BlueprintPure, Category="Riftbound|Content")
    static TArray<FRiftboundAbilityDefinition> GetStarterAbilities();

    UFUNCTION(BlueprintPure, Category="Riftbound|Content")
    static FRiftboundWeaponDesign GenerateWeaponDesign(int32 Seed);
};
