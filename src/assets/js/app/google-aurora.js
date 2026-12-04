// Original Google desktop Aurora engine, extracted on 2026-12-02.
// Local adapter replaces its two CSS-name lookups and motion preference helper.
/* eslint-disable @typescript-eslint/no-unused-expressions -- Preserve the extracted Google engine's short-circuit and comma expressions verbatim. */
const runtime = {
  Yh(name) {
    return { "aurora-mask-angle": "q9niGe", "aurora-gradient-angle": "cqcjz" }[name];
  },
  nof() {
    return (
      document.documentElement.dataset.motion !== "on" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  },
};
/* Extrait original du moteur Aurora de Google, version bureau. */
var oof, qof, pof;
oof = function (a, b, c, d, e = 7, f = 1.5) {
  a.hb =
    (180 / Math.PI) *
    Math.atan2((c - (d.top + d.height / 2)) / f, (b - (d.left + d.width / 2)) / e);
};
qof = function (a) {
  if (a.La) {
    var b = (a.hb - a.na) % 360;
    a.la += (((2 * b) % 360) - b) * 0.05;
    a.la *= 0.75;
    a.na += a.la;
    b = (a.na - a.Ga) % 360;
    a.Ga = pof(a.Ga, a.na, Math.pow(Math.min(Math.abs(((2 * b) % 360) - b) / 90, 1), 3));
    a.ka &&
      (a.ka.style.setProperty(`--${runtime.Yh("aurora-mask-angle")}`, `${a.na + -167}deg`),
      a.ka.style.setProperty(`--${runtime.Yh("aurora-gradient-angle")}`, `${a.Ga + -142}deg`));
    a.va = requestAnimationFrame(() => {
      qof(a);
    });
  }
};
pof = function (a, b, c) {
  b = (b - a) % 360;
  return a + (((2 * b) % 360) - b) * c;
};
export const GoogleAurora = class {
  constructor(a, b, c, d, e = !1) {
    this.oa = a;
    this.ka = b;
    this.Pa = c;
    this.bq = d;
    this.yb = e;
    this.Da = [];
    this.ta = null;
    this.kb = !1;
    this.Ga = this.na = this.hb = 0;
    this.La = !1;
    this.Ka = null;
    this.la = this.va = 0;
    this.AGa = null;
    this.zB = 7;
    this.AB = 1.5;
    this.Fa = null;
    this.Ua = (f) => {
      this.Fa && oof(this, f.clientX, f.clientY, this.Fa, this.zB, this.AB);
    };
  }
  animate(a, b = 650) {
    if (this.oa && !runtime.nof()) {
      var c = !this.kb && a;
      this.kb = a;
      if (c) {
        this.cancel();
        if (typeof CSS !== "undefined" && CSS.registerProperty) {
          try {
            (CSS.registerProperty({
              name: `--${runtime.Yh("aurora-gradient-angle")}`,
              syntax: "<angle>",
              inherits: !0,
              initialValue: "0deg",
            }),
              CSS.registerProperty({
                name: `--${runtime.Yh("aurora-mask-angle")}`,
                syntax: "<angle>",
                inherits: !0,
                initialValue: "0deg",
              }));
          } catch {}
        }
        if (this.ka && this.Pa && a) {
          a = this.ka.animate(
            [
              { opacity: 0, easing: "cubic-bezier(0, 0, 0, 1)", offset: 0 },
              { opacity: 1, offset: 0.25 },
              { opacity: 1, easing: "cubic-bezier(0.30, 0.00, 0.80, 0.15)", offset: 0.5 },
              { opacity: 0, offset: 1 },
            ],
            { duration: b, fill: "both" },
          );
          c = this.Pa.animate(
            this.yb
              ? [
                  { filter: "blur(1px)" },
                  { filter: "blur(5px)", offset: 0.15 },
                  { filter: "blur(3px)", offset: 0.25 },
                  { filter: "blur(5px)", offset: 0.45 },
                  { filter: "blur(1px)" },
                ]
              : [
                  { filter: "blur(1px)" },
                  { filter: "blur(20px)", offset: 0.15 },
                  { filter: "blur(5px)", offset: 0.25 },
                  { filter: "blur(7px)", offset: 0.45 },
                  { filter: "blur(1px)" },
                ],
            { duration: b, fill: "both", easing: "linear" },
          );
          b = this.ka.animate(
            [
              {
                [`--${runtime.Yh("aurora-gradient-angle")}`]: "170deg",
                [`--${runtime.Yh("aurora-mask-angle")}`]: "-90deg",
                easing: "cubic-bezier(0, 0, 0, 1)",
              },
              {
                [`--${runtime.Yh("aurora-gradient-angle")}`]: "225deg",
                [`--${runtime.Yh("aurora-mask-angle")}`]: "200deg",
              },
            ],
            { duration: b, fill: "both" },
          );
          this.Da.push(a, c, b);
          for (const d of this.Da) ((d.playbackRate = 1), d.play());
        }
      } else {
        a || this.cancel();
      }
    }
  }
  cancel() {
    for (const a of this.Da) a.cancel();
    this.Da.length = 0;
  }
  wb(a, b) {
    this.bq &&
      !this.ta &&
      this.oa &&
      (this.ta = this.bq.addCallback(new runtime.kp([a, b]), () => {
        this.oa && (this.oa.style.height = `${(b.offsetHeight || 0) + (a.offsetHeight || 0)}px`);
      }));
  }
  Wa() {
    this.ta && (this.bq?.ka(this.ta), (this.ta = null));
    this.oa && (this.oa.style.height = "");
  }
  Na(a, b = 7, c = 1.5) {
    this.ka &&
      ((this.AGa = a),
      (this.zB = b),
      (this.AB = c),
      (this.Fa = a.getBoundingClientRect()),
      (this.La = !0),
      (this.la = 0),
      this.cancel(),
      this.Ka?.cancel(),
      (this.Ka = this.ka.animate([{ opacity: 1 }], { duration: 350, fill: "forwards" })),
      a.addEventListener("mousemove", this.Ua),
      this.va || qof(this));
  }
  Ca() {
    this.ka &&
      ((this.La = !1),
      (this.la = 0),
      this.Ka?.cancel(),
      (this.Ka = this.ka.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 350,
        fill: "forwards",
      })),
      this.AGa && (this.AGa.removeEventListener("mousemove", this.Ua), (this.AGa = null)),
      (this.Fa = null),
      this.va && (cancelAnimationFrame(this.va), (this.va = 0)));
  }
};
