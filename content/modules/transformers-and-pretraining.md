## From Numbers to Sequences: Tokens and Embeddings

In Chapter 1, our networks took a fixed table of numbers—a house's square footage, its age, its distance from the city centre—and predicted a number. Language does not arrive in a fixed table. Sentences vary in length, and the meaning of a word depends heavily on the words around it. To get from the abstract neural networks of Chapter 1 to modern large language models, we need to solve two problems: first, how to represent words as numbers; second, how to let words in a sequence exchange information with one another.

Start with representation. Modern language models break text into *tokens*—common words or subword pieces drawn from a fixed vocabulary $V$ (typically $50{,}000$ to $100{,}000+$ tokens). The simplest way to turn a token into a vector is *one-hot encoding*: give each token in $V$ a vector of length $|V|$ with a $1$ in its own slot and $0$s everywhere else.

As an input representation, however, one-hot encoding has a glaring flaw: it treats every token as equally distant from every other token. The vectors for `cat` and `kitten` have nothing more in common than the vectors for `cat` and `economics`. One-hot vectors are also wastefully huge.

Instead, language models map each token to a *word embedding*: a dense, lower-dimensional vector $\mathbf{e} \in \mathbb{R}^d$ (say, $d = 768$ or $4{,}096$). Crucially, these vectors are not hand-designed. They sit in a giant lookup table—an embedding matrix $\mathbf{W}_E$—whose entries are *parameters* learned by gradient descent alongside the rest of the network. Because similar words appear in similar contexts, training naturally arranges them near one another in $\mathbb{R}^d$, often encoding semantic relations as geometric directions (famously, the direction from `man` to `woman` roughly matches the direction from `king` to `queen`).

Finally, a sequence of embeddings by itself is just an unordered bag of vectors—it cannot tell `"dog bites man"` apart from `"man bites dog"`. So we also inject *positional information* into each token vector (either by adding a position-dependent vector at the input, or by rotating vectors according to relative position inside attention).

We now have a sequence of $T$ vectors $[\mathbf{x}_1, \mathbf{x}_2, \dots, \mathbf{x}_T]$, each living in $\mathbb{R}^d$. Now comes the real architectural puzzle. If we simply fed each vector $\mathbf{x}_i$ independently through a deep MLP from Chapter 1, the token `bank` would have no way of checking whether `river` or `deposit` appeared earlier in the sentence. Conversely, if we tried to wire fixed weights between specific slots (say, position 2 always multiplying into position 8), the model would break the moment a sentence shifted by one word. We need a mechanism that lets token vectors *dynamically route information* to one another based on what the tokens actually say.

## Self-Attention: Dynamic Routing with Dot Products

That mechanism is *self-attention*, and it is built out of the exact dot product we met in Chapter 1.

At any position $i$, we want token $i$ to look back over the earlier tokens $j \le i$, decide which ones are relevant to it right now, and pull in a weighted blend of their information. To do this, the attention layer multiplies each token vector $\mathbf{x}_i \in \mathbb{R}^d$ by three learned weight matrices—$\mathbf{W}_Q$, $\mathbf{W}_K$, and $\mathbf{W}_V$—producing three new vectors per token:

- A **query** $\mathbf{q}_i = \mathbf{W}_Q \mathbf{x}_i$: roughly, *"what kind of information am I looking for?"*
- A **key** $\mathbf{k}_j = \mathbf{W}_K \mathbf{x}_j$: roughly, *"what kind of information do I offer?"*
- A **value** $\mathbf{v}_j = \mathbf{W}_V \mathbf{x}_j$: roughly, *"if you attend to me, here is the content I will send you."*

How does token $i$ measure whether token $j$ matches what it is looking for? By taking the dot product $\mathbf{q}_i \cdot \mathbf{k}_j$—scaled by $1/\sqrt{d_k}$ (where $d_k$ is the dimension of the query and key vectors) so the scores do not grow overly large as dimension increases. Passing those scores through the *softmax* function converts them into positive attention weights $\alpha_{ij}$ that sum to $1$:

$$\alpha_{ij} = \frac{\exp(\mathbf{q}_i \cdot \mathbf{k}_j / \sqrt{d_k})}{\sum_{m \le i} \exp(\mathbf{q}_i \cdot \mathbf{k}_m / \sqrt{d_k})}, \qquad \mathbf{z}_i = \sum_{j \le i} \alpha_{ij}\,\mathbf{v}_j.$$

In words: token $i$ computes a weighted average $\mathbf{z}_i$ of the value vectors from earlier positions, putting the most weight on positions whose keys line up with its query. Notice two features of that formula. First, the sum runs only over $j \le i$: this is *causal masking*. Because a language model is trained to predict the next token, position $i$ is barred from peeking ahead at future tokens $j > i$. Second, in practice a layer does not run just one attention calculation—it runs many *attention heads* in parallel, each with its own $(\mathbf{W}_Q, \mathbf{W}_K, \mathbf{W}_V)$ matrices, and sums their outputs. One head can track local syntax, another can link pronouns to nouns, and another can copy repeated patterns across long contexts.

Explore how query–key dot products resolve ambiguity—and how causal masking restricts information flow—in **Interactive Figure 1**:

{{widget:attention-lab}}

## Inside a Transformer Block: Residual Streams and MLPs

Now we can put Chapter 1 and self-attention together. A modern decoder-only *transformer* (the architecture behind GPT, Gemma, Llama, and Claude) is simply a stack of $L$ identical *transformer blocks* operating on the sequence of vectors $[\mathbf{x}_1, \dots, \mathbf{x}_T]$.

Each block has two sublayers, and both *add* their outputs back onto the incoming token vector rather than replacing it:

1. **Multi-head self-attention** moves information *between* token positions: $\mathbf{x}_i \leftarrow \mathbf{x}_i + \mathrm{Attn}(\mathbf{x}_{\le i})$.
2. **An MLP sublayer**—literally a two-layer neural network of the exact kind we saw in Chapter 1, applied *independently* to each token vector—processes the newly gathered information at that position: $\mathbf{x}_i \leftarrow \mathbf{x}_i + \mathrm{MLP}(\mathbf{x}_i)$.

This running sum $\mathbf{x}_i$ flowing from input to output is often called the *residual stream*. Viewing the transformer this way demystifies the whole architecture: attention heads read from earlier positions in the residual stream and write context back into it; MLPs read the updated vector at each position, apply nonlinear feature transformations, and write their results back into the same stream.

:::refresher Why Residual Connections and Layer Normalization Matter
Why write $\mathbf{x}_i + \mathrm{MLP}(\mathbf{x}_i)$ instead of simply overwriting $\mathbf{x}_i$ with $\mathrm{MLP}(\mathbf{x}_i)$? Recall backpropagation from Chapter 1: gradients multiply backward through every layer. Across dozens or hundreds of layers, repeated multiplication tends to shrink gradients toward zero or blow them up. Adding $\mathbf{x}_i$ creates a direct highway along which gradients can flow straight back to early layers during training. (Transformers also apply *layer normalization* before each sublayer to keep vector magnitudes stable.) Later, in **Chapter 9 (Mechanistic Interpretability)**, this same residual-stream structure lets researchers treat the stream as a shared communication bus that heads and MLPs read from and write to.
:::

After the final block $L$, we want to predict what token comes next after position $T$. One last linear layer—the *unembedding* matrix $\mathbf{W}_U$—maps the final residual-stream vector $\mathbf{x}_T \in \mathbb{R}^d$ up to a vector of $|V|$ real-valued scores called *logits*, $z \in \mathbb{R}^{|V|}$, one for every token in the vocabulary. Softmax with temperature $\tau > 0$ turns those logits into a probability distribution over the next token:

$$P_{\boldsymbol{\phi}}(x_{T+1} = i \mid x_{\le T}) = \frac{\exp(z_i / \tau)}{\sum_{j \in V} \exp(z_j / \tau)}.$$

## Pretraining, Decoding, and Role-Play

How do we find good values for all of those parameters $\boldsymbol{\phi}$—the embedding table, every head's $\mathbf{W}_Q, \mathbf{W}_K, \mathbf{W}_V$, every MLP's weights and biases, and the unembedding matrix? Using the *exact same* stochastic gradient descent and backpropagation engine from Chapter 1.

Only the loss function changes. Instead of least-squares error on house prices, *pretraining* minimizes *cross-entropy loss*—the negative log-probability the model assigns to whatever token actually came next in a massive corpus of internet text, books, and code:

$$L[\boldsymbol{\phi}] = -\frac{1}{T} \sum_{t=1}^{T} \log P_{\boldsymbol{\phi}}(x_t \mid x_{<t}).$$

Notice how clean this objective is: if the model assigns probability $1$ to the true next token, $-\log(1) = 0$ (zero loss); as its probability on the true token shrinks toward $0$, the penalty shoots toward infinity. And because causal masking prevents position $t$ from seeing future tokens, a single forward pass over a document of length $T$ computes $T$ next-token predictions in parallel—making pretraining scale to trillions of tokens.

Once trained, we generate text *autoregressively*: sample one token from $P_{\boldsymbol{\phi}}(\cdot \mid x_{\le T})$, append it to the prompt, and run the network again. Two decoding controls shape how we sample without changing the model's weights: *temperature* ($\tau \to 0$ collapses onto the single highest-logit token; larger $\tau$ flattens the distribution) and *top-$p$ (nucleus) sampling* (which keeps only the smallest set of top tokens whose cumulative probability reaches $p$ and renormalizes).

Try this directly in **Interactive Figure 2**. Pay particular attention to **Scenario 1** (what happens when you hand a pretrained base model an imperative instruction) and **Scenarios 3a vs. 3b** (what happens when you change only the narrative framing):

{{widget:next-token-lab}}

That brings us to our first real alignment insight. It is tempting to look at fluent text coming out of a pretrained transformer and assume it must be an *agent* with stable beliefs and goals. Scenarios 1, 3a, and 3b show why that picture is misleading.

In Scenario 1, a base model given `"Write a concise definition of AI alignment."` often predicts `2. Give` or `(5 points)` rather than answering you. Nothing failed in optimization: on the open web, an imperative sentence frequently appears inside an exam or worksheet followed by another question. Minimizing cross-entropy over internet text teaches the network *what documents look like*, not *how to be a helpful assistant*.

Similarly, Shanahan, McDonell, and Reynolds (2023) argue that a pretrained base model is best understood not as a single agent with a utility function, but as a *role-playing simulator*. Because pretraining rewards predicting *any* plausible continuation in the corpus, the weights encode a vast space of possible speakers and characters. Change the framing prefix from a cautious ethicist (3a) to a sci-fi thriller (3b), and the exact same parameters shift probability mass from democratic oversight to copying weights and disabling shutdown switches.

Turning a conditional simulator of internet text into a reliable, helpful assistant—and asking where human values enter when we do so—is the subject of **Chapter 3 (Post-Training)**.
