"""Test problems for the Algorithms page of https://lefama.github.io."""
import numpy as np
from scipy.special import expit


def least_squares(m, n, kappa, seed=0, noise=0.1):
    """f(x) = ||A x - b||^2 / (2 m), where the Hessian A^T A / m has
    eigenvalues spread evenly on a log scale from 1/kappa to 1.
    So L = 1, mu = 1/kappa and the condition number is kappa.
    Returns f, grad, the minimizer x_star, L and mu."""
    rng = np.random.default_rng(seed)
    U, _ = np.linalg.qr(rng.standard_normal((m, n)))
    V, _ = np.linalg.qr(rng.standard_normal((n, n)))
    eig = np.logspace(0.0, -np.log10(kappa), n)
    A = np.sqrt(m) * (U * np.sqrt(eig)) @ V.T
    b = A @ rng.standard_normal(n) + noise * rng.standard_normal(m)

    def f(x):
        r = A @ x - b
        return r @ r / (2 * m)

    def grad(x):
        return A.T @ (A @ x - b) / m

    x_star = np.linalg.lstsq(A, b, rcond=None)[0]
    return f, grad, x_star, eig.max(), eig.min()


def logistic_regression(A, b, lam):
    """f(w) = (1/m) sum_i log(1 + exp(-b_i a_i^T w)) + (lam/2) ||w||^2,
    labels b_i in {-1, +1}. Returns f, grad, hess and the
    Lipschitz constant L = lambda_max(A^T A) / (4 m) + lam of the gradient."""
    m, n = A.shape

    def f(w):
        return np.mean(np.logaddexp(0.0, -b * (A @ w))) + 0.5 * lam * (w @ w)

    def grad(w):
        return -A.T @ (b * expit(-b * (A @ w))) / m + lam * w

    def hess(w):
        s = expit(b * (A @ w))
        return (A.T * (s * (1.0 - s))) @ A / m + lam * np.eye(n)

    L = np.linalg.eigvalsh(A.T @ A / m).max() / 4.0 + lam
    return f, grad, hess, L


def newton(f, grad, hess, x0, tol=1e-11, max_iter=100):
    """Newton's method with backtracking; used only to compute the
    optimal value f* very accurately."""
    x = np.array(x0, dtype=float)
    for _ in range(max_iter):
        g = grad(x)
        if np.linalg.norm(g) <= tol:
            break
        d = np.linalg.solve(hess(x), -g)
        t, fx = 1.0, f(x)
        while f(x + t * d) > fx + 1e-4 * t * (g @ d) and t > 1e-12:
            t *= 0.5
        x = x + t * d
    return x
