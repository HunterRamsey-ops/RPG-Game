#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "RiftboundWorldDirector.generated.h"

class UHierarchicalInstancedStaticMeshComponent;
class UMaterialInterface;
class UStaticMeshComponent;
class USceneComponent;

UCLASS()
class RIFTBOUND_API ARiftboundWorldDirector : public AActor
{
    GENERATED_BODY()

public:
    ARiftboundWorldDirector();

protected:
    virtual void BeginPlay() override;

private:
    void BuildBiome();
    void SpawnAtmosphere();
    void SpawnWanderers();
    UMaterialInterface* MakeColorMaterial(const FLinearColor& Color);

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<USceneComponent> SceneRoot;

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UStaticMeshComponent> Ground;

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UHierarchicalInstancedStaticMeshComponent> TreeTrunks;

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UHierarchicalInstancedStaticMeshComponent> TreeCanopies;

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UHierarchicalInstancedStaticMeshComponent> BoulderInstances;
};
