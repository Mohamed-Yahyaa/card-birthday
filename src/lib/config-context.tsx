"use client";

import { createContext, useContext } from "react";
import { birthdayConfig, type BirthdayConfig } from "@/config/birthday.config";

const ConfigContext = createContext<BirthdayConfig>(birthdayConfig);

export const ConfigProvider = ConfigContext.Provider;

export function useConfig() {
  return useContext(ConfigContext);
}
