#include "RiftboundPlayerCharacter.h"
#include "Riftbound.h"
#include "RiftboundAbilityComponent.h"
#include "RiftboundAmbientAgent.h"
#include "RiftboundCraftingComponent.h"
#include "RiftboundResourceNode.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/SpringArmComponent.h"
#include "Net/UnrealNetwork.h"
#include "UObject/ConstructorHelpers.h"

ARiftboundPlayerCharacter::ARiftboundPlayerCharacter()
{
    PrimaryActorTick.bCanEverTick = false;
    bReplicates = true;
    SetReplicateMovement(true);
    bUseControllerRotationYaw = false;
    GetCharacterMovement()->bOrientRotationToMovement = true;
    GetCharacterMovement()->MaxWalkSpeed = 420.0f;
    GetCharacterMovement()->JumpZVelocity = 560.0f;
    GetCharacterMovement()->AirControl = 0.35f;

    CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
    CameraBoom->SetupAttachment(GetCapsuleComponent());
    CameraBoom->TargetArmLength = 340.0f;
    CameraBoom->SetRelativeLocation(FVector(0.0f, 0.0f, 60.0f));
    CameraBoom->bUsePawnControlRotation = true;
    CameraBoom->bEnableCameraLag = true;
    CameraBoom->CameraLagSpeed = 12.0f;
    CameraBoom->bDoCollisionTest = true;

    ThirdPersonCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("ThirdPersonCamera"));
    ThirdPersonCamera->SetupAttachment(CameraBoom);
    ThirdPersonCamera->bUsePawnControlRotation = false;
    ThirdPersonCamera->SetActive(true);

    FirstPersonCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FirstPersonCamera"));
    FirstPersonCamera->SetupAttachment(GetCapsuleComponent());
    FirstPersonCamera->SetRelativeLocation(FVector(12.0f, 0.0f, 66.0f));
    FirstPersonCamera->bUsePawnControlRotation = true;
    FirstPersonCamera->SetActive(false);

    TorsoMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("TorsoPreview"));
    TorsoMesh->SetupAttachment(GetCapsuleComponent());
    TorsoMesh->SetRelativeLocation(FVector(0.0f, 0.0f, -8.0f));
    TorsoMesh->SetRelativeScale3D(FVector(0.38f, 0.28f, 0.58f));
    TorsoMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

    HeadMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("HeadPreview"));
    HeadMesh->SetupAttachment(GetCapsuleComponent());
    HeadMesh->SetRelativeLocation(FVector(0.0f, 0.0f, 63.0f));
    HeadMesh->SetRelativeScale3D(FVector(0.24f, 0.24f, 0.30f));
    HeadMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

    static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeMesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereMesh(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if (CubeMesh.Succeeded())
    {
        TorsoMesh->SetStaticMesh(CubeMesh.Object);
    }
    if (SphereMesh.Succeeded())
    {
        HeadMesh->SetStaticMesh(SphereMesh.Object);
    }

    CraftingComponent = CreateDefaultSubobject<URiftboundCraftingComponent>(TEXT("Crafting"));
    AbilityComponent = CreateDefaultSubobject<URiftboundAbilityComponent>(TEXT("Abilities"));
}

void ARiftboundPlayerCharacter::BeginPlay()
{
    Super::BeginPlay();
    ApplyMovementTuning();

    if (HasAuthority() && CraftingComponent)
    {
        CraftingComponent->AddResource(TEXT("wood"), 18);
        CraftingComponent->AddResource(TEXT("stone"), 18);
        CraftingComponent->AddResource(TEXT("iron_ore"), 8);
        CraftingComponent->AddResource(TEXT("coal"), 5);
        CraftingComponent->AddResource(TEXT("iron_ingot"), 3);
        CraftingComponent->AddResource(TEXT("herb"), 6);
        CraftingComponent->AddResource(TEXT("crystal"), 4);
        CraftingComponent->AddResource(TEXT("hide"), 4);
        CraftingComponent->AddResource(TEXT("thread"), 2);
        CraftingComponent->AddResource(TEXT("mana"), 100);
        CraftingComponent->AddResource(TEXT("stamina"), 100);
    }
}

void ARiftboundPlayerCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
    Super::SetupPlayerInputComponent(PlayerInputComponent);
    PlayerInputComponent->BindAxis(TEXT("MoveForward"), this, &ARiftboundPlayerCharacter::MoveForward);
    PlayerInputComponent->BindAxis(TEXT("MoveRight"), this, &ARiftboundPlayerCharacter::MoveRight);
    PlayerInputComponent->BindAxis(TEXT("Turn"), this, &APawn::AddControllerYawInput);
    PlayerInputComponent->BindAxis(TEXT("LookUp"), this, &APawn::AddControllerPitchInput);
    PlayerInputComponent->BindAction(TEXT("Jump"), IE_Pressed, this, &ACharacter::Jump);
    PlayerInputComponent->BindAction(TEXT("Jump"), IE_Released, this, &ACharacter::StopJumping);
    PlayerInputComponent->BindAction(TEXT("TogglePerspective"), IE_Pressed, this, &ARiftboundPlayerCharacter::TogglePerspective);
    PlayerInputComponent->BindAction(TEXT("MovementProfile"), IE_Pressed, this, &ARiftboundPlayerCharacter::CycleMovementProfile);
    PlayerInputComponent->BindAction(TEXT("Sprint"), IE_Pressed, this, &ARiftboundPlayerCharacter::StartSprinting);
    PlayerInputComponent->BindAction(TEXT("Sprint"), IE_Released, this, &ARiftboundPlayerCharacter::StopSprinting);
    PlayerInputComponent->BindAction(TEXT("Interact"), IE_Pressed, this, &ARiftboundPlayerCharacter::Interact);
    PlayerInputComponent->BindAction(TEXT("PrimaryAbility"), IE_Pressed, this, &ARiftboundPlayerCharacter::UsePrimaryAbility);
    PlayerInputComponent->BindAction(TEXT("HealingAbility"), IE_Pressed, this, &ARiftboundPlayerCharacter::UseHealingAbility);
    PlayerInputComponent->BindAction(TEXT("MobilityAbility"), IE_Pressed, this, &ARiftboundPlayerCharacter::UseMobilityAbility);
    PlayerInputComponent->BindAction(TEXT("CooldownAbility"), IE_Pressed, this, &ARiftboundPlayerCharacter::UseCooldownAbility);
    PlayerInputComponent->BindAction(TEXT("SmeltIron"), IE_Pressed, this, &ARiftboundPlayerCharacter::SmeltIronIngot);
    PlayerInputComponent->BindAction(TEXT("BrewPotion"), IE_Pressed, this, &ARiftboundPlayerCharacter::CraftHealthPotion);
    PlayerInputComponent->BindAction(TEXT("CraftArmor"), IE_Pressed, this, &ARiftboundPlayerCharacter::CraftLeatherArmor);
    PlayerInputComponent->BindAction(TEXT("CraftRune"), IE_Pressed, this, &ARiftboundPlayerCharacter::CraftEmberRune);
    PlayerInputComponent->BindAction(TEXT("BuildStructure"), IE_Pressed, this, &ARiftboundPlayerCharacter::PlaceTimberWall);
    PlayerInputComponent->BindAction(TEXT("Craft"), IE_Pressed, this, &ARiftboundPlayerCharacter::CraftStarterWeapon);
}

void ARiftboundPlayerCharacter::TogglePerspective()
{
    bFirstPerson = !bFirstPerson;
    FirstPersonCamera->SetActive(bFirstPerson);
    ThirdPersonCamera->SetActive(!bFirstPerson);
    HeadMesh->SetHiddenInGame(bFirstPerson);
}

void ARiftboundPlayerCharacter::CycleMovementProfile()
{
    switch (MovementProfile)
    {
    case ERiftboundMovementProfile::Balanced:
        MovementProfile = ERiftboundMovementProfile::Agile;
        break;
    case ERiftboundMovementProfile::Agile:
        MovementProfile = ERiftboundMovementProfile::Armored;
        break;
    case ERiftboundMovementProfile::Armored:
        MovementProfile = ERiftboundMovementProfile::Stealth;
        break;
    default:
        MovementProfile = ERiftboundMovementProfile::Balanced;
        break;
    }
    ApplyMovementTuning();
    ServerSetMovementProfile(MovementProfile, bIsSprinting);
}

void ARiftboundPlayerCharacter::SetSprinting(bool bNewSprinting)
{
    bIsSprinting = bNewSprinting && MovementProfile != ERiftboundMovementProfile::Stealth;
    ApplyMovementTuning();
    ServerSetMovementProfile(MovementProfile, bIsSprinting);
}

void ARiftboundPlayerCharacter::UsePrimaryAbility()
{
    CastAbility(TEXT("spell.rift_bolt"));
}

void ARiftboundPlayerCharacter::CastAbility(FName AbilityId)
{
    if (!AbilityComponent)
    {
        return;
    }

    FText Failure;
    if (!AbilityComponent->TryUseAbility(AbilityId, Failure) && GEngine)
    {
        GEngine->AddOnScreenDebugMessage(-1, 2.0f, FColor::Orange, Failure.ToString());
    }
}

void ARiftboundPlayerCharacter::Interact()
{
    APlayerController* PlayerController = Cast<APlayerController>(GetController());
    if (!PlayerController)
    {
        return;
    }

    FVector ViewLocation;
    FRotator ViewRotation;
    PlayerController->GetPlayerViewPoint(ViewLocation, ViewRotation);
    const FVector TraceEnd = ViewLocation + ViewRotation.Vector() * 500.0f;
    FCollisionQueryParams QueryParams(SCENE_QUERY_STAT(RiftboundInteract), true, this);
    FHitResult Hit;
    if (!GetWorld()->LineTraceSingleByChannel(Hit, ViewLocation, TraceEnd, ECC_Visibility, QueryParams))
    {
        return;
    }

    if (ARiftboundResourceNode* ResourceNode = Cast<ARiftboundResourceNode>(Hit.GetActor()))
    {
        if (HasAuthority())
        {
            ResourceNode->Harvest(this);
        }
        else
        {
            ServerHarvestResource(ResourceNode);
        }
        return;
    }

    if (ARiftboundAmbientAgent* Agent = Cast<ARiftboundAmbientAgent>(Hit.GetActor()))
    {
        if (GEngine)
        {
            GEngine->AddOnScreenDebugMessage(-1, 4.0f, FColor::White, Agent->GetInteractionLine().ToString());
        }
    }
}

void ARiftboundPlayerCharacter::PlaceTimberWall()
{
    if (HasAuthority())
    {
        PlaceStructureAuthoritative();
    }
    else
    {
        ServerPlaceTimberWall();
    }
}

float ARiftboundPlayerCharacter::RestoreHealth(float Amount)
{
    if (!HasAuthority() || Amount <= 0.0f)
    {
        return 0.0f;
    }

    const float PreviousHealth = Health;
    Health = FMath::Min(100.0f, Health + Amount);
    return Health - PreviousHealth;
}

float ARiftboundPlayerCharacter::TakeDamage(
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
    return AppliedDamage;
}

void ARiftboundPlayerCharacter::ServerPlaceTimberWall_Implementation()
{
    PlaceStructureAuthoritative();
}

void ARiftboundPlayerCharacter::PlaceStructureAuthoritative()
{
    if (!HasAuthority() || !CraftingComponent)
    {
        return;
    }

    const FVector Forward = GetActorForwardVector();
    const FVector Target = GetActorLocation() + Forward * 300.0f;
    FHitResult GroundHit;
    const FVector TraceStart = Target + FVector(0.0f, 0.0f, 1000.0f);
    const FVector TraceEnd = Target - FVector(0.0f, 0.0f, 2000.0f);
    if (!GetWorld()->LineTraceSingleByChannel(GroundHit, TraceStart, TraceEnd, ECC_Visibility))
    {
        return;
    }

    UStaticMesh* Cube = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cube.Cube"));
    if (!Cube)
    {
        return;
    }

    FText Failure;
    if (!CraftingComponent->TryBuild(TEXT("build.wall.wood"), Failure))
    {
        if (GEngine)
        {
            GEngine->AddOnScreenDebugMessage(-1, 3.0f, FColor::Orange, Failure.ToString());
        }
        return;
    }
    if (!CraftingComponent->ConsumeItem(TEXT("structure.wood_wall"), 1))
    {
        UE_LOG(LogTemp, Error, TEXT("Built wall output was missing from inventory."));
        return;
    }

    AStaticMeshActor* Wall = GetWorld()->SpawnActor<AStaticMeshActor>(
        GroundHit.ImpactPoint + FVector(0.0f, 0.0f, 75.0f),
        GetActorRotation());
    if (!Wall || !Cube)
    {
        CraftingComponent->AddResource(TEXT("structure.wood_wall"), 1);
        return;
    }

    Wall->SetReplicates(true);
    Wall->GetStaticMeshComponent()->SetIsReplicated(true);
    Wall->GetStaticMeshComponent()->SetMobility(EComponentMobility::Movable);
    Wall->GetStaticMeshComponent()->SetStaticMesh(Cube);
    Wall->SetActorScale3D(FVector(1.5f, 0.18f, 1.5f));
}

void ARiftboundPlayerCharacter::ServerHarvestResource_Implementation(ARiftboundResourceNode* ResourceNode)
{
    if (!ResourceNode || FVector::DistSquared(GetActorLocation(), ResourceNode->GetActorLocation()) > FMath::Square(400.0f))
    {
        return;
    }

    FCollisionQueryParams QueryParams(SCENE_QUERY_STAT(RiftboundHarvest), true, this);
    FHitResult Hit;
    const FVector Start = GetActorLocation() + FVector(0.0f, 0.0f, 60.0f);
    if (GetWorld()->LineTraceSingleByChannel(Hit, Start, ResourceNode->GetActorLocation(), ECC_Visibility, QueryParams)
        && Hit.GetActor() == ResourceNode)
    {
        ResourceNode->Harvest(this);
    }
}

void ARiftboundPlayerCharacter::ServerSetMovementProfile_Implementation(
    ERiftboundMovementProfile Profile,
    bool bNewSprinting)
{
    MovementProfile = Profile;
    bIsSprinting = bNewSprinting && Profile != ERiftboundMovementProfile::Stealth;
    ApplyMovementTuning();
}

void ARiftboundPlayerCharacter::MoveForward(float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
    {
        const FRotator YawRotation(0.0f, Controller->GetControlRotation().Yaw, 0.0f);
        AddMovementInput(FRotationMatrix(YawRotation).GetUnitAxis(EAxis::X), Value);
    }
}

void ARiftboundPlayerCharacter::MoveRight(float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
    {
        const FRotator YawRotation(0.0f, Controller->GetControlRotation().Yaw, 0.0f);
        AddMovementInput(FRotationMatrix(YawRotation).GetUnitAxis(EAxis::Y), Value);
    }
}

void ARiftboundPlayerCharacter::StartSprinting()
{
    SetSprinting(true);
}

void ARiftboundPlayerCharacter::StopSprinting()
{
    SetSprinting(false);
}

void ARiftboundPlayerCharacter::CraftStarterWeapon()
{
    if (CraftingComponent)
    {
        CraftingComponent->RequestCraft(TEXT("weapon.iron_sword"));
    }
}

void ARiftboundPlayerCharacter::CraftHealthPotion()
{
    if (CraftingComponent)
    {
        CraftingComponent->RequestCraft(TEXT("potion.health"));
    }
}

void ARiftboundPlayerCharacter::CraftLeatherArmor()
{
    if (CraftingComponent)
    {
        CraftingComponent->RequestCraft(TEXT("armor.leather"));
    }
}

void ARiftboundPlayerCharacter::CraftEmberRune()
{
    if (CraftingComponent)
    {
        CraftingComponent->RequestCraft(TEXT("rune.fire"));
    }
}

void ARiftboundPlayerCharacter::SmeltIronIngot()
{
    if (CraftingComponent)
    {
        CraftingComponent->RequestCraft(TEXT("ingot.iron"));
    }
}

void ARiftboundPlayerCharacter::UseHealingAbility()
{
    CastAbility(TEXT("spell.mending_light"));
}

void ARiftboundPlayerCharacter::UseMobilityAbility()
{
    CastAbility(TEXT("spell.dreamstep"));
}

void ARiftboundPlayerCharacter::UseCooldownAbility()
{
    CastAbility(TEXT("spell.second_hand"));
}

void ARiftboundPlayerCharacter::ApplyMovementTuning()
{
    float BaseSpeed = 420.0f;
    float Acceleration = 2048.0f;
    switch (MovementProfile)
    {
    case ERiftboundMovementProfile::Agile:
        BaseSpeed = 510.0f;
        Acceleration = 2600.0f;
        break;
    case ERiftboundMovementProfile::Armored:
        BaseSpeed = 330.0f;
        Acceleration = 1500.0f;
        break;
    case ERiftboundMovementProfile::Stealth:
        BaseSpeed = 230.0f;
        Acceleration = 1700.0f;
        break;
    default:
        break;
    }

    GetCharacterMovement()->MaxWalkSpeed = BaseSpeed * (bIsSprinting ? 1.35f : 1.0f);
    GetCharacterMovement()->MaxAcceleration = Acceleration;
}

void ARiftboundPlayerCharacter::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(ARiftboundPlayerCharacter, MovementProfile);
    DOREPLIFETIME(ARiftboundPlayerCharacter, bIsSprinting);
    DOREPLIFETIME(ARiftboundPlayerCharacter, Health);
}
