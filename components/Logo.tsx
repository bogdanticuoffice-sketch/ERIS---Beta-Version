
import React from 'react';

interface LogoProps {
  size?: number;
}

const Logo: React.FC<LogoProps> = ({ size = 40 }) => {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 40 40" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      {/* Orbital monitoring arc */}
      <path 
        d="M4 20C4 11.1634 11.1634 4 20 4C28.8366 4 36 11.1634 36 20C36 28.8366 28.8366 36 20 36" 
        stroke="#6B7785" 
        strokeWidth="0.75" 
        strokeDasharray="2 2" 
        opacity="0.4"
      />
      
      {/* Intelligence Correlation Lines */}
      <path 
        d="M12 30L15 18L26 12L33 22L24 33L12 30" 
        stroke="#E6EDF3" 
        strokeWidth="1" 
        opacity="0.8"
      />
      <path 
        d="M15 18L33 22" 
        stroke="#E6EDF3" 
        strokeWidth="0.5" 
        opacity="0.4"
      />
      
      {/* Nodes */}
      <circle cx="12" cy="30" r="1.5" fill="#E6EDF3" />
      <circle cx="15" cy="18" r="1.5" fill="#E6EDF3" />
      
      {/* Detected Threat Node (Highlighted) */}
      <circle cx="26" cy="12" r="2.5" fill="#F29200" />
      
      <circle cx="33" cy="22" r="1.5" fill="#E6EDF3" />
      <circle cx="24" cy="33" r="1.5" fill="#E6EDF3" />
      
      {/* Muted background nodes for depth */}
      <circle cx="18" cy="8" r="1" fill="#E6EDF3" opacity="0.3" />
      <circle cx="30" cy="34" r="1" fill="#E6EDF3" opacity="0.3" />
    </svg>
  );
};

export default Logo;
