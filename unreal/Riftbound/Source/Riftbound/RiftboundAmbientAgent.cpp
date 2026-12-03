#include "RiftboundAmbientAgent.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/DamageType.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Net/UnrealNetwork.h"
#include "UObject/ConstructorHelpers.h"

ARiftboundAmbientAgent::ARiftboundAmbientAgent()
{
    PrimaryActorTick.bCanEverTick = true;
    bReplicates = true;
    SetReplicateMovement(true);
    GetCharacterMovement()->MaxWalkSpeed = 220.0f;
    GetCapsuleComponent()->SetCapsuleSize(34.0f, 90.0f);

    AppearanceMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("AppearanceMesh"));
    AppearanceMesh->SetupAttachment(GetCapsuleComponent());
    AppearanceMesh->SetRelativeLocation(FVector(0.0f, 0.0f, -5.0f));
    AppearanceMesh->SetRelativeScale3D(FVector(0.55f, 0.4f, 0.9f));
    AppearanceMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

    static ConstructorHelpers::FObjectFinder<UStaticMesh> BodyMeshAsset(TEXT("/Engine/BasicShapes/Cube.Cube"));
    if (BodyMeshAsset.Succeeded())
    {
        AppearanceMesh->SetStaticMesh(BodyMeshAsset.Object);
    }

    DialogueLines = {
        FText::FromString(TEXT("The old road bends east, toward the river.")),
        FText::FromString(TEXT("Keep an eye on the ridgeline after dusk.")),
        FText::FromString(TEXT("A good smith can make a day's march feel shorter."))
    };
}

void ARiftboundAmbientAgent::BeginPlay()
{
    Super::BeginPlay();
    HomeLocation = GetActorLocation();
    MoveTarget = HomeLocation;
    TimeUntilNewTarget = FMath::FRandRange(1.0f, 4.0f);
}

void ARiftboundAmbientAgent::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if (HasAuthority())
    {
        MoveAgent(DeltaSeconds);
    }
}

void ARiftboundAmbientAgent::MoveAgent(float DeltaSeconds)
{
    TimeUntilNewTarget -= DeltaSeconds;
    const FVector Offset = MoveTarget - GetActorLocation();
    if (TimeUntilNewTarget <= 0.0f || Offset.SizeSquared2D() < 150.0f * 150.0f)
    {
        const FVector RandomOffset = FMath::VRand();
        MoveTarget = HomeLocation + FVector(RandomOffset.X, RandomOffset.Y, 0.0f) * FMath::FRandRange(250.0f, WanderRadius);
        TimeUntilNewTarget = FMath::FRandRange(4.0f, 9.0f);
    }

    const FVector Direction = (MoveTarget - GetActorLocation()).GetSafeNormal2D();
    AddMovementInput(Direction, 0.65f);
}

FText ARiftboundAmbientAgent::GetInteractionLine() const
{
    if (DialogueLines.IsEmpty())
    {
        return FText::FromString(Occupation.ToString());
    }
    return DialogueLines[FMath::RandRange(0, DialogueLines.Num() - 1)];
}

ARiftboundCreature::ARiftboundCreature()
{
    GetCharacterMovement()->MaxWalkSpeed = 310.0f;
    WanderRadius = 2800.0f;
    Occupation = TEXT("Wild creature");
    DialogueLines = { FText::FromString(TEXT("The creature watches you warily.")) };
}

void ARiftboundCreature::MoveAgent(float DeltaSeconds)
{
    APawn* PlayerPawn = nullptr;
    float ClosestDistanceSquared = FMath::Square(DetectionRadius);
    if (GetWorld())
    {
        for (FConstPlayerControllerIterator It = GetWorld()->GetPlayerControllerIterator(); It; ++It)
        {
            APlayerController* PlayerController = It->Get();
            APawn* Candidate = PlayerController ? PlayerController->GetPawn() : nullptr;
            if (!Candidate)
            {
                continue;
            }

            const float DistanceSquared = FVector::DistSquared2D(GetActorLocation(), Candidate->GetActorLocation());
            if (DistanceSquared < ClosestDistanceSquared)
            {
                ClosestDistanceSquared = DistanceSquared;
                PlayerPawn = Candidate;
            }
        }
    }

    if (PlayerPawn)
    {
        const float DistanceSquared = ClosestDistanceSquared;
        if (DistanceSquared <= FMath::Square(180.0f))
        {
            AttackCooldownRemaining -= DeltaSeconds;
            if (AttackCooldownRemaining <= 0.0f)
            {
                UGameplayStatics::ApplyDamage(
                    PlayerPawn,
                    8.0f,
                    GetController(),
                    this,
                    UDamageType::StaticClass());
                AttackCooldownRemaining = 1.5f;
            }
            return;
        }

        const FVector Direction = (PlayerPawn->GetActorLocation() - GetActorLocation()).GetSafeNormal2D();
        AddMovementInput(Direction, 1.0f);
        return;
    }
    Super::MoveAgent(DeltaSeconds);
}

float ARiftboundCreature::TakeDamage(
    float DamageAmount,
    FDamageEvent const& DamageEvent,
    AController* EventInstigator,
    AActor* DamageCauser)
{
    if (!HasAuthority() || DamageAmount <= 0.0f || Health <= 0.0f)
    {
        return 0.0f;
    }

    const float AppliedDamage = FMath::Min(Health, DamageAmount);
    Health -= AppliedDamage;
    if (Health <= 0.0f)
    {
        Destroy();
    }
    return AppliedDamage;
}

void ARiftboundCreature::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(ARiftboundCreature, Health);
}
