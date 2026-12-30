"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArchiveIcon,
  CheckCircleIcon,
  EyeIcon,
  PencilIcon,
  PowerIcon,
  TrashIcon,
} from "@/components/admin/AdminActionIcons";
import { Pager } from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import type { ListPage } from "@/components/admin/useAdminList";
import { ManufacturerImagesField } from "@/components/admin/ManufacturerImagesField";
import { ProductVideosField } from "@/components/admin/ProductVideosField";
import { RelatedProductsField } from "@/components/admin/RelatedProductsField";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { DynamicCategoryAttributesForm } from "@/components/attributes/DynamicCategoryAttributesForm";
import {
  ApiClientError,
  attributeService,
  brandService,
  categoryService,
  productService,
} from "@/services";
import type {
  Brand,
  CategoryTreeNode,
  CreateProductPayload,
  ProductDetail,
  ProductStatus,
} from "@/types";
import { env } from "@/utils";

interface VariantDraft {
  id?: string;
  /** Values for the product's option names (Length, Pack...), same order */
  optionValues: string[];
  name: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  reorderLevel: string;
}

interface SpecDraft {
  groupName: string;
  label: string;
  value: string;
  unit: string;
}

function createEmptyVariantDraft(index = 1, optionCount = 0): VariantDraft {
  return {
    optionValues: Array.from({ length: optionCount }, () => ""),
    name: index === 1 ? "Standard" : "",
    sku: "",
    price: "499",
    compareAtPrice: "699",
    stock: "25",
    reorderLevel: "10",
  };
}

function flattenCategories(
  nodes: CategoryTreeNode[],
  depth = 0
): Array<{ id: string; label: string }> {
  const result: Array<{ id: string; label: string }> = [];
  for (const node of nodes) {
    result.push({ id: node.id, label: `${"— ".repeat(depth)}${node.name}` });
    if (node.children.length > 0) {
      result.push(...flattenCategories(node.children, depth + 1));
    }
  }
  return result;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; label: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [categoryFilterId, setCategoryFilterId] = useState<string>("");
  const [brandFilterId, setBrandFilterId] = useState<string>("");
  const [minPriceFilter, setMinPriceFilter] = useState<string>("");
  const [maxPriceFilter, setMaxPriceFilter] = useState<string>("");
  const [stockStatusFilter, setStockStatusFilter] = useState<"" | "in_stock" | "low_stock" | "out_of_stock">("");
  const [minDiscountFilter, setMinDiscountFilter] = useState<string>("");
  const [maxDiscountFilter, setMaxDiscountFilter] = useState<string>("");
  const [startDateFilter, setStartDateFilter] = useState<string>("");
  const [endDateFilter, setEndDateFilter] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<string>("");
  const [bulkPrice, setBulkPrice] = useState<string>("");
  const [bulkStock, setBulkStock] = useState<string>("");
  const [bulkReorder, setBulkReorder] = useState<string>("");
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [importCsvText, setImportCsvText] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [sectionFilter, setSectionFilter] = useState<
    "all" | "recent" | "featured" | "new_arrival"
  >("all");
  const [showCreate, setShowCreate] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDetail | null>(null);
  const [viewingProduct, setViewingProduct] = useState<ProductDetail | null>(null);

  // Create form state
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [nextSkus, setNextSkus] = useState<
    Array<{ prefix: string; sku: string }>
  >([]);
  const [modelNumber, setModelNumber] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [brandId, setBrandId] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [primaryCategoryId, setPrimaryCategoryId] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [attributeValues, setAttributeValues] = useState<Record<string, unknown>>({});
  const [basePrice, setBasePrice] = useState("499");
  const [compareAtPrice, setCompareAtPrice] = useState("699");
  const [costPrice, setCostPrice] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [productStatus, setProductStatus] = useState<ProductStatus>("ACTIVE");
  const [taxRate, setTaxRate] = useState("18");
  const [hsnCode, setHsnCode] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [lengthCm, setLengthCm] = useState("");
  const [widthCm, setWidthCm] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [sizeChart, setSizeChart] = useState("");
  const [richDescPreview, setRichDescPreview] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [shortDescription, setShortDescription] = useState("");
  /** Key features, one per line */
  const [highlightsText, setHighlightsText] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [descriptionPoints, setDescriptionPoints] = useState<string[]>([""]);
  const [specifications, setSpecifications] = useState<SpecDraft[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>([createEmptyVariantDraft(1)]);
  /** What customers choose by, e.g. ["Length", "Pack"]; empty = one list of style names */
  const [optionNames, setOptionNames] = useState<string[]>([]);
  /** Style SKU problems by style index, checked as you type ("already exists"). */
  const [variantSkuIssues, setVariantSkuIssues] = useState<Record<number, string>>({});

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      const issues: Record<number, string> = {};
      const seen = new Map<string, number>();
      const ownProductSku = (editingProduct?.sku ?? "").trim().toUpperCase();
      for (let i = 0; i < variants.length; i++) {
        const value = variants[i].sku.trim();
        if (!value) continue;
        const key = value.toUpperCase();
        if (seen.has(key)) {
          issues[i] = `"${value}" is already used by style ${(seen.get(key) ?? 0) + 1} of this product.`;
          continue;
        }
        seen.set(key, i);
        if (key === ownProductSku) {
          issues[i] = `"${value}" is this product's own SKU; give the style its own SKU.`;
          continue;
        }
        try {
          const res = await productService.checkSku(value, editingProduct?.id);
          const owner = res.data?.usedBy;
          if (res.data && !res.data.available && owner) {
            issues[i] = `"${value}" already exists (${
              owner.kind === "style" ? "a style of" : "product"
            } "${owner.name.length > 50 ? owner.name.slice(0, 47) + "..." : owner.name}").`;
          }
        } catch {
          // Could not check now; the server checks again on save
        }
      }
      if (!cancelled) setVariantSkuIssues(issues);
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [variants, editingProduct]);
  const [imageUrls, setImageUrls] = useState<string[]>([""]);
  const [videoUrls, setVideoUrls] = useState<string[]>([""]);
  /** "From the manufacturer" pictures at the bottom of the product page */
  const [manufacturerUrls, setManufacturerUrls] = useState<string[]>([]);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [warrantyMonths, setWarrantyMonths] = useState("");
  const [warrantyType, setWarrantyType] = useState("Manufacturer Replacement Warranty");
  const [warrantyCoverage, setWarrantyCoverage] = useState("");
  const [relatedProductIds, setRelatedProductIds] = useState<string[]>([]);
  /** Quantity discount tiers being edited: buy minQuantity+, get discountPercent off */
  const [quantityTiers, setQuantityTiers] = useState<
    Array<{ minQuantity: string; discountPercent: string }>
  >([]);
  const [catalogProducts, setCatalogProducts] = useState<ProductDetail[]>([]);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const [pagination, setPagination] = useState<ListPage | null>(null);
  const [page, setPage] = useState(1);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, allProdRes, brandRes, catRes] = await Promise.all([
        productService.listAdmin({
          search: search || undefined,
          status: (statusFilter || undefined) as ProductStatus | undefined,
          categoryId: categoryFilterId || undefined,
          brandId: brandFilterId || undefined,
          minPrice: minPriceFilter ? Number(minPriceFilter) : undefined,
          maxPrice: maxPriceFilter ? Number(maxPriceFilter) : undefined,
          stockStatus: stockStatusFilter || undefined,
          minDiscount: minDiscountFilter ? Number(minDiscountFilter) : undefined,
          maxDiscount: maxDiscountFilter ? Number(maxDiscountFilter) : undefined,
          startDate: startDateFilter ? `${startDateFilter}T00:00:00` : undefined,
          endDate: endDateFilter ? `${endDateFilter}T23:59:59.999` : undefined,
          ...(sectionFilter === "recent" ? { sort: "newest" } : {}),
          ...(sectionFilter === "featured" ? { isFeatured: true } : {}),
          ...(sectionFilter === "new_arrival" ? { isNewArrival: true } : {}),
          page,
        }),
        productService.listAdmin({ limit: 100 }),
        brandService.listAdmin({ limit: 100 }),
        categoryService.getAdminTree(),
      ]);
      setProducts(prodRes.data?.items ?? []);
      setCatalogProducts(allProdRes.data?.items ?? []);
      setPagination(prodRes.data?.pagination ?? null);
      setBrands(brandRes.data?.items ?? []);
      setCategories(flattenCategories(catRes.data ?? []));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load products"
      );
    } finally {
      setLoading(false);
    }
  }, [
    search,
    statusFilter,
    categoryFilterId,
    brandFilterId,
    minPriceFilter,
    maxPriceFilter,
    stockStatusFilter,
    minDiscountFilter,
    maxDiscountFilter,
    startDateFilter,
    endDateFilter,
    sectionFilter,
    page,
  ]);

  // The search in the admin header opens /admin/products?search=...
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("search");
    if (wanted) setSearch(wanted);
  }, []);

  useEffect(
    () => setPage(1),
    [
      search,
      statusFilter,
      categoryFilterId,
      brandFilterId,
      minPriceFilter,
      maxPriceFilter,
      stockStatusFilter,
      minDiscountFilter,
      maxDiscountFilter,
      startDateFilter,
      endDateFilter,
      sectionFilter,
    ]
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function openCreateForm() {
    setEditingProduct(null);
    setViewingProduct(null);
    setName("");
    setSlug("");
    setSku("");
    setModelNumber("");
    setPartNumber("");
    setBrandId("");
    setSelectedCategoryIds([]);
    setPrimaryCategoryId("");
    setCategoryFilter("");
    setAttributeValues({});
    setBasePrice("499");
    setCompareAtPrice("699");
    setCostPrice("");
    setDiscountPercent("");
    setProductStatus("ACTIVE");
    setTaxRate("18");
    setHsnCode("");
    setWeightKg("");
    setLengthCm("");
    setWidthCm("");
    setHeightCm("");
    setSizeChart("");
    setIsFeatured(false);
    setIsTrending(false);
    setIsNewArrival(false);
    setShortDescription("");
    setHighlightsText("");
    setMetaTitle("");
    setMetaDescription("");
    setMetaKeywords("");
    setDescriptionPoints([""]);
    setSpecifications([]);
    setVariants([createEmptyVariantDraft(1)]);
    setOptionNames([]);
    setImageUrls([""]);
    setManufacturerUrls([]);
    setVideoUrls([""]);
    setWarrantyMonths("");
    setWarrantyType("Manufacturer Replacement Warranty");
    setWarrantyCoverage("");
    setRelatedProductIds([]);
    setQuantityTiers([]);
    setShowCreate(true);
    void fillNextSku();
  }

  /**
   * Shows the SKU a new product will get (e.g. FDZ-013). The server gives
   * the actual number on save, so two admins can never get the same one.
   */
  async function fillNextSku() {
    try {
      const { data } = await productService.getNextSkus();
      setNextSkus(data ?? []);
    } catch {
      setNextSkus([]);
    }
  }

  function openEditProduct(product: ProductDetail) {
    setViewingProduct(null);
    setEditingProduct(product);
    setName(product.name);
    setSlug(product.slug);
    setSku(product.sku);
    setModelNumber(product.modelNumber ?? "");
    setPartNumber(product.partNumber ?? "");
    setBrandId(product.brand?.id ?? "");
    setSelectedCategoryIds(product.categories.map((c) => c.category.id));
    setPrimaryCategoryId(
      product.categories.find((c) => c.isPrimary)?.category.id ??
        product.categories[0]?.category.id ??
        ""
    );
    setCategoryFilter("");
    setAttributeValues(
      Object.fromEntries(
        product.attributeValues.map((v) => [
          v.attributeId,
          v.option?.value ??
            v.textValue ??
            (v.numberValue !== null ? Number(v.numberValue) : null) ??
            v.booleanValue ??
            v.jsonValue,
        ])
      )
    );
    setBasePrice(String(product.basePrice));
    setCompareAtPrice(product.compareAtPrice ? String(product.compareAtPrice) : "");
    setCostPrice(product.costPrice ? String(product.costPrice) : "");
    setDiscountPercent(product.discountPercent ? String(product.discountPercent) : "");
    setProductStatus(product.status);
    setTaxRate(String(product.taxRate ?? "18"));
    setHsnCode(product.hsnCode ?? "");
    setWeightKg(product.weightKg ? String(product.weightKg) : "");
    setLengthCm(product.dimensions?.lengthCm ? String(product.dimensions.lengthCm) : "");
    setWidthCm(product.dimensions?.widthCm ? String(product.dimensions.widthCm) : "");
    setHeightCm(product.dimensions?.heightCm ? String(product.dimensions.heightCm) : "");
    setSizeChart(product.dimensions?.sizeChart ?? "");
    setIsFeatured(product.isFeatured);
    setIsTrending(Boolean(product.isTrending));
    setIsNewArrival(Boolean(product.isNewArrival));
    setShortDescription(product.shortDescription ?? "");
    setHighlightsText((product.highlights ?? []).join("\n"));
    setMetaTitle(product.metaTitle ?? "");
    setMetaDescription(product.metaDescription ?? "");
    setMetaKeywords(product.metaKeywords ?? "");
    const parsedPoints = (product.description ?? "")
      .split(/\r?\n/)
      .map((line) => line.replace(/^[•\-*]\s*/, "").trim())
      .filter(Boolean);
    setDescriptionPoints(parsedPoints.length > 0 ? parsedPoints : [""]);
    setSpecifications(
      (product.specifications ?? []).map((s) => ({
        groupName: s.groupName ?? "General",
        label: s.label,
        value: s.value,
        unit: s.unit ?? "",
      }))
    );
    // Option names used by the styles (the old single "style" key is just the name)
    const loadedOptionNames = Array.from(
      new Set(
        product.variants.flatMap((v) =>
          Object.keys(v.options ?? {}).filter((k) => k !== "style")
        )
      )
    ).slice(0, 3);
    setOptionNames(loadedOptionNames);
    setVariants(
      product.variants.length > 0
        ? product.variants.map((v) => ({
            optionValues: loadedOptionNames.map((k) =>
              v.options?.[k] !== undefined ? String(v.options[k]) : ""
            ),
            id: v.id,
            name: v.name,
            sku: v.sku,
            price: String(v.price),
            compareAtPrice: v.compareAtPrice ? String(v.compareAtPrice) : "",
            stock: String(v.inventory?.quantityOnHand ?? 0),
            reorderLevel: String(v.inventory?.reorderLevel ?? 10),
          }))
        : [createEmptyVariantDraft(1)]
    );
    setImageUrls(
      product.images.length > 0 ? product.images.map((img) => img.url) : [""]
    );
    setManufacturerUrls((product.manufacturerImages ?? []).map((img) => img.url));
    setVideoUrls(
      product.videos?.length ? product.videos.map((v) => v.url) : [""]
    );
    setWarrantyMonths(
      product.warranty ? String(product.warranty.durationMonths) : ""
    );
    setWarrantyType(
      product.warranty?.warrantyType || "Manufacturer Replacement Warranty"
    );
    setWarrantyCoverage(product.warranty?.coverageDetails ?? "");
    setRelatedProductIds(
      product.relatedProducts?.map((r) => r.relatedProductId) ?? []
    );
    setQuantityTiers(
      (product.quantityDiscounts ?? []).map((t) => ({
        minQuantity: String(t.minQuantity),
        discountPercent: String(Number(t.discountPercent)),
      }))
    );
    setShowCreate(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const skuProblem = Object.values(variantSkuIssues).find(Boolean);
    if (skuProblem) {
      setError(skuProblem);
      return;
    }
    // Quantity discount tiers: whole rows only, each minimum used once
    const cleanedTiers = quantityTiers
      .filter((t) => t.minQuantity.trim() || t.discountPercent.trim())
      .map((t) => ({
        minQuantity: Number(t.minQuantity),
        discountPercent: Number(t.discountPercent),
      }));
    const badTier = cleanedTiers.find(
      (t) =>
        !Number.isInteger(t.minQuantity) ||
        t.minQuantity < 2 ||
        !(t.discountPercent > 0) ||
        t.discountPercent > 90
    );
    if (badTier) {
      setError("Quantity discounts: minimum quantity must be 2 or more, and the discount between 0.01% and 90%.");
      return;
    }
    if (new Set(cleanedTiers.map((t) => t.minQuantity)).size !== cleanedTiers.length) {
      setError("Quantity discounts: each row needs a different minimum quantity.");
      return;
    }

    const cleanedImages = imageUrls
      .map((u) => u.trim())
      .filter(Boolean)
      .map((url, idx) => ({
        url,
        isPrimary: idx === 0,
        sortOrder: idx,
      }));

    const cleanedManufacturerImages = manufacturerUrls
      .map((u) => u.trim())
      .filter(Boolean)
      .map((url) => ({ url }));

    const cleanedVideos = videoUrls
      .map((u) => u.trim())
      .filter(Boolean)
      .map((url) => ({ url }));

    const cleanedPoints = descriptionPoints
      .map((p) => p.trim())
      .filter(Boolean);
    const serializedDescription =
      cleanedPoints.length > 0
        ? cleanedPoints.map((p) => `• ${p}`).join("\n")
        : null;
    const cleanedHighlights = highlightsText
      .split(/\r?\n/)
      .map((h) => h.replace(/^[•\-*]\s*/, "").trim())
      .filter(Boolean);

    // Blank variant SKUs are left out: the server gives the next free
    // "-V" number of the product SKU (FDZ-013-V1, -V2...)
    const activeOptionNames = optionNames.map((n) => n.trim()).filter(Boolean);
    const optionsFor = (v: VariantDraft) =>
      Object.fromEntries(
        optionNames
          .map((n, i) => [n.trim(), (v.optionValues[i] ?? "").trim()] as const)
          .filter(([n]) => n)
      );
    if (activeOptionNames.length > 0) {
      const missing = variants.findIndex((v) =>
        Object.values(optionsFor(v)).some((value) => !value)
      );
      if (missing >= 0) {
        setError(`Variant ${missing + 1}: fill in ${activeOptionNames.join(" and ")}.`);
        return;
      }
      const combos = variants.map((v) => JSON.stringify(optionsFor(v)).toLowerCase());
      if (new Set(combos).size !== combos.length) {
        setError(`Two variants have the same ${activeOptionNames.join(" / ")}. Each combination must be different.`);
        return;
      }
    }
    const cleanedVariants = variants
      .map((v, idx) => ({
        ...(v.id ? { id: v.id } : {}),
        ...(v.sku.trim() ? { sku: v.sku.trim() } : {}),
        ...(activeOptionNames.length > 0 ? { options: optionsFor(v) } : {}),
        name:
          v.name.trim() ||
          (activeOptionNames.length > 0
            ? Object.values(optionsFor(v)).join(" / ")
            : "") ||
          `Option ${idx + 1}`,
        price: Number(v.price) || Number(basePrice) || 0,
        compareAtPrice: v.compareAtPrice.trim()
          ? Number(v.compareAtPrice)
          : null,
        isDefault: idx === 0,
        initialStock: Number(v.stock) || 0,
        reorderLevel: Number(v.reorderLevel) || 10,
      }))
      .filter((v) => v.name);

    const cleanedSpecs = specifications
      .map((s, idx) => ({
        groupName: s.groupName.trim() || "General",
        label: s.label.trim(),
        value: s.value.trim(),
        unit: s.unit.trim() || null,
        sortOrder: idx + 1,
      }))
      .filter((s) => s.label && s.value);

    const parsedMonths = Number(warrantyMonths);
    const warrantyPayload =
      warrantyMonths.trim() !== "" && !Number.isNaN(parsedMonths) && parsedMonths > 0
        ? {
            durationMonths: parsedMonths,
            warrantyType:
              warrantyType.trim() || "Manufacturer Replacement Warranty",
            coverageDetails: warrantyCoverage.trim() || null,
          }
        : null;

    try {
      // Keep only filled-in values that belong to the selected categories
      const { data: allowedAttributes } =
        selectedCategoryIds.length > 0
          ? await attributeService.getByCategories(selectedCategoryIds)
          : { data: [] };
      const allowedIds = new Set((allowedAttributes ?? []).map((a) => a.id));
      const cleanedAttributes = Object.entries(attributeValues)
        .filter(
          ([attributeId, value]) =>
            allowedIds.has(attributeId) &&
            value !== undefined &&
            value !== null &&
            value !== "" &&
            !(Array.isArray(value) && value.length === 0)
        )
        .map(([attributeId, value]) => ({ attributeId, value }));

      const parsedWeight = weightKg.trim() ? Number(weightKg) : null;
      const parsedDimensions =
        lengthCm.trim() || widthCm.trim() || heightCm.trim() || sizeChart.trim()
          ? {
              ...(lengthCm.trim() && { lengthCm: Number(lengthCm) }),
              ...(widthCm.trim() && { widthCm: Number(widthCm) }),
              ...(heightCm.trim() && { heightCm: Number(heightCm) }),
              ...(sizeChart.trim() && { sizeChart: sizeChart.trim() }),
            }
          : null;
      const computedDiscount = discountPercent.trim()
        ? Number(discountPercent)
        : compareAtPrice && Number(compareAtPrice) > Number(basePrice)
          ? Number(
              (
                ((Number(compareAtPrice) - Number(basePrice)) /
                  Number(compareAtPrice)) *
                100
              ).toFixed(2)
            )
          : null;

      if (editingProduct) {
        await productService.update(editingProduct.id, {
          name: name.trim(),
          slug: slug.trim(),
          sku: sku.trim(),
          modelNumber: modelNumber.trim() || null,
          partNumber: partNumber.trim() || null,
          brandId: brandId || null,
          categoryIds: selectedCategoryIds,
          primaryCategoryId: primaryCategoryId || selectedCategoryIds[0],
          basePrice: Number(basePrice),
          compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
          costPrice: costPrice ? Number(costPrice) : null,
          discountPercent: computedDiscount,
          status: productStatus,
          taxRate: Number(taxRate) || 0,
          hsnCode: hsnCode.trim() || null,
          weightKg: parsedWeight,
          dimensions: parsedDimensions,
          shortDescription: shortDescription.trim() || null,
          description: serializedDescription,
          highlights: cleanedHighlights,
          metaTitle: metaTitle.trim() || null,
          metaDescription: metaDescription.trim() || null,
          metaKeywords: metaKeywords.trim() || null,
          images: cleanedImages,
          manufacturerImages: cleanedManufacturerImages,
          videos: cleanedVideos,
          specifications: cleanedSpecs,
          variants: cleanedVariants,
          warranty: warrantyPayload,
          isFeatured,
          isTrending,
          isNewArrival,
          attributeValues: cleanedAttributes,
          relatedProductIds,
          quantityDiscounts: cleanedTiers,
        });
        setEditingProduct(null);
        setShowCreate(false);
        await loadAll();
        return;
      }

      const payload: CreateProductPayload = {
        name: name.trim(),
        slug: slug.trim(),
        // No SKU: the server gives the next number in the FDZ-001 series
        modelNumber: modelNumber.trim() || null,
        partNumber: partNumber.trim() || null,
        brandId: brandId || null,
        categoryIds: selectedCategoryIds,
        primaryCategoryId: primaryCategoryId || selectedCategoryIds[0],
        basePrice: Number(basePrice),
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
        costPrice: costPrice ? Number(costPrice) : null,
        discountPercent: computedDiscount,
        taxRate: Number(taxRate) || 0,
        hsnCode: hsnCode.trim() || null,
        weightKg: parsedWeight,
        dimensions: parsedDimensions,
        shortDescription: shortDescription.trim() || null,
        description: serializedDescription,
        ...(cleanedHighlights.length > 0 ? { highlights: cleanedHighlights } : {}),
        metaTitle: metaTitle.trim() || null,
        metaDescription: metaDescription.trim() || null,
        metaKeywords: metaKeywords.trim() || null,
        status: productStatus,
        variants:
          cleanedVariants.length > 0
            ? cleanedVariants
            : [
                {
                  name: "Standard",
                  price: Number(basePrice) || 0,
                  compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
                  isDefault: true,
                  initialStock: 25,
                },
              ],
        ...(cleanedImages.length > 0 ? { images: cleanedImages } : {}),
        ...(cleanedVideos.length > 0 ? { videos: cleanedVideos } : {}),
        ...(cleanedManufacturerImages.length > 0
          ? { manufacturerImages: cleanedManufacturerImages }
          : {}),
        ...(cleanedSpecs.length > 0 ? { specifications: cleanedSpecs } : {}),
        ...(warrantyPayload ? { warranty: warrantyPayload } : {}),
        isFeatured,
        isTrending,
        isNewArrival,
        attributeValues: cleanedAttributes,
        ...(relatedProductIds.length > 0 ? { relatedProductIds } : {}),
        ...(cleanedTiers.length > 0 ? { quantityDiscounts: cleanedTiers } : {}),
      };

      await productService.create(payload);
      setShowCreate(false);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to save product"
      );
    }
  }

  async function handleDeleteProduct(product: ProductDetail) {
    if (!window.confirm(`Delete product "${product.name}"?`)) return;
    setError(null);
    try {
      await productService.remove(product.id);
      if (viewingProduct?.id === product.id) setViewingProduct(null);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Delete failed"
      );
    }
  }

  async function handleStatusChange(id: string, status: ProductStatus) {
    setError(null);
    try {
      await productService.updateStatus(id, status);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Status update failed"
      );
    }
  }

  async function handleDuplicate(product: ProductDetail) {
    setError(null);
    setNotice(null);
    try {
      const res = await productService.duplicate(product.id);
      setNotice(`Duplicated "${product.name}" as "${res.data?.name ?? "Copy"}" (Draft).`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Duplicate failed");
    }
  }

  function clearAllFilters() {
    setSearch("");
    setStatusFilter("");
    setCategoryFilterId("");
    setBrandFilterId("");
    setMinPriceFilter("");
    setMaxPriceFilter("");
    setStockStatusFilter("");
    setMinDiscountFilter("");
    setMaxDiscountFilter("");
    setStartDateFilter("");
    setEndDateFilter("");
    setSectionFilter("all");
  }

  async function handleBulkUpdate() {
    if (selectedProductIds.length === 0) return;
    setError(null);
    setNotice(null);
    try {
      await productService.bulkUpdate({
        productIds: selectedProductIds,
        ...(bulkStatus ? { status: bulkStatus as ProductStatus } : {}),
        ...(bulkPrice.trim() ? { basePrice: Number(bulkPrice) } : {}),
        ...(bulkStock.trim() ? { stockQuantity: Number(bulkStock) } : {}),
        ...(bulkReorder.trim() ? { reorderLevel: Number(bulkReorder) } : {}),
      });
      setNotice(`Updated ${selectedProductIds.length} product(s).`);
      setSelectedProductIds([]);
      setBulkStatus("");
      setBulkPrice("");
      setBulkStock("");
      setBulkReorder("");
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Bulk update failed");
    }
  }

  async function handleBulkImportSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const lines = importCsvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      setError("Paste CSV/TSV with a header row and at least one product row.");
      return;
    }
    const delim = lines[0].includes("\t") ? "\t" : ",";
    const headers = lines[0].split(delim).map((h) => h.trim().toLowerCase());
    const defaultCatId = categories[0]?.id;
    const parsed: CreateProductPayload[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(delim).map((c) => c.trim().replace(/^"|"$/g, ""));
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] ?? "";
      });
      const pName = row.name || row["product name"];
      if (!pName) continue;
      const pSlug =
        row.slug ||
        pName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") +
          `-${i}`;
      const price = Number(row.price || row.baseprice || row["selling price"] || 499);
      const mrp = row.mrp || row.compareatprice || row["regular price"];
      const stock = Number(row.stock || row.quantity || 25);
      parsed.push({
        name: pName,
        slug: pSlug,
        ...(row.sku ? { sku: row.sku } : {}),
        categoryIds: defaultCatId ? [defaultCatId] : [],
        basePrice: price,
        ...(mrp ? { compareAtPrice: Number(mrp) } : {}),
        taxRate: Number(row.taxrate || row.gst || 18),
        status: (row.status as ProductStatus) || "DRAFT",
        variants: [
          {
            name: "Standard",
            price,
            ...(mrp ? { compareAtPrice: Number(mrp) } : {}),
            isDefault: true,
            initialStock: stock,
          },
        ],
      });
    }
    if (parsed.length === 0) {
      setError("No valid product rows found.");
      return;
    }
    try {
      const res = await productService.bulkImport(parsed);
      setNotice(
        `Imported ${res.data?.importedCount ?? 0} product(s)${
          res.data?.failedCount ? ` (${res.data.failedCount} failed)` : ""
        }.`
      );
      setShowBulkImport(false);
      setImportCsvText("");
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Bulk import failed");
    }
  }

  async function handleExportProducts(format: "csv" | "xlsx") {
    setExporting(true);
    try {
      const params = new URLSearchParams({ format });
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);
      if (categoryFilterId) params.set("categoryId", categoryFilterId);
      if (brandFilterId) params.set("brandId", brandFilterId);
      if (minPriceFilter) params.set("minPrice", minPriceFilter);
      if (maxPriceFilter) params.set("maxPrice", maxPriceFilter);
      if (stockStatusFilter) params.set("stockStatus", stockStatusFilter);
      if (minDiscountFilter) params.set("minDiscount", minDiscountFilter);
      if (maxDiscountFilter) params.set("maxDiscount", maxDiscountFilter);
      if (startDateFilter) params.set("startDate", `${startDateFilter}T00:00:00`);
      if (endDateFilter) params.set("endDate", `${endDateFilter}T23:59:59.999`);

      const res = await fetch(
        `${env.apiBaseUrl}/admin/products/bulk-export?${params.toString()}`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fdealz-products-${new Date().toISOString().slice(0, 10)}.${format === "xlsx" ? "xls" : "csv"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Failed to export products.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminShell
      title="Product Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search products by name, SKU, model..."
      headerFilter={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-teal-600 focus:border-teal-700 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active (Published)</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Inactive / Archived</option>
          </select>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`h-9 rounded-full border px-3 text-xs font-semibold transition ${
              showFilters
                ? "border-teal-700 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-teal-600"
            }`}
          >
            Filters
          </button>
          <button
            type="button"
            onClick={() => setShowBulkImport((v) => !v)}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600"
          >
            Bulk Upload
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportProducts("csv")}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600 disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportProducts("xlsx")}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600 disabled:opacity-50"
          >
            Export Excel
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {notice && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        {showFilters && !showCreate && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Product Filters
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-slate-500 hover:text-teal-700"
              >
                Clear all
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label>
                <span className={adminFormLabelClass}>Category / Subcategory</span>
                <select
                  value={categoryFilterId}
                  onChange={(e) => setCategoryFilterId(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={adminFormLabelClass}>Brand</span>
                <select
                  value={brandFilterId}
                  onChange={(e) => setBrandFilterId(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All Brands</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={adminFormLabelClass}>Stock Availability</span>
                <select
                  value={stockStatusFilter}
                  onChange={(e) =>
                    setStockStatusFilter(
                      e.target.value as "" | "in_stock" | "low_stock" | "out_of_stock"
                    )
                  }
                  className={adminInputClass}
                >
                  <option value="">All Stock</option>
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock (1–10)</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className={adminFormLabelClass}>Min Price ₹</span>
                  <input
                    type="number"
                    min="0"
                    value={minPriceFilter}
                    onChange={(e) => setMinPriceFilter(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Max Price ₹</span>
                  <input
                    type="number"
                    min="0"
                    value={maxPriceFilter}
                    onChange={(e) => setMaxPriceFilter(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className={adminFormLabelClass}>Min Disc %</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={minDiscountFilter}
                    onChange={(e) => setMinDiscountFilter(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Max Disc %</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={maxDiscountFilter}
                    onChange={(e) => setMaxDiscountFilter(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
              </div>
              <label>
                <span className={adminFormLabelClass}>Added From</span>
                <input
                  type="date"
                  value={startDateFilter}
                  onChange={(e) => setStartDateFilter(e.target.value)}
                  className={adminInputClass}
                />
              </label>
              <label>
                <span className={adminFormLabelClass}>Added To</span>
                <input
                  type="date"
                  value={endDateFilter}
                  onChange={(e) => setEndDateFilter(e.target.value)}
                  className={adminInputClass}
                />
              </label>
            </div>
          </div>
        )}

        {showBulkImport && !showCreate && (
          <form
            onSubmit={handleBulkImportSubmit}
            className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Bulk Product Upload (CSV / Excel Paste)
                </p>
                <p className="text-[11px] text-slate-600">
                  Paste CSV or Excel tab-separated rows with header:{" "}
                  <code>name,sku,price,mrp,stock,taxRate,status</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkImport(false)}
                className={adminSecondaryButtonClass}
              >
                Close
              </button>
            </div>
            <textarea
              rows={5}
              placeholder={"name,sku,price,mrp,stock,taxRate,status\nUSB-C Cable 1m,,299,499,50,18,ACTIVE"}
              value={importCsvText}
              onChange={(e) => setImportCsvText(e.target.value)}
              className={`${adminInputClass} font-mono text-xs`}
            />
            <div className="flex items-center gap-2">
              <button type="submit" className={adminPrimaryButtonClass}>
                Import Products
              </button>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then((txt) => setImportCsvText(txt));
                }}
                className="text-xs text-slate-600"
              />
            </div>
          </form>
        )}

        {selectedProductIds.length > 0 && !showCreate && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3">
            <span className="text-xs font-semibold text-teal-900">
              {selectedProductIds.length} product(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="rounded-lg border border-teal-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="">Keep Status</option>
                <option value="ACTIVE">Set Active</option>
                <option value="DRAFT">Set Draft</option>
                <option value="ARCHIVED">Set Inactive/Archived</option>
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="New Price ₹"
                value={bulkPrice}
                onChange={(e) => setBulkPrice(e.target.value)}
                className="w-28 rounded-lg border border-teal-300 bg-white px-2 py-1.5 text-xs"
              />
              <input
                type="number"
                min="0"
                placeholder="Set Stock"
                value={bulkStock}
                onChange={(e) => setBulkStock(e.target.value)}
                className="w-24 rounded-lg border border-teal-300 bg-white px-2 py-1.5 text-xs"
              />
              <input
                type="number"
                min="0"
                placeholder="Min Alert"
                value={bulkReorder}
                onChange={(e) => setBulkReorder(e.target.value)}
                className="w-24 rounded-lg border border-teal-300 bg-white px-2 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => void handleBulkUpdate()}
                className={adminPrimaryButtonClass}
              >
                Apply Bulk Update
              </button>
              <button
                type="button"
                onClick={() => setSelectedProductIds([])}
                className={adminSecondaryButtonClass}
              >
                Clear
              </button>
            </div>
          </div>
        )}
        {!showCreate && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Product sections">
              {[
                { id: "all" as const, label: "All Products" },
                { id: "recent" as const, label: "Recent" },
                { id: "featured" as const, label: "Featured" },
                { id: "new_arrival" as const, label: "Newly Arrived" },
              ].map((tab) => {
                const active = sectionFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSectionFilter(tab.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-teal-700 text-white shadow-sm"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={openCreateForm}
              className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              + Add Product
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className={`${adminFormCardClass} border-teal-200/80`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Product Editor
                </p>
                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                  {editingProduct ? "Edit Product" : "Create Product"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={adminFormLabelClass}>Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 24AWG Speaker Cable"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .trim()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, "")
                    );
                  }}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>URL Slug *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. speaker-cable"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className={`${adminInputClass} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="product-sku" className={adminFormLabelClass}>
                  SKU
                </label>
                <input
                  id="product-sku"
                  type="text"
                  readOnly
                  value={editingProduct ? sku : nextSkus[0]?.sku ?? "FDZ-…"}
                  aria-describedby="product-sku-help"
                  className={`${adminInputClass} cursor-not-allowed bg-slate-100 font-mono text-slate-700`}
                />
                <p id="product-sku-help" className="mt-1 text-[11px] text-slate-500">
                  {editingProduct
                    ? "Fixed serial number; cannot be changed."
                    : "Given automatically on save, next in the FDZ-001 series."}
                </p>
              </div>
              <div>
                <label className={adminFormLabelClass}>Model Number</label>
                <input
                  type="text"
                  placeholder="e.g. FDZ-100"
                  value={modelNumber}
                  onChange={(e) => setModelNumber(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Part Number</label>
                <input
                  type="text"
                  placeholder="e.g. PN-2026"
                  value={partNumber}
                  onChange={(e) => setPartNumber(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Brand</label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className={adminSelectClass}
                >
                  <option value="">Select Brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={adminFormLabelClass}>Selling Price (₹) *</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  placeholder="e.g. 285"
                  value={basePrice}
                  onChange={(e) => {
                    const next = e.target.value;
                    setBasePrice(next);
                    // A lone style always sells at the product's price
                    setVariants((prev) =>
                      prev.length === 1 ? [{ ...prev[0], price: next }] : prev
                    );
                  }}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>MRP (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 499"
                  value={compareAtPrice}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCompareAtPrice(next);
                    setVariants((prev) =>
                      prev.length === 1 ? [{ ...prev[0], compareAtPrice: next }] : prev
                    );
                  }}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>HSN Code</label>
                <input
                  type="text"
                  placeholder="e.g. 8544"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>GST (%)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 18"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Purchase Cost (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 200"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Discount (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  placeholder="Auto from MRP"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Status &amp; Visibility</label>
                <select
                  value={productStatus}
                  onChange={(e) => setProductStatus(e.target.value as ProductStatus)}
                  className={adminSelectClass}
                >
                  <option value="ACTIVE">Active (Visible)</option>
                  <option value="DRAFT">Draft (Hidden)</option>
                  <option value="ARCHIVED">Inactive / Archived</option>
                </select>
              </div>
            </div>

            {/* Weight, Dimensions & Size Chart */}
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 sm:grid-cols-4">
              <div>
                <label className={adminFormLabelClass}>Weight (kg)</label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  placeholder="e.g. 0.450"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Length (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="e.g. 20"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Width (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="e.g. 12"
                  value={widthCm}
                  onChange={(e) => setWidthCm(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Height (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="e.g. 5"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div className="sm:col-span-4">
                <label className={adminFormLabelClass}>
                  Size Chart (Optional — e.g. S: 36 in, M: 38 in, L: 40 in or cable gauge table)
                </label>
                <textarea
                  rows={2}
                  placeholder="Paste or enter size chart details..."
                  value={sizeChart}
                  onChange={(e) => setSizeChart(e.target.value)}
                  className={adminInputClass}
                />
              </div>
            </div>

            {/* Variants / Style Options Section */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className={`${adminFormLabelClass} mb-0`}>
                    Product Variants / Style Options (e.g. 1 Pair, 2 Pair, 4 Pair)
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Each variant appears as a selectable Style Name card on the storefront with its own price, MRP &amp; stock.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      createEmptyVariantDraft(prev.length + 1, optionNames.length),
                    ])
                  }
                  className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                >
                  + Add Variant
                </button>
              </div>
              {/* What customers choose by: Length, Pack, Colour... */}
              <div className="rounded-lg border border-dashed border-teal-200 bg-white p-2.5">
                <p className="text-[11px] font-semibold text-slate-700">
                  Customers choose by (optional)
                </p>
                <p className="text-[11px] text-slate-500">
                  Add options like Length or Pack. Each variant then gets a value for
                  each (1 m, 2 m... / 1 piece, 2 pieces...) and the product page shows a
                  separate button row per option. Leave empty for one list of style names.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {optionNames.map((optName, oi) => (
                    <span key={oi} className="inline-flex items-center gap-1">
                      <input
                        type="text"
                        placeholder={["e.g. Length", "e.g. Pack", "e.g. Colour"][oi] ?? "Option"}
                        value={optName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setOptionNames((prev) => prev.map((n, i) => (i === oi ? val : n)));
                        }}
                        className={`${adminInputClass} w-36`}
                      />
                      <button
                        type="button"
                        aria-label={`Remove option ${optName || oi + 1}`}
                        onClick={() => {
                          setOptionNames((prev) => prev.filter((_, i) => i !== oi));
                          setVariants((prev) =>
                            prev.map((item) => ({
                              ...item,
                              optionValues: item.optionValues.filter((_, i) => i !== oi),
                            }))
                          );
                        }}
                        className="rounded-md border border-red-200 px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                  {optionNames.length < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        setOptionNames((prev) => [...prev, ""]);
                        setVariants((prev) =>
                          prev.map((item) => ({ ...item, optionValues: [...item.optionValues, ""] }))
                        );
                      }}
                      className="rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                    >
                      + Add option
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                {variants.map((v, idx) => (
                  <div
                    key={idx}
                    className="grid items-end gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-12"
                  >
                    {optionNames.length > 0 && (
                      <div className="flex flex-wrap gap-2 sm:col-span-12">
                        {optionNames.map((optName, oi) => (
                          <div key={oi}>
                            <label className={adminFormLabelClass}>
                              {optName.trim() || `Option ${oi + 1}`} *
                            </label>
                            <input
                              type="text"
                              placeholder={["e.g. 1 m", "e.g. 2 Pieces", "e.g. Black"][oi] ?? ""}
                              value={v.optionValues[oi] ?? ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setVariants((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          optionValues: optionNames.map((_, j) =>
                                            j === oi ? val : item.optionValues[j] ?? ""
                                          ),
                                        }
                                      : item
                                  )
                                );
                              }}
                              className={`${adminInputClass} w-36`}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="sm:col-span-4">
                      <label className={adminFormLabelClass}>
                        Style / Variant Name {optionNames.length > 0 ? "" : "*"}
                      </label>
                      <input
                        type="text"
                        required={optionNames.length === 0}
                        placeholder={
                          optionNames.length > 0
                            ? "Auto from options if empty"
                            : "e.g. 1 Pair / 2 Pieces"
                        }
                        value={v.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: val } : item
                            )
                          );
                        }}
                        className={adminInputClass}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className={adminFormLabelClass}>Variant SKU</label>
                      <input
                        type="text"
                        placeholder={`Auto: ${(editingProduct ? sku : nextSkus[0]?.sku) || "FDZ-…"}-V${idx + 1}`}
                        value={v.sku}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, sku: val } : item
                            )
                          );
                        }}
                        aria-invalid={Boolean(variantSkuIssues[idx])}
                        className={`${adminInputClass} font-mono ${
                          variantSkuIssues[idx] ? "border-red-400 bg-red-50/60" : ""
                        }`}
                      />
                      {variantSkuIssues[idx] && (
                        <p className="mt-1 text-[11px] font-medium text-red-600" role="alert">
                          {variantSkuIssues[idx]}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label className={adminFormLabelClass}>Price (₹) *</label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        value={v.price}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, price: val } : item
                            )
                          );
                        }}
                        className={adminInputClass}
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className={adminFormLabelClass}>MRP</label>
                      <input
                        type="number"
                        step="0.01"
                        value={v.compareAtPrice}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, compareAtPrice: val } : item
                            )
                          );
                        }}
                        className={adminInputClass}
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className={adminFormLabelClass}>Stock</label>
                      <input
                        type="number"
                        min={0}
                        value={v.stock}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, stock: val } : item
                            )
                          );
                        }}
                        className={adminInputClass}
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className={adminFormLabelClass}>Min Alert</label>
                      <input
                        type="number"
                        min={0}
                        title="Minimum stock alert threshold"
                        value={v.reorderLevel}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, reorderLevel: val } : item
                            )
                          );
                        }}
                        className={adminInputClass}
                      />
                    </div>
                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        disabled={variants.length <= 1}
                        onClick={() =>
                          setVariants((prev) =>
                            prev.length > 1
                              ? prev.filter((_, i) => i !== idx)
                              : prev
                          )
                        }
                        aria-label="Remove variant"
                        title="Remove variant"
                        className="rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100 disabled:opacity-40"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className={`${adminFormLabelClass} mb-0`}>
                  Product Images (First image is Primary)
                </label>
                <button
                  type="button"
                  onClick={() => setImageUrls((prev) => [...prev, ""])}
                  className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                >
                  + Add Image
                </button>
              </div>
              <div className="space-y-2">
                {imageUrls.map((url, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2">
                    {url.trim() ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url.trim()}
                        alt={`Product image ${idx + 1}`}
                        className="h-12 w-12 flex-shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-[10px] font-semibold text-slate-400">
                        Preview
                      </div>
                    )}
                    <input
                      type="text"
                      placeholder={
                        idx === 0
                          ? "Primary Image URL (https://... or /images/...)"
                          : `Image ${idx + 1} URL (https://... or /images/...)`
                      }
                      value={url}
                      onChange={(e) => {
                        const next = e.target.value;
                        setImageUrls((prev) =>
                          prev.map((item, i) => (i === idx ? next : item))
                        );
                      }}
                      className={`${adminInputClass} min-w-[200px] flex-1`}
                    />
                    <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100">
                      {uploadingIdx === idx ? "Uploading..." : "Upload"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingIdx !== null}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          setError(null);
                          setUploadingIdx(idx);
                          try {
                            const uploaded = await productService.uploadImage(file);
                            setImageUrls((prev) =>
                              prev.map((item, i) =>
                                i === idx ? uploaded.url : item
                              )
                            );
                          } catch (err) {
                            setError(
                              err instanceof ApiClientError
                                ? err.message
                                : "Image upload failed"
                            );
                          } finally {
                            setUploadingIdx(null);
                          }
                        }}
                      />
                    </label>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setImageUrls((prev) => {
                            const picked = prev[idx];
                            const rest = prev.filter((_, i) => i !== idx);
                            return [picked, ...rest];
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                        title="Set as Primary Image"
                      >
                        Primary
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setImageUrls((prev) =>
                          prev.length > 1
                            ? prev.filter((_, i) => i !== idx)
                            : [""]
                        )
                      }
                      aria-label="Remove image"
                      title="Remove image"
                      className="rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <ManufacturerImagesField
              urls={manufacturerUrls}
              onChange={setManufacturerUrls}
              onError={setError}
            />

            <ProductVideosField
              key={editingProduct?.id ?? "new"}
              urls={videoUrls}
              onChange={setVideoUrls}
              uploading={uploadingVideo}
              onUploadingChange={setUploadingVideo}
            />

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className={`${adminFormLabelClass} mb-0`}>
                    Detailed Description (Rich Text / Bullet Points)
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Format with bold, italic, or headings, or add bullet points.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setDescriptionPoints((prev) =>
                        prev.map((item, i) =>
                          i === prev.length - 1 ? `**${item || "Bold text"}**` : item
                        )
                      )
                    }
                    className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    title="Bold"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDescriptionPoints((prev) =>
                        prev.map((item, i) =>
                          i === prev.length - 1 ? `*${item || "Italic text"}*` : item
                        )
                      )
                    }
                    className="rounded border border-slate-200 bg-white px-2 py-1 text-xs italic text-slate-700 hover:bg-slate-100"
                    title="Italic"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() => setRichDescPreview((v) => !v)}
                    className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {richDescPreview ? "Edit" : "Preview"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDescriptionPoints((prev) => [...prev, ""])}
                    className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                  >
                    + Add Point
                  </button>
                </div>
              </div>
              {richDescPreview ? (
                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700">
                  {descriptionPoints.filter((p) => p.trim()).length === 0 ? (
                    <p className="text-slate-400">No description content yet.</p>
                  ) : (
                    <ul className="list-disc space-y-1 pl-4">
                      {descriptionPoints
                        .filter((p) => p.trim())
                        .map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                    </ul>
                  )}
                </div>
              ) : null}
              <div className="space-y-2">
                {descriptionPoints.map((point, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-white text-sm font-bold text-teal-700 border border-slate-200">
                      •
                    </span>
                    <input
                      type="text"
                      placeholder={`Bullet point ${idx + 1} (e.g. 24K Gold-Plated Brass Plug...)`}
                      value={point}
                      onChange={(e) => {
                        const next = e.target.value;
                        setDescriptionPoints((prev) =>
                          prev.map((item, i) => (i === idx ? next : item))
                        );
                      }}
                      className={`${adminInputClass} flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDescriptionPoints((prev) =>
                          prev.length > 1
                            ? prev.filter((_, i) => i !== idx)
                            : [""]
                        )
                      }
                      aria-label="Remove point"
                      title="Remove point"
                      className="rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <label className={`${adminFormLabelClass} mb-0`}>
                Short Summary (Optional — used for SEO &amp; quick previews)
              </label>
              <input
                type="text"
                placeholder="e.g. Dual 6.35mm stereo TRS male plug to 2x female socket Y-splitter (Pack of 2)..."
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className={adminInputClass}
              />
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <label className={`${adminFormLabelClass} mb-0`}>
                Key Features (Optional — one per line)
              </label>
              <textarea
                rows={4}
                placeholder={"24K gold-plated brass\nOpen screw type, no soldering\nTakes 8 - 20 AWG speaker wire"}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className={adminInputClass}
              />
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <label className={`${adminFormLabelClass} mb-0`}>
                Google Search (SEO) — Optional
              </label>
              <input
                type="text"
                maxLength={160}
                placeholder="Google title (about 60–70 characters)"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                className={adminInputClass}
              />
              <textarea
                rows={2}
                maxLength={320}
                placeholder="Google description (about 150–160 characters)"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className={adminInputClass}
              />
              <input
                type="text"
                maxLength={320}
                placeholder="Keywords, comma separated"
                value={metaKeywords}
                onChange={(e) => setMetaKeywords(e.target.value)}
                className={adminInputClass}
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className={`${adminFormLabelClass} mb-0`}>
                    Technical Specifications (Optional)
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Rendered in the Technical Specifications table on the product detail page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSpecifications((prev) => [
                      ...prev,
                      { groupName: "General", label: "", value: "", unit: "" },
                    ])
                  }
                  className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                >
                  + Add Spec
                </button>
              </div>
              {specifications.length > 0 && (
                <div className="space-y-2">
                  {specifications.map((spec, idx) => (
                    <div
                      key={idx}
                      className="grid items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        placeholder="Group (e.g. General)"
                        value={spec.groupName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSpecifications((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, groupName: val } : item
                            )
                          );
                        }}
                        className={`${adminInputClass} sm:col-span-3`}
                      />
                      <input
                        type="text"
                        placeholder="Label (e.g. Connector Size)"
                        value={spec.label}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSpecifications((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, label: val } : item
                            )
                          );
                        }}
                        className={`${adminInputClass} sm:col-span-3`}
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g. 6.35mm Stereo)"
                        value={spec.value}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSpecifications((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, value: val } : item
                            )
                          );
                        }}
                        className={`${adminInputClass} sm:col-span-4`}
                      />
                      <input
                        type="text"
                        placeholder="Unit"
                        value={spec.unit}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSpecifications((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, unit: val } : item
                            )
                          );
                        }}
                        className={`${adminInputClass} sm:col-span-1`}
                      />
                      <div className="flex justify-end sm:col-span-1">
                        <button
                          type="button"
                          onClick={() =>
                            setSpecifications((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label="Remove specification"
                          className="rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <p className={`${adminFormLabelClass} mb-0`}>
                Warranty (Optional)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className={adminFormLabelClass}>Duration (Months)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 12"
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(e.target.value)}
                    className={adminInputClass}
                  />
                </div>
                <div>
                  <label className={adminFormLabelClass}>Warranty Type</label>
                  <input
                    type="text"
                    placeholder="e.g. Manufacturer Replacement Warranty"
                    value={warrantyType}
                    onChange={(e) => setWarrantyType(e.target.value)}
                    className={adminInputClass}
                  />
                </div>
                <div>
                  <label className={adminFormLabelClass}>Coverage Details</label>
                  <input
                    type="text"
                    placeholder="e.g. Manufacturing defects"
                    value={warrantyCoverage}
                    onChange={(e) => setWarrantyCoverage(e.target.value)}
                    className={adminInputClass}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className={`${adminFormLabelClass} mb-0`}>
                    Categories (Primary + Cross-Category Navigation)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Assign one primary category below and tick any extra
                    categories where customers might also look for this product.
                  </p>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                  {selectedCategoryIds.length} selected
                </span>
              </div>

              <input
                type="search"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                placeholder="Search categories or subcategories..."
                className={adminInputClass}
              />

              <div className="grid max-h-44 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-3">
                {categories
                  .filter((cat) =>
                    !categoryFilter.trim()
                      ? true
                      : cat.label
                          .toLowerCase()
                          .includes(categoryFilter.trim().toLowerCase())
                  )
                  .map((cat) => (
                    <label
                      key={cat.id}
                      className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCategoryIds.includes(cat.id)}
                        onChange={(e) => {
                          const nextIds = e.target.checked
                            ? [...selectedCategoryIds, cat.id]
                            : selectedCategoryIds.filter((id) => id !== cat.id);
                          setSelectedCategoryIds(nextIds);
                          if (e.target.checked && !primaryCategoryId) {
                            setPrimaryCategoryId(cat.id);
                          } else if (
                            !e.target.checked &&
                            primaryCategoryId === cat.id
                          ) {
                            setPrimaryCategoryId(nextIds[0] ?? "");
                          }
                        }}
                      />
                      <span className="truncate">{cat.label}</span>
                    </label>
                  ))}
              </div>

              {selectedCategoryIds.length > 0 && (
                <div>
                  <label
                    htmlFor="product-primary-category"
                    className={adminFormLabelClass}
                  >
                    Primary Category *
                  </label>
                  <select
                    id="product-primary-category"
                    value={primaryCategoryId || selectedCategoryIds[0]}
                    onChange={(e) => setPrimaryCategoryId(e.target.value)}
                    className={adminSelectClass}
                  >
                    {categories
                      .filter((cat) => selectedCategoryIds.includes(cat.id))
                      .map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <fieldset className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <legend className="px-1 text-xs font-semibold text-slate-800">
                Show on the home page
              </legend>
              <p className="text-[11px] text-slate-500">
                Ticked products appear in these home page sections. Product must be
                Active. If nothing is ticked for a section, it shows products
                automatically (most popular / newest).
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                {[
                  { label: "Featured Products", hint: "Top of the home page", checked: isFeatured, set: setIsFeatured },
                  { label: "Trending Products", hint: "Trending section", checked: isTrending, set: setIsTrending },
                  { label: "New Arrivals", hint: "New Arrivals section", checked: isNewArrival, set: setIsNewArrival },
                ].map((opt) => (
                  <label
                    key={opt.label}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border bg-white p-2.5 text-xs transition ${
                      opt.checked ? "border-teal-600 ring-1 ring-teal-600" : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.set(e.target.checked)}
                      className="mt-0.5 accent-teal-700"
                    />
                    <span>
                      <span className="block font-semibold text-slate-800">{opt.label}</span>
                      <span className="block text-[11px] text-slate-500">{opt.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <p className={adminFormLabelClass}>
                Category-Specific Attributes
              </p>
              <DynamicCategoryAttributesForm
                categoryIds={selectedCategoryIds}
                values={attributeValues}
                onChange={(attrId, val) =>
                  setAttributeValues((prev) => ({ ...prev, [attrId]: val }))
                }
              />
            </div>

            <fieldset className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <legend className="px-1 text-xs font-semibold text-slate-800">
                Quantity discounts
              </legend>
              <p className="text-[11px] text-slate-500">
                Buy more, pay less. Example: 5+ pieces 5% off, 10+ pieces 10% off. The
                discount applies to each style&apos;s quantity in the cart; the best tier
                reached is used. Leave empty for no quantity discount.
              </p>
              <div className="mt-3 space-y-2">
                {quantityTiers.map((tier, idx) => (
                  <div key={idx} className="flex flex-wrap items-end gap-2">
                    <div>
                      <label className={adminFormLabelClass}>Min quantity</label>
                      <input
                        type="number"
                        min={2}
                        step={1}
                        placeholder="e.g. 5"
                        value={tier.minQuantity}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuantityTiers((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, minQuantity: val } : t))
                          );
                        }}
                        className={`${adminInputClass} w-32`}
                      />
                    </div>
                    <div>
                      <label className={adminFormLabelClass}>Discount %</label>
                      <input
                        type="number"
                        min={0.01}
                        max={90}
                        step={0.01}
                        placeholder="e.g. 5"
                        value={tier.discountPercent}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuantityTiers((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, discountPercent: val } : t))
                          );
                        }}
                        className={`${adminInputClass} w-32`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuantityTiers((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-md border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              {quantityTiers.length < 10 && (
                <button
                  type="button"
                  onClick={() =>
                    setQuantityTiers((prev) => [...prev, { minQuantity: "", discountPercent: "" }])
                  }
                  className="mt-3 rounded-md border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                >
                  + Add quantity discount
                </button>
              )}
            </fieldset>

            <RelatedProductsField
              currentProductId={editingProduct?.id}
              products={catalogProducts.length > 0 ? catalogProducts : products}
              categories={categories}
              defaultCategoryIds={selectedCategoryIds}
              selectedIds={relatedProductIds}
              onChange={setRelatedProductIds}
              onProductCreated={(created) => {
                setCatalogProducts((prev) => [created, ...prev]);
                setProducts((prev) => [created, ...prev]);
              }}
            />

            <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
              <button
                type="submit"
                disabled={uploadingVideo}
                className={adminPrimaryButtonClass}
              >
                {uploadingVideo
                  ? "Video uploading..."
                  : editingProduct
                    ? "Update Product"
                    : "Create Product"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className={adminSecondaryButtonClass}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {viewingProduct && (
          <div className="rounded-xl border border-teal-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                {viewingProduct.images[0]?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={viewingProduct.images[0].url}
                    alt={viewingProduct.name}
                    className="h-14 w-14 flex-shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1"
                  />
                ) : (
                  <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50 text-base font-bold text-teal-800">
                    {viewingProduct.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Product Preview
                  </p>
                  <h3 className="text-base font-bold text-slate-900">
                    {viewingProduct.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    SKU: {viewingProduct.sku} · Slug: /{viewingProduct.slug}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/products/${viewingProduct.slug}`}
                  target="_blank"
                  className="rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                >
                  View on Storefront ↗
                </Link>
                <button
                  type="button"
                  onClick={() => setViewingProduct(null)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-4">
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Selling Price</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  ₹{viewingProduct.basePrice}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">MRP</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-800">
                  {viewingProduct.compareAtPrice ? `₹${viewingProduct.compareAtPrice}` : "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Status</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {viewingProduct.status}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Brand</p>
                <p className="mt-0.5 text-slate-800">
                  {viewingProduct.brand?.name ?? "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">GST / HSN</p>
                <p className="mt-0.5 text-slate-800">
                  {viewingProduct.taxRate ?? "0"}% · {viewingProduct.hsnCode || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Model / Part No.</p>
                <p className="mt-0.5 text-slate-800">
                  {[viewingProduct.modelNumber, viewingProduct.partNumber].filter(Boolean).join(" / ") || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Categories</p>
                <p className="mt-0.5 text-slate-800">
                  {viewingProduct.categories.length > 0
                    ? viewingProduct.categories.map((c) => c.category.name).join(", ")
                    : "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Warranty</p>
                <p className="mt-0.5 text-slate-800">
                  {viewingProduct.warranty
                    ? `${viewingProduct.warranty.durationMonths} months (${viewingProduct.warranty.warrantyType})`
                    : "—"}
                </p>
              </div>
            </div>

            {viewingProduct.images.length > 0 && (
              <div className="mt-3">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Images ({viewingProduct.images.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {viewingProduct.images.map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={img.id ?? i}
                      src={img.url}
                      alt={`${viewingProduct.name} ${i + 1}`}
                      className="h-14 w-14 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1"
                    />
                  ))}
                </div>
              </div>
            )}

            {viewingProduct.variants.length > 0 && (
              <div className="mt-3">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Variants ({viewingProduct.variants.length})
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {viewingProduct.variants.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 text-xs"
                    >
                      <p className="font-semibold text-slate-900">{v.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{v.sku}</p>
                      <p className="mt-1 font-mono font-bold text-slate-800">
                        ₹{v.price}
                        {v.compareAtPrice ? (
                          <span className="ml-1.5 font-normal text-slate-400 line-through">
                            ₹{v.compareAtPrice}
                          </span>
                        ) : null}
                        <span className="ml-2 font-sans font-medium text-teal-700">
                          Stock: {v.inventory?.quantityOnHand ?? 0}
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {viewingProduct.description && (
              <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs text-slate-700">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Description
                </p>
                <p className="whitespace-pre-line leading-relaxed">
                  {viewingProduct.description}
                </p>
              </div>
            )}
          </div>
        )}

        {!showCreate && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading products...</p>
          ) : products.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No products found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">
                    <input
                      type="checkbox"
                      aria-label="Select all products"
                      checked={
                        products.length > 0 &&
                        products.every((p) => selectedProductIds.includes(p.id))
                      }
                      onChange={() => {
                        const pageIds = products.map((p) => p.id);
                        const allSelected =
                          pageIds.length > 0 &&
                          pageIds.every((id) => selectedProductIds.includes(id));
                        setSelectedProductIds(allSelected ? [] : pageIds);
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700"
                    />
                  </th>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">SKU</th>
                  <th className="p-3.5">Price</th>
                  <th className="p-3.5">Variants</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${product.name}`}
                        checked={selectedProductIds.includes(product.id)}
                        onChange={() =>
                          setSelectedProductIds((prev) =>
                            prev.includes(product.id)
                              ? prev.filter((x) => x !== product.id)
                              : [...prev, product.id]
                          )
                        }
                        className="h-4 w-4 rounded border-slate-300 text-teal-700"
                      />
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        {product.images[0]?.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.images[0].url}
                            alt={product.name}
                            className="h-8 w-8 flex-shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-contain p-0.5"
                          />
                        ) : (
                          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-teal-50 text-xs font-bold text-teal-800">
                            {product.name.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <span className="min-w-0">
                          <span
                            title={product.name}
                            className="block max-w-[180px] truncate text-xs font-semibold text-slate-900"
                          >
                            {product.name}
                          </span>
                          {(product.isFeatured || product.isTrending || product.isNewArrival) && (
                            <span className="mt-0.5 flex flex-wrap gap-1">
                              {product.isFeatured && (
                                <span className="rounded bg-amber-50 px-1.5 py-px text-[10px] font-semibold text-amber-800">Featured</span>
                              )}
                              {product.isTrending && (
                                <span className="rounded bg-rose-50 px-1.5 py-px text-[10px] font-semibold text-rose-700">Trending</span>
                              )}
                              {product.isNewArrival && (
                                <span className="rounded bg-teal-50 px-1.5 py-px text-[10px] font-semibold text-teal-800">New</span>
                              )}
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-500">
                      {product.sku}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs font-semibold text-slate-800">
                      ₹{product.basePrice}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600">
                      {product.variants.length}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {product.status}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex flex-nowrap justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingProduct(product)}
                          aria-label="View Product"
                          title="View Product"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                        >
                          <EyeIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProduct(product)}
                          aria-label="Edit Product"
                          title="Edit Product"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDuplicate(product)}
                          aria-label="Duplicate Product"
                          title="Duplicate Product"
                          className="flex h-7 items-center justify-center rounded-lg border border-slate-200 px-2 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          Copy
                        </button>
                        {product.status !== "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(product.id, "ACTIVE")}
                            aria-label="Publish Product"
                            title="Publish Product"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100"
                          >
                            <CheckCircleIcon />
                          </button>
                        )}
                        {product.status === "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(product.id, "DRAFT")}
                            aria-label="Unpublish Product"
                            title="Unpublish Product"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100"
                          >
                            <PowerIcon />
                          </button>
                        )}
                        {product.status !== "ARCHIVED" && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(product.id, "ARCHIVED")}
                            aria-label="Archive Product"
                            title="Archive Product"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-700 transition hover:bg-amber-100"
                          >
                            <ArchiveIcon />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          aria-label="Delete Product"
                          title="Delete Product"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition hover:bg-red-100"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {pagination && pagination.totalPages > 1 && (
            <Pager pagination={pagination} onPage={setPage} />
          )}
        </div>
        )}
      </div>
    </AdminShell>
  );
}
