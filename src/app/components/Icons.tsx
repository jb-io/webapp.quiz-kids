/** All symbols as inline SVG, no icon package (A2). They inherit color and size from the text. */
import type { ReactNode, SVGProps } from 'react';

function icon(children: ReactNode) {
  return function Icon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg
        width="1.25em" height="1.25em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable={false} {...props}
      >
        {children}
      </svg>
    );
  };
}

export const IconHome = icon(<><path d="M3.5 11.5 12 4l8.5 7.5" /><path d="M6 10v9.5h12V10" /><path d="M10 19.5v-5h4v5" /></>);
export const IconSpeaker = icon(<><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11" /></>);
export const IconNext = icon(<path d="M4 12h15M12.5 5l7 7-7 7" />);
export const IconPlay = icon(<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />);
export const IconSwap = icon(<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" />);
export const IconAgain = icon(<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4" />);
export const IconFullscreen = icon(<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />);
export const IconSettings = icon(<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.4" /><circle cx="9" cy="17" r="2.4" /></>);
export const IconBackspace = icon(<><path d="M9 6h11v12H9l-6-6z" /><path d="m12.5 9.5 5 5M17.5 9.5l-5 5" /></>);
export const IconDownload = icon(<path d="M12 4v11M7.5 11 12 15.5 16.5 11M4 20h16" />);
export const IconUpload = icon(<path d="M12 16V5M7.5 9 12 4.5 16.5 9M4 20h16" />);
export const IconTrash = icon(<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />);
export const IconDown = icon(<path d="m6 9 6 6 6-6" />);
