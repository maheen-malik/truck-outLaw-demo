"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { shopApi } from "@/lib/api/shop";
import { useGlobalStore } from "@/store/useGlobalStore";
import Select from "@/app/components/reuseableUI/select";

interface YMMSearchSidebarProps {
  initialYear?: string;
  initialMake?: string;
  initialModel?: string;
}

export default function YMMSearchSidebar({
  initialYear = "",
  initialMake = "",
  initialModel = "",
}: YMMSearchSidebarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [year, setYear] = useState(initialYear);
  const [make, setMake] = useState(initialMake);
  const [model, setModel] = useState(initialModel);

  const [makes, setMakes] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);

  const [loadingMakes, setLoadingMakes] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);

  // Get years from global store (same as main search component)
  const ymmYears = useGlobalStore((state) => state.ymmYears);
  const ymmYearsLoaded = useGlobalStore((state) => state.ymmYearsLoaded);
  const years = ymmYears.map(y => y.year.toString());
  const loadingYears = !ymmYearsLoaded;

  // Fetch makes when year changes
  useEffect(() => {
    if (!year) {
      setMakes([]);
      setMake("");
      setModel("");
      return;
    }

    const fetchMakes = async () => {
      setLoadingMakes(true);
      try {
        const response = await shopApi.getMakes(Number(year));
        if (response.success) {
          setMakes(response.data.map(m => m.make));
        }
      } catch (error) {
        console.error("Error fetching makes:", error);
        setMakes([]);
      } finally {
        setLoadingMakes(false);
      }
    };

    fetchMakes();
  }, [year]);

  // Fetch models when make changes
  useEffect(() => {
    if (!year || !make) {
      setModels([]);
      setModel("");
      return;
    }

    const fetchModels = async () => {
      setLoadingModels(true);
      try {
        const response = await shopApi.getModels(Number(year), make);
        if (response.success) {
          setModels(response.data.map(m => m.model));
        }
      } catch (error) {
        console.error("Error fetching models:", error);
        setModels([]);
      } finally {
        setLoadingModels(false);
      }
    };

    fetchModels();
  }, [year, make]);

  const handleSearch = () => {
    if (year && make && model) {
      router.push(`/search?year=${year}&make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`);
    }
  };

  const handleClear = () => {
    setYear("");
    setMake("");
    setModel("");
    // Clear filters and show all products
    router.push("/search");
  };

  return (
    <div className="bg-white border border-[var(--color-secondary-200)] rounded-lg p-4">
      <h3 className="text-lg font-semibold text-[var(--color-secondary-800)] mb-4">
        Shop By Vehicle
      </h3>

      <div className="space-y-4">
        {/* Year Dropdown */}
        <Select
          label="Year"
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            setMake("");
            setModel("");
          }}
          options={years.map((y) => ({ value: y, label: y }))}
          placeholder={loadingYears ? "Loading..." : "Select Year"}
          disabled={loadingYears}
        />

        {/* Make Dropdown */}
        <Select
          label="Make"
          value={make}
          onChange={(e) => {
            setMake(e.target.value);
            setModel("");
          }}
          options={makes.map((m) => ({ value: m, label: m }))}
          placeholder={loadingMakes ? "Loading..." : "Select Make"}
          disabled={!year || loadingMakes}
        />

        {/* Model Dropdown */}
        <Select
          label="Model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          options={models.map((m) => ({ value: m, label: m }))}
          placeholder={loadingModels ? "Loading..." : "Select Model"}
          disabled={!make || loadingModels}
        />

        {/* Search Button */}
        <button
          onClick={handleSearch}
          disabled={!year || !make || !model}
          className="w-full h-11 cursor-pointer bg-[var(--color-primary)] text-white font-semibold rounded-md hover:bg-[var(--color-primary-600)] transition-colors disabled:bg-[var(--color-secondary-300)] disabled:cursor-not-allowed"
        >
          SEARCH
        </button>

        {/* Clear Button */}
        <button
          onClick={handleClear}
          className="w-full h-11 bg-white border border-[var(--color-secondary-300)] text-[var(--color-secondary-800)] font-semibold rounded-md hover:bg-[var(--color-secondary-50)] transition-colors"
        >
          CLEAR
        </button>
      </div>
    </div>
  );
}
