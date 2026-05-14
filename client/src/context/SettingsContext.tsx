import { createContext, useContext, useEffect, useMemo } from "react";
import { useQuery } from "@apollo/client/react";
import { SETTINGS } from "../graphql/settings";
import { getSocket } from "../services/socket";

export type Settings = {
  workDays: number[];
  workStartHour: number;
  workEndHour: number;
};

const SettingsContext = createContext<Settings | null>(null);

export function useSettings() {
  return useContext(SettingsContext);
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { data, refetch } = useQuery<{ settings: Settings }>(SETTINGS, {
    fetchPolicy: "cache-and-network",
  });

  useEffect(() => {
    const socket = getSocket();
    const onUpdated = () => refetch();
    socket.on("settings:updated", onUpdated);
    return () => {
      socket.off("settings:updated", onUpdated);
    };
  }, [refetch]);

  const value = useMemo(() => data?.settings ?? null, [data]);

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

