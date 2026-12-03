using UnrealBuildTool;
using System.Collections.Generic;

public class RiftboundServerTarget : TargetRules
{
    public RiftboundServerTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Server;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("Riftbound");
    }
}
