## Functions, Loss, and Overfitting

Let's start simply. Imagine that we're trying to carry out some basic prediction task&mdashsay, we're trying to predict the price of a house, based on its from its square footage. Imagine that we also have the data to below work with. 

A prediction task like this is the search for a *function* $f : \mathcal{X} \to \mathcal{Y}$ mapping inputs (square footage) to outputs (price).

There are far too many functions from $\mathbb{R}$ to $\mathbb{R}$ to search over all of them—their cardinality is $|\mathcal{Y}|^{|\mathcal{X}|}$, strictly greater than the continuum. To make the search tractable, we restrict ourselves to a specific family of functions, introducing an *inductive bias*. Start with straight lines: $f(x) = \phi_0 + \phi_1 x.$

Here $\phi_0$ is the intercept and $\phi_1$ is the slope. Together, these are the model's *parameters*, denoted jointly by $\boldsymbol{\phi}$. Fitting a *model* to data means finding values of $\boldsymbol{\phi}$ that do well on our dataset $\mathcal{D} = \{(x_i, y_i)\}_{i=1}^n$.

To measure how badly a choice of parameters does, we define a *loss function* $L[\boldsymbol{\phi}]$—here, the *least squares loss*, summing the squared gaps (residuals) between predictions and true prices:

$$L[\boldsymbol{\phi}] := \sum_{i=1}^n (\phi_0 + \phi_1 x_i - y_i)^2.$$

For a straight line, setting the partial derivatives $\partial L / \partial \phi_0$ and $\partial L / \partial \phi_1$ to zero yields a clean closed-form optimum ($\phi_0 \approx 47.6$, $\phi_1 \approx 0.151$, with $L[\boldsymbol{\phi}] \approx 1{,}584$).

Why stop at a straight line if its fit isn't exact? By the polynomial interpolation theorem, a degree-9 polynomial passes through all ten houses with zero training loss ($L[\boldsymbol{\phi}] = 0$). Use **Interactive Figure 1** below to compare manual lines, the least-squares optimum, a constant model (*underfitting*), and the degree-9 polynomial (*overfitting*):

{{widget:linear-fit-lab}}

Notice the failure at both extremes. The constant model *underfits*—it is too simple to capture the trend on either training or unseen data. The degree-9 polynomial *overfits*—it memorizes the ten training points, swinging wildly between and beyond them (even predicting absurd prices just outside the data). That is why in practice we split $\mathcal{D}$ into a *training set* and a *test set*, and tolerate nonzero training loss in exchange for generalization. *(One of the central mysteries of modern deep learning is that giant neural networks appear to overfit massively by classical standards yet still generalize well.)*

Nothing here requires a single input variable. If each house is described by $D$ features—size, age, bedrooms, and so on—the input becomes a vector $\mathbf{x} = [x_1, \dots, x_D] \in \mathbb{R}^D$, and linear regression generalizes to a *hyperplane*:

$$f(\mathbf{x}) = \phi_0 + \phi_1 x_1 + \dots + \phi_D x_D = \phi_0 + [\phi_1, \dots, \phi_D] \cdot \mathbf{x}.$$

Adding a house's age alongside size drops the training loss on our ten houses from $1{,}584$ to $364$ (roughly $+\$151$ per square foot and $-\$770$ per year of age)—though as before, the real test is whether the extra variable helps on unseen test data. Keep your eye on that expression $\phi_0 + \mathbf{w} \cdot \mathbf{x}$ (a weighted sum plus a constant): it is the basic building block of neural networks.

:::refresher Math Refresher: Vectors and Dot Products
You can think of a vector $\mathbf{x} = [x_1, \dots, x_D]$ as a list of $D$ real numbers—or geometrically as an arrow in $D$-dimensional space whose components give its coordinates along each axis.

Given two vectors $\mathbf{a} = [a_1, \dots, a_D]$ and $\mathbf{b} = [b_1, \dots, b_D]$ of the same length, their *dot product* multiplies them component by component and sums the results:

$$\mathbf{a} \cdot \mathbf{b} := \sum_{i=1}^D a_i b_i.$$

For example, $[2, 3] \cdot [4, 5] = (2 \cdot 4) + (3 \cdot 5) = 23$.
:::

## Shallow Neural Networks

Now consider a different dataset: twenty similar-sized houses at varying distances from a city centre. Prices drop steeply over the first couple of miles, fall more gently further out, and then level off. A straight line systematically misses this curve (loss $L[\boldsymbol{\phi}] \approx 204{,}495$) and eventually predicts *negative* prices beyond $13.5$ miles. The problem isn't a missing variable—the relationship itself is nonlinear, so a linear inductive bias is the wrong one.

A *shallow neural network* gives us flexible nonlinear functions out of the exact linear building block we already have, plus one new ingredient. With one input $x$ and three *hidden units*, it looks like:

$$f(x) = \phi_0 + \phi_1\,\mathrm{ReLU}(\theta_{10} + \theta_{11}x) + \phi_2\,\mathrm{ReLU}(\theta_{20} + \theta_{21}x) + \phi_3\,\mathrm{ReLU}(\theta_{30} + \theta_{31}x).$$

This runs in three steps:

1. Compute three linear functions of the input: $\theta_{k0} + \theta_{k1}x$ for $k = 1, 2, 3$.
2. Pass each through the *activation function* $\mathrm{ReLU}(z) := \max(0, z)$, which leaves positive numbers alone and clips negative numbers to $0$. The results $h_k = \mathrm{ReLU}(\theta_{k0} + \theta_{k1}x)$ are the network's *hidden units* (or *neurons*).
3. Combine the hidden units with one final linear regression: $f(x) = \phi_0 + \phi_1 h_1 + \phi_2 h_2 + \phi_3 h_3$.

The slopes ($\theta_{k1}, \phi_k$) are called *weights*, and the intercepts ($\theta_{k0}, \phi_0$) are called *biases* (unrelated to inductive bias). Why is $\mathrm{ReLU}$ essential? Without it, a linear combination of linear functions collapses right back into a single straight line. $\mathrm{ReLU}$ bends each hidden unit at a single *joint* (where $\theta_{k0} + \theta_{k1}x = 0$), leaving it flat on one side and sloped on the other. Summing $K$ such bent lines produces a piecewise-linear function with up to $K$ joints and $K + 1$ *linear regions*.

Compare a straight line against 3-unit and 5-unit shallow networks on our twenty houses in **Interactive Figure 2**—and drag the joints in the 3-unit network to see how moving where the hidden units bend changes both the curve and the loss:

{{widget:relu-joints-lab}}

Nobody tells the network where to place its joints; it finds them by minimizing $L[\boldsymbol{\phi}]$. Adding hidden units lets the function bend more finely (from $L \approx 933$ with 3 units to $L \approx 262$ with 5). Indeed, the *universal approximation theorem* shows that with enough hidden units, a shallow network can approximate any continuous function on a bounded domain arbitrarily closely.

Notice what the theorem does *not* guarantee: it says good parameters exist, not how to find them or whether the resulting function will generalize without overfitting. And unlike linear regression, setting the partial derivatives of $L[\boldsymbol{\phi}]$ to zero for a neural network gives equations with no closed-form solution. Instead, we have to *search* for good parameters step by step.

*(The same recipe scales cleanly to higher dimensions: for $\mathbf{x} \in \mathbb{R}^D$, each hidden unit computes $h_k = \mathrm{ReLU}(\theta_{k0} + \boldsymbol{\theta}_k \cdot \mathbf{x})$—a hyperplane bent along a line—and multiple outputs simply add parallel linear combinations on top of the hidden layer.)*

## Deep Neural Networks

A shallow network has a single hidden layer between its inputs and its output. A *deep* neural network simply repeats the same recipe: instead of feeding the hidden layer straight into the output, we feed it into *another* hidden layer, and then another, for $L$ layers in all.

Writing this out component by component gets unwieldy quickly, so we collect each layer's weights into a matrix $\mathbf{W}^{(\ell)}$ and its biases into a vector $\mathbf{b}^{(\ell)}$. Starting from $\mathbf{h}^{(0)} = \mathbf{x}$, each hidden layer computes a bundle of linear combinations and applies $\mathrm{ReLU}$ to every entry:

$$\mathbf{h}^{(\ell)} = \mathrm{ReLU}\!\bigl(\mathbf{b}^{(\ell)} + \mathbf{W}^{(\ell)}\mathbf{h}^{(\ell-1)}\bigr), \qquad \ell = 1, \dots, L,$$

before a final linear layer produces the network's output:

$$f(\mathbf{x}) = \mathbf{b}^{(L+1)} + \mathbf{W}^{(L+1)}\mathbf{h}^{(L)}.$$

Why bother stacking layers, if the universal approximation theorem already tells us a single shallow layer can approximate any continuous function? Because *depth is vastly more efficient than width*. In a shallow network, each hidden unit adds one more bend to the input space, so $K$ units give at most $K + 1$ linear regions. In a deep network, the second hidden layer takes the already-bent output of the first layer and bends *it* again—in effect folding the input space onto itself. Because folds compose, the number of linear regions can grow *exponentially* with depth rather than linearly with width.

Depth also lets a network build *hierarchical* representations: early layers detect simple local patterns, and deeper layers combine those patterns into richer ones. Notice, however, that this same compositional power carries a cost we will return to throughout this book. With every layer of learned weights and nonlinear folds, it becomes much harder to read off *what* function the network has actually learned just by inspecting its parameters $\boldsymbol{\phi}$.

## Gradient Descent

We now have a flexible family of functions, and a loss $L[\boldsymbol{\phi}]$ measuring how poorly any parameter setting $\boldsymbol{\phi}$ fits our data. What we still lack is a way to *find* good parameters. As noted earlier, setting the partial derivatives of $L[\boldsymbol{\phi}]$ to zero for a neural network yields equations with no closed-form solution. Instead, we search for a minimum step by step.

The basic algorithm for doing this is *gradient descent*. Picture the loss $L[\boldsymbol{\phi}]$ as a landscape hovering over the space of parameters—a smooth bowl in the case of linear regression, and a rugged terrain of valleys, ridges, and flat saddle points in the case of a neural network. Standing at our current parameters $\boldsymbol{\phi}_t$, we cannot see the whole terrain at once, but we *can* measure the slope right beneath our feet.

That local slope is given by the *gradient*, $\nabla L[\boldsymbol{\phi}_t]$: the vector of all partial derivatives of the loss with respect to each parameter in $\boldsymbol{\phi}$. A standard fact of multivariable calculus is that $\nabla L[\boldsymbol{\phi}_t]$ points in the direction of steepest *ascent*. To go downhill, then, we simply take a small step in the *opposite* direction:

$$\boldsymbol{\phi}_{t+1} = \boldsymbol{\phi}_t - \alpha\,\nabla L[\boldsymbol{\phi}_t].$$

Here $\alpha > 0$ is the *learning rate*, which controls how large a step we take. If $\alpha$ is too small, descent crawls; if $\alpha$ is too large, each step overshoots the bottom of the valley and the loss can bounce wildly or blow up altogether. Try both landscapes—and experiment with $\alpha$ and the starting point—in **Interactive Figure 3**:

{{widget:gradient-descent-lab}}

In practice, real datasets are far too large to compute the exact gradient over every datapoint at every step. If $\mathcal{D}$ contains millions of examples—or, for a language model, trillions of words—summing over all of them just to take one step would be hopelessly slow. Instead, we use *stochastic gradient descent* (SGD): at each step, we sample a small random *mini-batch* of examples, compute the gradient of the loss on that batch alone, and update $\boldsymbol{\phi}$ accordingly.

That gives us a noisy estimate of the true downhill direction. Surprisingly, the noise isn't merely a price we pay for speed: in high-dimensional non-convex landscapes, a bit of randomness can shake the search out of narrow traps and tends to guide parameters toward broader, flatter valleys that generalize better to unseen data. (Modern training typically pairs mini-batches with adaptive variants such as *Adam*, which adjust step sizes per parameter using running averages of past gradients—same downhill idea, smoother navigation.)

## Backpropagation

Gradient descent leaves one practical question unanswered: how do we actually *compute* $\nabla L[\boldsymbol{\phi}]$? A modern language model has billions of parameters. Computing $\partial L / \partial \phi$ one parameter at a time—say, by nudging each weight slightly and re-running the network—would require billions of forward passes for a single gradient step.

*Backpropagation* solves this. Despite its reputation as something arcane, backpropagation is nothing more than the *chain rule of calculus*, organized so that we never compute the same intermediate derivative twice.

To see the idea without matrix clutter, trace a tiny two-weight chain on a single datapoint $(x, y)$:

$$x \;\xrightarrow{\;\times w_1\;}\; a = w_1 x \;\xrightarrow{\;\mathrm{ReLU}\;}\; h = \mathrm{ReLU}(a) \;\xrightarrow{\;\times w_2\;}\; \hat{y} = w_2 h \;\longrightarrow\; L = (\hat{y} - y)^2.$$

Computing the gradients happens in two sweeps:

- **Forward pass:** Push the input $x$ left to right, computing and saving each intermediate value ($a$, $h$, $\hat{y}$) and the final loss $L$.
- **Backward pass:** Start at the loss and work right to left, multiplying by each step's local derivative as you go.

At the end of the chain, we immediately get $\partial L / \partial \hat{y} = 2(\hat{y} - y)$. One step left gives the gradient for $w_2$:

$$\frac{\partial L}{\partial w_2} = \frac{\partial L}{\partial \hat{y}} \cdot \frac{\partial \hat{y}}{\partial w_2} = 2(\hat{y} - y)\,h.$$

Continuing left through $h$ and $a$—reusing $\partial L / \partial \hat{y}$ rather than starting over—gives the gradient for $w_1$:

$$\frac{\partial L}{\partial w_1} = \frac{\partial L}{\partial \hat{y}} \cdot \frac{\partial \hat{y}}{\partial h} \cdot \frac{\partial h}{\partial a} \cdot \frac{\partial a}{\partial w_1} = 2(\hat{y} - y) \cdot w_2 \cdot \mathrm{ReLU}'(a) \cdot x.$$

That is the entire trick. By caching the forward activations and passing error signals backward layer by layer, a single forward pass followed by a single backward pass computes *every* partial derivative in $\nabla L[\boldsymbol{\phi}]$ at once—at roughly twice the cost of evaluating the network once, regardless of whether it has ten parameters or ten billion.

Notice one telling detail in that last equation: the factor $\mathrm{ReLU}'(a)$ is $1$ whenever $a > 0$ and $0$ whenever $a < 0$. On the positive side, gradients flow backward without shrinking (a major reason $\mathrm{ReLU}$ replaced older saturating activations like sigmoid in deep networks); on the negative side, the gradient is cut to zero, meaning that unit stays inactive for that example.

We now have the complete engine of modern deep learning in view: a deep composition of linear maps and nonlinearities, shaped by stochastic gradient descent via backpropagation to minimize a chosen loss $L[\boldsymbol{\phi}]$. Two questions immediately follow—one architectural, one about alignment. First, how do we adapt this machinery from fixed tables of numbers (like a house's size and age) to variable-length sequences of language? That is the subject of Chapter 2. Second, when gradient descent finds *some* setting of billions of parameters that drives training loss down, what guarantees that the function it settled on—and the internal representations it built—will behave as we intended outside the training data? That question will stay with us for the rest of the book.
