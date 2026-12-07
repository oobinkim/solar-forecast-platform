import { type SVGProps } from "react";

type Props = SVGProps<SVGSVGElement>;

export function IconReset(props: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      {...props}
    >
      <g clipPath="url(#clip0_228_1336)">
        <path
          d="M23.5324 8.46683C21.599 6.5335 18.9457 5.3335 15.999 5.3335C10.1057 5.3335 5.3457 10.1068 5.3457 16.0002C5.3457 21.8935 10.1057 26.6668 15.999 26.6668C20.9724 26.6668 25.119 23.2668 26.3057 18.6668H23.5324C22.439 21.7735 19.479 24.0002 15.999 24.0002C11.5857 24.0002 7.99904 20.4135 7.99904 16.0002C7.99904 11.5868 11.5857 8.00016 15.999 8.00016C18.2124 8.00016 20.1857 8.92016 21.6257 10.3735L17.3324 14.6668H26.6657V5.3335L23.5324 8.46683Z"
          fill="currentColor"
        />
      </g>
      <defs>
        <clipPath id="clip0_228_1336">
          <rect width="32" height="32" fill="white" />
        </clipPath>
      </defs>
    </svg>
  );
}
