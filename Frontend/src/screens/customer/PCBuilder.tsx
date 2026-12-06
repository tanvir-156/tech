import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';

import { colors, gradients, radius } from '../../theme';

import {
  Button,
  Card,
  Empty,
  Img,
  Input,
  LightStatus,
  Loader,
  SearchBar,
  Sheet,
  T,
} from '../../components/ui';

import { api, endpoints, withQuery } from '../../lib/api';
import { useDebounced } from '../../lib/hooks';

import {
  asList,
  errorMessage,
  money,
  num,
  pcLabels,
  pcRequired,
  specSections,
} from '../../lib/format';

import { useAuth } from '../../store/Auth';
import { useShop } from '../../store/Shop';
import { useToast } from '../../store/Toast';
import { useNav } from '../../navigation/hooks';

import type {
  Compatibility,
  PcBuild,
  PcVariant,
  Product,
  Page,
} from '../../types';

// =====================================================
// COMPONENT ICONS
// =====================================================

const SLOT_ICON: Record<
  string,
  keyof typeof Ionicons.glyphMap
> = {
  cpu: 'hardware-chip-outline',
  cpu_cooler: 'snow-outline',
  motherboard: 'albums-outline',
  ram: 'layers-outline',
  storage: 'server-outline',
  gpu: 'desktop-outline',
  psu: 'flash-outline',
  case: 'cube-outline',
  monitor: 'tv-outline',
  case_cooler: 'sync-outline',
  keyboard: 'keypad-outline',
  mouse: 'radio-button-on-outline',
  speaker: 'volume-high-outline',
  headphone: 'headset-outline',
  network: 'wifi-outline',
  ups: 'battery-charging-outline',
};

const SLOT_ORDER = Object.keys(pcLabels);

// =====================================================
// PC BUILDER
// =====================================================

export default function PCBuilder() {
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const { user } = useAuth();
  const { reloadCart } = useShop();

  const [builds, setBuilds] = useState<PcBuild[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [compat, setCompat] = useState<Compatibility | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [picker, setPicker] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBuildId, setEditBuildId] = useState<number | null>(null);

  const actionLock = useRef(false);

  const active =
    builds.find((b) => b.id === activeId) ??
    builds[0] ??
    null;

  // =====================================================
  // LOAD BUILDS
  // =====================================================

  const load = useCallback(
    async (refresh = false) => {
      if (refresh) setRefreshing(true);

      try {
        const res = await api<unknown>(endpoints.pcBuilds);
        const list = asList<PcBuild>(res);

        setBuilds(list);

        setActiveId((cur) =>
          cur && list.some((b) => b.id === cur)
            ? cur
            : (list[0]?.id ?? null)
        );
      } catch (e) {
        toast(errorMessage(e), 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setBuilds([]);
      setActiveId(null);
      setPicker(null);
      return;
    }

    setLoading(true);
    void load();
  }, [user, load]);

  // =====================================================
  // COMPATIBILITY
  // =====================================================

  const loadCompat = useCallback(async (id: number) => {
    try {
      setCompat(
        await api<Compatibility>(
          `${endpoints.pcBuilds}${id}/compatibility/`
        )
      );
    } catch {
      setCompat(null);
    }
  }, []);

  const itemKey = active
    ? active.items
        .map((i) => `${i.id}:${i.variant.id}`)
        .join('|')
    : '';

  useEffect(() => {
    if (active) {
      void loadCompat(active.id);
    } else {
      setCompat(null);
    }
  }, [active?.id, itemKey, loadCompat]);

  // =====================================================
  // ASYNC ACTION WRAPPER
  // =====================================================

  const run = async (fn: () => Promise<void>) => {
    if (actionLock.current) return;

    actionLock.current = true;
    setBusy(true);

    try {
      await fn();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  };

  // =====================================================
  // CREATE BUILD
  // =====================================================

  const create = () =>
    run(async () => {
      const b = await api<PcBuild>(endpoints.pcBuilds, {
        method: 'POST',
        body: {
          name: name.trim() || 'My PC Build',
        },
      });

      setName('');
      await load();
      setActiveId(b.id);

      toast('Build created successfully.', 'success');
    });

  // =====================================================
  // OPEN EDIT BUILD NAME
  // =====================================================

  const openEdit = (build: PcBuild) => {
    setEditBuildId(build.id);
    setEditName(build.name);
    setEditOpen(true);
  };

  // =====================================================
  // SAVE EDITED BUILD NAME
  // =====================================================

  const saveEdit = () =>
    run(async () => {
      if (editBuildId === null) return;

      const newName = editName.trim();

      if (!newName) {
        toast('Please enter a build name.', 'error');
        return;
      }

      await api(`${endpoints.pcBuilds}${editBuildId}/`, {
        method: 'PATCH',
        body: {
          name: newName,
        },
      });

      setBuilds((prev) =>
        prev.map((b) =>
          b.id === editBuildId
            ? { ...b, name: newName }
            : b
        )
      );

      setEditOpen(false);
      setEditBuildId(null);
      setEditName('');

      await load();

      toast('Build name updated successfully.', 'success');
    });

  // =====================================================
  // DELETE BUILD
  // =====================================================

  const deleteBuild = (build: PcBuild) => {
    Alert.alert(
      'Delete build',
      `Are you sure you want to delete "${build.name}"? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void run(async () => {
              await api(`${endpoints.pcBuilds}${build.id}/`, {
                method: 'DELETE',
              });

              setBuilds((prev) =>
                prev.filter((b) => b.id !== build.id)
              );

              if (activeId === build.id) {
                setActiveId(null);
              }

              await load();

              toast('Build deleted successfully.', 'success');
            });
          },
        },
      ]
    );
  };

  // =====================================================
  // ADD COMPONENT
  // =====================================================

  const addPart = (variant: PcVariant) =>
    run(async () => {
      if (!active || !picker) return;

      if (Number(variant.stock) <= 0) {
        toast('This component is out of stock.', 'info');
        return;
      }

      await api(
        `${endpoints.pcBuilds}${active.id}/components/`,
        {
          method: 'POST',
          body: {
            component_type: picker,
            variant_id: variant.id,
            quantity: 1,
          },
        }
      );

      setPicker(null);
      await load();

      toast('Component added successfully.', 'success');
    });

  // =====================================================
  // REMOVE COMPONENT
  // =====================================================

  const removePart = (itemId: number) =>
    run(async () => {
      if (!active) return;

      await api(
        `${endpoints.pcBuilds}${active.id}/components/${itemId}/`,
        {
          method: 'DELETE',
        }
      );

      await load();
    });

  // =====================================================
  // ADD ALL COMPONENTS TO CART
  // =====================================================

  const addAll = () =>
    run(async () => {
      if (!active) return;

      await api(
        `${endpoints.pcBuilds}${active.id}/add-to-cart/`,
        {
          method: 'POST',
        }
      );

      await reloadCart();

      toast('Build added to your cart.', 'success');
      nav.navigate('Cart');
    });

  // =====================================================
  // HEADER
  // =====================================================

  const head = (
    <LinearGradient
      colors={gradients.dark}
      style={[
        styles.head,
        {
          paddingTop: insets.top + 14,
        },
      ]}
    >
      <LightStatus />

      <T size={22} weight="bold" color={colors.white}>
        PC Builder
      </T>

      <T size={12.5} color="#D8CEC6">
        Pick compatible parts and build your dream rig.
      </T>
    </LinearGradient>
  );

  // =====================================================
  // NOT LOGGED IN
  // =====================================================

  if (!user) {
    return (
      <View style={styles.container}>
        {head}

        <Empty
          icon="hardware-chip-outline"
          title="Sign in to build your PC"
          message="Your builds are saved to your account."
          action="Sign in"
          onAction={() => nav.navigate('Login')}
          style={{ flex: 1 }}
        />
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        {head}
        <Loader />
      </View>
    );
  }

  // =====================================================
  // BUILD INFORMATION
  // =====================================================

  const byType = new Map(
    active?.items.map((i) => [i.component_type, i]) ?? []
  );

  const missing = pcRequired.filter(
    (t) => !byType.has(t)
  );

  const ok = compat?.status === 'checks_passed';
  const bad = compat?.status === 'incompatible';

  return (
    <View style={styles.container}>
      {head}

      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 30,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* SAVED BUILDS */}

        {builds.length > 0 && (
          <View style={styles.savedBuilds}>
            <T
              size={14}
              weight="bold"
              style={{ marginBottom: 10 }}
            >
              My saved builds
            </T>

            {builds.map((build) => {
              const selected = build.id === active?.id;

              return (
                <View
                  key={build.id}
                  style={[
                    styles.buildRow,
                    selected && styles.buildRowActive,
                  ]}
                >
                  <Pressable
                    onPress={() => setActiveId(build.id)}
                    disabled={busy}
                    style={styles.buildSelect}
                  >
                    <Ionicons
                      name={
                        selected
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      }
                      size={20}
                      color={
                        selected
                          ? colors.primary
                          : colors.muted
                      }
                    />

                    <T
                      size={13}
                      weight={selected ? 'bold' : 'medium'}
                      numberOfLines={1}
                      style={{ flex: 1 }}
                    >
                      {build.name}
                    </T>
                  </Pressable>

                  {/* EDIT BUTTON */}

                  <Pressable
                    onPress={() => openEdit(build)}
                    disabled={busy}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Rename ${build.name}`}
                    style={styles.actionIcon}
                  >
                    <Ionicons
                      name="create-outline"
                      size={20}
                      color={colors.primary}
                    />
                  </Pressable>

                  {/* DELETE BUTTON */}

                  <Pressable
                    onPress={() => deleteBuild(build)}
                    disabled={busy}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${build.name}`}
                    style={styles.actionIcon}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={19}
                      color={colors.danger}
                    />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}

        {/* CREATE BUILD */}

        <Card style={{ marginBottom: 14 }}>
          <T
            weight="bold"
            size={14}
            style={{ marginBottom: 8 }}
          >
            {builds.length
              ? 'Start a new build'
              : 'Create your first build'}
          </T>

          <View style={styles.createRow}>
            <Input
              style={{
                flex: 1,
                marginBottom: 0,
              }}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Gaming rig 2026"
            />

            <Button
              title="Create"
              small
              full={false}
              onPress={create}
              loading={busy}
              style={{
                height: 50,
                width: 92,
              }}
            />
          </View>
        </Card>

        {/* ACTIVE BUILD */}

        {active && (
          <>
            <View style={styles.activeBuildHeader}>
              <View style={{ flex: 1 }}>
                <T size={11.5} color={colors.muted}>
                  Currently editing
                </T>

                <T size={17} weight="bold" numberOfLines={2}>
                  {active.name}
                </T>
              </View>

              <Pressable
                onPress={() => openEdit(active)}
                disabled={busy}
                style={styles.activeEditButton}
              >
                <Ionicons
                  name="pencil-outline"
                  size={18}
                  color={colors.primary}
                />
              </Pressable>
            </View>

            {/* COMPATIBILITY */}

            {compat && (
              <View
                style={[
                  styles.compat,
                  {
                    backgroundColor: ok
                      ? colors.successSoft
                      : bad
                      ? colors.dangerSoft
                      : colors.warningSoft,
                  },
                ]}
              >
                <Ionicons
                  name={
                    ok
                      ? 'shield-checkmark'
                      : bad
                      ? 'close-circle'
                      : 'warning'
                  }
                  size={22}
                  color={
                    ok
                      ? colors.success
                      : bad
                      ? colors.danger
                      : '#B45309'
                  }
                />

                <View style={{ flex: 1 }}>
                  <T
                    weight="bold"
                    size={13}
                    color={
                      ok
                        ? colors.success
                        : bad
                        ? colors.danger
                        : '#B45309'
                    }
                  >
                    {ok
                      ? 'Compatibility checks passed'
                      : bad
                      ? 'Compatibility issues found'
                      : missing.length
                      ? 'Build in progress'
                      : 'Not fully verified'}
                  </T>

                  {(compat.issues ?? []).map((message, i) => (
                    <T
                      key={`i${i}`}
                      size={12}
                      color={colors.text2}
                    >
                      • {message}
                    </T>
                  ))}

                  {(compat.warnings ?? []).map((message, i) => (
                    <T
                      key={`w${i}`}
                      size={12}
                      color={colors.text2}
                    >
                      • {message}
                    </T>
                  ))}

                  {missing.length > 0 && (
                    <T size={12} color={colors.text2}>
                      Still needed:{' '}
                      {missing
                        .map((m) => pcLabels[m])
                        .join(', ')}
                    </T>
                  )}
                </View>
              </View>
            )}

            {/* COMPONENT SLOTS */}

            <View style={{ gap: 10 }}>
              {SLOT_ORDER.map((type) => {
                const item = byType.get(type);
                const required = pcRequired.includes(type);

                return (
                  <Card key={type} padded={false}>
                    <View style={styles.componentRow}>
                      {item ? (
                        <Img
                          uri={item.variant.image}
                          style={styles.componentImage}
                        />
                      ) : (
                        <View style={styles.slotIcon}>
                          <Ionicons
                            name={
                              SLOT_ICON[type] ??
                              'hardware-chip-outline'
                            }
                            size={24}
                            color={colors.primary}
                          />
                        </View>
                      )}

                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={styles.componentTitleRow}>
                          <T
                            size={11.5}
                            weight="medium"
                            color={colors.muted}
                          >
                            {pcLabels[type]}
                          </T>

                          {required && !item && (
                            <T
                              size={9.5}
                              weight="bold"
                              color={colors.primary}
                            >
                              REQUIRED
                            </T>
                          )}
                        </View>

                        {item ? (
                          <>
                            <T
                              size={12.5}
                              weight="medium"
                              numberOfLines={2}
                            >
                              {item.variant.product_name}
                            </T>

                            <T
                              size={13}
                              weight="bold"
                              color={colors.primary}
                            >
                              {money(num(item.subtotal))}
                            </T>
                          </>
                        ) : (
                          <T size={12.5} color={colors.muted}>
                            Not selected
                          </T>
                        )}
                      </View>

                      {item ? (
                        <Pressable
                          onPress={() => void removePart(item.id)}
                          disabled={busy}
                          hitSlop={10}
                        >
                          <Ionicons
                            name="close-circle"
                            size={24}
                            color={colors.muted}
                          />
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={() => setPicker(type)}
                          disabled={busy}
                          style={styles.addBtn}
                        >
                          <Ionicons
                            name="add"
                            size={22}
                            color={colors.white}
                          />
                        </Pressable>
                      )}
                    </View>
                  </Card>
                );
              })}
            </View>

            {/* TOTAL AND CART */}

            <Card style={{ marginTop: 16 }}>
              <View style={styles.totalRow}>
                <View>
                  <T size={11.5} color={colors.muted}>
                    Estimated total
                  </T>

                  <T
                    size={22}
                    weight="bold"
                    color={colors.primary}
                  >
                    {money(num(active.total_price))}
                  </T>
                </View>

                <Pressable
                  onPress={() => deleteBuild(active)}
                  disabled={busy}
                  hitSlop={10}
                  style={styles.actionIcon}
                >
                  <Ionicons
                    name="trash-outline"
                    size={20}
                    color={colors.danger}
                  />
                </Pressable>
              </View>

              <View style={{ height: 12 }} />

              <Button
                title="Add all to cart"
                icon="cart-outline"
                onPress={addAll}
                disabled={!active.items.length || busy}
                loading={busy}
              />
            </Card>
          </>
        )}
      </ScrollView>

      {/* EDIT BUILD NAME SHEET */}

      <Sheet
        visible={editOpen}
        onClose={() => {
          if (!busy) {
            setEditOpen(false);
          }
        }}
        title="Rename PC Build"
        footer={
          <View style={styles.editFooter}>
            <View style={{ flex: 1 }}>
              <Button
                title="Cancel"
                variant="ghost"
                disabled={busy}
                onPress={() => setEditOpen(false)}
              />
            </View>

            <View style={{ flex: 2 }}>
              <Button
                title="Save Changes"
                onPress={saveEdit}
                loading={busy}
                disabled={!editName.trim() || busy}
              />
            </View>
          </View>
        }
      >
        <View style={{ padding: 16 }}>
          <T
            size={13}
            weight="medium"
            style={{ marginBottom: 10 }}
          >
            Build name
          </T>

          <Input
            value={editName}
            onChangeText={setEditName}
            placeholder="Enter build name"
          />

          <T
            size={11.5}
            color={colors.muted}
            style={{ marginTop: 8 }}
          >
            Only the build name will change. Your selected
            components will remain unchanged.
          </T>
        </View>
      </Sheet>

      {/* COMPONENT PICKER */}

      <Picker
        type={picker}
        onClose={() => setPicker(null)}
        onSelect={addPart}
        busy={busy}
      />
    </View>
  );
}

// =======================================================
// COMPONENT PICKER
// =======================================================

function Picker({
  type,
  onClose,
  onSelect,
  busy,
}: {
  type: string | null;
  onClose: () => void;
  onSelect: (v: PcVariant) => void;
  busy: boolean;
}) {
  const nav = useNav();
  const toast = useToast();
  const isFocused = useIsFocused();

  const [q, setQ] = useState('');
  const term = useDebounced(q.trim(), 350);

  const [items, setItems] = useState<PcVariant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [openingProduct, setOpeningProduct] = useState(false);

  const [specItem, setSpecItem] = useState<PcVariant | null>(null);
  const [specProduct, setSpecProduct] = useState<Product | null>(null);
  const [specLoading, setSpecLoading] = useState(false);
  const [specError, setSpecError] = useState('');

  const openingLock = useRef(false);

  const productCache = useRef(
    new Map<number, Product>()
  );

  // =====================================================
  // LOAD COMPONENTS
  // =====================================================

  useEffect(() => {
    if (!type) return;

    let live = true;

    setLoading(true);
    setError('');

    api<unknown>(
      withQuery(endpoints.pcComponents, {
        type,
        search: term,
        page_size: 40,
      }),
      { auth: false }
    )
      .then((r) => {
        if (live) {
          setItems(asList<PcVariant>(r));
        }
      })
      .catch((e) => {
        if (live) {
          setError(errorMessage(e));
        }
      })
      .finally(() => {
        if (live) {
          setLoading(false);
        }
      });

    return () => {
      live = false;
    };
  }, [type, term]);

  // =====================================================
  // RESET ONLY WHEN PICKER IS CLOSED
  // =====================================================

  useEffect(() => {
    if (!type) {
      setQ('');
      setItems([]);
      setSpecItem(null);
      setSpecProduct(null);
      setSpecError('');
      setSpecLoading(false);
      productCache.current.clear();
    }
  }, [type]);

  // =====================================================
  // GET ACTUAL PRODUCT INFORMATION
  // =====================================================

  const getProduct = useCallback(
    async (item: PcVariant): Promise<Product> => {
      const cached = productCache.current.get(item.product_id);

      if (cached) {
        return cached;
      }

      let page = 1;

      while (true) {
        const response = await api<Page<Product> | Product[]>(
          withQuery(endpoints.products, {
            search: item.product_name,
            page_size: 40,
            page,
          }),
          { auth: false }
        );

        const products = asList<Product>(response);

        const matched = products.find(
          (p) => Number(p.id) === Number(item.product_id)
        );

        if (matched) {
          const product = await api<Product>(
            `${endpoints.products}${encodeURIComponent(matched.slug)}/`,
            { auth: false }
          );

          productCache.current.set(item.product_id, product);

          return product;
        }

        if (Array.isArray(response) || !response.next) {
          break;
        }

        page += 1;
      }

      throw new Error('Product information could not be found.');
    },
    []
  );

  // =====================================================
  // OPEN PRODUCT DETAILS
  // =====================================================

  const openProduct = async (item: PcVariant) => {
    if (openingLock.current || busy) return;

    openingLock.current = true;
    setOpeningProduct(true);

    try {
      const product = await getProduct(item);

      // Keep the current component type and search text.
      // The picker will hide when PC Builder loses focus.
      // When the user goes back, it will reopen automatically.

      nav.navigate('ProductDetail', {
        slug: product.slug,
        id: product.id,
        name: product.name,
      });
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      openingLock.current = false;
      setOpeningProduct(false);
    }
  };

  // =====================================================
  // OPEN SPECIFICATIONS ON LONG PRESS
  // =====================================================

  const openSpecifications = (item: PcVariant) => {
    if (openingLock.current || busy) return;

    setSpecProduct(null);
    setSpecError('');
    setSpecLoading(true);
    setSpecItem(item);
  };

  // =====================================================
  // LOAD SPECIFICATIONS
  // =====================================================

  useEffect(() => {
    if (!specItem) return;

    let live = true;

    getProduct(specItem)
      .then((product) => {
        if (live) {
          setSpecProduct(product);
        }
      })
      .catch((e) => {
        if (live) {
          setSpecError(errorMessage(e));
        }
      })
      .finally(() => {
        if (live) {
          setSpecLoading(false);
        }
      });

    return () => {
      live = false;
    };
  }, [specItem, getProduct]);

  // =====================================================
  // CLOSE SPECIFICATIONS
  // =====================================================

  const closeSpecifications = () => {
    setSpecItem(null);
    setSpecProduct(null);
    setSpecError('');
    setSpecLoading(false);
  };

  const sections = specSections(
    specProduct?.specification
  );

  // =====================================================
  // COMPONENT PICKER SHEET
  // =====================================================

  return (
    <Sheet
      visible={Boolean(type) && isFocused}
      onClose={() => {
        if (specItem) {
          closeSpecifications();
        } else if (!openingLock.current && !busy) {
          onClose();
        }
      }}
      title={
        specItem
          ? 'Product Specifications'
          : type
          ? `Choose ${pcLabels[type]}`
          : ''
      }
      tall
    >
      {specItem ? (
        // ===============================================
        // SPECIFICATIONS POPUP
        // ===============================================

        <View style={styles.specContent}>
          <Pressable
            onPress={closeSpecifications}
            style={styles.specBack}
          >
            <Ionicons
              name="arrow-back"
              size={18}
              color={colors.primary}
            />

            <T
              size={12}
              weight="bold"
              color={colors.primary}
            >
              Back to components
            </T>
          </Pressable>

          <T
            size={15}
            weight="bold"
            style={{ marginBottom: 16 }}
          >
            {specItem.product_name}
          </T>

          {specLoading ? (
            <Loader style={{ padding: 30 }} />
          ) : specError ? (
            <T
              color={colors.danger}
              align="center"
              style={{ padding: 20 }}
            >
              {specError}
            </T>
          ) : sections.length === 0 ? (
            <Empty
              icon="list-outline"
              title="No specifications yet"
              message="Specifications are not available for this product."
            />
          ) : (
            <View style={{ gap: 16 }}>
              {sections.map((section, sectionIndex) => (
                <View
                  key={`${section.title}-${sectionIndex}`}
                >
                  <T
                    size={13}
                    weight="bold"
                    color={colors.primary}
                    style={{ marginBottom: 8 }}
                  >
                    {section.title}
                  </T>

                  <Card
                    padded={false}
                    style={{ overflow: 'hidden' }}
                  >
                    {section.rows.map(
                      ([key, value], index) => (
                        <View
                          key={`${key}-${index}`}
                          style={[
                            styles.specRow,
                            index % 2 === 0 &&
                              styles.specAlternateRow,
                            index !== section.rows.length - 1 &&
                              styles.specDivider,
                          ]}
                        >
                          <T
                            size={12}
                            color={colors.muted}
                            style={{ width: '38%' }}
                          >
                            {key}
                          </T>

                          <T
                            size={12}
                            weight="medium"
                            style={{
                              flex: 1,
                              minWidth: 0,
                            }}
                          >
                            {value}
                          </T>
                        </View>
                      )
                    )}
                  </Card>
                </View>
              ))}
            </View>
          )}

          <Button
            title="Close Specifications"
            variant="ghost"
            onPress={closeSpecifications}
            style={{ marginTop: 20 }}
          />
        </View>
      ) : (
        // ===============================================
        // COMPONENT LIST
        // ===============================================

        <>
          <View style={styles.pickerHeader}>
            <SearchBar
              value={q}
              onChangeText={setQ}
              placeholder="Search parts…"
            />

            {/* INTERACTION HINTS */}

            <View style={styles.hintBox}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={colors.primary}
              />

              <View style={{ flex: 1, gap: 4 }}>
                <T size={11} color={colors.text2}>
                  Tap product name to view details.
                </T>

                <T size={11} color={colors.text2}>
                  Long-press name to view specifications.
                </T>

                <T size={11} color={colors.text2}>
                  Tap + to add a component.
                </T>
              </View>
            </View>
          </View>

          {/* OPENING PRODUCT LOADING MESSAGE */}

          {openingProduct && (
            <View style={styles.openingMessage}>
              <T size={12} color={colors.primary}>
                Opening product details…
              </T>
            </View>
          )}

          {/* COMPONENTS */}

          {loading ? (
            <Loader style={{ padding: 40 }} />
          ) : error ? (
            <T
              color={colors.danger}
              align="center"
              style={{ padding: 24 }}
            >
              {error}
            </T>
          ) : items.length === 0 ? (
            <Empty
              icon="search-outline"
              title="No parts found"
              message="No products are mapped to this component yet."
            />
          ) : (
            <FlatList
              scrollEnabled={false}
              data={items}
              keyExtractor={(i) => String(i.id)}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const unavailable = Number(item.stock) <= 0;

                const addDisabled =
                  unavailable || busy || openingProduct;

                const detailDisabled =
                  openingProduct || busy;

                return (
                  <View style={styles.partRow}>

                    {/* PRODUCT IMAGE */}

                    <Img
                      uri={item.image}
                      style={styles.pickerImage}
                    />

                    <View style={{ flex: 1, minWidth: 0 }}>

                      {/* PRODUCT NAME LINK */}

                      <Pressable
                        onPress={() => void openProduct(item)}
                        onLongPress={() =>
                          openSpecifications(item)
                        }
                        delayLongPress={450}
                        disabled={detailDisabled}
                        accessibilityRole="link"
                        accessibilityLabel={item.product_name}
                        accessibilityHint="Tap for details. Long press for specifications."
                        style={({ pressed }) => ({
                          opacity: pressed ? 0.65 : 1,
                        })}
                      >
                        <T
                          size={12.5}
                          weight="medium"
                          color="#2563EB"
                          numberOfLines={3}
                          style={styles.productLink}
                        >
                          {item.product_name}
                        </T>
                      </Pressable>

                      {/* BRAND AND VARIANT */}

                      <T
                        size={11}
                        color={colors.muted}
                        style={{ marginTop: 4 }}
                      >
                        {[
                          item.brand,
                          item.ram,
                          item.storage,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </T>

                      {/* PRODUCT PRICE */}

                      <T
                        size={13}
                        weight="bold"
                        color={colors.primary}
                        style={{ marginTop: 4 }}
                      >
                        {money(num(item.discounted_price))}
                      </T>

                      {/* OUT OF STOCK */}

                      {unavailable && (
                        <T
                          size={10.5}
                          color={colors.danger}
                          style={{ marginTop: 3 }}
                        >
                          Out of stock
                        </T>
                      )}
                    </View>

                    {/* ADD BUTTON */}

                    <Pressable
                      onPress={() => onSelect(item)}
                      disabled={addDisabled}
                      accessibilityRole="button"
                      accessibilityLabel={`Add ${item.product_name}`}
                      accessibilityState={{
                        disabled: addDisabled,
                      }}
                      style={({ pressed }) => [
                        styles.pickerAddButton,
                        unavailable &&
                          styles.pickerAddDisabled,
                        (pressed || busy || openingProduct) && {
                          opacity: 0.6,
                        },
                      ]}
                    >
                      <Ionicons
                        name="add"
                        size={23}
                        color={
                          unavailable
                            ? colors.muted
                            : colors.white
                        }
                      />
                    </Pressable>
                  </View>
                );
              }}
            />
          )}
        </>
      )}
    </Sheet>
  );
}

// =======================================================
// STYLES
// =======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  head: {
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },

  savedBuilds: {
    marginBottom: 14,
  },

  buildRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },

  buildRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },

  buildSelect: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 34,
  },

  actionIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },

  createRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },

  activeBuildHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },

  activeEditButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  compat: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    marginBottom: 14,
  },

  componentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },

  componentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },

  componentImage: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#FAFAFC',
  },

  slotIcon: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  editFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
  },

  // =====================================================
  // COMPONENT PICKER STYLES
  // =====================================================

  pickerHeader: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },

  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },

  openingMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    gap: 8,
  },

  partRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  pickerImage: {
    width: 60,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#FAFAFC',
  },

  productLink: {
    textDecorationLine: 'underline',
    lineHeight: 19,
  },

  pickerAddButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pickerAddDisabled: {
    backgroundColor: colors.border,
    opacity: 0.6,
  },

  // =====================================================
  // SPECIFICATIONS POPUP STYLES
  // =====================================================

  specContent: {
    padding: 16,
    paddingBottom: 24,
  },

  specBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
    alignSelf: 'flex-start',
  },

  specRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: colors.white,
  },

  specAlternateRow: {
    backgroundColor: '#FAFAFC',
  },

  specDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});