# Gradient descent: code for the Algorithms page

These files produce every number and figure on the gradient descent page,
https://lefama.github.io/research/algorithms/gradient-descent/index.html (Leandro F. Maia).

| File | What it does |
|---|---|
| `gd.py` | gradient descent with a fixed step, and with a backtracking (Armijo) line search |
| `problems.py` | least-squares problems with a chosen condition number; l2-regularized logistic regression |
| `fig_condition_number.py` | step 1/L on least squares with condition number 10, 100, 1000 -> `gd_condition_number.svg` |
| `fig_step_size.py` | five step-size rules on least squares with condition number 100 -> `gd_step_size.svg` |
| `fig_breast_cancer.py` | logistic regression on the Wisconsin breast cancer data, raw and standardized features -> `gd_breast_cancer.svg` |
| `plotstyle.py` | shared Matplotlib settings |

Run any figure script from this folder, for example `python fig_step_size.py`.
Each script prints the numbers quoted on the page and writes its figure.
The random problems use fixed seeds, so the results are the same on every run.

Tested with Python 3.10.12, NumPy 2.2.6, SciPy 1.15.3,
scikit-learn 1.7.2 and Matplotlib 3.10.9.
The breast cancer data come with scikit-learn, so no download is needed.
