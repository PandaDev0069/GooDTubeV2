import Ionicons from '@expo/vector-icons/Ionicons';

import { size as sizes } from '@/shared/theme/tokens';

/**
 * The icons the app uses: Ionicons, outline style only (M7.1). The list is closed so a new icon is
 * a deliberate choice; add one only where it makes a control clearer.
 */
export type IconName = 'play-circle-outline' | 'bar-chart-outline' | 'settings-outline';

/**
 * A decorative icon. It is hidden from screen readers: the control around it carries the label,
 * so an icon never replaces text for accessibility.
 */
export function Icon({
  name,
  color,
  size = sizes.icon,
}: {
  readonly name: IconName;
  readonly color: string;
  readonly size?: number;
}) {
  return (
    <Ionicons
      name={name}
      color={color}
      size={size}
      accessible={false}
      importantForAccessibility="no"
      accessibilityElementsHidden
    />
  );
}
