import type { SVGProps } from "react";

/* Small stroke icons in the place of the Hugeicons packages, so Prompt Bar needs no extra install. */
export type IconSvgElement = keyof typeof PATHS;

const PATHS = {
  ArrowDown01Icon: <path d="M6 9l6 6 6-6" />,
  Attachment01Icon: <path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8" />,
  Calendar03Icon: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>,
  Cancel01Icon: <path d="M6 6l12 12M18 6L6 18" />,
  ChartLineData01Icon: <path d="M3.5 3.5v17h17M7 15l4-4 3 3 5-6" />,
  File02Icon: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  Globe02Icon: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  HelpCircleIcon: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" /></>,
  Mail01Icon: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 7l8.5 6 8.5-6" /></>,
  Mic01Icon: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>,
  PlusSignIcon: <path d="M12 5v14M5 12h14" />,
  SparklesIcon: <path d="M10 4l1.8 4.6L16.5 10l-4.7 1.4L10 16l-1.8-4.6L3.5 10l4.7-1.4zM18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9z" />,
  Tick02Icon: <path d="M5 12.5l4.5 4.5L19 7" />,
};

export const ArrowDown01Icon: IconSvgElement = "ArrowDown01Icon";
export const Attachment01Icon: IconSvgElement = "Attachment01Icon";
export const Calendar03Icon: IconSvgElement = "Calendar03Icon";
export const Cancel01Icon: IconSvgElement = "Cancel01Icon";
export const ChartLineData01Icon: IconSvgElement = "ChartLineData01Icon";
export const File02Icon: IconSvgElement = "File02Icon";
export const Globe02Icon: IconSvgElement = "Globe02Icon";
export const HelpCircleIcon: IconSvgElement = "HelpCircleIcon";
export const Mail01Icon: IconSvgElement = "Mail01Icon";
export const Mic01Icon: IconSvgElement = "Mic01Icon";
export const PlusSignIcon: IconSvgElement = "PlusSignIcon";
export const SparklesIcon: IconSvgElement = "SparklesIcon";
export const Tick02Icon: IconSvgElement = "Tick02Icon";

type Props = { icon: IconSvgElement; size?: number; strokeWidth?: number } & Omit<SVGProps<SVGSVGElement>, "ref">;

export function HugeiconsIcon({ icon, size = 20, strokeWidth = 1.8, ...rest }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {PATHS[icon]}
    </svg>
  );
}
