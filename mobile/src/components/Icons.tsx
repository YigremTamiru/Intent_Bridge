/**
 * Icon Components
 *
 * Custom SVG icons for the Intent Bridge app.
 * Each icon represents an agent state or system element.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Rect, Line, Polygon } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// App Logo - The Intent Bridge symbol
// A bridge connecting two circles (human & machine) with flowing lines
export const LogoIcon: React.FC<IconProps> = ({ size = 48, color = '#3498db' }) => (
  <Svg width={size} height={size} viewBox="0 0 48 48">
    {/* Human circle */}
    <Circle cx="8" cy="24" r="6" fill={color} opacity={0.8} />
    {/* Machine circle */}
    <Circle cx="40" cy="24" r="6" fill={color} opacity={0.8} />
    {/* Bridge lines - the connection */}
    <Path
      d="M14 24 C 20 16, 28 16, 34 24"
      stroke={color}
      strokeWidth="2"
      fill="none"
    />
    <Path
      d="M14 24 C 20 32, 28 32, 34 24"
      stroke={color}
      strokeWidth="2"
      fill="none"
    />
    {/* Center diamond - the shared substrate */}
    <Polygon
      points="24,18 28,24 24,30 20,24"
      fill={color}
    />
  </Svg>
);

// Brain Icon - Thinking state
export const BrainIcon: React.FC<IconProps> = ({ size = 24, color = '#3498db' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 4C8 4 5 7 5 10C5 12 6 14 7 15V19C7 20 8 21 9 21H15C16 21 17 20 17 19V15C18 14 19 12 19 10C19 7 16 4 12 4Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <Path d="M9 10C9 10 10 11 12 11C14 11 15 10 15 10" stroke={color} strokeWidth="1.5" />
    <Path d="M9 14H15" stroke={color} strokeWidth="1.5" />
    <Circle cx="9" cy="8" r="1" fill={color} />
    <Circle cx="15" cy="8" r="1" fill={color} />
  </Svg>
);

// Lightning/Zap Icon - Executing state
export const ZapIcon: React.FC<IconProps> = ({ size = 24, color = '#9b59b6' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="13,2 3,14 12,14 11,22 21,10 12,10"
      fill={color}
    />
  </Svg>
);

// Search/Magnifying Glass Icon - Researching state
export const SearchIcon: React.FC<IconProps> = ({ size = 24, color = '#1abc9c' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth="2" />
    <Line x1="16" y1="16" x2="21" y2="21" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Git Branch Icon - Deciding state
export const BranchIcon: React.FC<IconProps> = ({ size = 24, color = '#f39c12' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="6" cy="6" r="3" stroke={color} strokeWidth="2" />
    <Circle cx="18" cy="6" r="3" stroke={color} strokeWidth="2" />
    <Circle cx="6" cy="18" r="3" stroke={color} strokeWidth="2" />
    <Path d="M6 9V15" stroke={color} strokeWidth="2" />
    <Path d="M6 9C6 12 9 15 15 15V9" stroke={color} strokeWidth="2" fill="none" />
  </Svg>
);

// Check Circle Icon - Completed state
export const CheckCircleIcon: React.FC<IconProps> = ({ size = 24, color = '#27ae60' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
    <Path d="M8 12L11 15L16 9" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// Clock Icon - Waiting state
export const ClockIcon: React.FC<IconProps> = ({ size = 24, color = '#95a5a6' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
    <Path d="M12 6V12L16 14" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Alert Circle Icon - Error state
export const AlertCircleIcon: React.FC<IconProps> = ({ size = 24, color = '#e74c3c' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
    <Line x1="12" y1="8" x2="12" y2="12" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Circle cx="12" cy="16" r="1" fill={color} />
  </Svg>
);

// Pause Circle Icon - Idle state
export const PauseCircleIcon: React.FC<IconProps> = ({ size = 24, color = '#95a5a6' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
    <Line x1="10" y1="9" x2="10" y2="15" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Line x1="14" y1="9" x2="14" y2="15" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

// Target Icon - Goal intent type
export const TargetIcon: React.FC<IconProps> = ({ size = 24, color = '#3498db' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
    <Circle cx="12" cy="12" r="6" stroke={color} strokeWidth="2" />
    <Circle cx="12" cy="12" r="2" fill={color} />
  </Svg>
);

// Shield Icon - Constraint intent type
export const ShieldIcon: React.FC<IconProps> = ({ size = 24, color = '#e74c3c' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3L4 7V12C4 16.5 7.5 20.5 12 21.5C16.5 20.5 20 16.5 20 12V7L12 3Z"
      stroke={color}
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </Svg>
);

// Eye Icon - Glassbox/Visibility
export const EyeIcon: React.FC<IconProps> = ({ size = 24, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2 12C2 12 5 5 12 5C19 5 22 12 22 12C22 12 19 19 12 19C5 19 2 12 2 12Z"
      stroke={color}
      strokeWidth="2"
    />
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="2" />
  </Svg>
);

// Alignment Icon - The bridge alignment indicator
export const AlignmentIcon: React.FC<IconProps & { alignment: number }> = ({
  size = 24,
  color = '#27ae60',
  alignment = 1
}) => {
  const fillHeight = 20 * alignment;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="4" y="2" width="16" height="20" rx="2" stroke={color} strokeWidth="2" />
      <Rect x="6" y={22 - fillHeight} width="12" height={fillHeight - 2} fill={color} opacity={0.6} />
    </Svg>
  );
};

// Icon map for dynamic rendering
export const Icons = {
  logo: LogoIcon,
  brain: BrainIcon,
  zap: ZapIcon,
  search: SearchIcon,
  'git-branch': BranchIcon,
  'check-circle': CheckCircleIcon,
  clock: ClockIcon,
  'alert-circle': AlertCircleIcon,
  'pause-circle': PauseCircleIcon,
  target: TargetIcon,
  shield: ShieldIcon,
  eye: EyeIcon,
  alignment: AlignmentIcon,
};

export type IconName = keyof typeof Icons;

// Dynamic Icon component
export const Icon: React.FC<IconProps & { name: IconName }> = ({ name, ...props }) => {
  const IconComponent = Icons[name];
  if (!IconComponent) return null;
  return <IconComponent {...props} />;
};

export default Icons;
