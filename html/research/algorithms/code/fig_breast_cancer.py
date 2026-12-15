"""Gradient descent for l2-regularized logistic regression on the Wisconsin
breast cancer data (569 tumours, 30 features; bundled with scikit-learn),
with raw and with standardized features (Algorithms page, https://lefama.github.io).
Run:  python fig_breast_cancer.py   (writes gd_breast_cancer.svg)"""
import numpy as np
import matplotlib.pyplot as plt
from sklearn.datasets import load_breast_cancer
import gd, problems, plotstyle as ps

MAX_ITER, FLOOR, T0 = 20000, 1e-12, 10.0


def data_matrices():
    X, y = load_breast_cancer(return_X_y=True)
    m = X.shape[0]
    b = np.where(y == 1, 1.0, -1.0)          # +1 benign, -1 malignant
    ones = np.ones((m, 1))                     # intercept column
    A_raw = np.hstack([X, ones])
    A_std = np.hstack([(X - X.mean(axis=0)) / X.std(axis=0), ones])
    return {"raw": A_raw, "standardized": A_std}, b


def run():
    mats, b = data_matrices()
    m = b.size
    lam = 1.0 / m
    out = {}
    for tag, A in mats.items():
        f, grad, hess, L = problems.logistic_regression(A, b, lam)
        w0 = np.zeros(A.shape[1])
        w_star = problems.newton(f, grad, hess, w0)
        f_star = f(w_star)
        _, v_gd = gd.gradient_descent(f, grad, w0, 1.0 / L, max_iter=MAX_ITER, tol=0.0)
        _, v_bt, _ = gd.gradient_descent_backtracking(f, grad, w0, t0=T0, max_iter=MAX_ITER, tol=0.0)
        r_gd = (np.array(v_gd) - f_star) / (v_gd[0] - f_star)
        r_bt = (np.array(v_bt) - f_star) / (v_bt[0] - f_star)
        k6 = ps.first_below(r_bt, 1e-6)
        n_bt = k6 if k6 is not None else MAX_ITER
        _, _, evals = gd.gradient_descent_backtracking(f, grad, w0, t0=T0, max_iter=n_bt, tol=0.0)
        H = np.linalg.eigvalsh(hess(w_star))
        out[tag] = dict(L=L, lam=lam, kappa_bound=L / lam, kappa_star=H[-1] / H[0],
                        accuracy=float(np.mean(np.sign(A @ w_star) == b)),
                        r_gd=r_gd, r_bt=r_bt, gd_iters=ps.first_below(r_gd, 1e-6), bt_iters=k6,
                        bt_evals_per_iter=(evals - 1) / n_bt)
    return out


def main(outfile="gd_breast_cancer.svg"):
    ps.setup()
    data = run()
    fig, ax = plt.subplots(figsize=(6.4, 3.0))
    colors = {"raw": ps.GREY, "standardized": ps.NAVY}
    for tag, d in data.items():
        for key, ls in (("r_gd", "-"), ("r_bt", (0, (5, 2.5)))):
            rel = d[key]
            k = np.arange(rel.size)
            stop = ps.first_below(rel, FLOOR)
            idx = ps.log_indices(1, rel.size - 1 if stop is None else stop)
            ax.plot(k[idx], np.maximum(rel[idx], FLOOR / 3), color=colors[tag], lw=1.8, ls=ls)
        print("%-12s L = %.3g, L/lambda = %.3g, condition number at the solution = %.3g, "
              "training accuracy at the solution = %.4f" % (tag, d["L"], d["kappa_bound"], d["kappa_star"], d["accuracy"]))
        print("%-12s step 1/L: gap %.2e after 20,000 iterations, reaches 1e-6 at %s; backtracking: gap %.2e after "
              "20,000, reaches 1e-6 at %s with %.1f function evaluations per iteration"
              % (tag, d["r_gd"][-1], d["gd_iters"], d["r_bt"][-1], d["bt_iters"], d["bt_evals_per_iter"]))
    ax.text(data["standardized"]["bt_iters"] / 1.35, 1e-6, "standardized features",
            color=ps.NAVY, ha="right", va="center")
    ax.text(MAX_ITER, 2.5e-2, "raw features", color=ps.GREY, ha="right", va="center")
    ax.text(1.0, 3e-11, "solid: step 1/L\ndashed: backtracking, $t_0 = 10$",
            fontsize=9, color="#444444", ha="left", va="bottom", linespacing=1.4)
    ps.log_y(ax, 1e-13, 3.0, [1, 1e-3, 1e-6, 1e-9, 1e-12])
    ps.log_x_counts(ax, 0.8, 1.25 * MAX_ITER, [1, 10, 100, 1000, 10000])
    ax.set_xlabel("iteration $k$")
    ax.set_ylabel("relative optimality gap")
    ax.set_title("Standardized features converge; raw ones are still far off after 20,000 steps")
    ps.save(fig, outfile)
    return fig, data


if __name__ == "__main__":
    main()
