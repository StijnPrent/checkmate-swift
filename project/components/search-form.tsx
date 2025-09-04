"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {API_BASE_URL} from "../../Projects/ai-voice-agent-frontend/lib/api-config";

// -------------------------------------------------------------------------
// Types
// -------------------------------------------------------------------------
interface CategoryDto {
  categoryId: number;
  name: string;
  iconUrl?: string;
}

interface LocationDto {
  locationId: number;
  city: string;
  province?: string;
  country?: string;
}

export default function SearchForm() {
  const router = useRouter();
  const { token } = useAuth();

  // -----------------------------------------------------------------------
  // State
  // -----------------------------------------------------------------------
  const [category, setCategory] = useState<string>("");
  const [location, setLocation] = useState<string>("");

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(false);

  const authHeaders: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};

  // -----------------------------------------------------------------------
  // Fetch categories
  // -----------------------------------------------------------------------
  useEffect(() => {
    (async () => {
      try {
        setLoadingCategories(true);
        const res = await fetch(`${API_BASE_URL}/category`, { headers: authHeaders });
        const raw = await res.json();
        const cats: CategoryDto[] = Array.isArray(raw)
            ? raw
            : Array.isArray(raw?.data)
                ? raw.data
                : Array.isArray(raw?.categories)
                    ? raw.categories
                    : [];
        setCategories(cats);
      } catch (err) {
        console.error("Failed to load categories", err);
      } finally {
        setLoadingCategories(false);
      }
    })();
  }, [token]);

  // -----------------------------------------------------------------------
  // Fetch locations (municipalities) from backend
  // -----------------------------------------------------------------------
  useEffect(() => {
    (async () => {
      try {
        setLoadingLocations(true);
        const res = await fetch(`${API_BASE_URL}/location`, { headers: authHeaders });
        const raw = await res.json();
        const locs: LocationDto[] = Array.isArray(raw)
            ? raw
            : Array.isArray(raw?.data)
                ? raw.data
                : Array.isArray(raw?.locations)
                    ? raw.locations
                    : [];
        // sort alphabetically (Dutch collation)
        const collator = new Intl.Collator("nl-NL");
        locs.sort((a, b) => collator.compare(a.city, b.city));
        setLocations(locs);
      } catch (err) {
        console.error("Failed to load locations", err);
      } finally {
        setLoadingLocations(false);
      }
    })();
  }, [token]);

  // -----------------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------------
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (location) params.set("location", location);
    router.push(`/professionals?${params.toString()}`);
  };

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------
  return (
      <form onSubmit={handleSearch} className="space-y-6">
        <h2 className="text-2xl font-semibold text-center mb-6">Find a Professional</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Categorie</Label>
            <Select value={category} disabled={loadingCategories || !categories.length} onValueChange={setCategory}>
              <SelectTrigger id="category">
                <SelectValue placeholder={loadingCategories ? "Loading…" : "Selecteer categorie"} />
              </SelectTrigger>
              <SelectContent className="max-h-60 overflow-y-auto">
                {categories.map((cat) => {
                  const id = cat.categoryId ?? (cat as any).id;
                  return (
                      <SelectItem key={id} value={id?.toString() ?? ""}>
                        {cat.name}
                      </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="location">Gemeente</Label>
            <Select value={location} onValueChange={setLocation} disabled={loadingLocations || !locations.length}>
              <SelectTrigger id="location">
                <SelectValue placeholder={loadingLocations ? "Loading…" : "Selecteer gemeente"} />
              </SelectTrigger>
              <SelectContent className="max-h-60 overflow-y-auto">
                {locations.map((loc) => {
                  const id = loc.locationId ?? (loc as any).id;
                  return (
                      <SelectItem key={id} value={id?.toString() ?? ""}>
                        {loc.city}
                      </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button type="submit" className="w-full">
          Zoek
        </Button>
      </form>
  );
}
