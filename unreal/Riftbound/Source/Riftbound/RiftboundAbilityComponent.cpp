#include "RiftboundAbilityComponent.h"
#include "RiftboundContentCatalog.h"
#include "RiftboundCraftingComponent.h"
#include "GameFramework/Actor.h"
#include "GameFramework/Controller.h"
#include "Kismet/GameplayStatics.h"
#include "Engine/World.h"
#include "CollisionQueryParams.h"

URiftboundAbilityComponent::URiftboundAbilityComponent()
{
    SetIsReplicatedByDefault(true);
}

bool URiftboundAbilityComponent::TryUseAbility(FName AbilityId, FText& OutFailure)
{
    if (!GetOwner() || !GetOwner()->HasAuthority())
    {
        ServerTryUseAbility(AbilityId);
        OutFailure = FText::GetEmpty();
        return true;
    }
    return UseAbilityAuthoritative(AbilityId, OutFailure);
}

void URiftboundAbilityComponent::ServerTryUseAbility_Implementation(FName AbilityId)
{
    FText Failure;
    if (!UseAbilityAuthoritative(AbilityId, Failure))
    {
        UE_LOG(LogTemp, Warning, TEXT("Ability %s failed: %s"), *AbilityId.ToString(), *Failure.ToString());
    }
}

TArray<FRiftboundAbilityDefinition> URiftboundAbilityComponent::GetAbilityCatalog() const
{
    return FRiftboundContentCatalog::GetStarterAbilities();
}

bool URiftboundAbilityComponent::UseAbilityAuthoritative(FName AbilityId, FText& OutFailure)
{
    if (!GetOwner() || !GetOwner()->HasAuthority())
    {
        OutFailure = FText::FromString(TEXT("Ability use must be confirmed by the server."));
        return false;
    }

    const FRiftboundAbilityDefinition* Ability = FRiftboundContentCatalog::GetStarterAbilities().FindByPredicate(
        [AbilityId](const FRiftboundAbilityDefinition& Candidate)
        {
            return Candidate.Id == AbilityId;
        });
    if (!Ability)
    {
        OutFailure = FText::FromString(TEXT("Unknown ability."));
        return false;
    }

    const double Now = GetWorld()->GetTimeSeconds();
    if (const double* CooldownEnd = CooldownEnds.Find(AbilityId))
    {
        if (*CooldownEnd > Now)
        {
            OutFailure = FText::FromString(TEXT("That ability is still recovering."));
            return false;
        }
    }

    const URiftboundCraftingComponent* Crafting = GetOwner()->FindComponentByClass<URiftboundCraftingComponent>();
    if (!Crafting || Crafting->GetCount(Ability->ResourceId) < FMath::CeilToInt(Ability->ResourceCost))
    {
        OutFailure = FText::FromString(FString::Printf(
            TEXT("Not enough %s."),
            *Ability->ResourceId.ToString()));
        return false;
    }

    if (!GetOwner()->FindComponentByClass<URiftboundCraftingComponent>()->ConsumeItem(
        Ability->ResourceId,
        FMath::CeilToInt(Ability->ResourceCost)))
    {
        OutFailure = FText::FromString(TEXT("The ability resource could not be consumed."));
        return false;
    }
    CooldownEnds.Add(AbilityId, Now + Ability->CooldownSeconds);

    if (Ability->Power > 0.0f)
    {
        AController* InstigatorController = GetOwner()->GetInstigatorController();
        FVector ViewLocation = GetOwner()->GetActorLocation() + FVector(0.0f, 0.0f, 70.0f);
        FRotator ViewRotation = GetOwner()->GetActorRotation();
        if (InstigatorController)
        {
            InstigatorController->GetPlayerViewPoint(ViewLocation, ViewRotation);
        }

        const FVector TraceEnd = ViewLocation + ViewRotation.Vector() * 2500.0f;
        FCollisionQueryParams QueryParams(SCENE_QUERY_STAT(RiftboundAbility), true, GetOwner());
        FHitResult Hit;
        if (GetWorld()->LineTraceSingleByChannel(Hit, ViewLocation, TraceEnd, ECC_Visibility, QueryParams))
        {
            UGameplayStatics::ApplyDamage(
                Hit.GetActor(),
                Ability->Power,
                InstigatorController,
                GetOwner(),
                UDamageType::StaticClass());
        }
    }

    OutFailure = FText::GetEmpty();
    return true;
}
