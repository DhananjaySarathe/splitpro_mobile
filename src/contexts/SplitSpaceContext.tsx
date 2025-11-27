import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { supabase } from "../config/supabase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SplitSpace } from "../types";

interface SplitSpaceContextType {
  selectedSplitSpace: SplitSpace | null;
  splitSpaces: SplitSpace[];
  loading: boolean;
  setSelectedSplitSpace: (splitSpace: SplitSpace | null) => void;
  refreshSplitSpaces: () => Promise<void>;
}

const SplitSpaceContext = createContext<SplitSpaceContextType | undefined>(
  undefined
);

const STORAGE_KEY = "selectedSplitSpaceId";

export const SplitSpaceProvider = ({ children }: { children: ReactNode }) => {
  const [selectedSplitSpace, setSelectedSplitSpaceState] =
    useState<SplitSpace | null>(null);
  const [splitSpaces, setSplitSpaces] = useState<SplitSpace[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSplitSpaces = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("split_spaces")
        .select("*")
        .eq("created_by", user.id)
        .order("created_at", { ascending: true });

      if (error) {
        if (
          error.message?.includes("does not exist") ||
          error.code === "42P01"
        ) {
          console.warn("split_spaces table does not exist yet.");
          setSplitSpaces([]);
          setLoading(false);
          return;
        }
        throw error;
      }

      setSplitSpaces(data || []);

      // Auto-select first or default SplitSpace
      if (!selectedSplitSpace && data && data.length > 0) {
        const storedId = await AsyncStorage.getItem(STORAGE_KEY);
        const splitSpaceToSelect = storedId
          ? data.find((ss) => ss.id === storedId) || data[0]
          : data.find((ss) => ss.name === "Default") || data[0];
        setSelectedSplitSpaceState(splitSpaceToSelect);
        await AsyncStorage.setItem(STORAGE_KEY, splitSpaceToSelect.id);
      }
    } catch (error) {
      console.error("Error fetching split spaces:", error);
      setSplitSpaces([]);
    } finally {
      setLoading(false);
    }
  };

  const setSelectedSplitSpace = async (splitSpace: SplitSpace | null) => {
    setSelectedSplitSpaceState(splitSpace);
    if (splitSpace) {
      await AsyncStorage.setItem(STORAGE_KEY, splitSpace.id);
    } else {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
  };

  useEffect(() => {
    fetchSplitSpaces();
  }, []);

  useEffect(() => {
    const loadStoredSplitSpace = async () => {
      if (splitSpaces.length > 0 && !selectedSplitSpace) {
        const storedId = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedId) {
          const found = splitSpaces.find((ss) => ss.id === storedId);
          if (found) {
            setSelectedSplitSpaceState(found);
          } else {
            const defaultSpace =
              splitSpaces.find((ss) => ss.name === "Default") || splitSpaces[0];
            setSelectedSplitSpaceState(defaultSpace);
            await AsyncStorage.setItem(STORAGE_KEY, defaultSpace.id);
          }
        } else {
          const defaultSpace =
            splitSpaces.find((ss) => ss.name === "Default") || splitSpaces[0];
          setSelectedSplitSpaceState(defaultSpace);
          await AsyncStorage.setItem(STORAGE_KEY, defaultSpace.id);
        }
      }
    };
    loadStoredSplitSpace();
  }, [splitSpaces]);

  return (
    <SplitSpaceContext.Provider
      value={{
        selectedSplitSpace,
        splitSpaces,
        loading,
        setSelectedSplitSpace,
        refreshSplitSpaces: fetchSplitSpaces,
      }}
    >
      {children}
    </SplitSpaceContext.Provider>
  );
};

export const useSplitSpace = () => {
  const context = useContext(SplitSpaceContext);
  if (context === undefined) {
    throw new Error("useSplitSpace must be used within a SplitSpaceProvider");
  }
  return context;
};
