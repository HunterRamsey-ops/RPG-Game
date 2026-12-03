#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "RiftboundContentCatalog.h"
#include "RiftboundPlayerCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UInputComponent;
class URiftboundAbilityComponent;
class URiftboundCraftingComponent;
class UStaticMeshComponent;
class ARiftboundResourceNode;

UCLASS()
class RIFTBOUND_API ARiftboundPlayerCharacter : public ACharacter
{
    GENERATED_BODY()

public:
    ARiftboundPlayerCharacter();

    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;
    virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;
    virtual float TakeDamage(
        float DamageAmount,
        FDamageEvent const& DamageEvent,
        AController* EventInstigator,
        AActor* DamageCauser) override;

    UFUNCTION(BlueprintCallable, Category="Riftbound|Character")
    void TogglePerspective();

    UFUNCTION(BlueprintCallable, Category="Riftbound|Character")
    void CycleMovementProfile();

    UFUNCTION(BlueprintCallable, Category="Riftbound|Character")
    void SetSprinting(bool bNewSprinting);

    UFUNCTION(BlueprintCallable, Category="Riftbound|Abilities")
    void UsePrimaryAbility();

    UFUNCTION(BlueprintCallable, Category="Riftbound|Abilities")
    void CastAbility(FName AbilityId);

    UFUNCTION(BlueprintCallable, Category="Riftbound|Gathering")
    void Interact();

    UFUNCTION(BlueprintCallable, Category="Riftbound|Building")
    void PlaceTimberWall();

    UFUNCTION(BlueprintPure, Category="Riftbound|Character")
    float GetHealth() const { return Health; }

    UFUNCTION(BlueprintCallable, Category="Riftbound|Character")
    float RestoreHealth(float Amount);

protected:
    virtual void BeginPlay() override;

private:
    void MoveForward(float Value);
    void MoveRight(float Value);
    void StartSprinting();
    void StopSprinting();
    void CraftStarterWeapon();
    void CraftHealthPotion();
    void CraftLeatherArmor();
    void CraftEmberRune();
    void SmeltIronIngot();
    void UseHealingAbility();
    void UseMobilityAbility();
    void UseCooldownAbility();
    void ApplyMovementTuning();
    void PlaceStructureAuthoritative();

    UFUNCTION(Server, Reliable)
    void ServerSetMovementProfile(ERiftboundMovementProfile Profile, bool bNewSprinting);

    UFUNCTION(Server, Reliable)
    void ServerPlaceTimberWall();

    UFUNCTION(Server, Reliable)
    void ServerHarvestResource(ARiftboundResourceNode* ResourceNode);

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Riftbound|Camera", meta=(AllowPrivateAccess="true"))
    TObjectPtr<USpringArmComponent> CameraBoom;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Riftbound|Camera", meta=(AllowPrivateAccess="true"))
    TObjectPtr<UCameraComponent> ThirdPersonCamera;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Riftbound|Camera", meta=(AllowPrivateAccess="true"))
    TObjectPtr<UCameraComponent> FirstPersonCamera;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Riftbound|Character", meta=(AllowPrivateAccess="true"))
    TObjectPtr<UStaticMeshComponent> TorsoMesh;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Riftbound|Character", meta=(AllowPrivateAccess="true"))
    TObjectPtr<UStaticMeshComponent> HeadMesh;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Riftbound|Character", meta=(AllowPrivateAccess="true"))
    TObjectPtr<URiftboundCraftingComponent> CraftingComponent;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Riftbound|Abilities", meta=(AllowPrivateAccess="true"))
    TObjectPtr<URiftboundAbilityComponent> AbilityComponent;

    UPROPERTY(Replicated, BlueprintReadOnly, Category="Riftbound|Character", meta=(AllowPrivateAccess="true"))
    ERiftboundMovementProfile MovementProfile = ERiftboundMovementProfile::Balanced;

    UPROPERTY(Replicated, BlueprintReadOnly, Category="Riftbound|Character", meta=(AllowPrivateAccess="true"))
    bool bIsSprinting = false;

    UPROPERTY(Replicated, BlueprintReadOnly, Category="Riftbound|Character", meta=(AllowPrivateAccess="true"))
    float Health = 100.0f;

    bool bFirstPerson = false;
};
