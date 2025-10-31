"use client";

import Breadcrumb from "@/app/components/reuseableUI/breadcrumb";
import CommonButton from "@/app/components/reuseableUI/commonButton";
import PrimaryButton from "@/app/components/reuseableUI/primaryButton";
import { SkeletonLoader } from "@/app/components/reuseableUI/skeletonLoader";
import Toast from "@/app/components/reuseableUI/Toast";
import { MinusIcon } from "@/app/utils/svgs/minusIcon";
import { PlusIcon } from "@/app/utils/svgs/plusIcon";
import { SpinnerIcon } from "@/app/utils/svgs/spinnerIcon";
import { CHECKOUT_CREATE } from "@/graphql/mutations/checkoutCreate";
import {
  ME_ADDRESSES_QUERY,
  type MeAddressesData,
} from "@/graphql/queries/meAddresses";
import {
  PRODUCT_DETAILS_BY_ID,
  type ProductDetailsByIdData,
  type ProductDetailsByIdVars,
} from "@/graphql/queries/productDetailsById";
import { useGlobalStore } from "@/store/useGlobalStore";
import { useQuery } from "@apollo/client";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gtmViewItem, gtmAddToCart, Product } from "../../utils/googleTagManager";
import { useAppConfiguration } from "../../components/providers/ServerAppConfigurationProvider";

/* ---------------- helpers (local) ---------------- */
type AddressInputTS = {
  firstName: string;
  lastName: string;
  streetAddress1: string;
  city: string;
  postalCode: string;
  country: string;
  countryArea?: string;
  phone?: string;
};

type CheckoutLineInputTS = { variantId: string; quantity: number };

function resolveEndpoint() {
  const raw = process.env.NEXT_PUBLIC_API_URL || "/api/graphql";
  const lower = raw.trim().toLowerCase();
  return /\/graphql\/?$/.test(lower)
    ? raw.trim()
    : raw.replace(/\/+$/, "") + "/graphql";
}

async function createCheckout(input: {
  channel: string;
  email: string;
  lines: CheckoutLineInputTS[];
  shippingAddress?: AddressInputTS;
  billingAddress?: AddressInputTS;
}) {
  const res = await fetch(resolveEndpoint(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: CHECKOUT_CREATE, variables: { input } }),
  });
  if (!res.ok) throw new Error("Failed to create checkout");
  const json = await res.json();
  const errs = json?.data?.checkoutCreate?.errors;
  if (Array.isArray(errs) && errs.length)
    throw new Error(errs[0]?.message || "Checkout creation error");
  const id: string | undefined = json?.data?.checkoutCreate?.checkout?.id;
  const token: string | undefined = json?.data?.checkoutCreate?.checkout?.token;
  if (!id) throw new Error("No checkout id returned");
  return { checkoutId: id, checkoutToken: token };
}

function clearStoredCheckout() {
  try {
    localStorage.removeItem("checkoutId");
    localStorage.removeItem("checkoutToken");
  } catch { }
}
/* ------------------------------------------------ */

type EditorBlock =
  | { id: string; type: "paragraph"; data: { text: string } }
  | { id: string; type: "header"; data: { text: string; level?: number } }
  | {
    id: string;
    type: "list";
    data: { items: string[]; style?: "ordered" | "unordered" };
  }
  | {
    id: string;
    type: "quote";
    data: {
      text: string;
      caption?: string;
      alignment?: "left" | "center" | "right";
    };
  };

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  // The URL param contains the normalized slug (with single dashes)
  // We need to pass the original Saleor slug for the API query
  // Since we can't perfectly reconstruct it, we just use the normalized version
  // and rely on Saleor's flexible slug matching
  const slug = params?.id ? decodeURIComponent(params.id as string) : "";

  const channel = process.env.NEXT_PUBLIC_SALEOR_CHANNEL || "default-channel";
  const router = useRouter();

  const {
    addToCart,
    isLoggedIn,
    user,
    guestEmail,
    guestShippingInfo,
    setCheckoutId,
    setCheckoutToken,
  } = useGlobalStore();

  const { getGoogleTagManagerConfig } = useAppConfiguration();
  const gtmConfig = getGoogleTagManagerConfig();

  const { data, loading, error } = useQuery<
    ProductDetailsByIdData,
    ProductDetailsByIdVars
  >(PRODUCT_DETAILS_BY_ID, {
    variables: { slug, channel },
    skip: !slug,
    fetchPolicy: "network-only",
  });
  // Prefill addresses for logged-in users (optional, non-blocking)
  const { data: meData } = useQuery<MeAddressesData>(ME_ADDRESSES_QUERY, {
    skip: !isLoggedIn,
  });

  const accountShipping = useMemo(() => {
    const me = meData?.me;
    if (!me || !me.addresses?.length) return null;
    const defId = me.defaultShippingAddress?.id;
    return (
      (defId ? me.addresses.find((a) => a.id === defId) : me.addresses[0]) ||
      null
    );
  }, [meData]);

  const accountBilling = useMemo(() => {
    const me = meData?.me;
    if (!me || !me.addresses?.length) return null;
    const defId = me.defaultBillingAddress?.id;
    return (
      (defId
        ? me.addresses.find((a) => a.id === defId)
        : accountShipping || me.addresses[0]) || null
    );
  }, [meData, accountShipping]);
  const product = data?.product ?? null;
  const images = product?.media ?? [];
  const firstImageUrl = images[0]?.url ?? "";

  // Track product view when product data is loaded
  useEffect(() => {
    if (product && !loading) {
      const productData: Product = {
        item_id: product.id,
        item_name: product.name,
        item_category: product.category?.name || 'Products',
        price: product.pricing?.priceRange?.start?.gross?.amount || 0,
        currency: product.pricing?.priceRange?.start?.gross?.currency || 'USD',
        item_brand: product.category?.name || undefined,
      };

      gtmViewItem([productData], productData.currency, productData.price, gtmConfig?.container_id);
    }
  }, [product, loading]);
  const [selectedImage, setSelectedImage] = useState<string>(firstImageUrl);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    null
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdding, setIsAdding] = useState(false);
  const [buying, setBuying] = useState(false);

  // Toast with unmount cleanup
  const [toast, setToast] = useState<{
    message: string;
    subParagraph?: string;
    type: "success" | "error" | "info";
  } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback(
    (message: string, subParagraph?: string, type: "success" | "error" | "info" = "info") => {
      setToast({ message, subParagraph, type });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 2500);
    },
    []
  );
  const raw = product?.description || "";
  const lineHeight = 28; // px
  const maxLines = 10;
  const maxHeight = lineHeight * maxLines;
  const [showFull, setShowFull] = useState(false);
  const [isOverflow, setIsOverflow] = useState(false);
  const descriptionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (descriptionRef.current) {
      const height = descriptionRef.current.scrollHeight;
      if (height > maxHeight) {
        setIsOverflow(true);
      }
    }
  }, [raw]);

  const toggleShow = () => setShowFull(!showFull);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  // Keep selected image in sync with first loaded image (simpler, no useMemo)
  useEffect(() => {
    if (firstImageUrl) setSelectedImage(firstImageUrl);
  }, [firstImageUrl]);

  // Keep variant selection in sync with data (reset to first when product changes)
  useEffect(() => {
    if (product?.variants?.[0]?.id)
      setSelectedVariantId((prev) => prev ?? product.variants[0].id);
  }, [product?.variants]);

  const selectedVariant = useMemo(() => {
    if (!product?.variants?.length) return null;
    return (
      product.variants.find((v) => v.id === (selectedVariantId ?? "")) ??
      product.variants[0]
    );
  }, [product, selectedVariantId]);

  // ---------- PRICING (variant-first) ----------
  const variantPrice = selectedVariant?.pricing?.price?.gross ?? null;
  const variantOriginal =
    selectedVariant?.pricing?.priceUndiscounted?.gross ?? null;

  const rawCurrentPrice =
    variantPrice?.amount ??
    product?.pricing?.priceRange?.start?.gross?.amount ??
    0;

  const currency =
    variantPrice?.currency ??
    variantOriginal?.currency ??
    product?.pricing?.priceRange?.start?.gross?.currency ??
    "USD";

  // ✅ Calculate original price correctly: discounted price + discount amount
  const discountAmount = product?.pricing?.discount?.gross?.amount ?? 0;
  const rawOriginalPrice = discountAmount > 0
    ? rawCurrentPrice + discountAmount  // Original = Current + Discount
    : (variantOriginal?.amount ?? product?.pricing?.priceRange?.stop?.gross?.amount ?? null);

  // Format prices properly (convert from cents if needed)
  const currentPrice = rawCurrentPrice;
  const originalPrice = rawOriginalPrice;


  // ✅ Use Saleor's discount info for more accurate detection
  const hasDiscount = discountAmount > 0 ||
    (typeof originalPrice === "number" && originalPrice > currentPrice);
  const compareAt = hasDiscount ? originalPrice : null;

  // Memoized formatter
  const moneyFmt = useMemo(
    () => new Intl.NumberFormat(undefined, { style: "currency", currency }),
    [currency]
  );
  // --------------------------------------------

  // Helper to read attribute value by slug from selected variant
  const getAttrVal = useCallback(
    (slug: string) => {
      const attr = selectedVariant?.attributes?.find(
        (a) => a.attribute?.slug === slug
      );
      return attr?.values?.[0]?.name ?? null;
    },
    [selectedVariant]
  );
  const lengthVal = getAttrVal("length_in") || getAttrVal("length");
  const heightVal = getAttrVal("height_in") || getAttrVal("height");
  const widthVal = getAttrVal("width_in") || getAttrVal("width");

  // Cap quantity by available stock when present
  const maxQty = selectedVariant?.quantityAvailable ?? undefined;
  const decQty = () => setQuantity((q) => Math.max(1, q - 1));
  const incQty = () => setQuantity((q) => Math.min(q + 1));

  const onQtyInput = (val: string) => {
    const n = Number.parseInt(val, 10);
    const safe = Number.isFinite(n) ? Math.max(1, n) : 1;
    setQuantity(maxQty ? Math.min(safe, maxQty) : safe);
  };
  const handleAddToCart = async () => {
    if (!product) return;
    try {
      setIsAdding(true);
      await addToCart({
        id: selectedVariant?.id ?? product.id,
        name: product.name,
        price: currentPrice,
        image: images[0]?.url ?? "",
        category: product?.category?.name ?? "N/A",
        quantity,
      });

      // Track add to cart event in GTM
      const productData: Product = {
        item_id: selectedVariant?.id ?? product.id,
        item_name: product.name,
        item_category: product?.category?.name || 'Products',
        price: currentPrice,
        quantity: quantity,
        currency: 'USD',
        item_brand: product?.category?.name || undefined,
      };

      gtmAddToCart([productData], 'USD', currentPrice * quantity, gtmConfig?.container_id);

      showToast("ITEM ADDED TO CART", "Your item has been added. You can continue shopping or proceed to checkout.", "success");
    } catch {
      showToast("Failed to add to cart", "Please try again later.", "error");
    } finally {
      setTimeout(() => setIsAdding(false), 400);
    }
  };

  // Build Address from account node
  const buildAddressFromAccount = useCallback(
    (
      acc?: {
        firstName?: string | null;
        lastName?: string | null;
        streetAddress1?: string | null;
        city?: string | null;
        postalCode?: string | null;
        country?: { code?: string | null } | null;
        countryArea?: string | null;
        phone?: string | null;
        companyName?: string | null;
      } | null
    ): AddressInputTS | undefined => {
      if (!acc) return undefined;
      return {
        firstName: acc.firstName || "Guest",
        lastName: acc.lastName || "User",
        streetAddress1: acc.streetAddress1 || "N/A",
        city: acc.city || "Karachi",
        postalCode: acc.postalCode || "00000",
        country: acc.country?.code || "US",
        countryArea: acc.countryArea || undefined,
        phone: acc.phone || undefined,
      };
    },
    []
  );

  // BUY NOW (add to cart first, then create checkout and redirect)
  const handleBuyNow = useCallback(async () => {
    if (!product || !selectedVariant?.id) {
      showToast("Please select a variant", "Please select a variant before buying.", "error");
      return;
    }
    if (quantity < 1) {
      showToast("Quantity must be at least 1", "Please enter a quantity of at least 1.", "error");
      return;
    }

    try {
      setBuying(true);

      // ✅ Step 1: Add to cart first so checkout page shows correct amount
      await addToCart({
        id: selectedVariant.id,
        name: product.name,
        price: currentPrice,
        image: images[0]?.url ?? "",
        category: product?.category?.name ?? "N/A",
        quantity,
      });

      // Clear any stale checkout in store + localStorage
      clearStoredCheckout();
      try {
        useGlobalStore.getState().setCheckoutId(null);
        const setTok = useGlobalStore.getState().setCheckoutToken as
          | ((v: string | null) => void)
          | undefined;
        setTok?.(null);
      } catch { }

      // Build lines
      const lines: CheckoutLineInputTS[] = [
        { variantId: selectedVariant.id, quantity },
      ];

      // Email
      const email =
        (isLoggedIn
          ? user?.email || meData?.me?.email || ""
          : guestEmail || "guest@example.com") || "guest@example.com";

      // Create checkout without addresses to avoid validation errors
      const { checkoutId, checkoutToken } = await createCheckout({
        channel,
        email,
        lines,
      });

      // Persist in store + localStorage
      setCheckoutId(checkoutId);
      if (checkoutToken) setCheckoutToken(checkoutToken);
      try {
        localStorage.setItem("checkoutId", checkoutId);
        if (checkoutToken) localStorage.setItem("checkoutToken", checkoutToken);
      } catch { }

      // Go
      router.push(`/checkout?checkoutId=${encodeURIComponent(checkoutId)}`);
    } catch (e) {
      console.error("[BuyNow] error:", e);
      showToast(
        e instanceof Error ? e.message : "Unable to start checkout",
        "error"
      );
    } finally {
      setBuying(false);
    }
  }, [
    product,
    selectedVariant?.id,
    quantity,
    addToCart,
    currentPrice,
    images,
    isLoggedIn,
    user?.email,
    meData?.me?.email,
    guestEmail,
    guestShippingInfo,
    accountShipping,
    accountBilling,
    buildAddressFromAccount,
    channel,
    setCheckoutId,
    setCheckoutToken,
    router,
    showToast,
  ]);
  const productBreadcrumbItems = [
    { text: "HOME", link: "/" },
    { text: "PRODUCT", link: "/shop" },
    { text: product?.name ?? "" },
  ];

  const baseText =
    "text-[var(--color-secondary-800)] font-secondary -tracking-[0.045px]";
  type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

  // NOTE: Assumes product.description (Editor.js JSON) is already sanitized server-side.
  const renderBlock = (b: EditorBlock) => {
    switch (b.type) {
      case "quote": {
        const align =
          b.data.alignment === "center"
            ? "text-center"
            : b.data.alignment === "right"
              ? "text-right"
              : "text-left";
        return (
          <figure key={b.id} className={`not-prose ${align}`}>
            <blockquote
              className="border-l-4 pl-4 py-2 italic bg-[var(--color-secondary-200)]  text-[var(--color-secondary-800)]"
              dangerouslySetInnerHTML={{ __html: b.data.text || "" }}
            />
            {b.data.caption && (
              <figcaption
                className="mt-1 text-sm text-[var(--color-secondary-600)]"
                dangerouslySetInnerHTML={{ __html: b.data.caption }}
              />
            )}
          </figure>
        );
      }
      case "header": {
        const level = Math.min(Math.max(b.data.level ?? 1, 1), 6);
        const Tag = `h${level}` as HeadingTag;
        return (
          <Tag
            key={b.id}
            className={`${baseText} ${level === 1 ? "text-2xl font-semibold" : ""
              }`}
            dangerouslySetInnerHTML={{ __html: b.data.text || "" }}
          />
        );
      }
      case "list": {
        const ordered = (b.data.style || "unordered") === "ordered";
        const ListTag = (ordered ? "ol" : "ul") as "ol" | "ul";
        return (
          <ListTag
            key={b.id}
            className={`${baseText} pl-5 space-y-3 ${ordered ? "list-decimal" : "list-disc"
              } marker:text-[var(--color-primary-600)] text-sm lg:text-lg`}
          >
            {b.data.items.map((it, i) => (
              <li
                key={`${b.id}-${i}`}
                dangerouslySetInnerHTML={{ __html: it }}
              />
            ))}
          </ListTag>
        );
      }
      case "paragraph":
      default: {
        const html = (b.data.text || "").replace(/\n/g, "<br/>");
        return (
          <p
            key={b.id}
            className={`${baseText} text-sm lg:text-lg`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      }
    }
  };

  const renderDescription = () => {
    try {
      const parsed = JSON.parse(raw) as { blocks?: EditorBlock[] };
      if (parsed?.blocks?.length) {
        return (
          <div>
            <div
              ref={descriptionRef}
              className={`space-y-3 [&_ul]:pl-5 [&_ol]:pl-5 [&_ul]:list-disc [&_ol]:list-decimal [&_li]:marker:text-[var(--color-primary-600)] [&_a]:underline [&_a]:text-[var(--color-primary-600)] hover:[&_a]:text-[var(--color-primary-700)] overflow-hidden transition-all duration-300
                      ${!showFull ? "line-clamp-[10]" : ""}`}
              style={{ maxHeight: showFull ? "none" : `${maxHeight}px` }}
            >
              {parsed.blocks.map(renderBlock)}
            </div>

            {isOverflow && (
              <CommonButton
                onClick={toggleShow}
                className={`${showFull ? "mt-0" : "mt-4"} underline text-sm md:text-base`}            >
                {showFull ? "View Less" : "View More"}
              </CommonButton>
            )}
          </div>
        );
      }
    } catch {
      // Fallback to plain text
      return <p className={`${baseText} text-lg`}>{raw}</p>;
    }
  };
  const btnSecondary =
    "border border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold  transition-colors";

  return (
    <div className="lg:container lg:mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-4 lg:py-24">
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <div className="relative w-full aspect-square bg-gray-100  overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="animate-pulse w-3/4 h-3/4 bg-gray-200 " />
              </div>
            </div>
            <div className="flex gap-2 mt-2 md:mt-5">
              <SkeletonLoader type="product" count={4} className="w-20 h-20" />
            </div>
          </div>
          <div>
            <div className="space-y-3">
              <div className="h-8 bg-gray-200 rounded w-2/3 animate-pulse" />
              <div className="h-5 bg-gray-200 rounded w-1/3 animate-pulse" />
              <div className="h-24 bg-gray-100 rounded animate-pulse" />
              <div className="h-10 bg-gray-200 rounded w-1/2 animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {error && <div className="text-red-600">Failed to load product.</div>}
      {!loading && !product && !error && <div>Product not found.</div>}

      {product && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
          {/* Image Gallery */}
          <div>
            <Breadcrumb items={productBreadcrumbItems} />
            <div className="lg:sticky lg:top-32 lg:self-start">
              <div className="relative w-full aspect-square mt-5 bg-[#F7F7F7] border border-[var(--color-secondary-200)] overflow-hidden">
                {hasDiscount && (
                  <span className="absolute top-3 right-3 z-10 inline-flex items-center bg-[var(--color-primary-600)] px-3 py-1 text-base uppercase text-white font-secondary -tracking-[0.04px]">
                    Sale
                  </span>
                )}
                {selectedImage ? (
                  <Image
                    src={selectedImage}
                    alt={product.name || "Product image"}
                    fill
                    className="object-contain transition-opacity duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    No image
                  </div>
                )}
              </div>

              {images.length > 0 && (
                <div className="flex gap-2 mt-5">
                  {images.map((img) => {
                    const isActive = selectedImage === img.url;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        className={`relative size-20 md:size-40 lg:size-44 bg-[#F7F7F7]border cursor-pointer overflow-hidden ${isActive
                          ? "border-[var(--color-secondary-200)]"
                          : "opacity-50 border-[var(--color-secondary-200)]"
                          }`}
                        aria-pressed={isActive}
                        onClick={() => setSelectedImage(img.url)}
                      >
                        <Image
                          src={img.url}
                          alt={img.alt || "thumb"}
                          fill
                          className="object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Product Info */}
          <div>
            {/* Brand/Collection */}
            {/* {!!product.collections?.length && (
              <div className="font-secondary text-xl -tracking-[0.05px] text-[var(--color-primary-700)] font-bold flex gap-1">
                <span className="text-[var(--color-secondary-600)] font-normal">
                  BRAND
                </span>
                {product.collections.map((c) => c.name).join(", ")}
              </div>
            )} */}
            <h1 className="text-2xl lg:text-4xl font-primary uppercase -tracking-[0.09px] my-3">
              {product.name}
            </h1>

            {/* Meta: SKU and stock */}
            {selectedVariant && (
              <div className="text-lg flex items-center gap-3 font-secondary -tracking-[0.045px] text-[var(--color-secondary-600)]">
                <span>
                  SKU:{" "}
                  <span className="font-semibold text-[var(--color-secondary-800)]">
                    {selectedVariant.sku}
                  </span>
                </span>
                {typeof selectedVariant.quantityAvailable === "number" && (
                  <p className="font-semibold bg-[var(--color-secondary-100)] px-2 py-[2px] text-[var(--color-secondary-800)]">
                    IN STOCK:{" "}
                    <span className="font-medium">
                      {selectedVariant.quantityAvailable}
                    </span>
                  </p>
                )}
              </div>
            )}

            {/* Price */}
            <div className="my-5 flex items-center gap-2 font-secondary">
              <span className="text-3xl text-[var(--color-primary-700)] font-semibold -tracking-[0.075px]">
                {moneyFmt.format(currentPrice)}
              </span>
              {compareAt !== null && (
                <span className="text-lg text-[var(--color-secondary-400)] line-through font-medium -tracking-[0.045px]">
                  {moneyFmt.format(compareAt)}
                </span>
              )}
            </div>

            {/* Product Message from Metadata */}
            {(() => {
              const productMessage = product?.metadata?.find(
                (item) => item.key === "product_message"
              )?.value;
              
              const shippingIsActive = product?.metadata?.find(
                (item) => item.key === "shipping_isactive"
              )?.value?.toLowerCase() === 'true';
              
              // Only show the product message if shipping_isactive is true
              if (productMessage && shippingIsActive) {
                return (
                  <div className="my-5 p-4 bg-[var(--color-secondary-100)] border-l-4 border-[var(--color-primary-600)] rounded-r">
                    <p className="text-sm lg:text-base text-[var(--color-secondary-800)] font-secondary -tracking-[0.045px]">
                      {productMessage}
                    </p>
                  </div>
                );
              }
              return null;
            })()}

            {/* Variants */}
            {!!product.variants?.length && (
              <div className="mb-10">
                <label className="block font-secondary text-lg font-semibold text-[var(--color-secondary-800)] uppercase mb-4 -tracking-[0.045px]">
                  Variant
                </label>
                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  role="radiogroup"
                  aria-label="Variants"
                >
                  {product.variants.map((v) => {
                    const selected =
                      (selectedVariant?.id ?? product.variants[0].id) === v.id;
                    return (
                      <div
                        key={v.id}
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`border flex justify-between font-secondary w-full items-center px-4 py-5 cursor-pointer transition-colors ${selected
                          ? "border-[var(--color-primary-100)] bg-[var(--color-primary-50)] text-[var(--color-primary-700)]"
                          : "border-[var(--color-secondary-200)] hover:bg-gray-50"
                          }`}
                      >
                        <div className="flex items-center gap-3 text-sm md:text-base">
                          <input
                            type="radio"
                            name="variant"
                            className="accent-[var(--color-primary-600)]"
                            checked={selected}
                            onChange={() => setSelectedVariantId(v.id)}
                          />
                          <p
                            title={v.name}
                            className="font-medium  -tracking-[0.04px]"
                          >
                            {v.name}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Add to Cart + Buy Now */}
            <div className="space-y-3">
              <div className="flex items-center group border border-[var(--color-secondary-200)]  w-full">
                <button
                  type="button"
                  className={`${btnSecondary} px-2 py-3 !border-0 hover:!bg-[var(--color-secondary-200)] transition-all ease-in-out duration-300 h-full cursor-pointer w-full flex items-center justify-center`}
                  onClick={decQty}
                >
                  <span className="size-4 block">{MinusIcon}</span>
                </button>
                <input
                  type="number"
                  min={1}
                  max={maxQty ?? undefined}
                  value={quantity}
                  inputMode="numeric"
                  className="text-center group-hover:border-x-0 outline-none border-x border-[var(--color-secondary-200)] w-full pointer-events-none"
                  onChange={(e) => onQtyInput(e.target.value)}
                />
                <button
                  type="button"
                  className={`${btnSecondary} px-2 py-3 !border-0 w-full cursor-pointer hover:!bg-[var(--color-secondary-200)] transition-all ease-in-out duration-300 flex items-center justify-center`}
                  onClick={incQty}
                >
                  <span className="size-4 block">{PlusIcon}</span>
                </button>
              </div>

              <CommonButton
                className="w-full"
                onClick={handleAddToCart}
                disabled={!product || isAdding}
                variant="secondary"
              >
                {isAdding ? (
                  <span className="flex size-6 items-center text-black justify-center w-full">
                    {SpinnerIcon}
                  </span>
                ) : (
                  "Add to Cart"
                )}
              </CommonButton>

              <PrimaryButton
                content={buying ? "Processing..." : "Buy Now"}
                className="w-full text-base font-semibold leading-[24px] tracking-[-0.04px] py-3 px-4"
                onClick={handleBuyNow}
                disabled={buying || !selectedVariant}
              />
            </div>

            {/* Extra details (Dimensions/Weight) */}
            {(selectedVariant?.weight ||
              lengthVal ||
              heightVal ||
              widthVal) && (
                <div className="mt-10">
                  <h3 className="text-lg md:text-xl lg:text-2xl font-semibold text-[var(--color-secondary-800)] font-secondary uppercase -tracking-[0.06px] mb-4">
                    Product Dimensions
                  </h3>
                  <ul className="text-sm lg:text-lg -tracking-[0.045px] font-semibold font-secondary text-[var(--color-secondary-800)] list-disc marker:text-[var(--color-primary-600)] pl-5 space-y-3">
                    {lengthVal && (
                      <li>
                        Length:{" "}
                        <span className="font-normal">{lengthVal} Inches</span>
                      </li>
                    )}
                    {widthVal && (
                      <li>
                        Width:{" "}
                        <span className="font-normal">{widthVal} Inches</span>
                      </li>
                    )}
                    {heightVal && (
                      <li>
                        Height:{" "}
                        <span className="font-normal">{heightVal} Inches</span>
                      </li>
                    )}
                    {selectedVariant?.weight && (
                      <li>
                        Weight:{" "}
                        <span className="font-normal">
                          {selectedVariant.weight.value}{" "}
                          {selectedVariant.weight.unit}
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              )}

            {/* Description */}
            <div className="mt-10">
              <h3 className="text-lg md:text-xl lg:text-2xl font-semibold text-[var(--color-secondary-800)] font-secondary uppercase -tracking-[0.06px] mb-4">
                PRODUCT DESCRIPTION
              </h3>
              <div className="prose max-w-none mb-6">{renderDescription()}</div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className="fixed top-4 right-4 z-50 space-y-3 animate-[slidein_.25s_ease-out]"
          aria-live="polite"
        >
          <Toast
            message={toast.message}
            type={toast.type}
            subParagraph={toast.subParagraph}
            duration={2500}
            onClose={() => setToast(null)}
          />
          <style jsx>{`
            @keyframes slidein {
              from {
                opacity: 0;
                transform: translateY(-6px);
              }
              to {
                opacity: 1;
                transform: translateY(0);
              }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
