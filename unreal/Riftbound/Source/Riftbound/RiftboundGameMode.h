#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "RiftboundGameMode.generated.h"

UCLASS()
class RIFTBOUND_API ARiftboundGameMode : public AGameModeBase
{
    GENERATED_BODY()

public:
    ARiftboundGameMode();

protected:
    virtual void BeginPlay() override;
};
