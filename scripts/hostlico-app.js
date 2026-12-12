"use strict";

const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  } else {
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

if (!process.env.TOKIO_WORKER_THREADS) {
  process.env.TOKIO_WORKER_THREADS = "4";
}
if (!process.env.UV_THREADPOOL_SIZE) {
  process.env.UV_THREADPOOL_SIZE = "2";
}

if (!process.env.HOSTNAME || process.env.HOSTNAME.includes(".")) {
  process.env.HOSTNAME = "127.0.0.1";
}

// Ensure PDF.js global polyfills exist before Next.js server modules load
if (typeof globalThis.DOMMatrix === "undefined") {
  globalThis.DOMMatrix = class DOMMatrixStartupPolyfill {
    constructor(init) {
      this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
      this.is2D = true; this.isIdentity = true;
      if (Array.isArray(init) && init.length >= 6) {
        [this.a, this.b, this.c, this.d, this.e, this.f] = init;
        this.isIdentity = this.a === 1 && this.b === 0 && this.c === 0 && this.d === 1 && this.e === 0 && this.f === 0;
      }
    }
    static fromMatrix(m) { return new DOMMatrixStartupPolyfill(m ? [m.a, m.b, m.c, m.d, m.e, m.f] : undefined); }
    static fromFloat32Array(a) { return new DOMMatrixStartupPolyfill(Array.from(a)); }
    static fromFloat64Array(a) { return new DOMMatrixStartupPolyfill(Array.from(a)); }
    multiply(m) {
      const o = m || { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
      return new DOMMatrixStartupPolyfill([
        this.a * o.a + this.c * o.b, this.b * o.a + this.d * o.b,
        this.a * o.c + this.c * o.d, this.b * o.c + this.d * o.d,
        this.a * o.e + this.c * o.f + this.e, this.b * o.e + this.d * o.f + this.f,
      ]);
    }
    multiplySelf(m) { const n = this.multiply(m); Object.assign(this, n); return this; }
    translate(tx = 0, ty = 0) { return this.multiply({ a: 1, b: 0, c: 0, d: 1, e: tx, f: ty }); }
    translateSelf(tx = 0, ty = 0) { return this.multiplySelf({ a: 1, b: 0, c: 0, d: 1, e: tx, f: ty }); }
    scale(sx = 1, sy = sx) { return this.multiply({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 }); }
    scaleSelf(sx = 1, sy = sx) { return this.multiplySelf({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 }); }
    invertSelf() {
      const det = this.a * this.d - this.b * this.c;
      if (!det) return this;
      const a = this.d / det, b = -this.b / det, c = -this.c / det, d = this.a / det;
      const e = (this.c * this.f - this.d * this.e) / det, f = (this.b * this.e - this.a * this.f) / det;
      Object.assign(this, { a, b, c, d, e, f }); return this;
    }
  };
}
if (typeof globalThis.ImageData === "undefined") {
  globalThis.ImageData = class ImageDataStartupPolyfill {
    constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); }
  };
}
if (typeof globalThis.Path2D === "undefined") {
  globalThis.Path2D = class Path2DStartupPolyfill {
    addPath() {} closePath() {} moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} rect() {}
  };
}

require("./server.js");
