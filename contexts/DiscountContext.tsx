import React, { createContext, useCallback, useContext } from "react";
import { logger } from "@/lib/logger";

export interface DiscountCalculation {
  originalAmount: number;
  discountType: "fixed" | "percentage";
  discountValue: number;
  discountAmount: number;
  finalAmount: number;
}

interface DiscountContextValue {
  calculateDiscount: (
    amount: number,
    discountType: "fixed" | "percentage",
    discountValue: number
  ) => DiscountCalculation;
  calculateTax: (amount: number, taxRate: number) => number;
  calculateBillTotal: (
    subtotal: number,
    discountType: "fixed" | "percentage",
    discountValue: number,
    taxRate: number
  ) => {
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
  };
  validateDiscount: (
    discountType: "fixed" | "percentage",
    discountValue: number,
    amount: number
  ) => { valid: boolean; error?: string };
}

const DiscountContext = createContext<DiscountContextValue | null>(null);

export function useDiscount() {
  const ctx = useContext(DiscountContext);
  if (!ctx) throw new Error("useDiscount must be used within DiscountProvider");
  return ctx;
}

export function DiscountProvider({ children }: { children: React.ReactNode }) {
  const calculateDiscount = useCallback(
    (
      amount: number,
      discountType: "fixed" | "percentage",
      discountValue: number
    ): DiscountCalculation => {
      try {
        let discountAmount = 0;

        if (discountType === "fixed") {
          discountAmount = Math.min(discountValue, amount); // Can't discount more than the amount
        } else if (discountType === "percentage") {
          if (discountValue < 0 || discountValue > 100) {
            throw new Error("Percentage discount must be between 0 and 100");
          }
          discountAmount = (amount * discountValue) / 100;
        }

        const finalAmount = Math.max(0, amount - discountAmount);

        return {
          originalAmount: amount,
          discountType,
          discountValue,
          discountAmount: Math.round(discountAmount * 100) / 100,
          finalAmount: Math.round(finalAmount * 100) / 100,
        };
      } catch (e) {
        logger.error("calculateDiscount failed", e);
        return {
          originalAmount: amount,
          discountType,
          discountValue,
          discountAmount: 0,
          finalAmount: amount,
        };
      }
    },
    []
  );

  const calculateTax = useCallback((amount: number, taxRate: number): number => {
    try {
      if (taxRate < 0 || taxRate > 100) {
        throw new Error("Tax rate must be between 0 and 100");
      }
      const tax = (amount * taxRate) / 100;
      return Math.round(tax * 100) / 100;
    } catch (e) {
      logger.error("calculateTax failed", e);
      return 0;
    }
  }, []);

  const calculateBillTotal = useCallback(
    (
      subtotal: number,
      discountType: "fixed" | "percentage",
      discountValue: number,
      taxRate: number
    ) => {
      try {
        const discountCalc = calculateDiscount(subtotal, discountType, discountValue);
        const amountAfterDiscount = discountCalc.finalAmount;
        const tax = calculateTax(amountAfterDiscount, taxRate);
        const total = amountAfterDiscount + tax;

        return {
          subtotal: Math.round(subtotal * 100) / 100,
          discount: discountCalc.discountAmount,
          tax: Math.round(tax * 100) / 100,
          total: Math.round(total * 100) / 100,
        };
      } catch (e) {
        logger.error("calculateBillTotal failed", e);
        return {
          subtotal,
          discount: 0,
          tax: 0,
          total: subtotal,
        };
      }
    },
    [calculateDiscount, calculateTax]
  );

  const validateDiscount = useCallback(
    (
      discountType: "fixed" | "percentage",
      discountValue: number,
      amount: number
    ): { valid: boolean; error?: string } => {
      try {
        if (discountValue < 0) {
          return { valid: false, error: "Discount cannot be negative" };
        }

        if (discountType === "fixed") {
          if (discountValue > amount) {
            return {
              valid: false,
              error: `Discount cannot exceed bill amount (₹${amount.toFixed(2)})`,
            };
          }
        } else if (discountType === "percentage") {
          if (discountValue > 100) {
            return { valid: false, error: "Percentage discount cannot exceed 100%" };
          }
        }

        return { valid: true };
      } catch (e) {
        logger.error("validateDiscount failed", e);
        return { valid: false, error: "Validation error" };
      }
    },
    []
  );

  return (
    <DiscountContext.Provider
      value={{
        calculateDiscount,
        calculateTax,
        calculateBillTotal,
        validateDiscount,
      }}
    >
      {children}
    </DiscountContext.Provider>
  );
}
