import React from "react";

interface PixelMascotProps {
  size?: number;
}

export const PixelMascot: React.FC<PixelMascotProps> = ({ size = 24 }) => {
  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        className="text-[#a855f7]"
        shapeRendering="crispEdges"
      >
        <rect x="5" y="4" width="2" height="2" />
        <rect x="15" y="4" width="2" height="2" />
        <rect x="7" y="6" width="8" height="2" />
        <rect x="4" y="8" width="14" height="2" />
        <rect x="3" y="10" width="16" height="2" />
        <rect x="6" y="10" width="2" height="2" fill="#0a0a0c" />
        <rect x="14" y="10" width="2" height="2" fill="#0a0a0c" />
        <rect x="3" y="12" width="16" height="2" />
        <rect x="9" y="12" width="4" height="1" fill="#0a0a0c" />
        <rect x="4" y="14" width="14" height="3" />
        <rect x="9" y="16" width="4" height="1" />
        <rect x="5" y="17" width="3" height="3" />
        <rect x="14" y="17" width="3" height="3" />
        <rect x="19" y="7" width="1" height="6" fill="#c084fc" />
        <rect x="20" y="5" width="2" height="2" fill="#e879f9" />
        <rect x="19" y="4" width="1" height="1" fill="#f5d0fe" />
        <rect x="22" y="6" width="1" height="1" fill="#f5d0fe" />
      </svg>
    </div>
  );
};
