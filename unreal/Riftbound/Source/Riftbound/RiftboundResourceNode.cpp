#include "RiftboundResourceNode.h"
#include "RiftboundCraftingComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Net/UnrealNetwork.h"
#include "UObject/ConstructorHelpers.h"

ARiftboundResourceNode::ARiftboundResourceNode()
{
    bReplicates = true;
    SetReplicateMovement(false);

    Mesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("ResourceMesh"));
    SetRootComponent(Mesh);
    Mesh->SetCollisionProfileName(TEXT("BlockAll"));

    static ConstructorHelpers::FObjectFinder<UStaticMesh> CrystalMesh(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if (CrystalMesh.Succeeded())
    {
        Mesh->SetStaticMesh(CrystalMesh.Object);
    }
}

void ARiftboundResourceNode::BeginPlay()
{
    Super::BeginPlay();
    ApplyAppearance();
}

void ARiftboundResourceNode::Configure(FName InResourceId, int32 InAmount)
{
    if (!HasAuthority() || InResourceId.IsNone() || InAmount <= 0)
    {
        return;
    }
    ResourceId = InResourceId;
    Remaining = InAmount;
    ApplyAppearance();
    ForceNetUpdate();
}

bool ARiftboundResourceNode::Harvest(AActor* Harvester)
{
    if (!HasAuthority() || !Harvester || FVector::DistSquared(Harvester->GetActorLocation(), GetActorLocation()) > FMath::Square(400.0f))
    {
        return false;
    }

    URiftboundCraftingComponent* Crafting = Harvester->FindComponentByClass<URiftboundCraftingComponent>();
    if (!Crafting || Remaining <= 0 || !Crafting->AddResource(ResourceId, 2))
    {
        return false;
    }

    --Remaining;
    if (Remaining == 0)
    {
        Destroy();
    }
    else
    {
        ForceNetUpdate();
    }
    return true;
}

void ARiftboundResourceNode::OnRep_ResourceId()
{
    ApplyAppearance();
}

void ARiftboundResourceNode::ApplyAppearance()
{
    if (!Mesh)
    {
        return;
    }

    FLinearColor Color(0.3f, 0.6f, 0.35f);
    float Scale = 1.0f;
    if (ResourceId == TEXT("stone"))
    {
        Color = FLinearColor(0.35f, 0.37f, 0.36f);
        Scale = 1.3f;
    }
    else if (ResourceId == TEXT("iron_ore"))
    {
        Color = FLinearColor(0.34f, 0.23f, 0.18f);
        Scale = 0.95f;
    }
    else if (ResourceId == TEXT("herb"))
    {
        Color = FLinearColor(0.14f, 0.44f, 0.2f);
        Scale = 0.65f;
    }
    else if (ResourceId == TEXT("crystal"))
    {
        Color = FLinearColor(0.16f, 0.55f, 0.72f);
        Scale = 0.85f;
    }
    Mesh->SetRelativeScale3D(FVector(Scale));
    Mesh->SetRelativeLocation(FVector(0.0f, 0.0f, Scale * 50.0f));

    UMaterialInterface* BaseMaterial = LoadObject<UMaterialInterface>(
        nullptr,
        TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    if (BaseMaterial)
    {
        UMaterialInstanceDynamic* DynamicMaterial = UMaterialInstanceDynamic::Create(BaseMaterial, this);
        if (DynamicMaterial)
        {
            DynamicMaterial->SetVectorParameterValue(TEXT("Color"), Color);
            DynamicMaterial->SetVectorParameterValue(TEXT("BaseColor"), Color);
            Mesh->SetMaterial(0, DynamicMaterial);
        }
    }
}

void ARiftboundResourceNode::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
    Super::GetLifetimeReplicatedProps(OutLifetimeProps);
    DOREPLIFETIME(ARiftboundResourceNode, ResourceId);
    DOREPLIFETIME(ARiftboundResourceNode, Remaining);
}
