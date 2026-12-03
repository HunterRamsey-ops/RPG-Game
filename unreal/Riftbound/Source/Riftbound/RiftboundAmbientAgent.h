#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "RiftboundAmbientAgent.generated.h"

class UStaticMeshComponent;

UCLASS()
class RIFTBOUND_API ARiftboundAmbientAgent : public ACharacter
{
    GENERATED_BODY()

public:
    ARiftboundAmbientAgent();

    virtual void Tick(float DeltaSeconds) override;

    UFUNCTION(BlueprintPure, Category="Riftbound|NPC")
    FText GetInteractionLine() const;

protected:
    virtual void BeginPlay() override;
    virtual void MoveAgent(float DeltaSeconds);

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Riftbound|NPC")
    TObjectPtr<UStaticMeshComponent> AppearanceMesh;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Riftbound|NPC")
    FName Occupation = TEXT("Traveler");

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Riftbound|NPC")
    TArray<FText> DialogueLines;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Riftbound|NPC")
    float WanderRadius = 1600.0f;

    FVector HomeLocation = FVector::ZeroVector;
    FVector MoveTarget = FVector::ZeroVector;
    float TimeUntilNewTarget = 0.0f;
};

UCLASS()
class RIFTBOUND_API ARiftboundCreature : public ARiftboundAmbientAgent
{
    GENERATED_BODY()

public:
    ARiftboundCreature();

    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;

    virtual float TakeDamage(
        float DamageAmount,
        FDamageEvent const& DamageEvent,
        AController* EventInstigator,
        AActor* DamageCauser) override;

    UFUNCTION(BlueprintPure, Category="Riftbound|Creature")
    float GetHealth() const { return Health; }

protected:
    virtual void MoveAgent(float DeltaSeconds) override;

private:
    UPROPERTY(Replicated, BlueprintReadOnly, Category="Riftbound|Creature", meta=(AllowPrivateAccess="true"))
    float Health = 80.0f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Riftbound|Creature", meta=(AllowPrivateAccess="true"))
    float DetectionRadius = 1200.0f;

    float AttackCooldownRemaining = 0.0f;
};
