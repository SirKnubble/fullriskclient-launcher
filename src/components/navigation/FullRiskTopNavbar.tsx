"use client";

import { NotificationBell } from "../header/NotificationBell";
import { useThemeStore } from "../../store/useThemeStore";
import { useMinecraftAuthStore } from "../../store/minecraft-auth-store";
import { Icon } from "@iconify/react";
import { useClipsStore } from "../../store/clips-store";
import { useNavigate } from "react-router-dom";
import { McRealButton } from "../header/McRealButton";

interface FullRiskTopNavbarProps {
  items: Array<{ id: string; label: string }>;
  activeItem?: string;
  onItemClick?: (id: string) => void;
}

export function FullRiskTopNavbar({
  items,
  activeItem,
  onItemClick,
}: FullRiskTopNavbarProps) {
  const { activeAccount } = useMinecraftAuthStore();
  const accentColor = useThemeStore((state) => state.accentColor);
  const clipsEnabled = useClipsStore((state) => state.enabled);
  const navigate = useNavigate();
  const renderNavButton = (
    item: { id: string; label: string },
    showDivider: boolean,
  ) => {
    const disabled =
      ["mods", "skins", "capes"].includes(item.id) && !activeAccount;
    const active = activeItem === item.id;

    return (
      <div key={item.id} className="flex items-center" data-tauri-drag-region>
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && onItemClick?.(item.id)}
          className="font-smallcaps text-2xl px-[20px] lowercase transition-all duration-150 disabled:opacity-15 disabled:cursor-default"
          style={{
            color: active ? accentColor.value : "#ffffff",
            textShadow: active ? "2px 2px rgba(0,0,0,0.9)" : undefined,
            transform: active ? "scaleX(1.15)" : undefined,
          }}
        >
          {item.label}
        </button>
        {showDivider && (
          <span
            className="font-smallcaps text-2xl text-white/80 px-[2px]"
            data-tauri-drag-region
          >
            |
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      className="h-[56px] border-b-[3px]"
      style={{
        borderColor: `${accentColor.value}80`,
        background:
          "linear-gradient(180deg, rgba(34,33,38,0.98) 0%, rgba(26,25,28,0.98) 100%)",
      }}
      data-tauri-drag-region
    >
      <div className="relative h-full w-full" data-tauri-drag-region>
        <div
          className="absolute inset-0 grid h-full items-center"
          style={{ gridTemplateColumns: "max-content minmax(0, 1fr)" }}
          data-tauri-drag-region
        >
          <div className="ml-8 flex h-10 items-center justify-center gap-0 rounded-sm bg-black/15 px-1 shadow-[0_3px_0_rgba(0,0,0,0.18)]">
            {clipsEnabled && (
              <button
                type="button"
                onClick={() => navigate("/clips")}
                className="flex h-10 w-10 items-center justify-center text-white/70 hover:text-white"
                aria-label="Clips"
              >
                <Icon icon="solar:videocamera-record-bold" className="h-5 w-5" />
              </button>
            )}
            <div className="[&>button]:p-0 [&>button]:h-10 [&>button]:w-10 [&>button]:flex [&>button]:items-center [&>button]:justify-center">
              <McRealButton />
            </div>
            <div className="[&>button]:p-0 [&>button]:h-10 [&>button]:w-10 [&>button]:flex [&>button]:items-center [&>button]:justify-center">
              <NotificationBell />
            </div>
          </div>
          <div
            className="flex h-full items-center justify-center gap-0 -translate-x-2"
            data-tauri-drag-region
          >
            {items.map((item, index) =>
              renderNavButton(item, index !== items.length - 1),
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
