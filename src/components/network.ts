import { Scene, PerspectiveCamera, Vector3, Matrix4 } from "three";
// Project a small Three.js scene using one line buffer and one point draw.
export function mount(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
  const scene = new Scene(),
    camera = new PerspectiveCamera(44, 1, 0.1, 20);
  camera.position.z = 4;
  camera.updateMatrixWorld();
  const points = Array.from({ length: 100 }, (_, i) =>
    new Vector3().setFromSphericalCoords(
      1.39,
      Math.acos(1 - (2 * (i + 0.5)) / 100),
      i * 2.399963,
    ),
  );
  const lines: number[] = [];
  points.forEach((p, i) =>
    points.slice(i + 1).forEach((q) => {
      if (p.distanceTo(q) < 0.61) lines.push(...p.toArray(), ...q.toArray());
    }),
  );
  const program = gl.createProgram()!;
  function shader(kind: number, code: string) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, "#version 300 es\n" + code);
    gl.compileShader(s);
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  shader(
    gl.VERTEX_SHADER,
    "in vec3 pos; uniform mat4 m; out float depth; void main(){gl_Position=m*vec4(pos,1.);gl_PointSize=8.;depth=clamp(5.-gl_Position.w,.2,1.);}",
  );
  shader(
    gl.FRAGMENT_SHADER,
    "precision mediump float; in float depth; uniform float point; out vec4 color; void main(){if(point>0.5 && length(gl_PointCoord-.5)>.5)discard;color=vec4(mix(vec3(.57,.49,1.),vec3(.24,.91,.77),depth),depth*(.4+.6*point));}",
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return () => {};
  }
  gl.useProgram(program);
  const buf = gl.createBuffer(),
    pos = gl.getAttribLocation(program, "pos"),
    matrix = gl.getUniformLocation(program, "m"),
    point = gl.getUniformLocation(program, "point");
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([...lines, ...points.flatMap((p) => p.toArray())]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const m = new Matrix4();
  let id = 0,
    last = 0,
    visible = false;
  function frame(t: number) {
    if (t - last > 48) {
      last = t;
      const size = Math.round(
        canvas.clientWidth * Math.min(devicePixelRatio, 2),
      );
      if (canvas.width !== size) {
        canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      scene.rotation.set(0.38, t * 0.00009, 0.2);
      scene.updateMatrixWorld();
      m.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ).multiply(scene.matrixWorld);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix4fv(matrix, false, m.elements);
      gl.uniform1f(point, 0);
      gl.drawArrays(gl.LINES, 0, lines.length / 3);
      gl.uniform1f(point, 1);
      gl.drawArrays(gl.POINTS, lines.length / 3, points.length);
    }
    id = requestAnimationFrame(frame);
  }
  function toggle() {
    cancelAnimationFrame(id);
    if (
      visible &&
      !document.hidden &&
      canvas.closest("section")?.dataset.side === "center"
    )
      id = requestAnimationFrame(frame);
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    toggle();
  });
  io.observe(canvas);
  const obs = new MutationObserver(toggle);
  obs.observe(canvas.closest("section")!, {
    attributes: true,
    attributeFilter: ["data-side"],
  });
  document.addEventListener("visibilitychange", toggle);
  return () => {
    cancelAnimationFrame(id);
    obs.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", toggle);
    gl.deleteBuffer(buf);
    gl.deleteProgram(program);
  };
}
