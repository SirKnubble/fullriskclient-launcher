import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";
import { useThemeStore } from "../../store/useThemeStore";
import { AdCaption, AdFrame, MAIN_AD_SLOT, useAdSize } from "./AdCard";
import { RailWidgetSlot } from "./widgets/RailWidgetSlot";
import { AdOptInWidget, useAskForAds } from "./AdOptInWidget";

const RAIL_BORDER = 2;
const AD_PADDING = 12;
const RAIL_GAP = 12;
const RAIL_SLOT = { width: 300, height: 250 };

interface RailSlot {
  target: HTMLElement | null;
  headerTarget: HTMLElement | null;
  setPanels: (update: (count: number) => number) => void;
}

const RailContext = createContext<RailSlot>({
  target: null,
  headerTarget: null,
  setPanels: () => {},
});

export function AdRailLayout({
  children,
  hideRail = false,
}: {
  children: ReactNode;
  hideRail?: boolean;
}) {
  const accentColor = useThemeStore((state) => state.accentColor);
  const uiStylePreset = useThemeStore((state) => state.uiStylePreset);
  const isFullRiskStyle = uiStylePreset === "fullrisk";
  const newsSectionWidth = useThemeStore((state) => state.newsSectionWidth);
  const setNewsSectionWidth = useThemeStore(
    (state) => state.setNewsSectionWidth,
  );
  const newsSectionHeight = useThemeStore((state) => state.newsSectionHeight);
  const setNewsSectionHeight = useThemeStore(
    (state) => state.setNewsSectionHeight,
  );
  const newsSectionCollapsed = useThemeStore(
    (state) => state.newsSectionCollapsed,
  );
  const setNewsSectionCollapsed = useThemeStore(
    (state) => state.setNewsSectionCollapsed,
  );
  const railAd = useAdSize(MAIN_AD_SLOT);
  const askForAds = useAskForAds();
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [headerTarget, setHeaderTarget] = useState<HTMLElement | null>(null);
  const [panels, setPanels] = useState(0);
  const [resizing, setResizing] = useState<
    "horizontal" | "vertical" | "corner" | null
  >(null);
  const railRef = useRef<HTMLElement>(null);
  const resizeStart = useRef({ x: 0, y: 0, width: 0, height: 0 });

  const railWidth = isFullRiskStyle
    ? newsSectionCollapsed
      ? 46
      : newsSectionWidth
    : RAIL_SLOT.width + AD_PADDING * 2 + RAIL_BORDER * 2;
  const railHeight = isFullRiskStyle
    ? newsSectionCollapsed
      ? 46
      : newsSectionHeight
    : undefined;
  const maxRailWidth = isFullRiskStyle
    ? Math.max(120, Math.min(520, window.innerWidth * 0.32))
    : railWidth;
  const maxRailHeight = isFullRiskStyle
    ? Math.max(360, window.innerHeight - 124 - RAIL_GAP * 2)
    : undefined;
  const compactRail =
    isFullRiskStyle && railHeight !== undefined && railHeight < 360;
  const railPadding = hideRail ? 0 : railWidth + RAIL_GAP;

  const finishResize = useCallback(() => setResizing(null), []);

  useLayoutEffect(() => {
    if (!resizing) return;

    const handleMove = (event: MouseEvent) => {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const railArea = railRef.current?.parentElement?.getBoundingClientRect();
      const maxWidth = Math.max(
        120,
        Math.min(520, (railArea?.width ?? viewportWidth) * 0.32),
      );
      const maxHeight = Math.max(
        360,
        (railArea?.height ?? viewportHeight) - RAIL_GAP * 2,
      );
      if (resizing === "horizontal") {
        setNewsSectionWidth(
          Math.min(
            maxWidth,
            resizeStart.current.width - (event.clientX - resizeStart.current.x),
          ),
        );
      } else if (resizing === "vertical") {
        setNewsSectionHeight(
          Math.min(
            maxHeight,
            resizeStart.current.height -
              (event.clientY - resizeStart.current.y),
          ),
        );
      } else {
        setNewsSectionWidth(
          Math.min(
            maxWidth,
            resizeStart.current.width - (event.clientX - resizeStart.current.x),
          ),
        );
        setNewsSectionHeight(
          Math.min(
            maxHeight,
            resizeStart.current.height -
              (event.clientY - resizeStart.current.y),
          ),
        );
      }
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", finishResize);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", finishResize);
    };
  }, [finishResize, resizing, setNewsSectionHeight, setNewsSectionWidth]);

  const startResize = (
    event: React.MouseEvent,
    mode: "horizontal" | "vertical" | "corner",
  ) => {
    event.preventDefault();
    resizeStart.current = {
      x: event.clientX,
      y: event.clientY,
      width: newsSectionWidth,
      height: newsSectionHeight,
    };
    setResizing(mode);
  };

  return (
    <RailContext.Provider value={{ target, headerTarget, setPanels }}>
      <div className="h-full flex flex-col">
        <div ref={setHeaderTarget} className="shrink-0" />
        <div
          data-page-area
          className="relative flex-1 min-h-0"
          style={{ ["--ad-rail-width" as string]: `${railPadding}px` }}
        >
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              paddingRight: isFullRiskStyle ? 0 : "var(--ad-rail-width)",
              zIndex: 10,
            }}
          >
            {children}
          </div>
          {!hideRail && (
            <aside
              ref={railRef}
              className="absolute z-30"
              style={
                isFullRiskStyle
                  ? {
                      right: RAIL_GAP,
                      bottom: RAIL_GAP,
                      width: Math.min(railWidth, maxRailWidth),
                      height: Math.min(railHeight ?? 0, maxRailHeight ?? 0),
                      transition: resizing
                        ? "none"
                        : "width 0.28s cubic-bezier(0.22,1,0.36,1), height 0.28s cubic-bezier(0.22,1,0.36,1), opacity 0.22s ease",
                    }
                  : {
                      top: RAIL_GAP,
                      right: RAIL_GAP,
                      bottom: RAIL_GAP,
                      width: railWidth,
                    }
              }
            >
              <div
                className={
                  isFullRiskStyle
                    ? "relative h-full flex flex-col overflow-hidden rounded-[26px] border backdrop-blur-[18px]"
                    : "relative h-full flex flex-col overflow-hidden rounded-lg border backdrop-blur-lg"
                }
                style={{
                  border: `${RAIL_BORDER}px solid ${accentColor.value}40`,
                  background: `linear-gradient(180deg, ${accentColor.value}1f, ${accentColor.value}0a), rgba(0, 0, 0, 0.3)`,
                  boxShadow: isFullRiskStyle
                    ? `0 24px 60px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.06), inset 0 0 0 1px ${accentColor.value}10`
                    : undefined,
                }}
              >
                {isFullRiskStyle && newsSectionCollapsed ? (
                  <button
                    type="button"
                    className="absolute inset-0 flex items-center justify-center rounded-full text-white/75 hover:text-white"
                    onClick={() => setNewsSectionCollapsed(false)}
                    title="Show news"
                  >
                    <Icon icon="solar:alt-arrow-up-bold" className="h-5 w-5" />
                  </button>
                ) : (
                  <>
                    {isFullRiskStyle && (
                      <div
                        className="absolute left-0 right-0 top-0 z-30 h-12 flex items-center justify-end px-3"
                        style={{
                          background:
                            "linear-gradient(180deg, rgba(10,10,16,0.72), transparent)",
                        }}
                      >
                        <div className="mr-auto flex min-w-0 items-center gap-2">
                          <Icon
                            icon="pixel:newspaper-solid"
                            className="h-6 w-6 shrink-0 text-white"
                          />
                          <h2 className="min-w-0 truncate font-smallcaps text-base text-white">
                            News
                          </h2>
                        </div>
                        <button
                          type="button"
                          className="flex h-8 w-8 items-center justify-center rounded-sm text-white/70 hover:text-white"
                          onClick={() => setNewsSectionCollapsed(true)}
                          title="Hide news"
                        >
                          <Icon
                            icon="solar:alt-arrow-down-bold"
                            className="h-5 w-5"
                          />
                        </button>
                      </div>
                    )}
                    <div
                      ref={setTarget}
                      className={
                        isFullRiskStyle
                          ? `min-h-0 flex flex-col gap-2 p-2.5 pt-12 overflow-y-auto custom-scrollbar ${compactRail ? "hidden" : "flex-1 basis-1/2"}`
                          : "flex-1 min-h-0 flex flex-col gap-2 p-2.5 overflow-y-auto custom-scrollbar"
                      }
                    >
                      {panels === 0 && null}
                    </div>
                    <div
                      className={
                        isFullRiskStyle
                          ? `min-h-0 flex flex-col gap-2 p-3 pt-0 border-t border-white/10 ${compactRail ? "flex-1" : "basis-1/2"}`
                          : "shrink-0 flex flex-col gap-2 p-3 pt-0"
                      }
                    >
                      {railAd ? (
                        <>
                          <AdFrame slot={MAIN_AD_SLOT} size={railAd} />
                          <AdCaption slot={MAIN_AD_SLOT} />
                        </>
                      ) : askForAds ? (
                        <AdOptInWidget {...RAIL_SLOT} />
                      ) : (
                        <RailWidgetSlot {...RAIL_SLOT} />
                      )}
                    </div>
                  </>
                )}
              </div>

              {isFullRiskStyle && !newsSectionCollapsed && (
                <>
                  <div
                    className="absolute left-0 right-0 top-0 h-4 cursor-ns-resize"
                    onMouseDown={(event) => startResize(event, "vertical")}
                  />
                  <div
                    className="absolute left-0 top-0 bottom-0 w-5 cursor-ew-resize"
                    onMouseDown={(event) => startResize(event, "horizontal")}
                  />
                  <div
                    className="absolute left-0 top-0 h-5 w-5 cursor-nw-resize"
                    onMouseDown={(event) => startResize(event, "corner")}
                  />
                </>
              )}
            </aside>
          )}
        </div>
      </div>
    </RailContext.Provider>
  );
}

export function RailPanel({ children }: { children: ReactNode }) {
  const { target, setPanels } = useContext(RailContext);

  useLayoutEffect(() => {
    setPanels((count) => count + 1);
    return () => setPanels((count) => count - 1);
  }, [setPanels]);

  return target ? createPortal(children, target) : null;
}

export function RailHeader({ children }: { children: ReactNode }) {
  const { headerTarget } = useContext(RailContext);
  return headerTarget ? createPortal(children, headerTarget) : null;
}
