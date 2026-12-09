"use client";

import { X, Navigation, Bookmark, MapPin, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Drawer } from "vaul";
import type { CountryProperties } from "@/app/modules/maps/types/map";

interface CountryInfo {
  name?: {
    official?: string;
  };
  region?: string;
  subregion?: string;
  capital?: string[];
  population?: number;
  area?: number;
  currencies?: Record<string, { name: string }>;
  languages?: Record<string, string>;
  flags?: {
    svg?: string;
  };
}

interface MapDetailsPanelProps {
  country: GeoJSON.Feature | null;
  onClose: () => void;
}

/**
 * MapDetailsPanel - Shows country information
 * Desktop: Side panel on the left
 * Mobile: Bottom drawer
 */
export function MapDetailsPanel({ country, onClose }: MapDetailsPanelProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [countryInfo, setCountryInfo] = useState<CountryInfo | null>(null);
  const snapPoints = [0.3, 0.6, 1];
  // TD-20b: snapPoints is a fixed literal array declared above, never empty.
  const [snap, setSnap] = useState<number | string | null>(snapPoints[0]!);
  const properties = country?.properties as
    CountryProperties | null | undefined;

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Fetch additional country info from REST Countries API
  useEffect(() => {
    const isoCode = properties?.ISO_A2;
    if (!isoCode) return;

    const fetchCountryInfo = async () => {
      try {
        const response = await fetch(
          `https://restcountries.com/v3.1/alpha/${isoCode}`
        );
        const data = (await response.json()) as CountryInfo[];
        setCountryInfo(data[0] ?? null);
      } catch (error) {
        console.error("Error fetching country info:", error);
      }
    };

    void fetchCountryInfo();
  }, [properties?.ISO_A2]);

  if (!country) return null;

  const countryName = properties?.NAME || "Unknown";
  const countryCode = properties?.ISO_A3 || "";

  const content = (
    <div className="flex flex-col h-full">
      {/* Header Image - Hidden on mobile */}
      {!isMobile && (
        <div className="relative h-48 w-full overflow-hidden bg-ink">
          {/* Background landscape image */}
          <Image
            src="/vecteezy_village-and-mountains-landscape-illustration_11871677-1.jpg"
            alt="Landscape"
            fill
            sizes="(max-width: 768px) 100vw, 384px"
            className="object-cover"
            priority
          />

          <div className="absolute inset-0 bg-ink/60 z-10" />

          {/* Country name overlay */}
          <div className="absolute bottom-4 left-6 right-6 z-20">
            <h2 className="font-display text-3xl font-bold text-surface-raised">
              {countryName}
            </h2>
            {countryCode && (
              <p className="text-sm text-surface-raised mt-1">{countryCode}</p>
            )}
          </div>
        </div>
      )}

      {/* Content - Custom thin scrollbar */}
      <div className="flex-1 overflow-y-auto bg-surface-raised scrollbar-thin">
        {/* Country Name - Only show on mobile since desktop has it in header */}
        {isMobile && (
          <div className="px-6 py-4 border-b">
            <h2 className="text-2xl font-semibold text-ink">{countryName}</h2>
            {countryCode && (
              <p className="text-sm text-ink-muted mt-1">{countryCode}</p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="px-6 py-4 border-b">
          <div className="grid grid-cols-4 gap-2">
            <button className="flex flex-col items-center gap-1.5 p-2 rounded-full bg-accent hover:bg-accent-strong transition-colors">
              <Navigation className="h-5 w-5 text-on-accent" />
              <span className="text-[10px] font-medium text-on-accent leading-tight">
                Directions
              </span>
            </button>
            <button className="flex flex-col items-center gap-1.5 p-2 rounded-full bg-surface-alt hover:bg-surface-sunken transition-colors">
              <Bookmark className="h-5 w-5 text-accent" />
              <span className="text-[10px] font-medium text-ink leading-tight">
                Save
              </span>
            </button>
            <button className="flex flex-col items-center gap-1.5 p-2 rounded-full bg-surface-alt hover:bg-surface-sunken transition-colors">
              <MapPin className="h-5 w-5 text-accent" />
              <span className="text-[10px] font-medium text-ink leading-tight">
                Nearby
              </span>
            </button>
            <button className="flex flex-col items-center gap-1.5 p-2 rounded-full bg-surface-alt hover:bg-surface-sunken transition-colors">
              <Share2 className="h-5 w-5 text-accent" />
              <span className="text-[10px] font-medium text-ink leading-tight">
                Share
              </span>
            </button>
          </div>
        </div>

        {/* Quick Facts */}
        <div className="px-6 py-4">
          <h3 className="text-lg font-semibold text-ink mb-3">Quick facts</h3>
          {countryInfo ? (
            <div className="space-y-3 text-sm text-ink">
              <p>
                {countryInfo.name?.official || countryName} is a country
                {countryInfo.region && ` in ${countryInfo.region}`}
                {countryInfo.subregion && `, ${countryInfo.subregion}`}.
                {countryInfo.capital?.[0] &&
                  ` The capital is ${countryInfo.capital[0]}.`}
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                {countryInfo.population && (
                  <div>
                    <p className="text-xs text-ink-muted">Population</p>
                    <p className="font-medium">
                      {countryInfo.population.toLocaleString()}
                    </p>
                  </div>
                )}
                {countryInfo.area && (
                  <div>
                    <p className="text-xs text-ink-muted">Area</p>
                    <p className="font-medium">
                      {countryInfo.area.toLocaleString()} km²
                    </p>
                  </div>
                )}
                {countryInfo.capital?.[0] && (
                  <div>
                    <p className="text-xs text-ink-muted">Capital</p>
                    <p className="font-medium">{countryInfo.capital[0]}</p>
                  </div>
                )}
                {countryInfo.currencies && (
                  <div>
                    <p className="text-xs text-ink-muted">Currency</p>
                    <p className="font-medium">
                      {Object.values(countryInfo.currencies)[0]?.name}
                    </p>
                  </div>
                )}
              </div>

              {countryInfo.languages && (
                <div className="pt-2">
                  <p className="text-xs text-ink-muted mb-1">Languages</p>
                  <p className="font-medium">
                    {Object.values(countryInfo.languages).join(", ")}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="animate-pulse space-y-2">
              <div className="h-4 bg-surface-sunken rounded w-3/4" />
              <div className="h-4 bg-surface-sunken rounded w-full" />
              <div className="h-4 bg-surface-sunken rounded w-5/6" />
            </div>
          )}
        </div>

        {/* Photos Section */}
        {countryInfo?.flags?.svg && (
          <div className="px-6 py-4 border-t">
            <h3 className="text-lg font-semibold text-ink mb-3">Flag</h3>
            <div className="relative rounded-lg overflow-hidden shadow-md border h-40">
              <Image
                src={countryInfo.flags.svg}
                alt={`${countryName} flag`}
                fill
                sizes="(max-width: 768px) 100vw, 384px"
                className="object-cover"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Mobile: Use Drawer with snap points - no overlay to keep map accessible
  if (isMobile) {
    return (
      <Drawer.Root
        open={!!country}
        onOpenChange={(open) => !open && onClose()}
        snapPoints={snapPoints}
        activeSnapPoint={snap}
        setActiveSnapPoint={setSnap}
        modal={false}
        noBodyStyles
      >
        <Drawer.Portal>
          <Drawer.Content
            className="fixed flex flex-col bg-surface-raised rounded-t-[10px] bottom-0 left-0 right-0 h-full max-h-[97%] !z-[1100] shadow-[0_-10px_40px_rgba(0,0,0,0.2)]"
            aria-describedby={undefined}
          >
            <div className="mx-auto mt-4 h-2 w-[100px] rounded-full bg-rule" />
            <div className="flex-1 overflow-hidden">
              <Drawer.Title className="sr-only">
                {String(countryName)}
              </Drawer.Title>
              {content}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  // Desktop: Side Panel
  return (
    <div
      className={`absolute top-0 left-0 h-full w-96 bg-surface-raised shadow-2xl z-[1000] transform transition-transform duration-300 ${
        country ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 rounded-full bg-surface-raised/90 hover:bg-surface-raised shadow-lg transition-colors"
        aria-label="Close"
      >
        <X className="h-5 w-5 text-ink" />
      </button>

      {content}
    </div>
  );
}
