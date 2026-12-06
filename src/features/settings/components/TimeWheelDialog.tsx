import {
  memo,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type AccessibilityActionEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilledButton } from '@/shared/components/ui';
import { radius, space, type } from '@/shared/theme/tokens';
import { usePalette } from '@/shared/theme/usePalette';

import { moveAccessibilityFocus } from './accessibilityFocus';
import {
  clampIndex,
  dialogMetrics,
  HOUR_COUNT,
  indexForOffset,
  isAligned,
  joinMinuteOfDay,
  MINUTE_COUNT,
  offsetForIndex,
  splitMinuteOfDay,
  twoDigits,
  wheelLayout,
  type VisibleRows,
} from './timeWheel';

/** Outside momentum, a wheel is settled once no touch, drag or scroll event arrived for this long. */
export const WHEEL_QUIET_MS = 120;
/**
 * During momentum the wheel waits for the momentum-end event. Only if that never arrives does it
 * settle after this much quiet. A shorter wait let a slow JavaScript thread (development builds)
 * stop a fling halfway and snap it back to an outdated offset.
 */
export const WHEEL_MOMENTUM_FALLBACK_MS = 1000;
/** Dims the editor behind the dialog in both schemes. */
const SCRIM = 'rgba(0, 0, 0, 0.45)';
const MAX_CARD_WIDTH = 420;

interface WheelState {
  readonly value: number;
  readonly settled: boolean;
}

interface WheelHandle {
  /** Ends a touch or drag whose end event never arrived (Android); see `WheelColumn`. */
  readonly endInterruptedGesture: () => void;
}

/**
 * One shared dialog for the Start and End fields of the blocked-time editor (M7.4). Each opening
 * (`opening` changes) starts from `initialMinute` with its own temporary selection. Done reports
 * hour * 60 + minute once both wheels have come to rest; Cancel, Android Back and the iOS
 * accessibility escape gesture discard the selection. Nothing is written to storage here.
 */
export function TimeWheelDialog({
  visible,
  opening,
  title,
  initialMinute,
  onCancel,
  onDone,
}: {
  readonly visible: boolean;
  readonly opening: number;
  readonly title: string;
  readonly initialMinute: number;
  readonly onCancel: () => void;
  readonly onDone: (minuteOfDay: number) => void;
}) {
  const titleRef = useRef<TitleRef>(null);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      // Android: cover the whole window; the content keeps clear of the system bars itself.
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      // Move screen-reader focus into the dialog once it is presented.
      onShow={() => moveAccessibilityFocus(titleRef.current)}
    >
      <DialogBody
        key={opening}
        titleRef={titleRef}
        title={title}
        initialMinute={initialMinute}
        onCancel={onCancel}
        onDone={onDone}
      />
    </Modal>
  );
}

type TitleRef = ComponentRef<typeof Text>;

function DialogBody({
  titleRef,
  title,
  initialMinute,
  onCancel,
  onDone,
}: {
  readonly titleRef: RefObject<TitleRef | null>;
  readonly title: string;
  readonly initialMinute: number;
  readonly onCancel: () => void;
  readonly onDone: (minuteOfDay: number) => void;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  const layout = wheelLayout(height - insets.top - insets.bottom, fontScale);
  const [initial] = useState(() => splitMinuteOfDay(initialMinute));
  const [hour, setHour] = useState<WheelState>({ value: initial.hour, settled: true });
  const [minute, setMinute] = useState<WheelState>({ value: initial.minute, settled: true });
  const [confirming, setConfirming] = useState(false);
  const finished = useRef(false);
  const hourWheel = useRef<WheelHandle>(null);
  const minuteWheel = useRef<WheelHandle>(null);

  // Done waits for both wheels to rest, so a tap during a fling commits where the wheels stop.
  useEffect(() => {
    if (confirming && hour.settled && minute.settled && !finished.current) {
      finished.current = true;
      onDone(joinMinuteOfDay(hour.value, minute.value));
    }
  }, [confirming, hour, minute, onDone]);

  const confirm = () => {
    // Android forwards no touch to JavaScript while a wheel's scroll view handles a drag, so the
    // touch that pressed Done started a new gesture: any drag still marked on a wheel has ended.
    if (Platform.OS === 'android') {
      hourWheel.current?.endInterruptedGesture();
      minuteWheel.current?.endInterruptedGesture();
    }
    setConfirming(true);
  };

  const cancel = () => {
    if (!finished.current) {
      finished.current = true;
      onCancel();
    }
  };

  const card = (
    <View
      testID="time-wheel-dialog"
      accessibilityViewIsModal
      onAccessibilityEscape={cancel}
      style={[styles.card, { backgroundColor: palette.surface }]}
    >
      <Text
        ref={titleRef}
        accessibilityRole="header"
        style={[styles.title, { color: palette.text }]}
      >
        {title}
      </Text>
      <View style={styles.columns}>
        <WheelColumn
          ref={hourWheel}
          label="Hour"
          count={HOUR_COUNT}
          initialIndex={initial.hour}
          value={hour.value}
          rowHeight={layout.rowHeight}
          visibleRows={layout.visibleRows}
          onChange={(value, settled) => setHour({ value, settled })}
        />
        <WheelColumn
          ref={minuteWheel}
          label="Minute"
          count={MINUTE_COUNT}
          initialIndex={initial.minute}
          value={minute.value}
          rowHeight={layout.rowHeight}
          visibleRows={layout.visibleRows}
          onChange={(value, settled) => setMinute({ value, settled })}
        />
      </View>
      <View style={styles.buttons}>
        <View style={styles.button}>
          <FilledButton label="Cancel" variant="secondary" onPress={cancel} />
        </View>
        <View style={styles.button}>
          <FilledButton label="Done" onPress={confirm} />
        </View>
      </View>
    </View>
  );

  return (
    <View
      style={[
        styles.scrim,
        {
          paddingTop: insets.top + dialogMetrics.outerPadding,
          paddingBottom: insets.bottom + dialogMetrics.outerPadding,
          paddingLeft: insets.left + dialogMetrics.outerPadding,
          paddingRight: insets.right + dialogMetrics.outerPadding,
        },
      ]}
    >
      <OverflowScroll enabled={layout.overflow}>{card}</OverflowScroll>
    </View>
  );
}

/**
 * Lets the card scroll when even one wheel row does not fit, so the buttons stay reachable. It is
 * always rendered and only enabled when needed: wrapping the card only in the short layout
 * remounted both wheels at their opening values when a rotation or text size crossed the
 * threshold, while Done still applied the latest selection (M7.4 review).
 */
function OverflowScroll({
  enabled,
  children,
}: {
  readonly enabled: boolean;
  readonly children: ReactNode;
}) {
  return (
    <ScrollView
      testID="time-wheel-dialog-scroll"
      style={styles.overflow}
      contentContainerStyle={styles.overflowContent}
      scrollEnabled={enabled}
      showsVerticalScrollIndicator={enabled}
    >
      {children}
    </ScrollView>
  );
}

/**
 * A snapping column of zero-padded values with fixed ends. For screen readers the column is one
 * adjustable control ("Hour, 22") with increment and decrement actions; its rows are hidden.
 *
 * The wheel reports `settled` only when it is not touched or dragged, not in momentum, and the
 * offset rests on a row: at momentum end, or after `WHEEL_QUIET_MS` without events for a drag
 * released without momentum or a touch that stopped a fling. A wheel left between two rows is
 * snapped once; if that does not move it, the nearest value is taken.
 *
 * On Android a drag can end without any event: once the scroll view takes over a gesture, React
 * Native forwards no further touches of it to JavaScript, and the scroll view reports the end of
 * a drag only when the finger lifts, not when the system cancels the gesture (for example when
 * the notification shade opens). A later JavaScript touch start (on this wheel, or on Done) is
 * therefore a new gesture and clears a drag still marked from before.
 */
function WheelColumn({
  ref,
  label,
  count,
  initialIndex,
  value,
  rowHeight,
  visibleRows,
  onChange,
}: {
  readonly label: 'Hour' | 'Minute';
  readonly count: number;
  readonly initialIndex: number;
  readonly value: number;
  readonly rowHeight: number;
  readonly visibleRows: VisibleRows;
  readonly onChange: (value: number, settled: boolean) => void;
  readonly ref: RefObject<WheelHandle | null>;
}) {
  const palette = usePalette();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // The initial offset is applied once; changing `contentOffset` later would move the wheel.
  const [initialOffset] = useState(() => ({ x: 0, y: offsetForIndex(initialIndex, rowHeight) }));
  const offset = useRef(initialOffset.y);
  const reported = useRef<WheelState>({ value: initialIndex, settled: true });
  const touching = useRef(false);
  const dragging = useRef(false);
  const momentum = useRef(false);
  const snapped = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  const report = (next: number, settled: boolean) => {
    if (reported.current.value === next && reported.current.settled === settled) {
      return;
    }
    reported.current = { value: next, settled };
    onChange(next, settled);
  };

  const clearTimer = () => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const settle = () => {
    clearTimer();
    if (touching.current || dragging.current) {
      return;
    }
    // Reached only through the fallback timer: the momentum-end event did not arrive.
    momentum.current = false;
    const y = offset.current;
    const next = indexForOffset(y, rowHeight, count);
    if (!isAligned(y, rowHeight, count) && !snapped.current) {
      snapped.current = true;
      scrollRef.current?.scrollTo({ y: offsetForIndex(next, rowHeight), animated: true });
      schedule();
      return;
    }
    snapped.current = false;
    report(next, true);
  };

  const schedule = () => {
    clearTimer();
    timer.current = setTimeout(
      settle,
      momentum.current ? WHEEL_MOMENTUM_FALLBACK_MS : WHEEL_QUIET_MS,
    );
  };

  const moving = () => {
    report(indexForOffset(offset.current, rowHeight, count), false);
  };

  const readOffset = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  };

  const startTouch = () => {
    if (Platform.OS === 'android') {
      // A new gesture: a drag still marked here was interrupted without an end event.
      dragging.current = false;
    }
    // A touch stops any momentum on both platforms.
    touching.current = true;
    momentum.current = false;
    snapped.current = false;
    clearTimer();
    moving();
  };

  const endTouch = () => {
    touching.current = false;
    schedule();
  };

  useImperativeHandle(ref, () => ({
    endInterruptedGesture: () => {
      if (!touching.current && !dragging.current) {
        return;
      }
      touching.current = false;
      dragging.current = false;
      // Momentum still ends with its own event or its fallback; otherwise settle from here.
      if (!momentum.current) {
        settle();
      }
    },
  }));

  const adjust = (event: AccessibilityActionEvent) => {
    const { actionName } = event.nativeEvent;
    const delta = actionName === 'increment' ? 1 : actionName === 'decrement' ? -1 : 0;
    if (delta === 0) {
      return;
    }
    const next = clampIndex(reported.current.value + delta, count);
    offset.current = offsetForIndex(next, rowHeight);
    report(next, true);
    scrollRef.current?.scrollTo({ y: offset.current, animated: false });
  };

  const padding = ((visibleRows - 1) / 2) * rowHeight;

  return (
    <View style={styles.column}>
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={[styles.columnLabel, { color: palette.textSecondary }]}
      >
        {label}
      </Text>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: count - 1, now: value, text: twoDigits(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={adjust}
        style={{ height: visibleRows * rowHeight }}
      >
        <View
          pointerEvents="none"
          style={[
            styles.band,
            { top: padding, height: rowHeight, backgroundColor: palette.background },
          ]}
        />
        <ScrollView
          ref={scrollRef}
          testID={`time-wheel-${label.toLowerCase()}`}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          contentOffset={initialOffset}
          contentContainerStyle={{ paddingVertical: padding }}
          snapToInterval={rowHeight}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          nestedScrollEnabled
          scrollEventThrottle={16}
          onContentSizeChange={() => {
            // Re-centre after the rows or their height change (rotation, text size).
            if (!touching.current && !dragging.current && !momentum.current) {
              offset.current = offsetForIndex(reported.current.value, rowHeight);
              scrollRef.current?.scrollTo({ y: offset.current, animated: false });
            }
          }}
          onTouchStart={startTouch}
          onTouchEnd={endTouch}
          onTouchCancel={endTouch}
          onScrollBeginDrag={(event) => {
            readOffset(event);
            dragging.current = true;
            snapped.current = false;
            clearTimer();
            moving();
          }}
          onScrollEndDrag={(event) => {
            readOffset(event);
            dragging.current = false;
            schedule();
          }}
          onMomentumScrollBegin={(event) => {
            readOffset(event);
            momentum.current = true;
            moving();
            schedule();
          }}
          onScroll={(event) => {
            readOffset(event);
            moving();
            if (!touching.current && !dragging.current) {
              schedule();
            }
          }}
          onMomentumScrollEnd={(event) => {
            readOffset(event);
            momentum.current = false;
            settle();
          }}
        >
          {Array.from({ length: count }, (_, index) => (
            <WheelRow
              key={index}
              index={index}
              height={rowHeight}
              color={index === value ? palette.text : palette.textSecondary}
            />
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

/** One value of a column. Memoised: a change of value re-renders two rows, not all 60. */
const WheelRow = memo(function WheelRow({
  index,
  height,
  color,
}: {
  readonly index: number;
  readonly height: number;
  readonly color: string;
}) {
  return (
    <View style={[styles.row, { height }]}>
      <Text style={[styles.value, { color }]}>{twoDigits(index)}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: SCRIM,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overflow: {
    alignSelf: 'stretch',
  },
  overflowContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: MAX_CARD_WIDTH,
    borderRadius: radius.lg,
    padding: dialogMetrics.cardPadding,
  },
  title: {
    ...type.headline,
    textAlign: 'center',
    marginBottom: dialogMetrics.titleGap,
  },
  columns: {
    flexDirection: 'row',
    gap: space.lg,
  },
  column: {
    flex: 1,
  },
  columnLabel: {
    ...type.footnote,
    textAlign: 'center',
    marginBottom: dialogMetrics.labelGap,
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderRadius: radius.md,
  },
  row: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    ...type.title2,
    fontVariant: ['tabular-nums'],
  },
  buttons: {
    flexDirection: 'row',
    gap: space.sm,
    marginTop: dialogMetrics.buttonsGap,
  },
  button: {
    flex: 1,
  },
});
