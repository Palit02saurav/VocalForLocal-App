import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  FlatList,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "@/components/Screen";
import Field from "@/components/forms/Field";
import api, { client } from "@/lib/api";
import { colors } from "@/lib/theme";
import { getCurrentUser, setCurrentUser, signOut } from "@/lib/auth";
import { getWishlist } from "@/lib/wishlist";
import { onStorage } from "@/lib/events";
import { showToast } from "@/lib/toast";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

const TABS = [
  { key: "profile", label: "My Profile" },
  { key: "addresses", label: "Addresses" },
  { key: "reviews", label: "My Reviews" },
];

const toForm = (u) => ({
  name: u.name || "",
  phone: u.phone || "",
  dob: u.dob ? String(u.dob).slice(0, 10) : "",
});

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

function StatePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>
        State <Text style={{ color: "#d64545" }}>*</Text>
      </Text>
      <Pressable style={styles.picker} onPress={() => setOpen(true)}>
        <Text style={[styles.pickerText, !value && { color: "#999" }]}>
          {value || "Select state"}
        </Text>
        <Ionicons name="chevron-down" size={18} color="#777" />
      </Pressable>
      <Modal
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHead}>
            <Text style={styles.modalTitle}>Select state</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={8}>
              <Text style={styles.modalClose}>Close</Text>
            </Pressable>
          </View>
          <FlatList
            data={INDIAN_STATES}
            keyExtractor={(s) => s}
            renderItem={({ item }) => (
              <Pressable
                style={styles.stateRow}
                onPress={() => {
                  onChange(item);
                  setOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.stateText,
                    item === value && {
                      color: colors.green,
                      fontWeight: "800",
                    },
                  ]}
                >
                  {item}
                </Text>
                {item === value && (
                  <Ionicons name="checkmark" size={18} color={colors.green} />
                )}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

export default function Profile() {
  const router = useRouter();
  const [user, setUser] = useState(getCurrentUser());
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("profile");
  const [stats, setStats] = useState({ wishlist: 0, reviews: 0 });
  const [reviews, setReviews] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", dob: "" });

  const [addrEditing, setAddrEditing] = useState(false);
  const [addrSaving, setAddrSaving] = useState(false);
  const [addrForm, setAddrForm] = useState({
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [showPw, setShowPw] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const current = getCurrentUser();
      if (!current) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const res = await api.get("/customer/auth/me");
        const u = res.data?.data?.user;
        if (u) {
          setUser(u);
          setForm(toForm(u));
        }
      } catch {
        setForm(toForm(current));
      }
      const wl = await getWishlist();
      let rv = [];
      try {
        const res = await api.get("/reviews/mine");
        rv = res.data?.data?.reviews || [];
      } catch {}
      setReviews(rv);
      setStats({ wishlist: wl.length, reviews: rv.length });
      setLoading(false);
    })();
    return onStorage(() => {
      if (!getCurrentUser()) setUser(null);
    });
  }, []);

  const applyUser = (updated) => {
    setUser(updated);
    setCurrentUser(updated);
  };

  const pickPhoto = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (picked.canceled) return;
    const asset = picked.assets[0];
    const type = asset.mimeType || "image/jpeg";
    if (!["image/jpeg", "image/png", "image/webp"].includes(type)) {
      showToast("Only JPG, PNG or WEBP images are allowed.", "error");
      return;
    }
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      showToast("Image must be 5MB or smaller.", "error");
      return;
    }
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("image", {
        uri: asset.uri,
        name: asset.fileName || "avatar.jpg",
        type,
      });
      const res = await client.post("/customer/auth/me/avatar", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      applyUser({ ...user, avatar_url: res.data?.data?.avatar_url });
      showToast("Profile photo updated!");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Could not upload photo.",
        "error",
      );
    }
    setUploadingPhoto(false);
  };

  const saveProfile = async () => {
    if (!form.name.trim()) {
      showToast("Name is required.", "error");
      return;
    }
    if (form.phone && !/^\d{10}$/.test(form.phone.trim())) {
      showToast("Enter a valid 10-digit phone number.", "error");
      return;
    }
    if (form.dob && !/^\d{4}-\d{2}-\d{2}$/.test(form.dob.trim())) {
      showToast("Date of birth must look like 1995-08-24.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await api.patch("/customer/auth/me", {
        name: form.name.trim(),
        phone: form.phone.trim(),
        dob: form.dob.trim() || null,
      });
      applyUser({ ...user, ...res.data?.data?.user });
      setEditing(false);
      showToast("Profile updated successfully!");
    } catch (err) {
      showToast(err.message || "Could not save your profile.", "error");
    }
    setSaving(false);
  };

  const openAddrEdit = () => {
    setAddrForm({
      address: user.address || "",
      city: user.city || "",
      state: user.state || "",
      pincode: user.pincode || "",
    });
    setAddrEditing(true);
  };

  const saveAddress = async () => {
    const a = addrForm;
    if (
      !a.address.trim() ||
      !a.city.trim() ||
      !a.state ||
      !/^\d{6}$/.test(a.pincode.trim())
    ) {
      showToast(
        "Enter the address, city, state and a valid 6-digit pincode.",
        "error",
      );
      return;
    }
    setAddrSaving(true);
    try {
      const res = await api.patch("/customer/auth/me", {
        address: a.address.trim(),
        city: a.city.trim(),
        state: a.state,
        pincode: a.pincode.trim(),
      });
      applyUser({ ...user, ...res.data?.data?.user });
      setAddrEditing(false);
      showToast("Address saved!");
    } catch (err) {
      showToast(err.message || "Could not save your address.", "error");
    }
    setAddrSaving(false);
  };

  const deleteAddress = () => {
    Alert.alert("Remove address", "Remove this address?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await api.patch("/customer/auth/me", {
              address: "",
              city: "",
              state: "",
              pincode: "",
            });
            applyUser({ ...user, ...res.data?.data?.user });
            showToast("Address removed.");
          } catch {
            showToast("Could not remove the address.", "error");
          }
        },
      },
    ]);
  };

  const changePassword = async () => {
    if (pw.next.length < 6) {
      showToast("New password must be at least 6 characters.", "error");
      return;
    }
    if (pw.next !== pw.confirm) {
      showToast("New password and confirm password do not match.", "error");
      return;
    }
    setPwSaving(true);
    try {
      await api.patch("/customer/auth/me/password", {
        current_password: pw.current,
        new_password: pw.next,
      });
      showToast("Password changed successfully!");
      setPw({ current: "", next: "", confirm: "" });
      setShowPw(false);
    } catch (err) {
      showToast(err.message || "Could not change password.", "error");
    }
    setPwSaving(false);
  };

  const logout = async () => {
    await signOut();
    router.replace("/");
  };

  if (loading) {
    return (
      <Screen footer={false}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.green} />
        </View>
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen>
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🔒</Text>
          <Text style={styles.emptyTitle}>Sign in to view your profile</Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => router.push("/login")}
          >
            <Text style={styles.primaryText}>Sign in</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const initial = user.name?.charAt(0).toUpperCase() || "?";
  const hasAddress = !!(
    user.address ||
    user.city ||
    user.state ||
    user.pincode
  );

  return (
    <Screen>
      <View style={styles.page}>
        {/* Header */}
        <View style={styles.card}>
          <View style={styles.headRow}>
            <Pressable onPress={pickPhoto} disabled={uploadingPhoto}>
              {user.avatar_url ? (
                <Image
                  source={{ uri: user.avatar_url }}
                  style={styles.avatar}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarInitial}>{initial}</Text>
                </View>
              )}
              <View style={styles.camera}>
                {uploadingPhoto ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="camera" size={14} color="#fff" />
                )}
              </View>
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              {!!user.created_at && (
                <Text style={styles.member}>
                  Member since {formatDate(user.created_at)}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.quickRow}>
            <Pressable
              style={styles.quick}
              onPress={() => router.push("/trackorder")}
            >
              <Ionicons
                name="bag-handle-outline"
                size={20}
                color={colors.green}
              />
              <Text style={styles.quickText}>My Orders</Text>
            </Pressable>
            <Pressable
              style={styles.quick}
              onPress={() => router.push("/wishlist")}
            >
              <Ionicons name="heart-outline" size={20} color={colors.green} />
              <Text style={styles.quickText}>Wishlist ({stats.wishlist})</Text>
            </Pressable>
            <Pressable style={styles.quick} onPress={() => setTab("reviews")}>
              <Ionicons name="star-outline" size={20} color={colors.green} />
              <Text style={styles.quickText}>Reviews ({stats.reviews})</Text>
            </Pressable>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {TABS.map((t) => (
            <Pressable
              key={t.key}
              style={[styles.tab, tab === t.key && styles.tabActive]}
              onPress={() => setTab(t.key)}
            >
              <Text
                style={[styles.tabText, tab === t.key && styles.tabTextActive]}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* My Profile */}
        {tab === "profile" && (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Personal Information</Text>
              {!editing && (
                <Pressable
                  onPress={() => {
                    setForm(toForm(user));
                    setEditing(true);
                  }}
                >
                  <Text style={styles.link}>Edit</Text>
                </Pressable>
              )}
            </View>

            {editing ? (
              <>
                <Field
                  label="Full name"
                  required
                  value={form.name}
                  onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
                />
                <Field
                  label="Phone"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={form.phone}
                  onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))}
                />
                <Field
                  label="Date of birth (YYYY-MM-DD)"
                  placeholder="1995-08-24"
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  value={form.dob}
                  onChangeText={(v) => setForm((f) => ({ ...f, dob: v }))}
                />
                <View style={styles.btnRow}>
                  <Pressable
                    style={styles.ghostBtn}
                    onPress={() => setEditing(false)}
                  >
                    <Text style={styles.ghostText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={styles.saveBtn}
                    onPress={saveProfile}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.saveText}>Save</Text>
                    )}
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <InfoRow label="Full name" value={user.name} />
                <InfoRow label="Email" value={user.email} />
                <InfoRow label="Phone" value={user.phone} />
                <InfoRow
                  label="Date of birth"
                  value={user.dob ? formatDate(user.dob) : ""}
                />
              </>
            )}

            <View style={styles.divider} />

            <Pressable onPress={() => setShowPw((s) => !s)}>
              <Text style={styles.link}>
                {showPw ? "Hide change password" : "Change password"}
              </Text>
            </Pressable>
            {showPw && (
              <>
                <Field
                  label="Current password"
                  secureTextEntry
                  autoCapitalize="none"
                  value={pw.current}
                  onChangeText={(v) => setPw((p) => ({ ...p, current: v }))}
                />
                <Field
                  label="New password"
                  secureTextEntry
                  autoCapitalize="none"
                  value={pw.next}
                  onChangeText={(v) => setPw((p) => ({ ...p, next: v }))}
                />
                <Field
                  label="Confirm new password"
                  secureTextEntry
                  autoCapitalize="none"
                  value={pw.confirm}
                  onChangeText={(v) => setPw((p) => ({ ...p, confirm: v }))}
                />
                <Pressable
                  style={styles.saveBtn}
                  onPress={changePassword}
                  disabled={pwSaving}
                >
                  {pwSaving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.saveText}>Update password</Text>
                  )}
                </Pressable>
              </>
            )}

            <View style={styles.divider} />
            <Pressable style={styles.logoutBtn} onPress={logout}>
              <Ionicons name="log-out-outline" size={18} color="#d64545" />
              <Text style={styles.logoutText}>Log out</Text>
            </Pressable>
          </View>
        )}

        {/* Addresses */}
        {tab === "addresses" && (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Saved Address</Text>
              {!addrEditing && (
                <Pressable onPress={openAddrEdit}>
                  <Text style={styles.link}>
                    {hasAddress ? "Edit" : "Add address"}
                  </Text>
                </Pressable>
              )}
            </View>

            {addrEditing ? (
              <>
                <Field
                  label="Address"
                  required
                  multiline
                  value={addrForm.address}
                  placeholder="House no, street, area"
                  onChangeText={(v) =>
                    setAddrForm((f) => ({ ...f, address: v }))
                  }
                />
                <Field
                  label="City"
                  required
                  value={addrForm.city}
                  onChangeText={(v) => setAddrForm((f) => ({ ...f, city: v }))}
                />
                <StatePicker
                  value={addrForm.state}
                  onChange={(v) => setAddrForm((f) => ({ ...f, state: v }))}
                />
                <Field
                  label="Pincode"
                  required
                  keyboardType="number-pad"
                  maxLength={6}
                  value={addrForm.pincode}
                  onChangeText={(v) =>
                    setAddrForm((f) => ({ ...f, pincode: v }))
                  }
                />
                <View style={styles.btnRow}>
                  <Pressable
                    style={styles.ghostBtn}
                    onPress={() => setAddrEditing(false)}
                  >
                    <Text style={styles.ghostText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={styles.saveBtn}
                    onPress={saveAddress}
                    disabled={addrSaving}
                  >
                    {addrSaving ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.saveText}>Save</Text>
                    )}
                  </Pressable>
                </View>
              </>
            ) : hasAddress ? (
              <>
                <Text style={styles.addrText}>
                  {[user.address, user.city, user.state, user.pincode]
                    .filter(Boolean)
                    .join(", ")}
                </Text>
                <Pressable style={styles.logoutBtn} onPress={deleteAddress}>
                  <Ionicons name="trash-outline" size={16} color="#d64545" />
                  <Text style={styles.logoutText}>Remove address</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.muted}>
                You have not saved an address yet. It will be filled in
                automatically at checkout.
              </Text>
            )}
          </View>
        )}

        {/* Reviews */}
        {tab === "reviews" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>My Reviews</Text>
            {reviews.length === 0 ? (
              <View
                style={{ alignItems: "center", gap: 8, paddingVertical: 12 }}
              >
                <Text style={{ fontSize: 36 }}>⭐</Text>
                <Text style={styles.muted}>
                  You have not reviewed anything yet.
                </Text>
                <Pressable onPress={() => router.push("/trackorder")}>
                  <Text style={styles.link}>Go to My Orders</Text>
                </Pressable>
              </View>
            ) : (
              reviews.map((rv, i) => (
                <View
                  key={rv.id}
                  style={[styles.revRow, i > 0 && styles.revBorder]}
                >
                  <Image
                    source={{
                      uri:
                        rv.product?.image_url ||
                        "https://placehold.co/300x300/png?text=No+Image",
                    }}
                    style={styles.revImg}
                    contentFit="cover"
                  />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Pressable
                      disabled={!rv.product?.sku}
                      onPress={() => router.push(`/shop/${rv.product.sku}`)}
                    >
                      <Text style={styles.revName} numberOfLines={2}>
                        {rv.product?.name || "Product no longer available"}
                      </Text>
                    </Pressable>
                    <Text style={styles.stars}>
                      {"★".repeat(rv.rating)}
                      <Text style={{ color: "#ddd" }}>
                        {"★".repeat(5 - rv.rating)}
                      </Text>
                    </Text>
                    {!!rv.comment && (
                      <Text style={styles.revComment}>{rv.comment}</Text>
                    )}
                    <Text style={styles.revDate}>
                      {formatDate(rv.created_at)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </View>
    </Screen>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || "—"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  page: { padding: 14, gap: 14 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
  },
  headRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: "#eee" },
  avatarFallback: {
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { color: "#fff", fontSize: 28, fontWeight: "800" },
  camera: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.greenDark,
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  userName: { fontSize: 19, fontWeight: "800", color: colors.text },
  userEmail: { fontSize: 13, color: "#666", marginTop: 2 },
  member: { fontSize: 12, color: colors.muted, marginTop: 2 },
  quickRow: { flexDirection: "row", gap: 8 },
  quick: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.soft,
  },
  quickText: { fontSize: 11.5, fontWeight: "700", color: colors.text },
  tabs: { flexDirection: "row", gap: 8 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  tabActive: { backgroundColor: colors.green, borderColor: colors.green },
  tabText: { fontSize: 13, fontWeight: "700", color: "#333" },
  tabTextActive: { color: "#fff" },
  cardHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  link: { fontSize: 13.5, fontWeight: "700", color: colors.green },
  muted: { fontSize: 13.5, color: colors.muted, lineHeight: 20 },
  infoRow: { gap: 2 },
  infoLabel: { fontSize: 12, color: colors.muted },
  infoValue: { fontSize: 15, fontWeight: "600", color: colors.text },
  divider: { height: 1, backgroundColor: "#eee" },
  btnRow: { flexDirection: "row", gap: 10 },
  saveBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: { color: "#fff", fontWeight: "800", fontSize: 14.5 },
  ghostBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  ghostText: { color: "#333", fontWeight: "700", fontSize: 14.5 },
  logoutBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  logoutText: { color: "#d64545", fontWeight: "700", fontSize: 14 },
  addrText: { fontSize: 15, color: colors.text, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: "700", color: "#333" },
  picker: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pickerText: { fontSize: 14.5, color: "#222" },
  modal: { flex: 1, backgroundColor: "#fff", paddingTop: 40 },
  modalHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  modalClose: { fontSize: 14, fontWeight: "700", color: colors.green },
  stateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f1f1",
  },
  stateText: { fontSize: 15, color: "#222" },
  revRow: { flexDirection: "row", gap: 12 },
  revBorder: { borderTopWidth: 1, borderTopColor: "#eee", paddingTop: 12 },
  revImg: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#f3f3f3",
  },
  revName: { fontSize: 14, fontWeight: "700", color: colors.text },
  stars: { fontSize: 16, color: "#f5a623" },
  revComment: { fontSize: 13.5, color: "#444" },
  revDate: { fontSize: 12, color: colors.muted },
  empty: { alignItems: "center", padding: 40, gap: 10 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 20, fontWeight: "800", color: colors.text },
  primaryBtn: {
    marginTop: 8,
    height: 46,
    paddingHorizontal: 28,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
