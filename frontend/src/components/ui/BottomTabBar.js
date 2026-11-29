import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import AppIcon from './AppIcon';

/**
 * BottomTabBar — Barra flutuante Paper Cut (Opção B) compartilhada nas 4 telas raiz:
 * HomeLogado, ChatList, Wishlist e Profile + FAB central squircle (+) para AddBookPhoto.
 */
export default function BottomTabBar({
  navigation,
  activeTab = 'HomeLogado',
  unreadCount = 0,
}) {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, 12);

  const navigateTo = (route) => {
    if (route === activeTab) return;
    navigation.navigate(route);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.outerWrap, { paddingBottom: bottomOffset }]}
    >
      <View style={styles.pillBar}>
        <TabItem
          label="Início"
          icon={activeTab === 'HomeLogado' ? 'home' : 'home-outline'}
          active={activeTab === 'HomeLogado'}
          onPress={() => navigateTo('HomeLogado')}
        />

        <TabItem
          label="Mensagens"
          icon={activeTab === 'ChatList' ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline'}
          active={activeTab === 'ChatList'}
          badge={unreadCount}
          onPress={() => navigateTo('ChatList')}
        />

        <Pressable
          onPress={() => navigation.navigate('AddBookPhoto')}
          accessibilityRole="button"
          accessibilityLabel="Anunciar novo livro"
          style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        >
          <AppIcon name="add" size={28} color={COLORS.white} />
        </Pressable>

        <TabItem
          label="Wishlist"
          icon={activeTab === 'Wishlist' ? 'heart' : 'heart-outline'}
          active={activeTab === 'Wishlist'}
          onPress={() => navigateTo('Wishlist')}
        />

        <TabItem
          label="Perfil"
          icon={activeTab === 'Profile' ? 'person' : 'person-outline'}
          active={activeTab === 'Profile'}
          onPress={() => navigateTo('Profile')}
        />
      </View>
    </View>
  );
}

function TabItem({ label, icon, active, badge = 0, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.tabItem, pressed && styles.tabPressed]}
    >
      <View style={styles.iconWrap}>
        <AppIcon
          name={icon}
          size={21}
          color={active ? COLORS.primary : COLORS.subtitle}
        />
        {badge > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[styles.tabLabel, active && styles.tabLabelActive]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
  },
  pillBar: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 8,
    ...SHADOWS.floatingBar,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabPressed: {
    opacity: 0.72,
  },
  iconWrap: {
    position: 'relative',
  },
  tabLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.subtitle,
  },
  tabLabelActive: {
    fontFamily: FONTS.semibold,
    color: COLORS.primary,
  },
  fab: {
    width: 52,
    height: 48,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
    ...SHADOWS.primaryGlow,
  },
  fabPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
  badgeText: {
    fontFamily: FONTS.bold,
    fontSize: 9,
    color: COLORS.white,
    fontVariant: ['tabular-nums'],
  },
});
