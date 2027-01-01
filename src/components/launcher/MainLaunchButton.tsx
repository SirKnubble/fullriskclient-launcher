import type React from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@iconify/react";
import { cn } from "../../lib/utils";
import { LaunchState } from "../../store/launch-state-store";
import { Button } from "../ui/buttons/Button";
import { IconButton } from "../ui/buttons/IconButton";
import { RolloutIndicator } from "./RolloutIndicator";

import { useVersionSelectionStore } from "../../store/version-selection-store";
import { useProfileLaunch } from "../../hooks/useProfileLaunch";
import { useThemeStore } from "../../store/useThemeStore";
import { useProfileStore } from "../../store/profile-store";
import { ProfileSelectionModal } from "./ProfileSelectionModal";
import { resolveImagePath } from "../../services/profile-service";
import { convertFileSrc } from "@tauri-apps/api/core";

interface Version {
  id: string;
  label: string;
  icon?: string;
  isCustom?: boolean;
  profileId?: string;
}

interface MainLaunchButtonProps {
  versions?: Version[];
  defaultVersion?: string;
  className?: string;
  onVersionChange?: (version: string) => void;
  maxWidth?: string;
  selectedVersionLabel?: string;
  mainButtonWidth?: string;
  mainButtonHeight?: string;
}

export function MainLaunchButton({
  defaultVersion,
  className,
  onVersionChange,
  versions,
  maxWidth = "300px",
  selectedVersionLabel,
  mainButtonWidth,
  mainButtonHeight,
}: MainLaunchButtonProps) {
  const { t } = useTranslation();
  const accentColor = useThemeStore((state) => state.accentColor);
  const uiStylePreset = useThemeStore((state) => state.uiStylePreset);
  const isFullRiskStyle = uiStylePreset === "fullrisk";
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileBackdropUrl, setProfileBackdropUrl] = useState<string | null>(null);
  const [profileIconUrl, setProfileIconUrl] = useState<string | null>(null);
  const { profiles } = useProfileStore();
  // Local state for transient success message styling (can be further integrated if needed)
  const [transientSuccessActive, setTransientSuccessActive] = useState(false);

  const { selectedVersion, setSelectedVersion } = useVersionSelectionStore();

  // Use the profile launch hook for launch logic
  const { handleLaunch: hookHandleLaunch, isLaunching, statusMessage, launchState } = useProfileLaunch({
    profileId: selectedVersion,
    onLaunchSuccess: () => {
      setTransientSuccessActive(true);
      setTimeout(() => {
        setTransientSuccessActive(false);
      }, 3000);
    },
    onLaunchError: (error: string) => {
      console.error("Launch error:", error);
    },
  });


  // Get profile-specific launch state from hook
  const isButtonLaunching = isLaunching;
  const buttonStatusMessage = statusMessage;

  useEffect(() => {
    const currentStoreVersion = selectedVersion;
    const storeVersionIsValidInProps = versions?.some(
      (v) => v.id === currentStoreVersion
    );

    if (defaultVersion) {
      if (
        !storeVersionIsValidInProps ||
        currentStoreVersion !== defaultVersion
      ) {
        const defaultVersionPropIsValidInProps = versions?.some(
          (v) => v.id === defaultVersion
        );
        if (defaultVersionPropIsValidInProps) {
          setSelectedVersion(defaultVersion);
        } else if (versions && versions.length > 0) {
          setSelectedVersion(versions[0].id);
        } else {
          setSelectedVersion("");
        }
      }
    } else {
      if (!storeVersionIsValidInProps) {
        if (versions && versions.length > 0) {
          setSelectedVersion(versions[0].id);
        } else {
          setSelectedVersion("");
        }
      }
    }
  }, [defaultVersion, versions, selectedVersion, setSelectedVersion]);

  useEffect(() => {
    const selectedProfile = profiles.find((profile) => profile.id === selectedVersion) ?? null;
    const backgroundSource =
      selectedProfile?.background?.type === "image"
        ? selectedProfile.background.source
        : selectedProfile?.banner?.source;
    const iconSource = selectedProfile?.banner?.source ?? null;

    if (!selectedProfile) {
      setProfileBackdropUrl(null);
      setProfileIconUrl(null);
      return;
    }

    let isMounted = true;
    const resolveSource = async (source: typeof backgroundSource) => {
      if (!source) return null;
      try {
        const resolvedPath = await resolveImagePath(source, selectedProfile.id);
        if (!isMounted || !resolvedPath) return null;
        return ["absolutePath", "relativePath", "relativeProfile"].includes(source.type)
          ? convertFileSrc(resolvedPath)
          : resolvedPath;
      } catch {
        return null;
      }
    };

    void Promise.all([resolveSource(backgroundSource), resolveSource(iconSource)]).then(
      ([resolvedBackground, resolvedIcon]) => {
        if (!isMounted) return;
        setProfileBackdropUrl(resolvedBackground);
        setProfileIconUrl(resolvedIcon);
      },
    );

    return () => {
      isMounted = false;
    };
  }, [profiles, selectedVersion]);




  const handleLaunch = async () => {
    if (!selectedVersion) return;
    await hookHandleLaunch();
  };

  const handleOpenModal = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (isButtonLaunching) return;
    setIsProfileModalOpen(true);
  };

  const renderLaunchButtonContent = () => {
    const actionText = isButtonLaunching ? "Stop" : "Launch";

    let statusSubText: string | null | undefined = null;
    let statusTooltip: string | null | undefined = null;
    let statusColorClass = "opacity-85";

    if (transientSuccessActive && buttonStatusMessage === t('launch.starting')) {
      statusSubText = buttonStatusMessage;
      statusColorClass = "text-green-400";
    } else if (isButtonLaunching) {
      statusSubText = buttonStatusMessage || t("launch.launching");
      statusColorClass =
        buttonStatusMessage
          ? "opacity-90 text-white"
          : "opacity-75";
    } else if (buttonStatusMessage && launchState === LaunchState.ERROR) {
      statusSubText = t('launch.failed_short');
      statusTooltip = buttonStatusMessage;
      statusColorClass = "text-red-400";
    } else if (buttonStatusMessage) {
      statusSubText = buttonStatusMessage;
      statusColorClass = "opacity-85";
    }

    const displaySubText = statusSubText || selectedVersionLabel;
    return (
      <div
        className={cn(
          "w-full min-w-0 flex flex-col items-center justify-center leading-none",
          isFullRiskStyle ? "" : "-translate-y-[5px]",
        )}
      >
        <span
          className={cn(
            "text-center",
            isFullRiskStyle ? "text-4xl lowercase" : "text-3xl",
          )}
        >
          {actionText}
        </span>
        {displaySubText && (
          <span
            className={cn(
              "block max-w-full text-xs font-minecraft tracking-normal text-center normal-case whitespace-nowrap overflow-hidden text-ellipsis",
              isButtonLaunching ? "max-w-64" : "",
              statusColorClass
            )}
            style={isButtonLaunching ? { maxWidth: "16rem" } : undefined}
            title={
              statusTooltip ??
              (typeof displaySubText === "string" ? displaySubText : undefined)
            }
          >
            {displaySubText}
          </span>
        )}
      </div>
    );
  };

  const getButtonVariant = () => {
    if (isButtonLaunching) {
      return "destructive";
    }
    return "3d";
  };

  return (
    <div
      className={cn("relative flex flex-col justify-center", className)}
      style={{ maxWidth }}
    >
      {isFullRiskStyle ? (
        <div
          className={cn(
            "relative overflow-hidden rounded-[20px] border min-w-[320px]",
            mainButtonWidth,
            mainButtonHeight,
          )}
          style={{
            borderColor: isButtonLaunching
              ? "rgba(239,68,68,0.72)"
              : `${accentColor.value}d9`,
            backgroundColor: isButtonLaunching
              ? "rgba(85,18,18,0.9)"
              : accentColor.value,
            boxShadow: isButtonLaunching
              ? "0 18px 36px rgba(127,29,29,0.42), inset 0 1px 0 rgba(255,255,255,0.08)"
              : `0 8px 0 rgba(0,0,0,0.32), 0 16px 34px ${accentColor.shadowValue}, inset 0 1px 0 rgba(255,255,255,0.1)`,
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: isButtonLaunching
                ? "linear-gradient(90deg, rgba(71,14,14,0.96), rgba(95,22,22,0.88), rgba(95,22,22,0.42))"
                : `linear-gradient(90deg, ${accentColor.value}f5, ${accentColor.hoverValue}eb, ${accentColor.hoverValue}57)`,
            }}
          />
          {profileBackdropUrl && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-60"
              style={{ backgroundImage: `url(${profileBackdropUrl})` }}
            />
          )}
          <div className="relative z-10 flex h-full">
            <button
              type="button"
              onClick={handleLaunch}
              disabled={
                !selectedVersion ||
                (versions && versions.length === 0 && !selectedVersion)
              }
              className="flex flex-1 items-center justify-center gap-4 px-6 text-white transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {profileIconUrl && (
                <span className="flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-md border-2 border-white/35 bg-black/20 flex-shrink-0">
                  <img
                    src={profileIconUrl}
                    alt="Profile Icon"
                    className="h-full w-full object-cover image-pixelated"
                  />
                </span>
              )}
              {renderLaunchButtonContent()}
            </button>
            <button
              type="button"
              onClick={handleOpenModal}
              disabled={isButtonLaunching || !versions || versions.length === 0}
              className="flex w-[84px] items-center justify-center border-l border-white/12 text-white/90 transition-all duration-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={t('launcher.select_version')}
            >
              <Icon icon="solar:alt-arrow-down-bold" width="28" height="28" />
            </button>
          </div>
          <div className="absolute -top-2 -left-2 w-7 h-7 z-20 pointer-events-auto">
            <RolloutIndicator />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="launch-split flex items-center relative">
            <Button
              onClick={handleLaunch}
              disabled={
                !selectedVersion ||
                (versions && versions.length === 0 && !selectedVersion)
              }
              size="xl"
              icon={undefined}
              variant={getButtonVariant()}
              className={cn("flex-1", mainButtonWidth)}
              heightClassName={mainButtonHeight}
              contentClassName="min-w-0 max-w-full"
            >
              {renderLaunchButtonContent()}
            </Button>

            <IconButton
              onClick={handleOpenModal}
              disabled={isButtonLaunching || !versions || versions.length === 0}
              size="xl"
              className={mainButtonHeight}
              icon={
                <Icon icon="solar:alt-arrow-down-bold" width="24" height="24" />
              }
              variant={
                getButtonVariant() === "destructive" ? "destructive" : "3d"
              }
              aria-label={t('launcher.select_version')}
            />

            <div className="absolute -top-2 -left-2 w-7 h-7 z-10 pointer-events-auto">
              <RolloutIndicator />
            </div>
          </div>
        </div>
      )}
      <ProfileSelectionModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onVersionChange={(versionId) => {
          onVersionChange?.(versionId);
          setIsProfileModalOpen(false);
        }}
      />
    </div>
  );
}
