"""Reproduce the Gaia article's synthetic distance-posterior figure.

No Gaia observations are downloaded or analysed.
Dependencies: Python 3, numpy, matplotlib.
Run: python gaia-distance-demo.py --output parallaxe-distance.png
Posterior is normalized on the explicitly finite grid [0.01, 30] kpc.
The EDSD prior is illustrative, not a calibrated model of the Galaxy.
"""

import argparse
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("parallaxe-distance.png"))
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    distance = np.linspace(0.01, 30.0, 120_000)
    scale_length = 1.35
    cases = [(1.0, 0.05), (0.2, 0.15), (-0.2, 0.3)]
    colors = ["#1559a6", "#7651a8", "#b44b20"]
    plt.rcParams.update({"font.size": 12, "font.family": "DejaVu Sans"})
    fig, axes = plt.subplots(3, 1, figsize=(10, 10), layout="constrained")
    fig.set_facecolor("#f6f7fb")
    fig.suptitle("Une parallaxe mesurée, plusieurs distances possibles", fontsize=18,
                 fontweight="bold")
    for ax, (parallax, sigma), color in zip(axes, cases, colors):
        logp = (2 * np.log(distance) - distance / scale_length
                - 0.5 * ((parallax - 1 / distance) / sigma) ** 2)
        density = np.exp(logp - logp.max())
        normalization = np.sum(0.5 * (density[1:] + density[:-1]) * np.diff(distance))
        density /= normalization
        cdf = np.r_[0, np.cumsum(0.5 * (density[1:] + density[:-1]) * np.diff(distance))]
        lower, median, upper = np.interp([0.16, 0.5, 0.84], cdf, distance)
        mask = (distance >= lower) & (distance <= upper)
        ax.set_facecolor("#ffffff")
        ax.plot(distance, density, color=color, linewidth=2.2)
        ax.fill_between(distance, density, where=mask, color=color, alpha=0.22)
        ax.axvline(median, color=color, linestyle="--", linewidth=1.5)
        ax.set_xlim(0, 12)
        ax.set_ylim(bottom=0)
        ax.set_title(f"Parallaxe fictive : {parallax:g} ± {sigma:g} mas", loc="left", pad=9)
        ax.text(0.98, 0.84, f"Médiane : {median:.2f} kpc\nQuantiles 16–84 % : {lower:.2f}–{upper:.2f} kpc",
                ha="right", va="top", transform=ax.transAxes, fontsize=11, color="#303946")
        ax.set_ylabel("Densité (kpc⁻¹)")
        ax.set_xlabel("Distance (kpc)")
        ax.grid(axis="x", color="#dfe4ec", linewidth=0.7)
        ax.spines[["top", "right"]].set_visible(False)
        print(f"parallax={parallax} mas sigma={sigma} mas: "
              f"q16={lower:.5f} median={median:.5f} q84={upper:.5f} kpc; integral={cdf[-1]:.8f}")
    fig.supxlabel("Simulation pédagogique • a priori d² exp(−d/L), L = 1,35 kpc • aucun relevé Gaia",
                  fontsize=10, color="#485361")
    fig.savefig(args.output, dpi=180, facecolor=fig.get_facecolor())
    plt.close(fig)


if __name__ == "__main__":
    main()
