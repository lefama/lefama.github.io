"""Gradient descent with a fixed step or with a backtracking line search.

From the Algorithms page of https://lefama.github.io (Leandro F. Maia).
"""
import numpy as np


def gradient_descent(f, grad, x0, step, max_iter=1000, tol=1e-8):
    """Fixed step: x_{k+1} = x_k - step * grad(x_k).

    Stops when ||grad(x_k)|| <= tol, after max_iter steps, or when the
    values stop being finite (the step was too large).
    Returns the last iterate and the list of values f(x_0), f(x_1), ...
    """
    x = np.array(x0, dtype=float)
    values = [f(x)]
    for _ in range(max_iter):
        g = grad(x)
        if np.linalg.norm(g) <= tol:
            break
        x = x - step * g
        values.append(f(x))
        if not np.isfinite(values[-1]):
            break
    return x, values


def gradient_descent_backtracking(f, grad, x0, t0=1.0, beta=0.5, c=1e-4,
                                  max_iter=1000, tol=1e-8):
    """Backtracking (Armijo) line search: start each step at t0 and
    multiply it by beta until f(x - t g) <= f(x) - c * t * ||g||^2.

    Returns the last iterate, the values f(x_0), f(x_1), ... and the
    total number of function evaluations.
    """
    x = np.array(x0, dtype=float)
    fx = f(x)
    values, evals = [fx], 1
    for _ in range(max_iter):
        g = grad(x)
        gg = g @ g
        if np.sqrt(gg) <= tol:
            break
        t = t0
        while True:
            x_new = x - t * g
            f_new = f(x_new)
            evals += 1
            if f_new <= fx - c * t * gg:
                break
            t *= beta
        x, fx = x_new, f_new
        values.append(fx)
    return x, values, evals
