import { createContext } from "react";

export const SeasonIdentity = createContext<{ alias: string; terms: any[] }>({
  alias: "aprendiz",
  terms: [],
});
