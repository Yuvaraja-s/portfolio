import { createContext, useContext } from "react";
import { usePrefersReducedMotion } from "../../../hooks/usePrefersReducedMotion";

/** The lab page's "Reduced motion" switch. Outside the lab it is false, so only the OS setting counts. */
export const LabMotionContext = createContext(false);

/** Whether a lab component should play its reduced version: the OS setting or the lab switch. */
export function useLabReducedMotion(): boolean {
  const os = usePrefersReducedMotion();
  return useContext(LabMotionContext) || os;
}
