using UnrealBuildTool;
using System.Collections.Generic;

public class RiftboundTarget : TargetRules
{
    public RiftboundTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V4;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_3;
        ExtraModuleNames.Add("Riftbound");
    }
}
