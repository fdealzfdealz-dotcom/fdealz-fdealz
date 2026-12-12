"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_STORE_SETTINGS,
  storeSettingsService,
} from "@/services/storeSettingsService";

/** Store settings for client components; starts from the built-in defaults. */
export function useStoreSettings() {
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS);
  useEffect(() => {
    let active = true;
    void storeSettingsService.getPublic().then((next) => {
      if (active) setSettings(next);
    });
    return () => {
      active = false;
    };
  }, []);
  return settings;
}

/** Email, phone and hours set under Admin > Settings. */
export function StoreContactDetails() {
  const { supportEmail, supportPhone, supportHours } = useStoreSettings();
  return (
    <>
      <a
        href={`mailto:${supportEmail}`}
        className="mt-1 block text-sm font-bold text-slate-900 hover:text-teal-700"
      >
        {supportEmail}
      </a>
      {supportPhone && (
        <a
          href={`tel:${supportPhone.replace(/[^+\d]/g, "")}`}
          className="mt-1 block text-sm font-bold text-slate-900 hover:text-teal-700"
        >
          {supportPhone}
        </a>
      )}
      <p className="mt-1 text-xs text-slate-500">{supportHours}</p>
    </>
  );
}
