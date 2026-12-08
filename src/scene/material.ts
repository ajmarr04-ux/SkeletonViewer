import { Color, MeshStandardMaterial } from "three";
import { EAGER_LAYER, layerColour } from "../systems/registry";
import { PATTERN_FRAGMENT, PATTERN_FRAGMENT_PARS, PATTERN_MIN_PX_UNIFORM, PATTERN_VERTEX, PATTERN_VERTEX_PARS } from "./patterns";
import { clipWithSection } from "./sectionClip";

/**
 * Baked AO (COLOR_0, 1 = unoccluded) is remapped to [AO_FLOOR, 1] before it
 * darkens the bone. Inner surfaces that are never seen from outside bake to 0
 * (the mandible's sockets, the inner ear, molar pulp chambers), and would
 * otherwise render pure black when a bone is isolated (assets/build/REPORT.md).
 */
export const AO_FLOOR = 0.4;

/** The scene's background (sRGB): ghosts are seen over it (tests/colourVision.test.ts). */
export const SCENE_BACKGROUND = "#1d2126";

/** Ivory bone colour (sRGB): the eager layer's descriptor colour. */
export const BONE_COLOUR = layerColour(EAGER_LAYER);

/**
 * Accent colour for the selected bone (sRGB). A pale blue (the user found the
 * mid blue `#3d8bfd` too aggressive on the white bone). Pale blue on ivory is
 * weaker for deuteranopes and protanopes, so the selection outline keeps the
 * stronger `SELECTION_OUTLINE_COLOUR`: selection shows by outline and colour
 * (spec §10).
 */
export const ACCENT_COLOUR = "#a7caf2";

/**
 * Per-channel gain on the accent tint (linear), measured on screenshots: the
 * key light, environment and tone mapping make a bone tinted exactly to the
 * accent read greyer (about #adc2d4 for #a7caf2), so the tint is
 * lifted until the lit shaft of a selected femur reads close to the accent.
 * Only the tint changes, never the lighting (plan step 6b).
 */
export const ACCENT_GAIN: readonly [number, number, number] = [0.62, 1.2, 2.9];

/**
 * The instance colour for the selected bone: `tintFor(ACCENT_COLOUR)` with
 * `ACCENT_GAIN`. M7: `base` is the layer's material colour for a soft-tissue
 * structure (the same accent on a muscle; M10 revisits the colours).
 */
export function accentTint(base: string = BONE_COLOUR): Color {
  const t = tintFor(ACCENT_COLOUR, base);
  return new Color(t.r * ACCENT_GAIN[0], t.g * ACCENT_GAIN[1], t.b * ACCENT_GAIN[2]);
}

/** The selection outline's colour (sRGB): the stronger blue, for contrast. */
export const SELECTION_OUTLINE_COLOUR = "#3d8bfd";

/**
 * GLSL for the AO remap and the per-instance tint, kept separate so the
 * replacement can be checked in tests. three.js folds the BatchedMesh instance
 * colour into `vColor` along with the vertex colour, which would put the tint
 * through the AO remap; `TINT_VERTEX` keeps them apart (`vTint`). The tint's
 * alpha carries the role pattern (M14 BX, `patterns.ts`).
 */
/**
 * The cut face's shade (M18 plan decision 7): a cap is drawn in its layer's
 * colour (and tint) times this, in linear light: about 0.68 of the colour's
 * CIE lightness, so a cut organ reads as a solid, darker face.
 */
export const CAP_SHADE = 0.4;

/** A colour (sRGB hex) as a cap draws it, lighting aside: `#rrggbb` (the legend's Section swatch, the tests). */
export const capColour = (hex: string): string => `#${new Color(hex).multiplyScalar(CAP_SHADE).getHexString()}`;

/**
 * GLSL at the start of the colour chunk: is this fragment a cap (a back face
 * seen through the cut, M18 plan decision 7), and where is the point of the
 * cut plane it stands for? A back face only reaches the screen where the
 * section has removed what was in front of it, and only while a section is on
 * (the solid materials are double-sided then, `sectionClip.ts`). The view ray
 * through the fragment meets the plane at `t` along it; the pattern's position
 * and normal are moved there, so the role marks run on across the cut as on a
 * real cut face. Without a plane, or on a front face, nothing changes.
 */
export const CAP_FRAGMENT = /* glsl */ `
  vec3 skvPos = vPatPos;
  vec3 skvNrm = vPatNrm;
  bool skvCap = false;
#if defined( DOUBLE_SIDED ) && NUM_CLIPPING_PLANES > 0
  if ( ! gl_FrontFacing ) {
    skvCap = true;
    vec4 skvPlane = clippingPlanes[ 0 ];
    vec3 skvQ = - vClipPosition;
    float skvDn = dot( skvQ, skvPlane.xyz );
    float skvT = abs( skvDn ) > 1e-9 ? - skvPlane.w / skvDn : 1.0;
    mat3 skvToWorld = transpose( mat3( viewMatrix ) );
    skvPos += skvToWorld * ( ( skvT - 1.0 ) * skvQ );
    skvNrm = skvToWorld * skvPlane.xyz;
  }
#endif
`;

/** GLSL after the normal chunks: a cap is lit flat, with the plane's normal turned to the camera. */
export const CAP_NORMAL = /* glsl */ `
#if defined( DOUBLE_SIDED ) && NUM_CLIPPING_PLANES > 0
  if ( skvCap ) {
    normal = normalize( clippingPlanes[ 0 ].xyz );
    if ( dot( normal, vViewPosition ) < 0.0 ) normal = - normal;
  }
#endif
`;

export const AO_COLOR_FRAGMENT = /* glsl */ `${CAP_FRAGMENT}
#if defined( USE_COLOR_ALPHA ) || defined( USE_COLOR )
  if ( ! skvCap ) diffuseColor.rgb *= mix( vec3( ${AO_FLOOR.toFixed(3)} ), vec3( 1.0 ), vColor.rgb );
#endif
  diffuseColor.rgb *= vTint.rgb;
  if ( skvCap ) diffuseColor.rgb *= ${CAP_SHADE.toFixed(3)};
${PATTERN_FRAGMENT}`;

export const TINT_VERTEX = /* glsl */ `
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
  vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
  vColor *= color;
#elif defined( USE_COLOR )
  vColor.rgb *= color;
#endif
#ifdef USE_BATCHING_COLOR
  vTint = getBatchingColor( getIndirectIndex( gl_DrawID ) );
#else
  vTint = vec4( 1.0 );
#endif
`;

const VARYING = "\nvarying vec4 vTint;\n";

function replaceChunk(source: string, chunk: string, by: string, where: string): string {
  const include = `#include <${chunk}>`;
  if (!source.includes(include)) {
    throw new Error(`three.js shader chunk <${chunk}> not found in the ${where} shader: AO remap cannot be applied`);
  }
  return source.replace(include, by);
}

/**
 * The one material every opaque bone shares (instance colours tint it: the
 * accent on the selection). The soft-tissue layers (M7) use the same material
 * in their own colour, so they share its shader program and AO remap.
 */
export function createBoneMaterial(colour: string = BONE_COLOUR, name = "bone", section: "cap" | "clip" = "cap"): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    color: new Color(colour),
    roughness: 0.6,
    metalness: 0,
    vertexColors: true,
  });
  m.name = name;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = replaceChunk(shader.fragmentShader, "color_fragment", AO_COLOR_FRAGMENT, "fragment");
    shader.fragmentShader = replaceChunk(shader.fragmentShader, "common", `#include <common>${VARYING}${PATTERN_FRAGMENT_PARS}`, "fragment");
    shader.uniforms.uPatternMinPx = PATTERN_MIN_PX_UNIFORM;
    shader.vertexShader = replaceChunk(shader.vertexShader, "color_vertex", TINT_VERTEX, "vertex");
    shader.vertexShader = replaceChunk(shader.vertexShader, "project_vertex", `${PATTERN_VERTEX}#include <project_vertex>`, "vertex");
    shader.vertexShader = replaceChunk(shader.vertexShader, "common", `#include <common>${VARYING}${PATTERN_VERTEX_PARS}`, "vertex");
    shader.fragmentShader = replaceChunk(shader.fragmentShader, "normal_fragment_maps", `#include <normal_fragment_maps>${CAP_NORMAL}`, "fragment");
  };
  // Every material compiled with this hook shares one program.
  m.customProgramCacheKey = () => `bone-ao-tint-pattern-surface-cap-${AO_FLOOR}`;
  // Cut by the section (M18): solid batches show caps, the role patches are only clipped.
  return clipWithSection(m, section);
}

/**
 * The instance colour that turns the ivory material into `target` (both sRGB):
 * the material colour is multiplied by the instance colour, so divide it out,
 * channel by channel, in linear space. Channels may exceed 1 (the colours
 * texture is float).
 */
export function tintFor(target: string, base: string = BONE_COLOUR): Color {
  const t = new Color(target);
  const b = new Color(base);
  return new Color(t.r / Math.max(b.r, 1e-4), t.g / Math.max(b.g, 1e-4), t.b / Math.max(b.b, 1e-4));
}

/**
 * Ghosts (spec §6 Isolation): translucent, depth-sorted, no depth writes, and
 * no baked AO (vertex colours off), so they stay light and even.
 */
export function createGhostMaterial(opacity: number, colour: string = BONE_COLOUR, name = "ghost"): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    color: new Color(colour),
    roughness: 0.8,
    metalness: 0,
    transparent: true,
    opacity,
    depthWrite: false,
    vertexColors: false,
  });
  m.name = name;
  return clipWithSection(m, "clip");
}
