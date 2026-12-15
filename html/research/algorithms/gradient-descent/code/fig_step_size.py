"""Gradient descent with different step sizes on a least-squares problem
with condition number 100 (Algorithms page, https://lefama.github.io).
Run:  python fig_step_size.py   (writes gd_step_size.svg)"""
import numpy as np
import matplotlib.pyplot as plt
import gd, problems, plotstyle as ps

M, N, SEED, KAPPA, MAX_ITER, FLOOR, TOP = 200, 50, 1, 100, 1000, 1e-14, 1e3


def run():
    f, grad, x_star, L, mu = problems.least_squares(M, N, KAPPA, seed=SEED)
    f_star, x0 = f(x_star), np.zeros(N)
    out = {}
    for name, step in [("0.5/L", 0.5 / L), ("1/L", 1.0 / L), ("2/(L+μ)", 2.0 / (L + mu)), ("2.05/L", 2.05 / L)]:
        _, values = gd.gradient_descent(f, grad, x0, step, max_iter=MAX_ITER, tol=0.0)
        out[name] = dict(rel=(np.array(values) - f_star) / (values[0] - f_star))
    _, values, _ = gd.gradient_descent_backtracking(f, grad, x0, t0=10.0, max_iter=MAX_ITER, tol=0.0)
    rel = (np.array(values) - f_star) / (values[0] - f_star)
    k8 = ps.first_below(rel, 1e-8)
    _, _, evals = gd.gradient_descent_backtracking(f, grad, x0, t0=10.0, max_iter=k8, tol=0.0)
    out["backtracking"] = dict(rel=rel, evals_per_iter=(evals - 1) / k8)
    for name, d in out.items():
        d["iters"] = ps.first_below(d["rel"], 1e-8)
    return out


def main(outfile="gd_step_size.svg"):
    ps.setup()
    data = run()
    style = {"0.5/L": (ps.GREY, "-"), "1/L": (ps.NAVY, "-"), "2/(L+μ)": (ps.GOLD, "-"),
             "backtracking": (ps.BLUE, (0, (5, 2.5))), "2.05/L": (ps.RED, "-")}
    fig, ax = plt.subplots(figsize=(6.0, 3.0))
    for name, (color, ls) in style.items():
        rel = data[name]["rel"]
        k = np.arange(rel.size)
        if name == "2.05/L":
            end = ps.first_below(-rel, -TOP) + 1
        else:
            stop = ps.first_below(rel, FLOOR)
            end = rel.size if stop is None else stop + 1
        ax.plot(k[:end], np.clip(rel[:end], FLOOR / 10, TOP * 10), color=color, lw=1.8, ls=ls)
        x_end, y_end = k[end - 1], rel[end - 1]
        if name == "2.05/L":
            ax.text(x_end + 18, 3e2, "2.05/L: diverges", color=color, ha="left", va="center")
        elif y_end > FLOOR:
            ax.text(x_end + 14, y_end, name, color=color, ha="left", va="center", clip_on=False)
        else:
            ax.text(x_end + 14, 4 * FLOOR, name, color=color, ha="left", va="center")
        it = data[name]["iters"]
        print("%-13s %s" % (name, "never reaches 1e-8" if it is None else "%4d iterations to reach 1e-8" % it))
    print("backtracking: %.2f function evaluations per iteration on average (up to 1e-8)"
          % data["backtracking"]["evals_per_iter"])
    ps.log_y(ax, 3e-15, 3e3, [1e3, 1, 1e-3, 1e-6, 1e-9, 1e-12])
    ax.set_xlim(-15, MAX_ITER + 10)
    ax.set_xlabel("iteration $k$")
    ax.set_ylabel("relative optimality gap")
    ax.set_title("Too small a step is slow; too large a step diverges (κ = 100)")
    ps.save(fig, outfile)
    return fig, data


if __name__ == "__main__":
    main()
