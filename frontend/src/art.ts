export function art() {
  let c = document.querySelector("canvas")!.getContext("2d")!,
    s = 24,
    r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  function b(x: number, y: number, w: number, h: number, f: string) {
    c.fillStyle = f;
    c.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  for (let y = 0; y < 110; y++)
    b(
      0,
      y,
      320,
      1,
      "hsl(" + (193 - y * 0.27) + " 49% " + (16 + y * 0.56) + "%)",
    );
  for (let i = 0; i < 90; i++) b(r() * 320, r() * 68, 1, 1, "#ceffefaa");
  for (let y = -24; y <= 24; y++) {
    let w = Math.floor(Math.sqrt(576 - y * y));
    b(202 - w, 56 + y, w * 2, 1, "#ffedab");
  }
  for (let i = 0; i < 38; i++)
    b(
      100 + r() * 220,
      32 + r() * 45,
      6 + Math.floor(r() * 38),
      1 + Math.floor(r() * 2),
      "#abf5d850",
    );
  function ridge(a: number[][], f: string, g: string) {
    let n = 0;
    for (let x = 0; x < 320; x++) {
      let i = a.findIndex((t) => t[0] > x),
        [u, v] = a[i - 1],
        [j, k] = a[i];
      n = n * 0.8 + r() * 2 - 1;
      let y = v + ((k - v) * (x - u)) / (j - u) + n;
      b(x, y, 1, 140, f);
      if (k < v) b(x, y, 1, Math.floor((j - x) * 0.32 + r() * 6), g);
    }
  }
  ridge(
    [
      [0, 80],
      [121, 54],
      [159, 85],
      [180, 67],
      [207, 89],
      [275, 47],
      [320, 71],
    ],
    "#398c88",
    "#83d7b4",
  );
  ridge(
    [
      [0, 51],
      [148, 78],
      [188, 104],
      [236, 82],
      [290, 86],
      [320, 62],
    ],
    "#205c62",
    "#49a297",
  );
  ridge(
    [
      [0, 75],
      [144, 124],
      [191, 102],
      [219, 86],
      [243, 61],
      [255, 61],
      [275, 85],
      [320, 108],
    ],
    "#103037",
    "#22615d",
  );
  for (let i = 0; i < 370; i++) {
    let x = r() * 80 + 190,
      y = 63 + Math.abs(247 - x) * 0.78 + r() * 40;
    b(x, y, 2, 4 + Math.floor(r() * 13), "#0c232c88");
  }
  for (let y = 62; y < 136; y++) {
    let t = y - 62,
      w = 2 + t * 0.22;
    b(
      246 - t * 0.83 + Math.sin(t * 0.15) * t * 0.31 - w / 2,
      y,
      Math.ceil(w),
      1,
      y % 5 ? "#e6b174" : "#a57a58",
    );
  }
  b(247, 29, 2, 33, "#102433");
  for (let i = 0; i < 23; i++)
    b(249 + i, 30 + Math.sin(i * 0.28) * 2, 1, 13, "#ff754e");
  for (let x = 0; x < 320; x += 3) {
    let h = Math.abs(x - 190) * 0.39 + r() * 13 - 14,
      y = 126 - h * 0.6;
    for (let j = 0; j < h; j++)
      b(x - j * 0.19, y + j, 1 + 2 * Math.floor(j * 0.19), 2, "#091e26");
    b(x, y + h, 2, 70, "#091e26");
  }
}
