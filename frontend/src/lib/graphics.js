// Drivers that draw on the processor. Chrome does not report these as slow.
const SOFTWARE =
  /swiftshader|llvmpipe|softpipe|software|basic render|warp|mesa offscreen/i;
let answer;

/**
 * Whether this device can draw the WebGL scenes smoothly. Without a graphics
 * card the browser draws them on the processor, which can freeze the page for
 * many seconds, so those devices keep the still images.
 */
export function canDraw3d() {
  if (answer === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2", {
      failIfMajorPerformanceCaveat: true,
    });
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const driver =
      gl?.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "";
    answer = Boolean(gl) && !SOFTWARE.test(driver);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return answer;
}
