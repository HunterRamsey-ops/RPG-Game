#include "RiftboundContentCatalog.h"

const TArray<FRiftboundAbilityDefinition>& FRiftboundContentCatalog::GetStarterAbilities()
{
    static const TArray<FRiftboundAbilityDefinition> Abilities = []()
    {
        const struct FSeedAbility
        {
            const TCHAR* Id;
            const TCHAR* Name;
            ERiftboundMagicSchool School;
            float Cost;
            float Power;
        } Seeds[] = {
            { TEXT("spell.cinder_bolt"), TEXT("Cinder Bolt"), ERiftboundMagicSchool::Pyromancy, 8.0f, 18.0f },
            { TEXT("spell.frost_lance"), TEXT("Frost Lance"), ERiftboundMagicSchool::Cryomancy, 9.0f, 16.0f },
            { TEXT("spell.storm_arc"), TEXT("Storm Arc"), ERiftboundMagicSchool::Stormcalling, 12.0f, 22.0f },
            { TEXT("spell.stonewake"), TEXT("Stonewake"), ERiftboundMagicSchool::Geomancy, 10.0f, 14.0f },
            { TEXT("spell.tidal_surge"), TEXT("Tidal Surge"), ERiftboundMagicSchool::Hydromancy, 10.0f, 17.0f },
            { TEXT("spell.gale_edge"), TEXT("Gale Edge"), ERiftboundMagicSchool::Aeromancy, 7.0f, 13.0f },
            { TEXT("spell.root_snare"), TEXT("Root Snare"), ERiftboundMagicSchool::Verdancy, 8.0f, 12.0f },
            { TEXT("spell.umbral_shard"), TEXT("Umbral Shard"), ERiftboundMagicSchool::Shadowcraft, 11.0f, 20.0f },
            { TEXT("spell.dawn_ray"), TEXT("Dawn Ray"), ERiftboundMagicSchool::Radiance, 9.0f, 16.0f },
            { TEXT("spell.mending_light"), TEXT("Mending Light"), ERiftboundMagicSchool::Restoration, 12.0f, 25.0f },
            { TEXT("spell.second_hand"), TEXT("Second Hand"), ERiftboundMagicSchool::Chronomancy, 14.0f, 3.0f },
            { TEXT("spell.gravity_well"), TEXT("Gravity Well"), ERiftboundMagicSchool::Graviturgy, 13.0f, 18.0f },
            { TEXT("spell.rune_burst"), TEXT("Rune Burst"), ERiftboundMagicSchool::Runecraft, 10.0f, 17.0f },
            { TEXT("spell.sanguine_mark"), TEXT("Sanguine Mark"), ERiftboundMagicSchool::Bloodcraft, 10.0f, 19.0f },
            { TEXT("spell.wisp_call"), TEXT("Wisp Call"), ERiftboundMagicSchool::Spiritcalling, 9.0f, 15.0f },
            { TEXT("spell.null_pulse"), TEXT("Null Pulse"), ERiftboundMagicSchool::Voidbinding, 12.0f, 21.0f },
            { TEXT("spell.dreamstep"), TEXT("Dreamstep"), ERiftboundMagicSchool::Dreamweaving, 11.0f, 600.0f },
            { TEXT("spell.rift_bolt"), TEXT("Rift Bolt"), ERiftboundMagicSchool::Riftcraft, 10.0f, 20.0f },
            { TEXT("skill.power_strike"), TEXT("Power Strike"), ERiftboundMagicSchool::Runecraft, 15.0f, 24.0f }
        };

        TArray<FRiftboundAbilityDefinition> Result;
        Result.Reserve(UE_ARRAY_COUNT(Seeds));
        for (const FSeedAbility& Seed : Seeds)
        {
            FRiftboundAbilityDefinition Ability;
            Ability.Id = FName(Seed.Id);
            Ability.Name = FText::FromString(Seed.Name);
            Ability.School = Seed.School;
            Ability.ResourceId = Ability.Id == TEXT("skill.power_strike") ? TEXT("stamina") : TEXT("mana");
            if (Ability.Id == TEXT("spell.mending_light"))
            {
                Ability.Effect = ERiftboundAbilityEffect::HealSelf;
            }
            else if (Ability.Id == TEXT("spell.second_hand"))
            {
                Ability.Effect = ERiftboundAbilityEffect::RefreshCooldowns;
            }
            else if (Ability.Id == TEXT("spell.dreamstep"))
            {
                Ability.Effect = ERiftboundAbilityEffect::Blink;
            }
            Ability.ResourceCost = Seed.Cost;
            Ability.Power = Seed.Power;
            Ability.bIsSpell = Ability.Id != TEXT("skill.power_strike");
            Result.Add(MoveTemp(Ability));
        }
        return Result;
    }();
    return Abilities;
}

FRiftboundWeaponDesign FRiftboundContentCatalog::RollWeapon(int32 Seed)
{
    static const TCHAR* Archetypes[] = {
        TEXT("Longsword"), TEXT("Spear"), TEXT("Warhammer"), TEXT("Shortbow"),
        TEXT("Staff"), TEXT("Dagger"), TEXT("Greataxe"), TEXT("Twinblades")
    };
    static const TCHAR* Materials[] = {
        TEXT("Iron"), TEXT("Steel"), TEXT("Mithril"), TEXT("Obsidian"),
        TEXT("Ashwood"), TEXT("Star-Iron"), TEXT("Bone"), TEXT("Crystal")
    };
    static const TCHAR* Affinities[] = {
        TEXT("Ember"), TEXT("Frost"), TEXT("Storm"), TEXT("Stone"), TEXT("Tide"),
        TEXT("Gale"), TEXT("Thorn"), TEXT("Umbral"), TEXT("Radiant"), TEXT("Rift")
    };
    static const TCHAR* Traits[] = {
        TEXT("Keen"), TEXT("Warden's"), TEXT("Wayfarer's"), TEXT("Whispering"),
        TEXT("Runed"), TEXT("Hollow"), TEXT("Dawnbound"), TEXT("Oathforged")
    };

    FRandomStream Random(Seed);
    FRiftboundWeaponDesign Design;
    Design.Seed = Seed;
    Design.Archetype = FName(Archetypes[Random.RandRange(0, UE_ARRAY_COUNT(Archetypes) - 1)]);
    Design.Material = FName(Materials[Random.RandRange(0, UE_ARRAY_COUNT(Materials) - 1)]);
    Design.Affinity = FName(Affinities[Random.RandRange(0, UE_ARRAY_COUNT(Affinities) - 1)]);
    Design.Trait = FName(Traits[Random.RandRange(0, UE_ARRAY_COUNT(Traits) - 1)]);
    return Design;
}

FText FRiftboundWeaponDesign::GetDisplayName() const
{
    return FText::FromString(FString::Printf(
        TEXT("%s %s %s %s"),
        *Trait.ToString(),
        *Affinity.ToString(),
        *Material.ToString(),
        *Archetype.ToString()));
}

TArray<FRiftboundAbilityDefinition> URiftboundContentLibrary::GetStarterAbilities()
{
    return FRiftboundContentCatalog::GetStarterAbilities();
}

FRiftboundWeaponDesign URiftboundContentLibrary::GenerateWeaponDesign(int32 Seed)
{
    return FRiftboundContentCatalog::RollWeapon(Seed);
}
