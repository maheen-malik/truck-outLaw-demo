"use client";
import React from "react";
import { useRouter } from "next/navigation";
import PrimaryButton from "./primaryButton";
import Select from "./select";
import { useVehicleData } from "@/hooks/useVehicleData";
import { useGlobalStore } from "@/store/useGlobalStore";

interface SelectInputProps {
  onSearch?: (fitment: string) => void;
}

// Helper function to format fitment string
const formatFitment = (year: string, make: string, model: string): string => {
  const parts = [year, make, model].filter(Boolean);
  return parts.join('|');
};

export const SearchByVehicle = ({ onSearch }: SelectInputProps) => {
  const router = useRouter();
  const isYMMActive = useGlobalStore((state) => state.isYMMActive);

  const {
    years,
    makes,
    models,
    yearsLoading,
    makesLoading,
    modelsLoading,
    selectedYear,
    selectedMake,
    selectedModel,
    setSelectedYear,
    setSelectedMake,
    setSelectedModel,
    isComplete
  } = useVehicleData();

  // Don't render if YMM is not active
  if (!isYMMActive) {
    return null;
  }

  return (
    <div
      style={{ backgroundColor: "var(--color-secondary-100)" }}
      className="p-6 lg:px-8 lg:py-10 flex flex-col items-start flex-wrap gap-1 md:gap-5 relative"

    >
      <h2 className="font-secondary text-lg md:text-[24px] font-bold leading-6 md:leading-[32px] tracking-[-0.06px]">
        SEARCH BY VEHICLE
      </h2>

      <Select
        value={selectedYear}
        onChange={(e) => setSelectedYear(e.target.value)}
        options={years.map((y) => ({ value: y.value, label: y.name }))}
        placeholder={yearsLoading ? "Loading years..." : "SELECT YEAR"}
        parentClassName="w-full mb-3"
        style={{
          backgroundColor: "var(--color-secondary-50)",
        }}
        disabled={yearsLoading}
      />

      <Select
        value={selectedMake}
        onChange={(e) => setSelectedMake(e.target.value)}
        options={makes.map((m) => ({ value: m.value, label: m.name }))}
        placeholder={makesLoading ? "Loading makes..." : "SELECT MAKER"}
        parentClassName="w-full mb-3"
        style={{
          backgroundColor: "var(--color-secondary-50)",
        }}
        disabled={!selectedYear || makesLoading}
      />

      <Select
        value={selectedModel}
        onChange={(e) => setSelectedModel(e.target.value)}
        options={models.map((mo) => ({ value: mo.value, label: mo.name }))}
        placeholder={modelsLoading ? "Loading models..." : "SELECT MODEL"}
        parentClassName="w-full mb-4"
        style={{
          backgroundColor: "var(--color-secondary-50)",
        }}
        disabled={!selectedMake || modelsLoading}
      />

      <PrimaryButton
        className="leading-[150%] py-3 w-full"
        content="SEARCH"
        disabled={!isComplete}
        onClick={() => {
          // If onSearch callback is provided, use it (for backward compatibility)
          if (onSearch) {
            const fitment = formatFitment(selectedYear, selectedMake, selectedModel);
            onSearch(fitment);
          } else {
            // Otherwise, redirect to the search page
            router.push(`/search?year=${selectedYear}&make=${encodeURIComponent(selectedMake)}&model=${encodeURIComponent(selectedModel)}`);
          }
        }}
      />
    </div>
  );
};
