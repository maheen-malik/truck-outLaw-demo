import { useState, useEffect } from 'react';
import { shopApi } from '@/lib/api/shop';
import { useGlobalStore } from '@/store/useGlobalStore';

export interface VehicleOption {
  id: string;
  name: string;
  value: string;
}

export const useVehicleData = () => {
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedMake, setSelectedMake] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');

  const [makesLoading, setMakesLoading] = useState<boolean>(false);
  const [modelsLoading, setModelsLoading] = useState<boolean>(false);

  const [makes, setMakes] = useState<VehicleOption[]>([]);
  const [models, setModels] = useState<VehicleOption[]>([]);

  // Get years from global store (loaded only once)
  const ymmYears = useGlobalStore((state) => state.ymmYears);
  const ymmYearsLoaded = useGlobalStore((state) => state.ymmYearsLoaded);

  const years: VehicleOption[] = ymmYears.map(y => ({
    id: y.year.toString(),
    name: y.year.toString(),
    value: y.year.toString()
  }));

  const yearsLoading = !ymmYearsLoaded;

  // Load makes when year changes
  useEffect(() => {
    if (!selectedYear) {
      setMakes([]);
      setSelectedMake('');
      setSelectedModel('');
      return;
    }

    const fetchMakes = async () => {
      setMakesLoading(true);
      try {
        const response = await shopApi.getMakes(Number(selectedYear));
        if (response.success) {
          setMakes(response.data.map(m => ({
            id: m.make,
            name: m.make,
            value: m.make
          })));
        }
      } catch (error) {
        console.error('Failed to fetch makes:', error);
      } finally {
        setMakesLoading(false);
      }
    };
    fetchMakes();
    setSelectedMake('');
    setSelectedModel('');
  }, [selectedYear]);

  // Load models when make changes
  useEffect(() => {
    if (!selectedYear || !selectedMake) {
      setModels([]);
      setSelectedModel('');
      return;
    }

    const fetchModels = async () => {
      setModelsLoading(true);
      try {
        const response = await shopApi.getModels(Number(selectedYear), selectedMake);
        if (response.success) {
          setModels(response.data.map(m => ({
            id: m.model,
            name: m.model,
            value: m.model
          })));
        }
      } catch (error) {
        console.error('Failed to fetch models:', error);
      } finally {
        setModelsLoading(false);
      }
    };
    fetchModels();
    setSelectedModel('');
  }, [selectedYear, selectedMake]);

  return {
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
    isComplete: !!(selectedYear && selectedMake && selectedModel)
  };
};
