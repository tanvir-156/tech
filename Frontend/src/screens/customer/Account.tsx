import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, gradients } from '../../theme';

import {
  Button,
  Card,
  LightStatus,
  MenuRow,
  T,
} from '../../components/ui';

import { WaveBackground } from '../../components/Brand';
import { initials } from '../../lib/format';
import { useAuth } from '../../store/Auth';
import { useShop } from '../../store/Shop';
import { useNav } from '../../navigation/hooks';

export default function Account() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const { user, logout } = useAuth();
  const { wishlist, compareIds, clearCompare } = useShop();

  const confirmLogout = () =>
    Alert.alert(
      'Sign out',
      'Do you want to sign out of TechNest?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            clearCompare();
            await logout();
          },
        },
      ],
    );

  const headH = 150 + insets.top;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <LightStatus />

      {/* PROFILE HEADER */}

      <LinearGradient
        colors={gradients.dark}
        style={[
          styles.header,
          {
            height: headH,
            paddingTop: insets.top + 16,
          },
        ]}
      >
        <WaveBackground
          width={width}
          height={headH}
        />

        {user ? (
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <T
                size={24}
                weight="bold"
                color={colors.white}
              >
                {initials(
                  user.first_name,
                  user.last_name,
                  user.email,
                )}
              </T>
            </View>

            <View style={{ flex: 1, minWidth: 0 }}>
              <T
                size={11.5}
                color="#D8CEC6"
              >
                Welcome back
              </T>

              <T
                size={19}
                weight="bold"
                color={colors.white}
                numberOfLines={1}
              >
                {`${user.first_name} ${user.last_name}`.trim() ||
                  'TechNest customer'}
              </T>

              <T
                size={12}
                color="#D8CEC6"
                numberOfLines={1}
              >
                {user.email}
              </T>
            </View>
          </View>
        ) : (
          <View>
            <T
              size={22}
              weight="bold"
              color={colors.white}
            >
              Welcome to TechNest
            </T>

            <T
              size={12.5}
              color="#D8CEC6"
              style={{ marginTop: 4 }}
            >
              Your next tech upgrade starts here.
            </T>
          </View>
        )}
      </LinearGradient>

      {/* DYNAMIC BODY SPACING */}

      <View
        style={[
          styles.body,
          {
            marginTop: user ? 0 : -22,
          },
        ]}
      >

        {/* GUEST AUTHENTICATION */}

        {!user && (
          <View style={styles.authRow}>
            <View style={{ flex: 1 }}>
              <Button
                title="Sign in"
                onPress={() => nav.navigate('Login')}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Button
                title="Register"
                variant="dark"
                onPress={() => nav.navigate('Register')}
              />
            </View>
          </View>
        )}

        {/* SHOPPING SECTION */}

        <SectionTitle title="My Shopping" />

        <Card
          padded={false}
          style={styles.menuCard}
        >
          {user && (
            <MenuRow
              icon="receipt-outline"
              title="My Orders"
              onPress={() => nav.navigate('Orders')}
            />
          )}

          <MenuRow
            icon="heart-outline"
            title="Wishlist"
            badge={wishlist?.items.length}
            onPress={() => nav.navigate('Wishlist')}
          />

          <MenuRow
            icon="git-compare-outline"
            title="Compare"
            badge={compareIds.length}
            onPress={() => nav.navigate('Compare')}
            last
          />
        </Card>

        {/* ACCOUNT SETTINGS */}

        {user && (
          <>
            <SectionTitle title="Account Settings" />

            <Card
              padded={false}
              style={styles.menuCard}
            >
              <MenuRow
                icon="person-outline"
                title="Account Information"
                onPress={() => nav.navigate('AccountInfo')}
              />

              <MenuRow
                icon="location-outline"
                title="Addresses"
                onPress={() => nav.navigate('Address')}
              />

              <MenuRow
                icon="lock-closed-outline"
                title="Change Password"
                onPress={() => nav.navigate('ChangePassword')}
                last
              />
            </Card>
          </>
        )}

        {/* SUPPORT SECTION */}

        <SectionTitle title="Support & Information" />

        <Card
          padded={false}
          style={styles.menuCard}
        >
          <MenuRow
            icon="notifications-outline"
            title="Notifications"
            onPress={() => nav.navigate('Notifications')}
          />

          <MenuRow
            icon="help-circle-outline"
            title="Help & Support"
            onPress={() => nav.navigate('Help')}
          />

          <MenuRow
            icon="information-circle-outline"
            title="About TechNest"
            onPress={() => nav.navigate('About')}
            last
          />
        </Card>

        {/* TEAM ACCESS - SIGNED OUT ONLY */}

        {!user && (
          <>
            <SectionTitle title="Team Access" />

            <Card
              padded={false}
              style={styles.menuCard}
            >
              <MenuRow
                icon="shield-checkmark-outline"
                title="Staff Portal"
                subtitle="Authorized team members only"
                onPress={() => nav.navigate('StaffLogin')}
                last
              />
            </Card>
          </>
        )}

        {/* SIGN OUT */}

        {user && (
          <Card
            padded={false}
            style={[
              styles.menuCard,
              { marginTop: 22 },
            ]}
          >
            <MenuRow
              icon="log-out-outline"
              title="Sign out"
              danger
              onPress={confirmLogout}
              last
              right={<View />}
            />
          </Card>
        )}

        {/* FOOTER */}

        <View style={styles.footer}>
          <T
            size={14}
            weight="bold"
            color={colors.muted}
          >
            Tech
            <T
              size={14}
              weight="bold"
              color={colors.primary}
            >
              Nest
            </T>
          </T>

          <T
            size={10.5}
            color={colors.muted}
            style={{ marginTop: 4 }}
          >
            Your trusted technology destination.
          </T>
        </View>

      </View>
    </ScrollView>
  );
}

// =====================================================
// SECTION TITLE
// =====================================================

function SectionTitle({ title }: { title: string }) {
  return (
    <T
      size={11.5}
      weight="bold"
      color={colors.muted}
      style={styles.sectionTitle}
    >
      {title.toUpperCase()}
    </T>
  );
}

// =====================================================
// STYLES
// =====================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  content: {
    paddingBottom: 30,
  },

  header: {
    paddingHorizontal: 20,
    justifyContent: 'center',
  },

  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.25)',
  },

  body: {
    paddingHorizontal: 16,
  },

  authRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },

  sectionTitle: {
    marginTop: 20,
    marginBottom: 9,
    marginLeft: 5,
    letterSpacing: 0.8,
  },

  menuCard: {
    paddingHorizontal: 14,
  },

  footer: {
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 8,
  },
});