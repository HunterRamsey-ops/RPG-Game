#include "RiftboundWorldDirector.h"
#include "RiftboundAmbientAgent.h"
#include "RiftboundResourceNode.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/DirectionalLight.h"
#include "Engine/ExponentialHeightFog.h"
#include "Engine/SkyAtmosphere.h"
#include "Engine/SkyLight.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

ARiftboundWorldDirector::ARiftboundWorldDirector()
{
    PrimaryActorTick.bCanEverTick = false;
    bReplicates = true;

    SceneRoot = CreateDefaultSubobject<USceneComponent>(TEXT("SceneRoot"));
    SetRootComponent(SceneRoot);

    Ground = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Ground"));
    Ground->SetupAttachment(SceneRoot);
    Ground->SetRelativeLocation(FVector(0.0f, 0.0f, -200.0f));
    Ground->SetRelativeScale3D(FVector(3000.0f, 3000.0f, 2.0f));
    Ground->SetMobility(EComponentMobility::Static);
    Ground->SetIsReplicated(true);

    static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeMesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> CylinderMesh(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereMesh(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if (CubeMesh.Succeeded())
    {
        Ground->SetStaticMesh(CubeMesh.Object);
    }

    TreeTrunks = CreateDefaultSubobject<UHierarchicalInstancedStaticMeshComponent>(TEXT("TreeTrunks"));
    TreeTrunks->SetupAttachment(SceneRoot);
    TreeTrunks->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    if (CylinderMesh.Succeeded())
    {
        TreeTrunks->SetStaticMesh(CylinderMesh.Object);
    }

    TreeCanopies = CreateDefaultSubobject<UHierarchicalInstancedStaticMeshComponent>(TEXT("TreeCanopies"));
    TreeCanopies->SetupAttachment(SceneRoot);
    TreeCanopies->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    if (SphereMesh.Succeeded())
    {
        TreeCanopies->SetStaticMesh(SphereMesh.Object);
    }

    BoulderInstances = CreateDefaultSubobject<UHierarchicalInstancedStaticMeshComponent>(TEXT("Boulders"));
    BoulderInstances->SetupAttachment(SceneRoot);
    BoulderInstances->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    if (SphereMesh.Succeeded())
    {
        BoulderInstances->SetStaticMesh(SphereMesh.Object);
    }
}

void ARiftboundWorldDirector::BeginPlay()
{
    Super::BeginPlay();
    BuildBiome();
    if (GetNetMode() != NM_DedicatedServer)
    {
        SpawnAtmosphere();
    }
    if (HasAuthority())
    {
        SpawnWanderers();
    }
}

void ARiftboundWorldDirector::BuildBiome()
{
    if (TreeTrunks->GetInstanceCount() > 0)
    {
        return;
    }

    Ground->SetMaterial(0, MakeColorMaterial(FLinearColor(0.10f, 0.19f, 0.12f)));
    TreeTrunks->SetMaterial(0, MakeColorMaterial(FLinearColor(0.22f, 0.13f, 0.08f)));
    TreeCanopies->SetMaterial(0, MakeColorMaterial(FLinearColor(0.12f, 0.28f, 0.14f)));
    BoulderInstances->SetMaterial(0, MakeColorMaterial(FLinearColor(0.24f, 0.25f, 0.24f)));

    FRandomStream Random(74219);
    for (int32 Index = 0; Index < 160; ++Index)
    {
        const float X = Random.FRandRange(-38000.0f, 38000.0f);
        const float Y = Random.FRandRange(-38000.0f, 38000.0f);
        const float Height = Random.FRandRange(300.0f, 600.0f);
        const FVector Position(X, Y, -100.0f);

        TreeTrunks->AddInstance(FTransform(
            FRotator(0.0f, Random.FRandRange(0.0f, 360.0f), 0.0f),
            Position + FVector(0.0f, 0.0f, Height * 0.5f),
            FVector(0.10f, 0.10f, Height / 100.0f)));

        TreeCanopies->AddInstance(FTransform(
            FRotator::ZeroRotator,
            Position + FVector(0.0f, 0.0f, Height),
            FVector(1.5f, 1.5f, 2.0f)));

        if (Index % 4 == 0)
        {
            const float BoulderScaleZ = Random.FRandRange(0.5f, 1.2f);
            const FVector BoulderScale(
                Random.FRandRange(0.7f, 1.8f),
                Random.FRandRange(0.7f, 1.8f),
                BoulderScaleZ);
            const FVector BoulderPosition(
                X + Random.FRandRange(-250.0f, 250.0f),
                Y + Random.FRandRange(-250.0f, 250.0f),
                -100.0f + 50.0f * BoulderScaleZ);
            BoulderInstances->AddInstance(FTransform(
                FRotator(0.0f, Random.FRandRange(0.0f, 360.0f), 0.0f),
                BoulderPosition,
                BoulderScale));
        }
    }
}

void ARiftboundWorldDirector::SpawnAtmosphere()
{
    UWorld* World = GetWorld();
    if (!World)
    {
        return;
    }

    ADirectionalLight* Sun = World->SpawnActor<ADirectionalLight>(
        FVector(0.0f, 0.0f, 5000.0f),
        FRotator(-38.0f, -28.0f, 0.0f));
    if (Sun)
    {
        Sun->GetLightComponent()->SetIntensity(8.0f);
        Sun->GetLightComponent()->SetLightColor(FLinearColor(1.0f, 0.88f, 0.72f));
    }

    ASkyLight* SkyLight = World->SpawnActor<ASkyLight>(FVector::ZeroVector, FRotator::ZeroRotator);
    if (SkyLight)
    {
        SkyLight->GetLightComponent()->SetIntensity(1.0f);
        SkyLight->GetLightComponent()->RecaptureSky();
    }

    World->SpawnActor<ASkyAtmosphere>(FVector::ZeroVector, FRotator::ZeroRotator);
    AExponentialHeightFog* Fog = World->SpawnActor<AExponentialHeightFog>(FVector::ZeroVector, FRotator::ZeroRotator);
    if (Fog)
    {
        Fog->GetComponent()->SetFogDensity(0.006f);
        Fog->GetComponent()->SetFogInscatteringColor(FLinearColor(0.55f, 0.63f, 0.57f));
        Fog->GetComponent()->SetVolumetricFog(true);
    }
}

void ARiftboundWorldDirector::SpawnWanderers()
{
    UWorld* World = GetWorld();
    if (!World)
    {
        return;
    }

    FRandomStream Random(9301);
    for (int32 Index = 0; Index < 7; ++Index)
    {
        const FVector Location(
            Random.FRandRange(-2500.0f, 2500.0f),
            Random.FRandRange(-2500.0f, 2500.0f),
            100.0f);
        World->SpawnActor<ARiftboundAmbientAgent>(
            Location,
            FRotator::ZeroRotator,
            FActorSpawnParameters());
    }

    for (int32 Index = 0; Index < 4; ++Index)
    {
        const FVector Location(
            Random.FRandRange(-8000.0f, 8000.0f),
            Random.FRandRange(-8000.0f, 8000.0f),
            100.0f);
        World->SpawnActor<ARiftboundCreature>(
            Location,
            FRotator::ZeroRotator,
            FActorSpawnParameters());
    }

    const struct FResourceSeed
    {
        const TCHAR* Id;
        FVector Location;
        int32 Amount;
    } ResourceSeeds[] = {
        { TEXT("wood"), FVector(500.0f, 650.0f, -100.0f), 8 },
        { TEXT("stone"), FVector(850.0f, 200.0f, -100.0f), 8 },
        { TEXT("iron_ore"), FVector(-700.0f, 550.0f, -100.0f), 6 },
        { TEXT("herb"), FVector(-400.0f, -500.0f, -100.0f), 8 },
        { TEXT("crystal"), FVector(1100.0f, -650.0f, -100.0f), 5 },
        { TEXT("wood"), FVector(-1200.0f, 950.0f, -100.0f), 8 },
        { TEXT("stone"), FVector(1500.0f, 1300.0f, -100.0f), 8 },
        { TEXT("iron_ore"), FVector(-1600.0f, -1100.0f, -100.0f), 6 }
    };

    for (const FResourceSeed& Seed : ResourceSeeds)
    {
        if (ARiftboundResourceNode* Node = World->SpawnActor<ARiftboundResourceNode>(Seed.Location, FRotator::ZeroRotator))
        {
            Node->Configure(FName(Seed.Id), Seed.Amount);
        }
    }
}

UMaterialInterface* ARiftboundWorldDirector::MakeColorMaterial(const FLinearColor& Color)
{
    UMaterialInterface* BaseMaterial = LoadObject<UMaterialInterface>(
        nullptr,
        TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    if (!BaseMaterial)
    {
        return nullptr;
    }

    UMaterialInstanceDynamic* DynamicMaterial = UMaterialInstanceDynamic::Create(BaseMaterial, this);
    if (DynamicMaterial)
    {
        DynamicMaterial->SetVectorParameterValue(TEXT("Color"), Color);
        DynamicMaterial->SetVectorParameterValue(TEXT("BaseColor"), Color);
    }
    return DynamicMaterial;
}
