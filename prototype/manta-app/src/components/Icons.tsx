import type { CSSProperties } from "react";
import spriteSvg from "../assets/sprite.svg?raw";

export type IconName =
  | "archive"
  | "arrow-clockwise"
  | "arrow-square-out"
  | "arrow-up"
  | "arrow-up-right"
  | "arrows-down-up"
  | "arrows-in-simple"
  | "arrows-out-simple"
  | "bell"
  | "binoculars"
  | "book-open"
  | "calendar-blank"
  | "call-bell"
  | "caret-down"
  | "caret-left"
  | "caret-right"
  | "chat-circle"
  | "check"
  | "dot-outline"
  | "clock"
  | "code"
  | "copy"
  | "cube"
  | "desktop"
  | "device-mobile"
  | "dots-six-vertical"
  | "dots-three"
  | "download-simple"
  | "envelope-open"
  | "eye"
  | "file"
  | "file-text"
  | "folder"
  | "funnel-simple"
  | "gauge"
  | "gear"
  | "git-branch"
  | "git-merge"
  | "git-pull-request"
  | "globe"
  | "image"
  | "info"
  | "kanban"
  | "laptop"
  | "lightbulb"
  | "link"
  | "list"
  | "list-bullets"
  | "list-checks"
  | "lock"
  | "magnifying-glass"
  | "microphone"
  | "hand"
  | "shield-check"
  | "shield-warning"
  | "crosshair"
  | "minus"
  | "moon"
  | "palette"
  | "paperclip"
  | "pencil-simple"
  | "plug"
  | "plus"
  | "plus-minus"
  | "push-pin"
  | "push-pin-fill"
  | "question"
  | "rectangle"
  | "robot"
  | "shapes"
  | "share-network"
  | "shield"
  | "sidebar"
  | "sidebar-simple"
  | "sign-out"
  | "sliders-horizontal"
  | "sparkle"
  | "squares-four"
  | "stack"
  | "star"
  | "star-fill"
  | "stop-fill"
  | "sun"
  | "sun-horizon"
  | "terminal"
  | "thumbs-down"
  | "thumbs-up"
  | "trash"
  | "user"
  | "warning"
  | "wrench"
  | "x";

export function IconSprite() {
  return (
    <div
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: spriteSvg }}
    />
  );
}

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 16, className = "", style }: IconProps) {
  return (
    <svg
      className={className ? `cds-icon ${className}` : "cds-icon"}
      width={size}
      height={size}
      style={style}
      aria-hidden="true"
    >
      <use href={`#ph-${name}`} />
    </svg>
  );
}

interface SparkIconProps {
  size?: number;
  generating?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function SparkIcon({ size = 20, generating = false, className = "", style }: SparkIconProps) {
  return (
    <svg
      className={className ? `cds-spark-icon ${className}` : "cds-spark-icon"}
      width={size}
      height={size}
      data-state={generating ? "generating" : "idle"}
      style={style}
      aria-hidden="true"
    >
      <use href="#claude-classic-spark" />
    </svg>
  );
}
