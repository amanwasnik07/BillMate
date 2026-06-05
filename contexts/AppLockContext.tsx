import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { logger } from "@/lib/logger";

interface AppLockContextValue {
  isPinSet: boolean;
  isLocked: boolean;
  setPin: (pin: string) => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  removePin: () => Promise<void>;
  lockApp: () => void;
  unlockApp: () => void;
  biometricsEnabled: boolean;
  setBiometricsEnabled: (enabled: boolean) => Promise<void>;
}

const AppLockContext = createContext<AppLockContextValue | null>(null);

export function useAppLock() {
  const ctx = useContext(AppLockContext);
  if (!ctx) throw new Error("useAppLock must be used within AppLockProvider");
  return ctx;
}

// Simple hash function for PIN (not cryptographically secure, but sufficient for local storage)
const hashPin = (pin: string): string => {
  let hash = 0;
  for (let i = 0; i < pin.length; i++) {
    const char = pin.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
};

export function AppLockProvider({ children }: { children: React.ReactNode }) {
  const [isPinSet, setIsPinSet] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [biometricsEnabled, setBiometricsEnabledState] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const pinHash = await AsyncStorage.getItem("billmate_pin_hash");
        const bioEnabled = await AsyncStorage.getItem("billmate_biometrics_enabled");
        
        setIsPinSet(!!pinHash);
        setBiometricsEnabledState(bioEnabled === "true");
        
        // App starts locked if PIN is set
        if (pinHash) {
          setIsLocked(true);
        }
      } catch (e) {
        logger.error("AppLockProvider init failed", e);
      } finally {
        setIsReady(true);
      }
    })();
  }, []);

  const setPin = useCallback(async (pin: string) => {
    try {
      if (pin.length < 4 || pin.length > 8) {
        throw new Error("PIN must be between 4 and 8 digits");
      }
      
      if (!/^\d+$/.test(pin)) {
        throw new Error("PIN must contain only digits");
      }

      const hash = hashPin(pin);
      await AsyncStorage.setItem("billmate_pin_hash", hash);
      setIsPinSet(true);
      setIsLocked(true);
      logger.info("PIN set successfully");
    } catch (e) {
      logger.error("setPin failed", e);
      throw e;
    }
  }, []);

  const verifyPin = useCallback(async (pin: string): Promise<boolean> => {
    try {
      const storedHash = await AsyncStorage.getItem("billmate_pin_hash");
      if (!storedHash) return false;

      const inputHash = hashPin(pin);
      return inputHash === storedHash;
    } catch (e) {
      logger.error("verifyPin failed", e);
      return false;
    }
  }, []);

  const removePin = useCallback(async () => {
    try {
      await AsyncStorage.removeItem("billmate_pin_hash");
      await AsyncStorage.removeItem("billmate_biometrics_enabled");
      setIsPinSet(false);
      setBiometricsEnabledState(false);
      setIsLocked(false);
      logger.info("PIN removed successfully");
    } catch (e) {
      logger.error("removePin failed", e);
      throw e;
    }
  }, []);

  const lockApp = useCallback(() => {
    if (isPinSet) {
      setIsLocked(true);
    }
  }, [isPinSet]);

  const unlockApp = useCallback(() => {
    setIsLocked(false);
  }, []);

  const setBiometricsEnabled = useCallback(async (enabled: boolean) => {
    try {
      if (enabled) {
        await AsyncStorage.setItem("billmate_biometrics_enabled", "true");
      } else {
        await AsyncStorage.removeItem("billmate_biometrics_enabled");
      }
      setBiometricsEnabledState(enabled);
    } catch (e) {
      logger.error("setBiometricsEnabled failed", e);
      throw e;
    }
  }, []);

  if (!isReady) {
    return null;
  }

  return (
    <AppLockContext.Provider
      value={{
        isPinSet,
        isLocked,
        setPin,
        verifyPin,
        removePin,
        lockApp,
        unlockApp,
        biometricsEnabled,
        setBiometricsEnabled,
      }}
    >
      {children}
    </AppLockContext.Provider>
  );
}
