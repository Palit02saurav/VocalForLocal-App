import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  TextInput,
  Modal,
  ScrollView,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import adminApi from "@/lib/api";
import { getAdminUser } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { rupees, fmtDate } from "@/lib/format";
import { uploadImage } from "@/lib/upload";
import { getSellerName, buildQuery, productPill } from "@/lib/productData";
import { Pill } from "@/components/ui";
import Select from "@/components/Select";

const PER_PAGE = 10;
const PLACEHOLDER = "https://placehold.co/100x100?text=No+Image";

export default function Products({
  productType = null,
  approvalStatus = null,
  deliveryType = null,
  title = "Products",
  subtitle = "Manage all products in your marketplace.",
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const isSeller = getAdminUser()?.role === "SELLER";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [seller, setSeller] = useState("All Sellers");
  const [status, setStatus] = useState("All Status");
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState(null);

  // edit-request modal (sellers only)
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(null);
  const [imageAsset, setImageAsset] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [editError, setEditError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const q = buildQuery({ productType, approvalStatus, deliveryType });
      const res = await adminApi.get(`/products${q}`);
      setProducts(res.data?.data?.products || []);
    } catch (err) {
      setError(
        err.status
          ? err.message
          : "Could not reach the server. Is the backend running?",
      );
    } finally {
      setLoading(false);
    }
  }, [productType, approvalStatus, deliveryType]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products],
  );
  const sellers = useMemo(
    () =>
      Array.from(
        new Set(
          products.map((p) => getSellerName(p)).filter((s) => s && s !== "—"),
        ),
      ),
    [products],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q);
      const matchesCategory =
        category === "All Categories" || p.category === category;
      const matchesSeller =
        seller === "All Sellers" || getSellerName(p) === seller;
      const matchesStatus = status === "All Status" || p.status === status;
      return matchesSearch && matchesCategory && matchesSeller && matchesStatus;
    });
  }, [products, search, category, seller, status]);

  useEffect(() => {
    setPage(1);
  }, [search, category, seller, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PER_PAGE,
    safePage * PER_PAGE,
  );

  const goPage = (n) => {
    setPage(n);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const stats = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.status === "Active").length;
    const out = products.filter((p) => p.status === "Out of Stock").length;
    const low = products.filter((p) => p.status === "Low Stock").length;
    const pct = (n) => (total ? `${Math.round((n / total) * 100)}%` : "0%");
    return [
      {
        label: "Total Products",
        value: total.toLocaleString("en-IN"),
        sub: "in marketplace",
        icon: "cube-outline",
        color: "#2f8d46",
        bg: "#e6f4ea",
      },
      {
        label: "Active Products",
        value: active.toLocaleString("en-IN"),
        sub: `${pct(active)} of total`,
        icon: "storefront-outline",
        color: "#e07b2a",
        bg: "#fdeee0",
      },
      {
        label: "Out of Stock",
        value: out.toLocaleString("en-IN"),
        sub: `${pct(out)} of total`,
        icon: "archive-outline",
        color: "#7b5fc4",
        bg: "#f0ecfa",
      },
      {
        label: "Low Stock",
        value: low.toLocaleString("en-IN"),
        sub: `${pct(low)} of total`,
        icon: "warning-outline",
        color: "#e63946",
        bg: "#fdeaec",
      },
    ];
  }, [products]);

  const handleReset = () => {
    setSearch("");
    setCategory("All Categories");
    setSeller("All Sellers");
    setStatus("All Status");
    setPage(1);
  };

  const handleDelete = (p) => {
    Alert.alert(
      "Delete product",
      `Delete "${p.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeletingId(p.id);
            try {
              await adminApi.delete(`/products/${p.id}`);
              setProducts((prev) => prev.filter((x) => x.id !== p.id));
              showToast("Product deleted.");
            } catch (err) {
              showToast(
                err.message || "Could not delete the product.",
                "error",
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  const openEdit = (p) => {
    setEditError("");
    setImageAsset(null);
    setForm({
      category: p.category || "",
      price: String(p.price ?? ""),
      stock: String(p.stock ?? ""),
      description: p.description || "",
      image_url: p.image_url || "",
    });
    setEditing(p);
  };

  const closeEdit = () => {
    setEditing(null);
    setForm(null);
    setImageAsset(null);
    setEditError("");
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast("Allow photo access to change the image.", "error");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.length) {
      setImageAsset(result.assets[0]);
    }
  };

  const submitEdit = async () => {
    if (!editing || !form) return;
    if (!form.category || form.price === "" || form.stock === "") {
      setEditError("Category, price and stock are required.");
      return;
    }
    setSubmitting(true);
    setEditError("");
    try {
      let image_url = form.image_url;
      if (imageAsset) image_url = await uploadImage(imageAsset);
      await adminApi.patch(`/products/${editing.id}/request-edit`, {
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        description: form.description,
        image_url,
      });
      showToast("Edit request submitted. A superadmin will review it.");
      closeEdit();
    } catch (err) {
      setEditError(err.message || "Could not submit the edit request.");
    } finally {
      setSubmitting(false);
    }
  };

  const header = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.muted}>{subtitle}</Text>
        </View>
        <Pressable
          style={styles.addBtn}
          onPress={() =>
            router.push(
              deliveryType === "Fresh"
                ? "/fresh-delivery/new"
                : "/products/new",
            )
          }
        >
          <Text style={styles.addText}>
            {deliveryType === "Fresh" ? "+ Fresh" : "+ Add"}
          </Text>
        </Pressable>
      </View>

      <View style={styles.statsGrid}>
        {stats.map((c) => (
          <View key={c.label} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: c.bg }]}>
              <Ionicons name={c.icon} size={20} color={c.color} />
            </View>
            <Text style={styles.statLabel}>{c.label}</Text>
            <Text style={styles.statValue}>{c.value}</Text>
            <Text style={styles.statSub}>{c.sub}</Text>
          </View>
        ))}
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={17} color="#888" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by product name, SKU..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
      </View>

      <Select
        label="Category"
        value={category}
        options={["All Categories", ...categories]}
        onChange={setCategory}
      />
      <Select
        label="Seller"
        value={seller}
        options={["All Sellers", ...sellers]}
        onChange={setSeller}
      />
      <Select
        label="Status"
        value={status}
        options={["All Status", "Active", "Low Stock", "Out of Stock"]}
        onChange={setStatus}
      />
      <Pressable style={styles.resetBtn} onPress={handleReset}>
        <Ionicons name="refresh-outline" size={14} color={colors.green} />
        <Text style={styles.resetText}>Reset filters</Text>
      </Pressable>
    </View>
  );

  const renderItem = ({ item: p }) => {
    const pill =
      approvalStatus === "Pending"
        ? { bg: "#fff4e5", color: "#b9770e", text: "Pending Approval" }
        : { ...productPill(p.status), text: p.status };
    return (
      <View style={styles.card}>
        <View style={styles.itemRow}>
          <Image
            source={{ uri: p.image_url || PLACEHOLDER }}
            style={styles.img}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name} numberOfLines={2}>
              {p.name}
            </Text>
            <Text style={styles.muted}>SKU: {p.sku || "—"}</Text>
            <Text style={styles.muted} numberOfLines={1}>
              {p.category} · {getSellerName(p)}
            </Text>
          </View>
          <Pill text={pill.text} bg={pill.bg} color={pill.color} />
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.price}>{rupees(p.price)}</Text>
          <Text style={styles.muted}>Stock: {p.stock}</Text>
          <Text style={styles.muted}>
            {p.createdAt ? fmtDate(p.createdAt) : "—"}
          </Text>
        </View>

        <View style={styles.actions}>
          {isSeller && (
            <Pressable style={styles.outlineBtn} onPress={() => openEdit(p)}>
              <Ionicons name="create-outline" size={15} color={colors.green} />
              <Text style={styles.outlineText}>Edit</Text>
            </Pressable>
          )}
          <Pressable
            style={[styles.outlineBtn, styles.dangerBtn]}
            disabled={deletingId === p.id}
            onPress={() => handleDelete(p)}
          >
            <Ionicons name="trash-outline" size={15} color="#d64545" />
            <Text style={styles.dangerText}>
              {deletingId === p.id ? "Deleting..." : "Delete"}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const empty = loading ? (
    <Text style={[styles.muted, styles.center]}>Loading products…</Text>
  ) : error ? (
    <View style={{ alignItems: "center", gap: 10, paddingVertical: 24 }}>
      <Text style={[styles.muted, { color: "#d64545", textAlign: "center" }]}>
        {error}
      </Text>
      <Pressable style={styles.addBtn} onPress={load}>
        <Text style={styles.addText}>Retry</Text>
      </Pressable>
    </View>
  ) : (
    <Text style={[styles.muted, styles.center]}>No products found.</Text>
  );

  const footer =
    !loading && !error && filtered.length > 0 ? (
      <View style={{ gap: 10, alignItems: "center" }}>
        <Text style={styles.muted}>
          Showing {(safePage - 1) * PER_PAGE + 1} to{" "}
          {Math.min(safePage * PER_PAGE, filtered.length)} of {filtered.length}{" "}
          products
        </Text>
        <View style={styles.pager}>
          <Pressable
            style={[styles.pageBtn, safePage === 1 && styles.pageOff]}
            disabled={safePage === 1}
            onPress={() => goPage(safePage - 1)}
          >
            <Ionicons name="chevron-back" size={18} color="#444" />
          </Pressable>
          <Text style={styles.pageText}>
            Page {safePage} of {totalPages}
          </Text>
          <Pressable
            style={[styles.pageBtn, safePage === totalPages && styles.pageOff]}
            disabled={safePage === totalPages}
            onPress={() => goPage(safePage + 1)}
          >
            <Ionicons name="chevron-forward" size={18} color="#444" />
          </Pressable>
        </View>
      </View>
    ) : null;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={listRef}
        data={paginated}
        keyExtractor={(p) => String(p.sku || p.id)}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />

      <Modal
        visible={!!editing}
        transparent
        animationType="slide"
        onRequestClose={closeEdit}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.backdrop}>
            <Pressable style={{ flex: 1 }} onPress={closeEdit} />
            <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
              {editing && form && (
                <ScrollView
                  contentContainerStyle={{ gap: 14 }}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.rowBetween}>
                    <Text
                      style={[styles.sheetTitle, { flex: 1 }]}
                      numberOfLines={2}
                    >
                      Edit "{editing.name}"
                    </Text>
                    <Pressable onPress={closeEdit} hitSlop={10}>
                      <Ionicons name="close" size={26} color="#444" />
                    </Pressable>
                  </View>
                  <Text style={styles.muted}>
                    Changes are sent to the superadmin for approval and won't go
                    live until approved.
                  </Text>

                  <View style={{ gap: 6 }}>
                    <Text style={styles.fieldLabel}>Product Name (locked)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: "#f3f5f4" }]}
                      value={editing.name}
                      editable={false}
                    />
                  </View>

                  <Select
                    label="Category"
                    value={form.category}
                    options={categories}
                    onChange={(v) => setForm((f) => ({ ...f, category: v }))}
                  />

                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <View style={{ flex: 1, gap: 6 }}>
                      <Text style={styles.fieldLabel}>Price (₹)</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={form.price}
                        onChangeText={(v) =>
                          setForm((f) => ({ ...f, price: v }))
                        }
                      />
                    </View>
                    <View style={{ flex: 1, gap: 6 }}>
                      <Text style={styles.fieldLabel}>Stock</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={form.stock}
                        onChangeText={(v) =>
                          setForm((f) => ({ ...f, stock: v }))
                        }
                      />
                    </View>
                  </View>

                  <View style={{ gap: 6 }}>
                    <Text style={styles.fieldLabel}>Description</Text>
                    <TextInput
                      style={[
                        styles.input,
                        {
                          height: 96,
                          textAlignVertical: "top",
                          paddingTop: 10,
                        },
                      ]}
                      multiline
                      value={form.description}
                      onChangeText={(v) =>
                        setForm((f) => ({ ...f, description: v }))
                      }
                    />
                  </View>

                  <View style={{ gap: 6 }}>
                    <Text style={styles.fieldLabel}>Product Image</Text>
                    <View style={styles.itemRow}>
                      <Image
                        source={{
                          uri: imageAsset?.uri || form.image_url || PLACEHOLDER,
                        }}
                        style={styles.img}
                      />
                      <Pressable style={styles.outlineBtn} onPress={pickImage}>
                        <Text style={styles.outlineText}>Change Image</Text>
                      </Pressable>
                    </View>
                  </View>

                  {editError ? (
                    <Text style={styles.errorText}>{editError}</Text>
                  ) : null}

                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <Pressable
                      style={[styles.outlineBtn, { flex: 1, height: 46 }]}
                      onPress={closeEdit}
                    >
                      <Text style={styles.outlineText}>Cancel</Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.bigPrimary,
                        { flex: 1 },
                        submitting && { opacity: 0.6 },
                      ]}
                      disabled={submitting}
                      onPress={submitEdit}
                    >
                      <Text style={styles.addText}>
                        {submitting ? "Submitting..." : "Update Details"}
                      </Text>
                    </Pressable>
                  </View>
                </ScrollView>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  muted: { fontSize: 12.5, color: colors.muted },
  center: { textAlign: "center", paddingVertical: 30 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  addBtn: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 9,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  addText: { color: "#fff", fontSize: 13.5, fontWeight: "700" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "48%",
    padding: 12,
    gap: 2,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  statLabel: { fontSize: 12, color: colors.muted },
  statValue: { fontSize: 20, fontWeight: "800", color: colors.text },
  statSub: { fontSize: 11.5, color: colors.muted },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.text },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
  },
  resetText: { fontSize: 13, fontWeight: "700", color: colors.green },
  card: {
    padding: 14,
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  img: { width: 54, height: 54, borderRadius: 8, backgroundColor: "#eee" },
  name: { fontSize: 14.5, fontWeight: "700", color: colors.text },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  price: { fontSize: 15, fontWeight: "800", color: colors.text },
  actions: { flexDirection: "row", gap: 10 },
  outlineBtn: {
    flex: 1,
    height: 40,
    flexDirection: "row",
    gap: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineText: { color: colors.green, fontSize: 13.5, fontWeight: "700" },
  dangerBtn: { borderColor: "#d64545" },
  dangerText: { color: "#d64545", fontSize: 13.5, fontWeight: "700" },
  pager: { flexDirection: "row", alignItems: "center", gap: 14 },
  pageBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  pageOff: { opacity: 0.4 },
  pageText: { fontSize: 13.5, fontWeight: "700", color: colors.text },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    maxHeight: "92%",
    padding: 18,
    backgroundColor: "#fff",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  sheetTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  fieldLabel: { fontSize: 12.5, fontWeight: "700", color: "#444" },
  input: {
    height: 44,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorText: { color: "#d64545", fontSize: 13 },
  bigPrimary: {
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
});
