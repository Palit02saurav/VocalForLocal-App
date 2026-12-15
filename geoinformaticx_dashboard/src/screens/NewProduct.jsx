import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import adminApi from "@/lib/api";
import { getAdminUser } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { showToast } from "@/lib/toast";
import { uploadImage } from "@/lib/upload";
import Select from "@/components/Select";
import {
  makeDraft,
  generateSku,
  validateForm,
  buildPayload,
  STANDARD_MIN_IMAGES,
  STANDARD_MAX_IMAGES,
  FRESH_MIN_IMAGES,
  FRESH_MAX_IMAGES,
} from "@/lib/newProductData";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

// Small building blocks live outside the screen so typing never loses focus.
function Card({ icon, title, children }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {icon} {title}
      </Text>
      {children}
    </View>
  );
}

function Field({ label, error, hint, children }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {children}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function Input(props) {
  return (
    <TextInput
      placeholderTextColor="#9aa3a0"
      {...props}
      style={[styles.input, props.multiline && styles.textarea, props.style]}
    />
  );
}

function Check({ checked, onToggle, children }) {
  return (
    <Pressable style={styles.checkRow} onPress={onToggle}>
      <Ionicons
        name={checked ? "checkbox" : "square-outline"}
        size={24}
        color={checked ? colors.green : "#888"}
      />
      <Text style={styles.checkText}>{children}</Text>
    </Pressable>
  );
}

export default function NewProduct({ fresh = false }) {
  const router = useRouter();
  const user = getAdminUser();
  const isSeller = user?.role === "SELLER";
  const isVendor = user?.role === "VENDOR";
  const ctx = { fresh, isVendor, isSeller };
  const MIN_IMAGES = fresh ? FRESH_MIN_IMAGES : STANDARD_MIN_IMAGES;
  const MAX_IMAGES = fresh ? FRESH_MAX_IMAGES : STANDARD_MAX_IMAGES;
  const basePath = fresh ? "/fresh-delivery" : "/products";
  const scrollRef = useRef(null);
  const descSel = useRef({ start: 0, end: 0 });

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [sellers, setSellers] = useState([]);
  const [loadingSellers, setLoadingSellers] = useState(!(isSeller || isVendor));

  const [drafts, setDrafts] = useState(() => [
    makeDraft({ sellerId: isSeller || isVendor ? (user?.id ?? "") : "" }),
  ]);
  const [active, setActive] = useState(0);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [tagInput, setTagInput] = useState("");

  const d = drafts[active];
  const form = d.form;

  useEffect(() => {
    (async () => {
      try {
        const res = await adminApi.get(
          `/categories?type=${fresh ? "fresh" : "product"}`,
        );
        setCategories(res.data?.data?.categories || []);
      } catch {
        // leave the list empty; the hint under the field explains it
      } finally {
        setLoadingCategories(false);
      }
    })();
  }, [fresh]);

  useEffect(() => {
    if (isSeller || isVendor) return;
    (async () => {
      try {
        const res = await adminApi.get("/sellers");
        setSellers(res.data?.data?.sellers || []);
      } catch {
        // leave empty
      } finally {
        setLoadingSellers(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (submitError) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [submitError]);

  const updateActive = (fn) =>
    setDrafts((prev) => prev.map((x, i) => (i === active ? fn(x) : x)));

  const setField = (field, value) => {
    updateActive((x) => ({ ...x, form: { ...x.form, [field]: value } }));
    setErrors((e) => ({ ...e, [field]: "" }));
  };

  // ---------- drafts (several products in one go) ----------
  const switchDraft = (idx) => {
    if (idx === active) return;
    setActive(idx);
    setErrors({});
    setTagInput("");
  };

  const addDraft = () => {
    setDrafts((prev) => [...prev, makeDraft({ sellerId: form.sellerId })]);
    setActive(drafts.length);
    setErrors({});
    setTagInput("");
    setSubmitError("");
  };

  const duplicateDraft = () => {
    const copy = {
      ...makeDraft(),
      form: { ...form, name: "", sku: "" }, // name + SKU must stay unique
      tags: [...d.tags],
      images: [...d.images],
      sellerConsent: d.sellerConsent,
    };
    setDrafts((prev) => [...prev, copy]);
    setActive(drafts.length);
    setErrors({});
    setTagInput("");
    setSubmitError("");
  };

  const removeDraft = (idx) => {
    if (drafts.length === 1) return;
    const next = drafts.filter((_, i) => i !== idx);
    const nextActive =
      idx === active
        ? Math.max(0, idx - 1)
        : idx < active
          ? active - 1
          : active;
    setDrafts(next);
    setActive(nextActive);
    setErrors({});
    setTagInput("");
    setSubmitError("");
  };

  // ---------- product type ----------
  const changeProductType = (label) => {
    if (label === "Regional Famous Product") {
      Alert.alert(
        "Mark as Regional Famous Product?",
        "Regional Famous Product means a region's specific famous product.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Confirm",
            onPress: () => setField("productType", "Regional Famous"),
          },
        ],
      );
      return;
    }
    setField("productType", "Regular");
  };

  // ---------- tags ----------
  const addTag = (raw) => {
    const cleaned = raw.trim().replace(/^#+/, "");
    if (!cleaned) return;
    const tag = `#${cleaned}`;
    if (!d.tags.includes(tag))
      updateActive((x) => ({ ...x, tags: [...x.tags, tag] }));
    setTagInput("");
  };

  const onTagChange = (text) => {
    if (text.endsWith(",")) addTag(text.slice(0, -1));
    else setTagInput(text);
  };

  const onTagKeyPress = (e) => {
    if (e.nativeEvent.key === "Backspace" && !tagInput && d.tags.length > 0) {
      updateActive((x) => ({ ...x, tags: x.tags.slice(0, -1) }));
    }
  };

  const removeTag = (idx) =>
    updateActive((x) => ({ ...x, tags: x.tags.filter((_, i) => i !== idx) }));

  // ---------- description formatting ----------
  const applyFormat = (tag) => {
    const { start, end } = descSel.current;
    const text = form.description;
    const selected = text.slice(start, end);
    let wrapped;
    if (tag === "bold") wrapped = `**${selected || "bold text"}**`;
    else if (tag === "italic") wrapped = `_${selected || "italic text"}_`;
    else if (tag === "underline")
      wrapped = `__${selected || "underlined text"}__`;
    else if (tag === "ul") wrapped = `\n- ${selected || "list item"}`;
    else if (tag === "ol") wrapped = `\n1. ${selected || "list item"}`;
    else if (tag === "link") wrapped = `[${selected || "link text"}](url)`;
    else wrapped = selected;
    setField("description", text.slice(0, start) + wrapped + text.slice(end));
  };

  // ---------- images ----------
  const pickImages = async () => {
    const remaining = MAX_IMAGES - d.images.length;
    if (remaining <= 0) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast("Allow photo access to add images.", "error");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.length) return;

    const tooBig = [];
    const ok = [];
    result.assets.slice(0, remaining).forEach((a, i) => {
      if (a.fileSize && a.fileSize > MAX_FILE_BYTES) {
        tooBig.push(a.fileName || `Image ${i + 1}`);
      } else {
        ok.push({ uri: a.uri, asset: a });
      }
    });
    setErrors((e) => ({
      ...e,
      images: tooBig.length
        ? `${tooBig.join(", ")} exceeds the 5MB limit and was not added.`
        : "",
    }));
    if (ok.length) {
      updateActive((x) => ({
        ...x,
        images: [...x.images, ...ok].slice(0, MAX_IMAGES),
      }));
    }
  };

  const removeImage = (idx) =>
    updateActive((x) => ({
      ...x,
      images: x.images.filter((_, i) => i !== idx),
    }));

  // ---------- submit ----------
  const handleSubmit = async () => {
    const all = drafts;

    // 1. Validate every product; jump to the first broken one.
    for (let i = 0; i < all.length; i++) {
      const errs = validateForm(
        all[i].form,
        all[i].images,
        all[i].sellerConsent,
        ctx,
      );
      if (Object.keys(errs).length > 0) {
        setActive(i);
        setErrors(errs);
        setSubmitError(
          all.length === 1
            ? "Please fix the highlighted fields."
            : `Product ${i + 1} has missing or invalid fields.`,
        );
        return;
      }
    }

    // 2. SKUs must be unique inside this batch too.
    const skus = all.map((x) => x.form.sku.trim().toLowerCase());
    const dupAt = isVendor
      ? -1
      : skus.findIndex((s, i) => skus.indexOf(s) !== i);
    if (dupAt > -1) {
      setActive(dupAt);
      setErrors({
        sku: "This SKU is already used by another product in this batch.",
      });
      setSubmitError(
        `Product ${dupAt + 1} reuses a SKU from another product above.`,
      );
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    // 3. Post one by one: the API has no bulk endpoint.
    const failures = [];
    for (let i = 0; i < all.length; i++) {
      const draft = all[i];
      try {
        const imageUrls = await Promise.all(
          draft.images.map((img) => uploadImage(img.asset)),
        );
        await adminApi.post("/products", buildPayload(draft, imageUrls, ctx));
      } catch (err) {
        failures.push({
          index: i,
          draft,
          message: err.message || "Failed to create product.",
        });
      }
    }

    if (failures.length === 0) {
      showToast(
        all.length > 1 ? `${all.length} products saved.` : "Product saved.",
      );
      router.replace(
        fresh
          ? isVendor
            ? "/fresh-delivery"
            : "/fresh-delivery/in-progress"
          : "/products",
      );
      return;
    }

    const saved = all.length - failures.length;
    const remaining = failures.map((f) => f.draft);
    setDrafts(remaining);
    setActive(0);
    setErrors(
      /sku/i.test(failures[0].message) ? { sku: failures[0].message } : {},
    );
    setSubmitError(
      `${saved} of ${all.length} products saved. Still to fix: ` +
        failures
          .map((f) => `Product ${f.index + 1} — ${f.message}`)
          .join(" | "),
    );
    setSubmitting(false);
  };

  // ---------- seller dropdown (admin only) ----------
  const nameOf = (s) => s.store_name || s.full_name || `Seller #${s.id}`;
  const sellerLabel = (s) =>
    sellers.filter((x) => nameOf(x) === nameOf(s)).length > 1
      ? `${nameOf(s)} (#${s.id})`
      : nameOf(s);
  const selectedSeller = sellers.find(
    (s) => String(s.id) === String(form.sellerId),
  );

  const imgCount = d.images.length;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.replace(basePath)}>
          <Text style={styles.back}>
            ← Back to {fresh ? "Fresh Delivery" : "Products"}
          </Text>
        </Pressable>
        <View>
          <Text style={styles.title}>
            {fresh ? "Add Fresh Delivery Product" : "Add New Product"}
          </Text>
          <Text style={styles.muted}>
            {fresh
              ? "Add products you can deliver within 10 minutes. You can add several at once."
              : "Create one or more products and add them to your marketplace."}
          </Text>
        </View>

        {fresh && (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              ⚡ These products appear in the 10 Min Fresh Delivery section on
              the storefront, for customers within 3 km of your store. Add at
              least 1 image (up to 3).
            </Text>
          </View>
        )}

        {/* drafts bar */}
        <View style={{ gap: 10 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {drafts.map((x, i) => {
                const label = x.form.name?.trim() || `Product ${i + 1}`;
                return (
                  <View
                    key={x.key}
                    style={[styles.tab, i === active && styles.tabOn]}
                  >
                    <Pressable onPress={() => switchDraft(i)}>
                      <Text
                        style={[
                          styles.tabText,
                          i === active && styles.tabTextOn,
                        ]}
                        numberOfLines={1}
                      >
                        {i + 1}. {label}
                      </Text>
                    </Pressable>
                    {drafts.length > 1 && (
                      <Pressable onPress={() => removeDraft(i)} hitSlop={8}>
                        <Ionicons
                          name="close"
                          size={16}
                          color={i === active ? "#fff" : "#666"}
                        />
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          </ScrollView>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable style={styles.smallBtn} onPress={addDraft}>
              <Text style={styles.smallBtnText}>+ Add another product</Text>
            </Pressable>
            <Pressable style={styles.smallBtn} onPress={duplicateDraft}>
              <Text style={styles.smallBtnText}>⧉ Duplicate this one</Text>
            </Pressable>
          </View>
        </View>

        {!!submitError && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{submitError}</Text>
          </View>
        )}

        {/* Product information */}
        <Card icon="📋" title="Product Information">
          <Field label="Product Name *" error={errors.name}>
            <Input
              placeholder="Enter product name"
              value={form.name}
              onChangeText={(v) => setField("name", v)}
            />
          </Field>

          {!isVendor && (
            <Field
              label="SKU *"
              error={errors.sku}
              hint="Unique identifier for inventory — must not match any existing product"
            >
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Input
                  style={{ flex: 1 }}
                  placeholder="Enter SKU"
                  autoCapitalize="characters"
                  value={form.sku}
                  onChangeText={(v) => setField("sku", v)}
                />
                <Pressable
                  style={styles.genBtn}
                  onPress={() => setField("sku", generateSku())}
                >
                  <Text style={styles.genText}>Generate</Text>
                </Pressable>
              </View>
            </Field>
          )}

          <Field
            label="Category *"
            error={errors.category}
            hint={
              !loadingCategories && categories.length === 0
                ? "No categories available yet — ask an admin to add one."
                : undefined
            }
          >
            <Select
              value={
                loadingCategories ? "Loading categories..." : form.category
              }
              options={categories.map((c) => c.name)}
              onChange={(v) => setField("category", v)}
            />
          </Field>

          <Field label="Seller *" error={errors.sellerId}>
            {isSeller || isVendor ? (
              <Input
                value={user?.store_name || user?.full_name || "You"}
                editable={false}
                style={styles.locked}
              />
            ) : (
              <Select
                value={
                  loadingSellers
                    ? "Loading sellers..."
                    : selectedSeller
                      ? sellerLabel(selectedSeller)
                      : ""
                }
                options={sellers.map(sellerLabel)}
                onChange={(label) => {
                  const s = sellers.find((x) => sellerLabel(x) === label);
                  if (s) setField("sellerId", s.id);
                }}
              />
            )}
          </Field>

          <Field label="Description *" error={errors.description}>
            <View style={styles.toolbar}>
              {[
                ["bold", "B"],
                ["italic", "I"],
                ["underline", "U"],
                ["ul", "≡"],
                ["ol", "☰"],
                ["link", "🔗"],
              ].map(([tag, glyph]) => (
                <Pressable
                  key={tag}
                  style={styles.toolBtn}
                  onPress={() => applyFormat(tag)}
                >
                  <Text style={styles.toolText}>{glyph}</Text>
                </Pressable>
              ))}
            </View>
            <Input
              multiline
              placeholder="Enter product description..."
              value={form.description}
              onChangeText={(v) => setField("description", v)}
              onSelectionChange={(e) => {
                descSel.current = e.nativeEvent.selection;
              }}
            />
          </Field>
        </Card>

        {/* Images */}
        <Card icon="🖼️" title="Product Images">
          <Text style={styles.muted}>
            Upload at least {MIN_IMAGES} images (up to {MAX_IMAGES}).
          </Text>
          <View style={styles.counterRow}>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${Math.min(100, (imgCount / MIN_IMAGES) * 100)}%` },
                ]}
              />
            </View>
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: "700",
                color: imgCount >= MIN_IMAGES ? "#2f8d46" : "#b9770e",
              }}
            >
              {imgCount >= MIN_IMAGES
                ? `${imgCount} of ${MAX_IMAGES} added ✓`
                : `${imgCount} of ${MIN_IMAGES} required`}
            </Text>
          </View>

          <Pressable
            style={[styles.drop, imgCount >= MAX_IMAGES && { opacity: 0.5 }]}
            disabled={imgCount >= MAX_IMAGES}
            onPress={pickImages}
          >
            <Ionicons
              name="cloud-upload-outline"
              size={30}
              color={colors.green}
            />
            <Text style={styles.dropText}>
              {imgCount >= MAX_IMAGES
                ? `Maximum ${MAX_IMAGES} images reached`
                : "Choose images from your gallery"}
            </Text>
            <Text style={styles.hint}>JPG, PNG or WEBP (Max. 5MB each)</Text>
          </Pressable>
          {!!errors.images && <Text style={styles.error}>{errors.images}</Text>}

          {imgCount > 0 && (
            <View style={styles.previews}>
              {d.images.map((img, i) => (
                <View key={img.uri} style={styles.preview}>
                  <Image source={{ uri: img.uri }} style={styles.previewImg} />
                  <Pressable
                    style={styles.previewX}
                    onPress={() => removeImage(i)}
                    hitSlop={6}
                  >
                    <Ionicons name="close" size={14} color="#fff" />
                  </Pressable>
                  {i === 0 && <Text style={styles.mainBadge}>Main</Text>}
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Pricing & inventory */}
        <Card icon="💰" title="Pricing & Inventory">
          <Field label="Price *" error={errors.price}>
            <Input
              placeholder="Enter price (₹)"
              keyboardType="decimal-pad"
              value={form.price}
              onChangeText={(v) => setField("price", v)}
            />
          </Field>
          {!isVendor && (
            <>
              <Field label="Stock *" error={errors.stock}>
                <Input
                  placeholder="Enter stock quantity"
                  keyboardType="number-pad"
                  value={form.stock}
                  onChangeText={(v) => setField("stock", v)}
                />
              </Field>
              <Field
                label="Low Stock Threshold *"
                error={errors.lowStockThreshold}
              >
                <Input
                  placeholder="Enter low stock alert"
                  keyboardType="number-pad"
                  value={form.lowStockThreshold}
                  onChangeText={(v) => setField("lowStockThreshold", v)}
                />
              </Field>
            </>
          )}
        </Card>

        {/* Fresh details */}
        {fresh && (
          <Card icon="⚡" title="Fresh Delivery Details">
            <Field label="Pack Size / Unit *" error={errors.unit}>
              <Input
                placeholder="e.g. 500 g, 1 L, 6 pcs"
                value={form.unit}
                onChangeText={(v) => setField("unit", v)}
              />
            </Field>
            {!isVendor && (
              <>
                <Field label="Packing Time (min) *" error={errors.prepTime}>
                  <Input
                    placeholder="1 - 5"
                    keyboardType="number-pad"
                    value={form.prepTime}
                    onChangeText={(v) => setField("prepTime", v)}
                  />
                </Field>
                <Field label="Shelf Life">
                  <Input
                    placeholder="e.g. 2 days"
                    value={form.shelfLife}
                    onChangeText={(v) => setField("shelfLife", v)}
                  />
                </Field>
              </>
            )}
          </Card>
        )}

        {/* Status */}
        <Card icon="🟢" title="Product Status">
          <Field
            label="Status *"
            hint="Inactive products will not be visible to customers"
          >
            <Select
              value={form.status}
              options={["Active", "Inactive"]}
              onChange={(v) => setField("status", v)}
            />
          </Field>
          {!fresh && (
            <Field
              label="Product Type *"
              hint="Regional Famous Products are reviewed separately by the admin"
            >
              <Select
                value={
                  form.productType === "Regional Famous"
                    ? "Regional Famous Product"
                    : "Regular Product"
                }
                options={["Regular Product", "Regional Famous Product"]}
                onChange={changeProductType}
              />
            </Field>
          )}
        </Card>

        {/* Additional details */}
        <Card icon="📦" title="Additional Details">
          {!isVendor && (
            <Field label="Brand">
              <Input
                placeholder="Enter brand name"
                value={form.brand}
                onChangeText={(v) => setField("brand", v)}
              />
            </Field>
          )}

          <Field
            label="Tags"
            hint="Press return or type a comma to add a tag — # is added automatically"
          >
            <View style={styles.tagsBox}>
              {d.tags.map((tag, i) => (
                <View key={tag} style={styles.tagChip}>
                  <Text style={styles.tagText}>{tag}</Text>
                  <Pressable onPress={() => removeTag(i)} hitSlop={6}>
                    <Ionicons name="close" size={14} color={colors.green} />
                  </Pressable>
                </View>
              ))}
              <TextInput
                style={styles.tagInput}
                placeholder={
                  d.tags.length === 0 ? "Type a tag (e.g. Organic)" : ""
                }
                placeholderTextColor="#9aa3a0"
                value={tagInput}
                onChangeText={onTagChange}
                onKeyPress={onTagKeyPress}
                onSubmitEditing={() => addTag(tagInput)}
                onBlur={() => tagInput.trim() && addTag(tagInput)}
                autoCapitalize="none"
                blurOnSubmit={false}
              />
            </View>
          </Field>

          <Field label="Weight (kg)">
            <Input
              placeholder="Enter weight"
              keyboardType="decimal-pad"
              value={form.weight}
              onChangeText={(v) => setField("weight", v)}
            />
          </Field>

          {!isVendor && (
            <Field label="Dimensions (L x W x H) (cm)">
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Input
                  style={{ flex: 1 }}
                  placeholder="Length"
                  keyboardType="decimal-pad"
                  value={form.length}
                  onChangeText={(v) => setField("length", v)}
                />
                <Input
                  style={{ flex: 1 }}
                  placeholder="Width"
                  keyboardType="decimal-pad"
                  value={form.width}
                  onChangeText={(v) => setField("width", v)}
                />
                <Input
                  style={{ flex: 1 }}
                  placeholder="Height"
                  keyboardType="decimal-pad"
                  value={form.height}
                  onChangeText={(v) => setField("height", v)}
                />
              </View>
            </Field>
          )}
        </Card>

        {/* Consents */}
        {isSeller && (
          <View style={styles.card}>
            <Check
              checked={!!form.returnConsent}
              onToggle={() => setField("returnConsent", !form.returnConsent)}
            >
              I confirm that if the customer wants, this product can be{" "}
              <Text style={{ fontWeight: "800" }}>
                returned or replaced within 7 days
              </Text>{" "}
              of delivery. <Text style={styles.required}>(Required)</Text>
            </Check>
            {!!errors.returnConsent && (
              <Text style={styles.error}>{errors.returnConsent}</Text>
            )}
          </View>
        )}

        <View style={styles.card}>
          <Check
            checked={d.sellerConsent}
            onToggle={() => {
              updateActive((x) => ({ ...x, sellerConsent: !x.sellerConsent }));
              setErrors((e) => ({ ...e, consent: "" }));
            }}
          >
            I confirm that the seller can deliver this product within{" "}
            <Text style={{ fontWeight: "800" }}>10 minutes</Text> to customers
            located within a <Text style={{ fontWeight: "800" }}>3 km</Text>{" "}
            range.{" "}
            {fresh ? (
              <Text style={styles.required}>(Required)</Text>
            ) : (
              <Text style={styles.optional}>(Optional)</Text>
            )}
          </Check>
          {!!errors.consent && (
            <Text style={styles.error}>{errors.consent}</Text>
          )}
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginBottom: 20 }}>
          <Pressable
            style={[styles.cancelBtn, { flex: 1 }]}
            onPress={() => router.replace(basePath)}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[
              styles.saveBtn,
              { flex: 2 },
              submitting && { opacity: 0.6 },
            ]}
            disabled={submitting}
            onPress={handleSubmit}
          >
            <Text style={styles.saveText}>
              {submitting
                ? `Saving ${drafts.length} product${drafts.length > 1 ? "s" : ""}...`
                : `💾 Save ${drafts.length > 1 ? `${drafts.length} Products` : "Product"}`}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  back: { fontSize: 13.5, fontWeight: "700", color: colors.green },
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  muted: { fontSize: 12.5, color: colors.muted },
  banner: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#fff8e6",
    borderWidth: 1,
    borderColor: "#f3dfa2",
  },
  bannerText: { fontSize: 13, color: "#7a5b00", lineHeight: 19 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    maxWidth: 190,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  tabOn: { backgroundColor: colors.green, borderColor: colors.green },
  tabText: { fontSize: 13, fontWeight: "700", color: "#444", maxWidth: 140 },
  tabTextOn: { color: "#fff" },
  smallBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  smallBtnText: { color: colors.green, fontSize: 12.5, fontWeight: "700" },
  errorBanner: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#fdeaea",
    borderWidth: 1,
    borderColor: "#f3b9b9",
  },
  errorBannerText: { color: "#b02a2a", fontSize: 13, lineHeight: 19 },
  card: {
    padding: 14,
    gap: 14,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  label: { fontSize: 12.5, fontWeight: "700", color: "#444" },
  hint: { fontSize: 11.5, color: colors.muted },
  error: { fontSize: 12.5, color: "#d64545" },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  textarea: { minHeight: 130, paddingTop: 12, textAlignVertical: "top" },
  locked: { backgroundColor: "#f3f5f4", color: "#666" },
  genBtn: {
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  genText: { color: colors.green, fontSize: 13, fontWeight: "700" },
  toolbar: { flexDirection: "row", gap: 8 },
  toolBtn: {
    width: 40,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#f7f9f8",
    alignItems: "center",
    justifyContent: "center",
  },
  toolText: { fontSize: 14, fontWeight: "700", color: "#333" },
  counterRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "#eee" },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.green },
  drop: {
    alignItems: "center",
    gap: 6,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.green,
    backgroundColor: "#f7fbf8",
  },
  dropText: { fontSize: 14, fontWeight: "700", color: colors.text },
  previews: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  preview: { width: 92, height: 92 },
  previewImg: {
    width: 92,
    height: 92,
    borderRadius: 10,
    backgroundColor: "#eee",
  },
  previewX: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  mainBadge: {
    position: "absolute",
    left: 4,
    bottom: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: "hidden",
    fontSize: 10.5,
    fontWeight: "700",
    color: "#fff",
    backgroundColor: colors.green,
  },
  tagsBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    padding: 8,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
  },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.soft,
  },
  tagText: { fontSize: 13, fontWeight: "700", color: colors.green },
  tagInput: {
    flex: 1,
    minWidth: 120,
    height: 34,
    fontSize: 14,
    color: colors.text,
  },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  checkText: { flex: 1, fontSize: 13.5, color: "#333", lineHeight: 20 },
  required: { color: "#d64545", fontWeight: "700" },
  optional: { color: colors.muted, fontWeight: "700" },
  cancelBtn: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: { fontSize: 14.5, fontWeight: "700", color: "#444" },
  saveBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: { color: "#fff", fontSize: 14.5, fontWeight: "800" },
});
