using UnrealBuildTool;
using System.Collections.Generic;

public class RiftboundEditorTarget : TargetRules
{
    public RiftboundEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V4;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_3;
        ExtraModuleNames.Add("Riftbound");
    }
}
