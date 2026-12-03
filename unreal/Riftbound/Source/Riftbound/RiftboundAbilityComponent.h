#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "RiftboundContentCatalog.h"
#include "RiftboundAbilityComponent.generated.h"

UCLASS(ClassGroup=(Riftbound), meta=(BlueprintSpawnableComponent))
class RIFTBOUND_API URiftboundAbilityComponent : public UActorComponent
{
    GENERATED_BODY()

public:
    URiftboundAbilityComponent();

    UFUNCTION(BlueprintCallable, Category="Riftbound|Abilities")
    bool TryUseAbility(FName AbilityId, FText& OutFailure);

    UFUNCTION(BlueprintPure, Category="Riftbound|Abilities")
    TArray<FRiftboundAbilityDefinition> GetAbilityCatalog() const;

    UFUNCTION(Server, Reliable)
    void ServerTryUseAbility(FName AbilityId);

private:
    bool UseAbilityAuthoritative(FName AbilityId, FText& OutFailure);

    UPROPERTY()
    TMap<FName, double> CooldownEnds;
};
