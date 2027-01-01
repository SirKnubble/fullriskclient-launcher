import { useEffect } from "react";
import { PLAY_RIG_OUTLINE } from "../launcher/PlayerRig";
import { accountDisplayName } from "../../lib/account";
import { NewsSection } from "../news/NewsSection";
import { RailPanel } from "../ads/AdRail";
import { ErrorMessage } from "../ui/ErrorMessage";
import { useMinecraftAuthStore } from "../../store/minecraft-auth-store";
import { useProfileStore } from "../../store/profile-store";
import { PlayerActionsDisplay } from "../launcher/PlayerActionsDisplay";
import { PlayRetroGrid } from "../effects/PlayRetroGrid";
// DISABLED: Snow effect (seasonal feature)
// import { SnowEffectToggle } from "../ui/SnowEffectToggle";
import { ReferralBanner } from "../ui/ReferralBanner";
import { setDiscordState } from "../../utils/discordRpc";
import { useTranslation } from "react-i18next";
import { useThemeStore } from "../../store/useThemeStore";


export function PlayTab() {
  const { t } = useTranslation();
  const uiStylePreset = useThemeStore((state) => state.uiStylePreset);
  const isFullRiskStyle = uiStylePreset === "fullrisk";
  const {
    profiles,
    selectedProfile: storeSelectedProfile,
    loading,
    error: profilesError,
    setSelectedProfile,
  } = useProfileStore();

  const { activeAccount } = useMinecraftAuthStore();

  useEffect(() => { setDiscordState("Idling"); }, []);

  useEffect(() => {
    if (!storeSelectedProfile && profiles.length > 0) {
      setSelectedProfile(profiles[0]);
    }
  }, [storeSelectedProfile, profiles, setSelectedProfile]);

  const handleVersionChange = (versionId: string) => {
    const profileToSelect = profiles.find((p) => p.id === versionId) || null;
    setSelectedProfile(profileToSelect);
  };

  const versions = profiles.map((profile) => ({
    id: profile.id,
    label: `${profile.name}`,
    icon: profile.loader === "vanilla" ? undefined : profile.loader,
    isCustom: profile.loader !== "vanilla",
    profileId: profile.id,
  }));


  return (
    <div className={isFullRiskStyle ? "h-full relative overflow-hidden" : "flex h-full relative"}>
      <div
        className={
          isFullRiskStyle
            ? "h-full flex flex-col items-center justify-center px-7 py-8 relative z-15"
            : "flex-grow flex flex-col items-center justify-center p-8 relative z-15"
        }
      >
        <PlayRetroGrid
          className="absolute inset-y-0 left-0 pointer-events-none"
          style={{ right: "calc(-1 * var(--ad-rail-width, 0px))" }}
        />

        {/* Referral Banner - Top Left */}
        <div className="absolute top-3 left-3 z-20">
          <ReferralBanner />
        </div>

        {/* <VersionInfo
          profileId={currentDisplayProfile?.id || ""}
          className="absolute top-6 left-6 z-10"
        /> */}

        <div
          className={
            isFullRiskStyle
              ? "relative z-10 w-full h-full flex items-center justify-center"
              : "relative z-10"
          }
        >
          {profilesError && !loading && (
            <ErrorMessage
              message={profilesError || t("common.unknown_error")}
            />
          )}

          <PlayerActionsDisplay
            displayMode="playerName"
            playerName={activeAccount ? accountDisplayName(activeAccount) : undefined}
            launchButtonDefaultVersion={
              storeSelectedProfile?.id || versions[0]?.id || ""
            }
            onLaunchVersionChange={handleVersionChange}
            launchButtonVersions={versions}
            className={isFullRiskStyle ? "w-full max-w-[1120px]" : ""}
            outline={PLAY_RIG_OUTLINE}
          />
        </div>
      </div>

      {isFullRiskStyle && (
        <RailPanel>
          <NewsSection />
        </RailPanel>
      )}
    </div>
  );
}
