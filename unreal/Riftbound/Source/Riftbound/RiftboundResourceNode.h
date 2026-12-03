#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "RiftboundResourceNode.generated.h"

class UStaticMeshComponent;

UCLASS()
class RIFTBOUND_API ARiftboundResourceNode : public AActor
{
    GENERATED_BODY()

public:
    ARiftboundResourceNode();

    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;

    UFUNCTION(BlueprintCallable, Category="Riftbound|Gathering")
    void Configure(FName InResourceId, int32 InAmount);

    UFUNCTION(BlueprintCallable, Category="Riftbound|Gathering")
    bool Harvest(AActor* Harvester);

protected:
    virtual void BeginPlay() override;

private:
    void ApplyAppearance();

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UStaticMeshComponent> Mesh;

    UPROPERTY(ReplicatedUsing=OnRep_ResourceId, EditAnywhere, BlueprintReadOnly, Category="Riftbound|Gathering", meta=(AllowPrivateAccess="true"))
    FName ResourceId = TEXT("wood");

    UPROPERTY(Replicated, EditAnywhere, BlueprintReadOnly, Category="Riftbound|Gathering", meta=(AllowPrivateAccess="true"))
    int32 Remaining = 6;

    UFUNCTION()
    void OnRep_ResourceId();
};
