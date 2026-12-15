"""Matplotlib settings shared by the figures of the Algorithms page."""
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.ticker import FixedLocator, FuncFormatter, NullLocator

NAVY, BLUE, GOLD, GREY, RED = "#224b8d", "#4f78bb", "#9a6f10", "#6b778a", "#c8462b"
KAPPA_COLORS = ("#7393ca", "#3a62a3", "#152d58")   # kappa = 10, 100, 1000: light to dark


def setup():
    plt.rcParams.update({
        "font.family": "STIXGeneral", "mathtext.fontset": "stix",
        "font.size": 10, "axes.labelsize": 10, "axes.titlesize": 10,
        "legend.fontsize": 9, "xtick.labelsize": 8, "ytick.labelsize": 8,
        "axes.spines.top": False, "axes.spines.right": False,
        "axes.titlelocation": "left", "axes.titleweight": "normal",
        "xtick.direction": "out", "ytick.direction": "out",
        "axes.edgecolor": "#444444", "xtick.color": "#444444", "ytick.color": "#444444",
        "axes.labelcolor": "#222222", "text.color": "#222222",
        "legend.frameon": False, "lines.solid_capstyle": "round",
        "svg.fonttype": "path", "svg.hashsalt": "lefama-algorithms",
        "savefig.bbox": "tight", "savefig.pad_inches": 0.04,
    })


def first_below(values, level):
    """Index of the first entry <= level, or None."""
    idx = np.nonzero(np.asarray(values) <= level)[0]
    return int(idx[0]) if idx.size else None


def log_indices(lo, hi, num=500):
    """About num integer indices from lo to hi, evenly spaced on a log scale."""
    return np.unique(np.geomspace(lo, hi, num).round().astype(int))


def log_y(ax, lo, hi, ticks):
    ax.set_yscale("log")
    ax.set_ylim(lo, hi)
    ax.yaxis.set_major_locator(FixedLocator(ticks))
    ax.yaxis.set_minor_locator(NullLocator())
    ax.yaxis.set_major_formatter(FuncFormatter(
        lambda v, _: "1" if abs(np.log10(v)) < 1e-9 else r"$10^{%d}$" % round(np.log10(v))))


def log_x_counts(ax, lo, hi, ticks):
    ax.set_xscale("log")
    ax.set_xlim(lo, hi)
    ax.xaxis.set_major_locator(FixedLocator(ticks))
    ax.xaxis.set_minor_locator(NullLocator())
    names = {1: "1", 10: "10", 100: "100", 1000: "1k", 10000: "10k", 100000: "100k"}
    ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: names.get(int(round(v)), "")))


def save(fig, path):
    fig.savefig(path, metadata={"Date": None})
