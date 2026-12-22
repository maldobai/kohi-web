import type { Viewpoint } from '../../domain/viewpoint';
import { fieldOfView, VERTICAL_SPAN } from '../../domain/window-projection';

// A fullscreen triangle covers the viewport. Project one ray from the camera
// through each fragment into a 360° painting with a limited vertical field.
const VERTEX = `#version 300 es
out vec2 screen;
void main() {
  screen = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(screen, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D panorama;
uniform vec2 fov;
uniform vec2 angles;
in vec2 screen;
out vec4 color;
const float tau = 6.28318530718;

void main() {
  vec3 ray = normalize(vec3(screen * fov, 1.0));
  float pitch = angles.y;
  ray.yz = mat2(cos(pitch), -sin(pitch), sin(pitch), cos(pitch)) * ray.yz;
  float longitude = atan(ray.x, ray.z) + angles.x;
  float latitude = asin(clamp(ray.y,-1.0,1.0));
  vec2 uv = vec2(0.5 + longitude/tau, 0.5 - latitude/${VERTICAL_SPAN});
  color = texture(panorama, uv);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Shader unavailable');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message ?? 'Unable to compile panorama');
  }

  return shader;
}

/** Draw on input, texture load or resize only. Idle scenes need no render loop. */
export class PanoramaRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly texture: WebGLTexture;
  private readonly fov: WebGLUniformLocation | null;
  private readonly angles: WebGLUniformLocation | null;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
    });
    if (!gl) throw new Error('WebGL unavailable');
    const program = gl.createProgram();
    const texture = gl.createTexture();
    if (!program || !texture) throw new Error('Panorama resources unavailable');
    this.gl = gl;
    this.program = program;
    this.texture = texture;
    for (const shader of [
      compile(gl, gl.VERTEX_SHADER, VERTEX),
      compile(gl, gl.FRAGMENT_SHADER, FRAGMENT),
    ]) {
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Panorama link failed');
    gl.useProgram(program);
    this.fov = gl.getUniformLocation(program, 'fov');
    this.angles = gl.getUniformLocation(program, 'angles');
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }

  upload(image: HTMLImageElement) {
    const gl = this.gl;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  draw(view: Viewpoint, width: number, height: number) {
    if (width <= 0 || height <= 0) return;
    const gl = this.gl;
    const ratio = Math.min(window.devicePixelRatio, 2, 2200 / Math.max(width, height));
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (gl.canvas.width !== w || gl.canvas.height !== h) {
      gl.canvas.width = w;
      gl.canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    const { horizontal, vertical } = fieldOfView(view, { width, height });
    const rad = Math.PI / 180;
    gl.uniform2f(this.fov, horizontal, vertical);
    gl.uniform2f(this.angles, view.yaw * rad, view.pitch * rad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  destroy() {
    this.gl.deleteTexture(this.texture);
    this.gl.deleteProgram(this.program);
    // Repeatedly entering and exiting the tour must not exhaust the tab's context budget.
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
