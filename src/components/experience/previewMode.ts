import { createContext, useContext } from "react";

/**
 * Editor thumbnails render the real fan-app screen at a small scale. WebGL and
 * looping motion would be wasted (and expensive) there, so previews that are
 * not interactive ask for the lightweight version instead.
 */
export const PreviewStaticContext = createContext(false);

export function usePreviewStatic() {
  return useContext(PreviewStaticContext);
}
