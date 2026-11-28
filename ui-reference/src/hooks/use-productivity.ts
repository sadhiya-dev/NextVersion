import { ProductivityContext } from "@/contexts/productivity-context";
import { useContext } from "react";

export function useProductivity() {
  const context = useContext(ProductivityContext);
  if (!context) {
    throw new Error(
      "useProductivity must be used within a ProductivityProvider.",
    );
  }
  return context;
}
