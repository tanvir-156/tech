import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';

import {
  createNavigationContainerRef,
  CommonActions,
} from '@react-navigation/native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radius, shadow } from '../theme';

// =====================================================
// GLOBAL NAVIGATION REFERENCE
// =====================================================

export const navigationRef = createNavigationContainerRef();

// =====================================================
// TYPES
// =====================================================

type Kind = 'success' | 'error' | 'info';

type Destination =
  | 'Cart'
  | 'Wishlist'
  | 'Compare'
  | 'Address'
  | 'AccountInfo'
  | 'Orders'
  | null;

type ToastFn = (
  message: string,
  kind?: Kind
) => void;

type ToastData = {
  id: number;
  message: string;
  kind: Kind;
  destination: Destination;
};

const Ctx = createContext<ToastFn>(() => undefined);

export const useToast = () => useContext(Ctx);

// =====================================================
// DETECT TOAST DESTINATION
// =====================================================

function getDestination(
  message: string,
  kind: Kind
): Destination {

  // Error messages will not navigate.

  if (kind === 'error') return null;

  const text = message.toLowerCase();

  // Cart

  if (text.includes('cart')) {
    return 'Cart';
  }

  // Wishlist

  if (
    text.includes('wishlist') ||
    text.includes('favourite') ||
    text.includes('favorite')
  ) {
    return 'Wishlist';
  }

  // Compare

  if (
    text.includes('compare') ||
    text.includes('comparison')
  ) {
    return 'Compare';
  }

  // Only successful messages for other destinations.

  if (kind !== 'success') return null;

  // Address

  if (text.includes('address')) {
    return 'Address';
  }

  // Profile

  if (
    text.includes('profile updated') ||
    text.includes('account updated') ||
    text.includes('information updated')
  ) {
    return 'AccountInfo';
  }

  // Orders

  if (
    text.includes('order placed') ||
    text.includes('order cancelled') ||
    text.includes('payment successful')
  ) {
    return 'Orders';
  }

  return null;
}

// =====================================================
// TOAST PROVIDER
// =====================================================

export function ToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {

  const [toast, setToast] =
    useState<ToastData | null>(null);

  const anim = useRef(
    new Animated.Value(0)
  ).current;

  const timer = useRef<
    ReturnType<typeof setTimeout> | null
  >(null);

  const currentId = useRef(0);

  const insets = useSafeAreaInsets();

  // ===================================================
  // HIDE TOAST
  // ===================================================

  const hide = useCallback(() => {

    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }

    const id = currentId.current;

    Animated.timing(anim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(({ finished }) => {

      if (finished && currentId.current === id) {
        setToast(null);
      }

    });

  }, [anim]);

  // ===================================================
  // SHOW TOAST
  // ===================================================

  const show = useCallback<ToastFn>(
    (message, kind = 'info') => {

      if (timer.current) {
        clearTimeout(timer.current);
      }

      const id = ++currentId.current;

      const destination = getDestination(
        message,
        kind
      );

      setToast({
        id,
        message,
        kind,
        destination,
      });

      anim.stopAnimation();

      Animated.spring(anim, {
        toValue: 1,
        useNativeDriver: true,
        friction: 8,
      }).start();

      timer.current = setTimeout(
        hide,
        kind === 'error' ? 4200 : 2600
      );

    },
    [anim, hide],
  );

  // ===================================================
  // HANDLE TOAST CLICK
  // ===================================================

  const handlePress = () => {

    const destination = toast?.destination;

    hide();

    if (
      !destination ||
      !navigationRef.isReady()
    ) {
      return;
    }

    const rootState = navigationRef.getRootState();

    // Prevent customer navigation from admin workspace.

    if (!rootState?.routeNames.includes('CustomerTabs')) {
      return;
    }

    // Cart is inside CustomerTabs.

    if (destination === 'Cart') {

      navigationRef.dispatch(
        CommonActions.navigate({
          name: 'CustomerTabs',
          params: {
            screen: 'Cart',
          },
        })
      );

      return;
    }

    // Other customer screens.

    if (rootState.routeNames.includes(destination)) {

      navigationRef.dispatch(
        CommonActions.navigate({
          name: destination,
        })
      );

    }

  };

  // ===================================================
  // CLEANUP
  // ===================================================

  useEffect(
    () => () => {

      if (timer.current) {
        clearTimeout(timer.current);
      }

      anim.stopAnimation();

    },
    [anim],
  );

  // ===================================================
  // TOAST COLORS AND ICONS
  // ===================================================

  const tone =
    toast?.kind === 'success'
      ? {
          icon: 'checkmark-circle' as const,
          c: colors.success,
        }
      : toast?.kind === 'error'
        ? {
            icon: 'alert-circle' as const,
            c: colors.danger,
          }
        : {
            icon: 'information-circle' as const,
            c: colors.primary,
          };

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <Ctx.Provider value={show}>

      {children}

      {toast && (

        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrap,
            {
              top: insets.top + 10,
            },
            {
              opacity: anim,
              transform: [
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-24, 0],
                  }),
                },
              ],
            },
          ]}
        >

          <Pressable
            onPress={handlePress}
            style={[styles.toast, shadow.md]}
          >

            <Ionicons
              name={tone.icon}
              size={22}
              color={tone.c}
            />

            <Text
              style={styles.text}
              numberOfLines={3}
            >
              {toast.message}
            </Text>

            {/* Show arrow for clickable navigation. */}

            {toast.destination && (

              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.white}
              />

            )}

          </Pressable>

        </Animated.View>

      )}

    </Ctx.Provider>
  );
}

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({

  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },

  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.dark,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 16,
    maxWidth: 520,
  },

  text: {
    flex: 1,
    color: colors.white,
    fontFamily: font.medium,
    fontSize: 13,
    lineHeight: 19,
  },

});