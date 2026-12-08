import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { sectionPlaneOf } from "../state/selection";
import { useViewer, type ViewerState } from "../state/store";
import { setSectionPlane } from "./sectionClip";

const planeOf = (s: ViewerState) => sectionPlaneOf({ section: s.section, sectionLock: s.sectionLock, reg: s.reg });

/**
 * In the Canvas (M18 plan decision 6): turns the renderer's local clipping on
 * and keeps the shared section plane (`sectionClip.ts`) in step with the
 * store's section, its lock and the focused region. The plane is world-fixed.
 */
export function Section() {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    gl.localClippingEnabled = true;
    const apply = (s: ViewerState) => {
      if (setSectionPlane(planeOf(s))) invalidate();
    };
    apply(useViewer.getState());
    return useViewer.subscribe((s, p) => {
      if (s.section !== p.section || s.sectionLock !== p.sectionLock || s.reg !== p.reg) apply(s);
    });
  }, [gl, invalidate]);
  return null;
}
