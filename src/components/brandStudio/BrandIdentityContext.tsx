import { createContext } from "react";
import type { BrandIdentity } from "@/lib/brandStudio/identity";
import "./brand-provider.css";
/** Only a matching resolved domain/name may supply its artwork to child card and RSVP surfaces. */
export const BrandIdentityContext = createContext<BrandIdentity | null>(null);