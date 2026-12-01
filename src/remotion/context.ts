import { createContext, useContext } from "react";
import { getFontSet, type FontSet } from "./fonts";

/** The invite's font set and text direction, for every text layer. */
export const TypographyContext = createContext<{ fontSet: FontSet; dir: "ltr" | "rtl" }>({
  fontSet: getFontSet("en"),
  dir: "ltr",
});

export const useTypography = () => useContext(TypographyContext);
