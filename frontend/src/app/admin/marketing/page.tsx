"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EyeIcon, TrashIcon } from "@/components/admin/AdminActionIcons";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

export default function AdminMarketingPage() {
  const [banners, setBanners] = useState<Array<{ id: string; title: string; placement: string }>>([]);
  const [pages, setPages] = useState<Array<{ id: string; title: string; slug: string; isPublished: boolean }>>([]);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [cmsTitle, setCmsTitle] = useState("");
  const [cmsSlug, setCmsSlug] = useState("");
  const [cmsContent, setCmsContent] = useState("");
  const [seoTitle, setSeoTitle] = useState("Electrical Ecommerce");
  const [seoDescription, setSeoDescription] = useState(
    "Professional electrical components, cables, and audio electronics.",
  );
  const [homepageHeroHeading, setHomepageHeroHeading] = useState(
    "Featured Electrical Components",
  );
  const [homepageShowPromo, setHomepageShowPromo] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewingPage, setViewingPage] = useState<{
    id: string;
    title: string;
    slug: string;
    isPublished: boolean;
  } | null>(null);

  const load = useCallback(async () => {
    try {
      const [bRes, pRes, sRes] = await Promise.all([
        apiRequest<ApiResponse<Array<{ id: string; title: string; placement: string }>>>("/admin/banners"),
        apiRequest<ApiResponse<Array<{ id: string; title: string; slug: string; isPublished: boolean }>>>("/admin/cms"),
        apiRequest<ApiResponse<Array<{ key: string; value: unknown }>>>("/admin/settings").catch(() => ({
          data: [] as Array<{ key: string; value: unknown }>,
        })),
      ]);
      setBanners(bRes.data ?? []);
      setPages(pRes.data ?? []);
      const settings = sRes.data ?? [];
      for (const item of settings) {
        if (item.key === "seo_default_title" && typeof item.value === "string") {
          setSeoTitle(item.value);
        } else if (item.key === "seo_default_description" && typeof item.value === "string") {
          setSeoDescription(item.value);
        } else if (item.key === "homepage_featured_heading" && typeof item.value === "string") {
          setHomepageHeroHeading(item.value);
        } else if (item.key === "homepage_show_promo" && typeof item.value === "boolean") {
          setHomepageShowPromo(item.value);
        }
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Load failed");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAddBanner(e: FormEvent) {
    e.preventDefault();
    await apiRequest("/admin/banners", {
      method: "POST",
      body: JSON.stringify({
        title: bannerTitle,
        imageUrl: bannerImage,
        placement: "HOME_HERO",
      }),
    });
    setBannerTitle("");
    setBannerImage("");
    await load();
  }

  async function handleAddPage(e: FormEvent) {
    e.preventDefault();
    await apiRequest("/admin/cms", {
      method: "POST",
      body: JSON.stringify({
        title: cmsTitle,
        slug: cmsSlug,
        content: cmsContent,
        isPublished: true,
      }),
    });
    setCmsTitle("");
    setCmsSlug("");
    setCmsContent("");
    await load();
  }

  async function handleSaveSeoAndHomepage(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);
    try {
      await Promise.all([
        apiRequest("/admin/settings", {
          method: "PUT",
          body: JSON.stringify({
            key: "seo_default_title",
            value: seoTitle,
            group: "seo",
          }),
        }),
        apiRequest("/admin/settings", {
          method: "PUT",
          body: JSON.stringify({
            key: "seo_default_description",
            value: seoDescription,
            group: "seo",
          }),
        }),
        apiRequest("/admin/settings", {
          method: "PUT",
          body: JSON.stringify({
            key: "homepage_featured_heading",
            value: homepageHeroHeading,
            group: "homepage",
          }),
        }),
        apiRequest("/admin/settings", {
          method: "PUT",
          body: JSON.stringify({
            key: "homepage_show_promo",
            value: homepageShowPromo,
            group: "homepage",
          }),
        }),
      ]);
      setSavedNotice("Homepage sections and SEO settings saved.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to save SEO & homepage settings");
    }
  }

  return (
    <AdminShell title="Banners, SEO & CMS">
      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
          {savedNotice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Banners</h2>
          <form onSubmit={handleAddBanner} className="space-y-2 text-sm">
            <input
              type="text"
              required
              placeholder="Banner Title"
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
            />
            <input
              type="url"
              required
              placeholder="Image URL"
              value={bannerImage}
              onChange={(e) => setBannerImage(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              Add Banner
            </button>
          </form>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-2.5">Title</th>
                  <th className="p-2.5">Placement</th>
                  <th className="p-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {banners.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-3 text-slate-500">
                      No banners added yet.
                    </td>
                  </tr>
                ) : (
                  banners.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="p-2.5 font-medium text-slate-900">
                        {b.title}
                      </td>
                      <td className="p-2.5 font-mono text-slate-600">
                        {b.placement}
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Delete banner "${b.title}"?`)) return;
                            await apiRequest(`/admin/banners/${b.id}`, {
                              method: "DELETE",
                            });
                            await load();
                          }}
                          aria-label="Delete Banner"
                          title="Delete Banner"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition hover:bg-red-100"
                        >
                          <TrashIcon />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold">CMS Pages</h2>
          <form onSubmit={handleAddPage} className="space-y-2 text-sm">
            <input
              type="text"
              required
              placeholder="Page Title"
              value={cmsTitle}
              onChange={(e) => setCmsTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder="page-slug"
              value={cmsSlug}
              onChange={(e) => setCmsSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none font-mono"
            />
            <textarea
              rows={2}
              required
              placeholder="Content"
              value={cmsContent}
              onChange={(e) => setCmsContent(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              Publish CMS Page
            </button>
          </form>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-2.5">Title</th>
                  <th className="p-2.5">Slug</th>
                  <th className="p-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pages.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-3 text-slate-500">
                      No CMS pages created yet.
                    </td>
                  </tr>
                ) : (
                  pages.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="p-2.5 font-medium text-slate-900">
                        {p.title}
                      </td>
                      <td className="p-2.5 font-mono text-slate-600">
                        /{p.slug}
                      </td>
                      <td className="p-2.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingPage(p)}
                            aria-label="View Page Details"
                            title="View Page Details"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                          >
                            <EyeIcon />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`Delete page "${p.title}"?`)) return;
                              await apiRequest(`/admin/cms/${p.id}`, {
                                method: "DELETE",
                              });
                              await load();
                            }}
                            aria-label="Delete Page"
                            title="Delete Page"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition hover:bg-red-100"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {viewingPage && (
        <section className="mt-6 rounded-xl border border-teal-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                CMS Page Details
              </p>
              <h3 className="text-base font-bold text-slate-900">
                {viewingPage.title}
              </h3>
              <p className="font-mono text-xs text-slate-500">
                /pages/{viewingPage.slug} ·{" "}
                {viewingPage.isPublished ? "Published" : "Draft"}
              </p>
            </div>
            <div className="flex gap-2">
              <a
                href={`/pages/${viewingPage.slug}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                Open on Storefront ↗
              </a>
              <button
                type="button"
                onClick={() => setViewingPage(null)}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Homepage Sections &amp; SEO Defaults</h2>
        <form onSubmit={handleSaveSeoAndHomepage} className="grid gap-3 text-sm md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Default SEO Title
            </label>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Homepage Featured Section Heading
            </label>
            <input
              type="text"
              value={homepageHeroHeading}
              onChange={(e) => setHomepageHeroHeading(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Default Meta Description
            </label>
            <textarea
              rows={2}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 md:col-span-2">
            <input
              id="show-promo"
              type="checkbox"
              checked={homepageShowPromo}
              onChange={(e) => setHomepageShowPromo(e.target.checked)}
            />
            <label htmlFor="show-promo" className="text-xs text-slate-700">
              Show promotional banner section on homepage
            </label>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="rounded bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              Save SEO &amp; Homepage Settings
            </button>
          </div>
        </form>
      </section>
    </AdminShell>
  );
}
