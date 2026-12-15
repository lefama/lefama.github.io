"""Gradient descent with step 1/L on least-squares problems whose
condition number is 10, 100 and 1000 (Algorithms page, https://lefama.github.io).
Run:  python fig_condition_number.py   (writes gd_condition_number.svg)"""
import numpy as np
import matplotlib.pyplot as plt
import gd, problems, plotstyle as ps

KAPPAS = (10, 100, 1000)
M, N, SEED, MAX_ITER, FLOOR = 200, 50, 1, 10000, 1e-12


def run():
    """Relative gaps (f(x_k) - f*) / (f(x_0) - f*) and their bounds."""
    out = {}
    for kappa in KAPPAS:
        f, grad, x_star, L, mu = problems.least_squares(M, N, kappa, seed=SEED)
        f_star = f(x_star)
        _, values = gd.gradient_descent(f, grad, np.zeros(N), 1.0 / L, max_iter=MAX_ITER, tol=0.0)
        rel = (np.array(values) - f_star) / (values[0] - f_star)
        q = 1.0 - mu / L
        out[kappa] = dict(rel=rel, q=q, iters=ps.first_below(rel, 1e-6),
                          bound_iters=int(np.ceil(np.log(1e-6) / (2 * np.log(q)))))
    return out


def main(outfile="gd_condition_number.svg"):
    ps.setup()
    data = run()
    fig, ax = plt.subplots(figsize=(6.4, 3.0))
    for kappa, color in zip(KAPPAS, ps.KAPPA_COLORS):
        d = data[kappa]
        rel, k = d["rel"], np.arange(d["rel"].size)
        stop = ps.first_below(rel, FLOOR)
        idx = ps.log_indices(1, rel.size - 1 if stop is None else stop)
        ax.plot(k[idx], rel[idx], color=color, lw=1.9, zorder=3)
        kb = ps.log_indices(1, MAX_ITER, 400)
        bound = d["q"] ** (2.0 * kb)
        keep = bound >= FLOOR / 4
        ax.plot(kb[keep], bound[keep], color=color, lw=1.1, ls=(0, (4, 3)), zorder=2)
        ax.text(d["iters"] / 1.35, 1e-6, "κ = %d" % kappa, color=color, ha="right", va="center")
        print("kappa = %4d: %5d iterations to reach 1e-6 (guaranteed bound: %5d)"
              % (kappa, d["iters"], d["bound_iters"]))
    ps.log_y(ax, 3e-13, 3.0, [1, 1e-3, 1e-6, 1e-9, 1e-12])
    ps.log_x_counts(ax, 0.8, 1.25 * MAX_ITER, [1, 10, 100, 1000, 10000])
    ax.text(1.0, 3e-11, "solid: gradient descent, step 1/L\ndashed: bound $(1-1/\\kappa)^{2k}$",
            fontsize=9, color="#444444", ha="left", va="bottom", linespacing=1.4)
    ax.set_xlabel("iteration $k$")
    ax.set_ylabel("relative optimality gap")
    ax.set_title("Ten times larger κ: 7 to 8 times more iterations")
    ps.save(fig, outfile)
    return fig, data


if __name__ == "__main__":
    main()
