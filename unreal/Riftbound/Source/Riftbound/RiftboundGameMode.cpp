#include "RiftboundGameMode.h"
#include "RiftboundPlayerCharacter.h"
#include "RiftboundWorldDirector.h"
#include "Engine/World.h"

ARiftboundGameMode::ARiftboundGameMode()
{
    DefaultPawnClass = ARiftboundPlayerCharacter::StaticClass();
}

void ARiftboundGameMode::BeginPlay()
{
    Super::BeginPlay();
    if (HasAuthority() && GetWorld())
    {
        GetWorld()->SpawnActor<ARiftboundWorldDirector>(FVector::ZeroVector, FRotator::ZeroRotator);
    }
}
