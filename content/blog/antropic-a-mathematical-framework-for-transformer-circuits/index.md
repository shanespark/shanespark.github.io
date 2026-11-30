---
title: '[Anthropic] A Mathematical Framework for Transformer Circuits'
card_image: Screenshot 2026-11-24 at 11.39.51 AM.png
category: Interpretability/XAI
keyword: Anthropic
date: 2026-11-30
topic: Paper Review
summary: An early Anthropic paper on mechanistic interpretability that had a lasting influence on me.
draft: false
authors:
  - me
math: true
toc: true
---

Interpretability may be an unfamiliar area to many readers.

For the first post on my new blog, I wanted to review the paper that has had the biggest influence on me so far.

##### A Mathematical Framework for Transformer Circuits.

It reads more like an article, though I'll call it a paper throughout this review. Even when I was just dipping into the sections I needed, I was struck by the depth of Anthropic's analysis. I've wanted to sit down with the whole thing, work through it from beginning to end, and write about it. This is that post.

> [!PAPER] [A Mathematical Framework for Transformer Circuits](<https://transformer-circuits.pub/2021/framework/index.html>)

Nelson Elhage, Neel Nanda, Catherine Olsson, et al. · Anthropic · December 22, 2021

## Openings.

When this paper came out in December 2021, I was a college freshman. AlphaGo was about all I'd heard of AI. At the same time, Anthropic was working to understand problems in transformer-based language models.

As models such as GPT-3 and LaMDA grew in size and capability, even the people who built them sometimes discovered surprising abilities or harmful behaviors after the fact.

To understand why a model produced a particular output, researchers began working backward through its computations, much as someone might reverse-engineer a piece of software. In AI, this approach came to be known as **mechanistic interpretability**.

The authors build on earlier work in mechanistic interpretability. They look for patterns and structures that account for transformer outputs, with the aim of using those insights to understand larger models.

Before getting into the paper, here are a few resources worth looking at.

1. **GPT-3 · [NeurIPS 2020] Language Models are Few-Shot Learners.** The paper gives the model's hyperparameters, including the numbers of layers and attention heads.
2. **[The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/).** A well-known visual walkthrough of the transformer architecture.
3. **[LLM Visualization](https://bbycroft.net/llm).** An interactive 3D visualization of how matrix operations play out inside a GPT-style model.

I'd sum up the paper's main insight this way. ==**We can identify circuits in which several components work together to perform a single computation, as they do in an induction head.**== The authors demonstrate this in small attention-only transformers and suggest that the same way of looking at them can help with larger models.

An induction head is an attention head that finds a pattern earlier in the context and uses the token that followed it to predict what comes next at the current position.

The experiments use **attention-only transformers**. I'll build up to them one layer at a time. These models keep the attention layers and drop the MLP layers. That simplifies the analysis to mostly linear transformations and attention patterns, so we can break down the computation all the way from the input tokens to the output logits.

## Summary of Results.

It's a long paper, so I'll start with a summary.

**Reverse Engineering Results** covers what the experiments found. **Conceptual Takeaways** introduces the ideas that make those results easier to follow.

### Reverse Engineering Results.

To see how information flows inside a transformer, the authors analyzed small models and arrived at the following results.

1. **A zero-layer transformer models bigrams.**
   With no attention layers, the model uses the current token to predict the next one.
2. **A one-layer attention-only transformer can be viewed as a combination of bigrams and skip-trigrams.**
   To predict that token C comes after token B, the model can use an earlier token A in the context ($A \ldots B \rightarrow C$).
3. **A two-layer attention-only transformer can compose attention heads to implement more complex algorithms.**
   An induction head looks for an earlier token pattern and predicts the token that followed it. That's a form of **in-context learning**, where the model uses examples in its input while its weights stay fixed.
4. **One- and two-layer models use different kinds of in-context learning.**
   The one-layer model mainly relies on learned skip-trigram relationships. With induction heads, the two-layer model can use a more complex procedure that finds and uses recurring patterns in the current context.

### Conceptual Takeaways.

These are the main ideas behind the authors' approach to analyzing transformers.

1. **Attention heads can be treated as independent operations that add their outputs to the residual stream.**
   Implementations concatenate the head outputs and multiply them by a single projection matrix for efficiency. The two formulations are mathematically equivalent.
2. **The residual stream is where the model's components exchange information.**
   Components can read from and write to different subspaces. Following the paths through which information moves can help us see what the components are doing.
3. **A transformer's computation can be expanded as a sum of paths from input to output.**
   With the attention patterns fixed, each path is linear. I'll work through the equations below.
4. **An attention head's computation can be split into two circuits.**
    - The **QK circuit** determines which tokens to attend to and how much weight to give each one.
    - The **OV circuit** determines how information from those tokens affects the output.
5. **Attention heads can compose across layers, and how they compose determines what they do together.**
   The paper distinguishes composition through $Q$ (query), $K$ (key), and $V$ (value).

***

==**Now let's get into the paper itself.**==

I wasn't sure I'd make it all the way through when I started, but I want to give each part the attention it deserves.

***

## Transformer Overview

The transformer was introduced in the 2017 paper “Attention Is All You Need,” and that architecture still shapes the models we use today.

It addressed limitations of recurrent neural networks (RNNs) and marked a major technical advance. What matters for this review is understanding exactly what changed.

The paper takes a **mechanistic interpretability** approach to reverse-engineering the transformer. This section introduces the perspective the authors use to analyze it.

The idea is that a transformer's components exchange information through the residual stream. Tracing individual paths between components helps us understand how the model works. The same perspective gives us a starting point for analyzing some circuits in larger models.

### Model Simplifications

The authors deliberately simplify the architecture and use the resulting toy transformers to study how it works.

- They remove the MLP layers and begin by tracing the heads in ==**attention-only transformers**==.
- This choice makes the models smaller and lets the authors focus on how attention works.
- At the time, the authors also had a more limited understanding of how the MLP layers worked.

The authors acknowledge that limitation and leave the study of circuits that involve both attention and MLP layers for future work.

The equations below omit details such as biases and layer normalization. The models used in the experiments do apply layer normalization when reading from the residual stream, and add sinusoidal positional embeddings immediately before computing the queries and keys. Keeping the simplified equations and the experimental setup straight will help when we get to heads that look back one position.

### High-Level Architecture

![](<high-level architecture.png> "High-level transformer architecture")

The paper focuses on autoregressive language models such as GPT.

The decoder-only models studied here predict the next token from the tokens that precede it. The computation starts with a token embedding ($x^{(0)} = W_E t$), passes through the **residual blocks**, and reads the final residual stream through the token unembedding ($z = W_U x^{(L)}$). Here, $t$ is the input token's one-hot vector, and $L$ is the number of layers.

A standard **residual block contains an attention layer and an MLP**. Both **read** their inputs from the residual stream and **write** their outputs by adding the results back to it. If the state after the attention layer is $x'$, for example, the state after the MLP is $x' + m(x')$.

The update has this general form.

$$
\text{next residual stream} = \text{current residual stream} + \text{output of layer}
$$

An attention layer runs several heads in parallel. In the paper's formulation, the heads in a layer all receive the same input $x^{(\ell)}$ and add their outputs to the residual stream. Here $H_\ell$ is the set of heads in that layer.

$$
x^{(\ell+1)} = x^{(\ell)} + \sum_{h\in H_\ell} h(x^{(\ell)})
$$

Implementations often concatenate the head outputs before applying a single output matrix. If we split that matrix into one block per head, we get the same result by multiplying each head's output by its block and summing the results. Written this way, the contribution each head adds to the residual stream is easier to trace.

The token unembedding converts the final residual stream into logits, one score per token in the vocabulary. The model uses those scores to predict what comes next.

### Virtual Weights and the Residual Stream as a Communication Channel

Let's pause here. Each head adds its result to the residual stream. How can we tell whether a later head actually uses the information an earlier head wrote?

![Reads and writes in the residual stream, with their product revealing a virtual weight](paper-figures/virtual-weights.svg "A virtual weight connecting two layers through the residual stream")

Suppose the first head transforms its result vector $u$ with its output matrix $W_O^{(1)}$ before writing to the residual stream. A later head reads from the stream with its input matrix $W_I^{(2)}$. The stream also contains the embedding and other heads' results. Following just the contribution from $u$ gives us this path.

$$
u \;\longmapsto\; W_O^{(1)}u \;\longmapsto\; W_I^{(2)}W_O^{(1)}u
$$

The product $W_I^{(2)}W_O^{(1)}$ is a **virtual weight**. Multiplying weights the two heads already have gives us a single matrix for the path between them. Even when the heads are several layers apart, we can trace the earlier head's contribution through the residual stream in the same way.

The product can be small. That happens when the second head reads very little from the directions the first head mainly writes to. If the second head reads those directions well, we can pick out what the two heads communicate from all the contributions accumulated in the same stream. A **subspace** here is defined by the directions of the vectors the model reads or writes. A single direction can involve multiple coordinates, and different heads can use overlapping directions.

This changes how I think about the residual stream. If we inspect the stream at a position, we see all the earlier contributions added together. Asking **which component wrote the information and which component read that direction** lets us isolate one path. Q-, K-, and V-composition, which we'll get to later, depend on which input the second head uses to read that information.

#### Does one residual stream coordinate correspond to one feature?

Suppose the 17th coordinate of the residual stream is unusually large in a particular sentence. Can we label that coordinate with a feature like “person's name”? Under the same simplification that leaves out normalization, ==**we can rotate the residual stream's coordinate system and adjust the read and write matrices to express the same computation.**== In $W_IW_O$, the change to the new coordinates and the change back to the original coordinates cancel. What we can examine is whether a contribution written in a particular direction is picked up by the later head.

The paper therefore treats the residual stream as a **communication channel** with a finite number of dimensions. Many earlier heads and MLPs write information into the same vector for later layers to use. With **superposition**, different features can be represented in overlapping directions, which makes it harder to identify what a coordinate represents from its value alone. When the authors used PCA to examine the embedding and unembedding directions, they found components the two shared and components that mainly belonged to one of them. Keeping that observation in mind helps explain why we **look at the output and input matrices together** when tracing a connection.

### Attention Heads as Information Movement

So what information does an attention head actually move? From here on, $i$ is the **current position receiving information** (the destination), and $j$ is the **position being read** (the source). I'll use $x_i$ for the residual stream at position $i$ in the layer we're looking at.

![Diagram of an attention head reading from token A's residual stream and writing to token B's residual stream](paper-figures/attention-information-movement.svg "How an attention head moves information between tokens")

First, we compute an attention score for each pair of positions using the query–key dot product. We mask future positions and apply softmax over the candidates that position $i$ can access. This gives us the attention pattern $A$. I've left out the layer and head indices for now.

$$
\begin{aligned}
s_{ij} &= \frac{(W_Q x_i)^\top (W_K x_j)}{\sqrt{d_{\mathrm{head}}}}
       = \frac{x_i^\top W_{QK}x_j}{\sqrt{d_{\mathrm{head}}}}, \\
W_{QK} &= W_Q^\top W_K, \\
A_{ij} &= \frac{\exp(s_{ij})}{\sum_{k\le i}\exp(s_{ik})},
\quad j\le i.
\end{aligned}
$$

Here, $A_{ij}$ is the attention weight that position $i$ assigns to position $j$. Writing the score with $W_{QK}$ combines the query and key calculations into one comparison between the two residual streams, with a matrix between them. On the value side, position $j$ contributes the vector $W_Vx_j$. We take the attention-weighted sum of these vectors and then apply $W_O$. Because $W_O$ is linear, we can move it inside the sum.

$$
\begin{aligned}
h(X)_i &= W_O\sum_{j\le i} A_{ij}W_Vx_j\\
       &= \sum_{j\le i} A_{ij}W_{OV}x_j,\\
W_{OV} &= W_OW_V.
\end{aligned}
$$

So $A$ moves information **between positions** in the context. $W_{OV}$ determines **which components to read from a residual stream and which directions to write to**. This explains why two heads looking at the same source can bring back different information. Following the paper, I'll call these the **QK circuit** and the **OV circuit**, respectively.

> [!NOTE] Attention Score, Attention Weight, Logit
> The attention score $s_{ij}$ is how a head compares candidate source positions. Applying softmax to those scores gives $A_{ij}$, which determines how much weight to give a token already in the input. The logits produced by the final unembedding are the scores for predicting vocabulary items as the **next token**. All three are numbers, which makes them easy to mix up. Each plays a different role in the computation.

If we hold the attention pattern fixed, $h(X)_i$ becomes a linear function of $X$ in the simplified expression above. The original model also computes $A$ from the input $X$. When we trace how a logit is formed, we can take $A$ as given. When we want to know why the head looked at a particular position, we can go back to the QK expression that produces $A$.

From this perspective, $Q$, $K$, and $V$ are intermediate values. For example, if we transform every query with an invertible matrix $R$ and apply $R^{-\top}$ to the keys, the dot products stay the same. A particular query coordinate can change even when two representations compute the same function. This is why the paper groups the weights into $W_Q^\top W_K$ and $W_OW_V$. **The attention map tells us about positions**, and **the expanded OV circuit tells us which candidate logits can change**. We need both kinds of evidence from a real input to explain the circuit.

***

## Zero-Layer Transformers

Let's add layers one at a time. A zero-layer Transformer barely sounds like a model at first, but starting with this case makes the rest of the derivation easier to follow.

At position $i$, the input token $t_i$ has one-hot vector $e_{t_i}$. With zero attention layers, the model applies the embedding and unembedding matrices in sequence.

$$
z_i=W_UW_E e_{t_i}.
$$

Taking **one column** of $W_UW_E$, the one corresponding to token $t_i$, gives us the logit vector at position $i$. The model picks the same column whenever it sees the same token, whatever came before it. For example, two sentences ending in the token `New` give the same next-token distribution even if everything before it differs. The model can only use the current token as input, so the matrix is used to approximate a **bigram** distribution, $p(t_{i+1}\mid t_i)$. Applying softmax to the logits in the column gives the actual probabilities.

I started with the zero-layer case because the same term will show up again in the one- and two-layer models. The token embedding travels along the residual stream as each layer adds its output. Expanding the simplified model therefore leaves us with $W_UW_E$. The paper calls this the **direct path**.

***

## One-Layer Attention-Only Transformers

### The Path Expansion Trick

Now let's add an attention layer. To compute $z_i$ as before, we add each head's contribution to the initial embedding and apply the unembedding. Unembedding is linear, so we get the same result by applying it to each path first and summing the contributions.

![Original diagram splitting the one-layer Transformer equation into the direct path and each attention head's term](paper-figures/one-layer-path-expansion.svg "The direct path and logit contributions from each head in a one-layer Transformer")

In the figure, the first term gives the scores that the current token contributes through the direct path. The second gives the scores contributed through each head by the tokens it reads from the context. If we're interested in the logit for a particular candidate token $C$, we can focus on the component of $z_i$ corresponding to $C$. The term for the head and source position we're studying tells us how much that path added to this component.

This is **path expansion**. We rewrote the calculation we used to describe layer by layer as a sum of paths from the input to the final logits. Adding a second layer introduces terms that pass through two heads in sequence.

### Expanding QK and OV at the Token Level

The one-layer case makes one more calculation easier. Just before the first layer computes attention, the residual stream contains only token embeddings under our simplification that sets aside position information and normalization. This lets us include $W_E$ and $W_U$ in the QK and OV expressions as follows. I've omitted the common scaling factor for the QK scores.

$$
C_{QK}^h = W_E^\top W_{QK}^h W_E, \qquad
C_{OV}^h = W_U W_{OV}^h W_E.
$$

If we write the vocabulary size as $V$, both are $V\times V$ matrices. Their rows and columns have different meanings.

| Matrix | Row | Column | What one entry means |
| --- | --- | --- | --- |
| $C_{QK}^h$ | Current token | Source token in the context | The token-dependent part of the attention score the current token assigns to that source |
| $C_{OV}^h$ | Next-token candidate | Source token in the context | Amount added to the candidate's logit when reading from the source, before multiplying by the actual attention weight |

Let's go back to the example $A \ldots B \rightarrow C$.

1. To see how much the current token $B$ might attend to an earlier $A$, look up the entry in $C_{QK}^h$ at $(B,A)$. Softmax over the scores of the possible source positions determines the actual weight.
2. To see how reading $A$ affects the logit for $C$, look up the entry in $C_{OV}^h$ at $(C,A)$.
3. To calculate how much this source adds to the logit for $C$, multiply the OV entry by the actual attention weight. For example, a weight of $0.6$ and an OV entry of $+2$ give a logit contribution of $+1.2$ from this path. The final prediction depends on the contributions from the other paths too.

We can compute $C_{QK}^h$ and $C_{OV}^h$ directly from the weights. To see how much the circuit contributes in a given sentence, we can also look at that sentence's attention pattern.

### Interpretation as Skip-Trigrams

A particular earlier token can now influence the next-token prediction. Two sentences that both end in `New` can lead to different predictions, something the zero-layer model could never do. The authors call this pattern a **skip-trigram**. Other tokens can appear between the source and the current token, and those two tokens together change the score of a third.

The paper gives an example from Python function definitions. When `def` appears earlier and the current token is `(`, a head can boost `self` as the next token. If we inspect that head and find that QK uses `(` to look back for `def`, and that OV reads `def` and raises the logit for `self`, we can explain the pattern at the level of the weights. That tells us quite specifically when the prediction shifts toward `self`. Showing that the model understands Python syntax or knows which class the function belongs to would take more evidence.

Another example I found interesting is **tokenization**. In the model from the paper, `" Ralph"` with a leading space can be a single token. Written without that space, `"Ralph"` can split into `"R"` and `"alph"`. One head sees `"R"` at the current position, looks back for `" Ralph"`, and raises the logit for `"alph"` through its OV circuit. This is a primitive form of in-context learning because even one layer can use information that appeared earlier in the input. The circuit draws on a specific relationship between token fragments learned during training.

The same mechanism can also introduce errors. Suppose a single head supports both `keep … in mind` and `keep … at bay`. If both `in` and `at` look back to `keep`, and reading `keep` through OV boosts both `mind` and `bay`, that head alone can also boost `keep … in bay` and `keep … at mind`. These cross-combinations arise because QK and OV are factored through the same source token. Other heads or the direct path can change those scores again, so the full model might never generate those phrases.

![Table comparing intended skip-trigrams and cross-combinations for Pixmap, Lloyd, and keep](paper-figures/skip-trigram-bugs.svg "Examples of skip-trigram cross-combinations")

Expanding the weights lets us ask more specific questions about these errors. We can check whether QK picked the wrong source, whether OV boosted an unwanted candidate with the information it read, or whether another path would ordinarily correct the prediction.

#### Heads That Track Token Identity or Position

So far I’ve focused on which token a head looks for. In the figure from the actual one-layer model, some heads attend especially strongly to the current position or the position one step back. That pattern can recur even when the content changes, whether it’s `def`, `Ralph`, or something else. When sinusoidal positional embeddings feed into the query and key, as in the paper’s models, a matrix can use their predictable phase shifts to give a particular relative position a high score. This explains one way a positional pattern could be implemented. To check whether a given head actually uses that computation, we would have to see **whether it follows the same relative position when we change the input tokens** and inspect its QK weights separately. The **head that looks one position back** will handle the first step of the induction circuit later on.

### Do We Fully Understand the One-Layer Model?

With a vocabulary of 50,000 tokens, each expanded matrix is $50{,}000\times50{,}000$, or about 2.5 billion entries. If the original head dimension is 64, the matrix has rank at most 64. A much smaller set of directions may be enough to explain the variation within that enormous table.

#### How SVD Shows What the Head Reads and Writes

Suppose we apply SVD to $W_{OV}$ and write $W_{OV}=U\Sigma V^\top$. The product $V^\top x_j$ reads the components of the source vector along specific directions. $\Sigma$ scales each component, and $U$ maps those components to the directions written to the destination’s residual stream. The **right singular vectors are the read directions**, and the **left singular vectors are the write directions**. Each singular value measures how strongly the corresponding component is transferred.

That decomposition describes how OV operates in the residual stream. Once the matrices are expanded to the token level, entries can form recognizable groups. For example, a head might copy people’s names after `by` and place names after `from`. These groups give us a place to start looking in an otherwise enormous table. A large singular value means the effect is strong along a particular direction. To tell **whether the read and write directions are the same**, we also need to look at how the two directions relate to each other.

#### Three Clues for Finding Copying Heads

The pattern the authors are especially interested in is **copying**. If a head boosts the logit of the very token it reads, the first place to look in the expanded $C_{OV}$ is the **diagonal**, where the input and output tokens match. We can check whether reading `Paris` raises the score for `Paris`, for example, and whether it also raises scores for similar spellings or alternate tokenizations.

1. **Diagonal entries.** Check the entry that gives the change to a token’s own score when it is read.
2. **Per-token rankings.** See how much the token’s score rises compared with other candidates. The same spelling can have different tokenizations, so check a few of the highest-ranked candidates as well.
3. **Eigenvalue distribution.** If a combination of tokens $v$ satisfies $C_{OV}v=\lambda v$ and $\lambda$ is a positive real number, the combination is reinforced in the same direction in logit space. The paper compares the trained weights with the weights at initialization and shows that many trained heads are biased toward positive eigenvalues. In one model, 10 of the 12 heads showed copying behavior on this summary measure.

![Original histogram showing the bias toward positive OV eigenvalues across attention heads](paper-figures/copying-heads.svg "Summary of OV eigenvalues across trained heads")

These three clues address different parts of the same question. For example, when the eigenvectors are nonorthogonal, a particular token can have a negative diagonal entry even when there are positive eigenvalues. ==**Eigenvalues narrow down the candidate circuits. Token-level scores and actual contexts show how those candidates work.**== The same criterion comes up again when looking for induction heads.

The one-layer analysis gives us a way to find **which entries in which matrices to look at** when investigating a particular behavior. To work out how much a pattern in a matrix contributed to the final prediction for a given input, we still need to calculate the combined outputs of the heads in that context.

***

## Two-Layer Attention-Only Transformers

### Three Kinds of Composition

What changes when we add another layer? **The output of an earlier head becomes part of the input to a later head.** The residual stream $x_i^{(1)}$ that the second layer reads contains both the current token’s embedding and the first layer’s outputs. The first layer can now influence **which position the second layer reads from** and **what it retrieves** from that position.

| Composition | Where the later head reads the earlier output | What changes |
| --- | --- | --- |
| Q-composition | The query at the current position | What information the head looks for |
| K-composition | The key at the source position | Which position matches the current query |
| V-composition | The value at the source position | What information the head retrieves from that position |

The queries, keys, or values in the second layer can read some of the components written by an earlier head. For a read through the key, for example, the virtual weight we wrote as $W_I^{(2)}W_O^{(1)}$ becomes $W_K^{(2)}W_O^{(1)}$.

The authors first calculate a **composition score** to find heads that might form such a circuit. For K-composition, they take the earlier head’s $W_{OV}^{(1)}$ and left-multiply it by the later head’s $W_{QK}^{(2)}$ and normalize by the two matrices’ norms. Here $\lVert\cdot\rVert_F$ denotes the Frobenius norm.

$$
\frac{\lVert W_{QK}^{(2)}W_{OV}^{(1)}\rVert_F}
     {\lVert W_{QK}^{(2)}\rVert_F\,\lVert W_{OV}^{(1)}\rVert_F}
$$

A high score suggests that the later head can read through its key some component written by the earlier head and use it in the attention score. Random matrices of the same dimensions can align by chance, so the figure in the paper uses a baseline calculated from random matrices. To see whether a model uses this route on a particular input, we check the attention pattern and the effect on logits together. The correction in the section on induction heads below is worth reading alongside this description.

### Path Expansion of Attention Scores

At position $j$, let $u_j$ be the sum of everything the first layer adds. We then have $x_j^{(1)}=x_j^{(0)}+u_j$. For a head in the second layer, we can expand the QK dot product between $i$ and $j$ as follows. This is the score before masking and softmax, with the scaling factor omitted.

$$
\begin{aligned}
(x_i^{(0)}+u_i)^\top W_{QK}(x_j^{(0)}+u_j)
&= (x_i^{(0)})^\top W_{QK}x_j^{(0)} \\
&\quad + u_i^\top W_{QK}x_j^{(0)} \\
&\quad + (x_i^{(0)})^\top W_{QK}u_j \\
&\quad + u_i^\top W_{QK}u_j.
\end{aligned}
$$

The second line accounts for reading the previous layer’s output on the query side, and the third accounts for reading it on the key side. In the last term, both sides come from the first layer’s outputs. The **third line** is worth keeping in mind. In an induction head, the query made from the current token’s embedding looks for information in the key that the preceding layer moved to the source position.

### Path Expansion of Logits and Virtual Attention Heads

What happens to our earlier equation for the logits? This time, let’s expand it with each head’s attention pattern held fixed at its computed value. The expansion contains a direct path, paths through a single head, and paths through a first-layer head $h_1$ followed by a second-layer head $h_2$. The matrices that move information and transform the residual stream compose as follows for that last kind of path.

$$
A^{h_2\circ h_1}=A^{h_2}A^{h_1}, \qquad
W_{OV}^{h_2\circ h_1}=W_{OV}^{h_2}W_{OV}^{h_1}.
$$

For example, if each head reads the position immediately before it, the path through both heads can move information from two positions back to the current position. The second head uses its **value** input to read what the first head moved. The paper calls the term that combines those two moves into one a **virtual attention head**.

Virtual weights and virtual attention heads can be easy to mix up at first. A virtual weight is a matrix product connecting an earlier output to any of a later head’s inputs. A virtual attention head is a term that groups **the entire movement of information through V-composition**. Q- and K-composition affect the attention pattern $A$, which we have already computed. They therefore do not appear as separate OV paths in the logit expansion.

***

## Induction Heads

### What Happens Between the First A and the Second A?

Now we can return to the induction head. Suppose the input is $[A][B]\ldots[A]$ and, after the final $A$, the model predicts $B$ as the next token. If it can locate the earlier $A$, it can use the $B$ that followed it. How can a single head combine **finding the earlier** $A$ **with reading the** $B$ **that followed it**?

The minimal circuit in the paper can be explained with two heads.

1. **The first-layer previous-token head.** At the earlier $B$ position, it reads the $A$ one position back. It adds that information to the residual stream at the $B$ position. The original embedding path for $B$ is still there.
2. **The QK circuit of the second-layer induction head.** It makes a query from the current $A$. To make the key at the earlier $B$ position, it reads the information about $A$ that the first head wrote there. When the information about $A$ at the earlier $B$ position matches the current $A$, the attention score from the current position to the earlier $B$ position rises. This is **K-composition**.
3. **The OV circuit of the same induction head.** The position the head attends to contains information about $B$. The OV circuit uses its copying behavior to read that information and ultimately raises the logit for $B$ as the next token.

The first thing I wanted to pin down was **what information is at each position**. After the first layer, the earlier $B$ position contains both ‘the token here is $B$’ and ‘the preceding token was $A$’. OV uses the first piece of information, and QK uses the second. ==**At the same position, one circuit reads the information it needs to find the token, and the other reads the information it needs to make the prediction.**==

![Keys, Queries, information moved by attention, and logit contributions in the Potters and Dursley examples](paper-figures/induction-mechanism.svg "Two examples of Induction Heads observed in a larger model")

> [!NOTE] A simple example
> Suppose the input is `[라][무] … [라]`, with one token per set of brackets. It is easy to picture the last `[라]` attending to the first `[라]`. In this circuit, the first head writes to the `[무]` position ahead of time, leaving information about the preceding token `[라]` there. The second head reads that information through its Key to locate the `[무]` position, then raises the score of the `[무]` token at that position.

The one-layer model we saw earlier could copy too. Written as $[B]\ldots[A]\rightarrow[B]$, the route from the current $A$ to the earlier $B$ depends on a learned relationship between $A$ and $B$. In this two-layer circuit, the candidate comes from **what appeared after** $A$ **in the context**. With the same current token $A$, changing the input to $[A][D]\ldots[A]$ lets the circuit favor $D$ based on the earlier example. The authors see this as a mechanism for in-context learning because it uses examples from the input with the weights held fixed.

### How Did the Authors Check This Explanation?

A visualization can show that a later head often reads a previous token. Establishing how it found that token takes more evidence. The paper looks at three observations together.

1. **Where the head looks in natural text and which scores it raises.** In the visualization of the opening paragraph of Harry Potter, the authors multiplied each head’s attention weight by the magnitude of the value vector at the source position. A head can attend strongly to a position and still move a small vector. For a few spans in the same paragraph, they also show separately where induction head `1:8` attended and how much it contributed to the logit of the actual next token.
2. **Whether the same pattern appears when random tokens repeat.** The authors sampled a sequence of tokens uniformly from the vocabulary and concatenated three copies of it as the model input. For example, with $[A][B][C][A][B][C][A][B][C]$, they checked whether the head at the second $A$ position pointed to the $B$ in the first repetition. The copy pattern appeared even in sequences without ordinary language structure. The model used the earlier order to copy the next token. In the attention plot, a stripe offset by the repetition interval makes this behavior easier to see.
3. **Whether the weights also match the explanation.** The circuit needs an OV structure that raises the score of the token read by the later head, along with a QK structure that matches the current token to information about the previous token moved by the earlier head. Using summary measures of the eigenvalues of the two matrices, the authors found that the identified induction heads scored highly on both properties. The measures help identify candidates. The context experiments help pin down what circuit those candidates implement.

![Scatter plot showing Induction Heads clustered where both the OV copying metric on the horizontal axis and the K-composed QK matching metric on the vertical axis are high](paper-figures/induction-qk-ov.svg "OV and QK eigenvalue metrics for Induction Heads")

You can select heads and tokens yourself in the repeated-input experiment in the paper. I would start by checking whether attention goes to the position immediately after an earlier occurrence of the same token. That is what shifts the diagonal stripe between repetitions by one position. A head can assign a high attention weight to `<START>` in the paper’s experiment. Multiplying by the magnitude of the value at that position helps show when the vector that actually moves is small.

One detail matters when reading the Q/K/V-composition figure in the paper. The authors later corrected an error in how they calculated the Frobenius norm of the matrix products. K-Composition with the previous-token head remains important in the corrected figure. The figure also shows that two induction heads connect to a head that attends to several immediately preceding tokens. With $[A][B]\ldots[A]$ in mind as the minimal circuit, we can look at the corrected figure to see what additional paths it shows.

![Original figure comparing Q-Composition, K-Composition, and V-Composition before and after the correction](paper-figures/composition-erratum.svg "The authors’ correction, with the original results above and the corrected results below")

***

## Term Importance Analysis

At this point I had another question. Even when we can see a connection in the weights, how do we know how much that path matters to model performance? The authors found relatively few conspicuous terms in the two-layer model where two heads connect by reading **values** in succession. Even if each path contributes little on its own, their combined contribution can still affect the model’s predictions.

In a standard head ablation, we can set the output of a particular head to zero. Removing an earlier head entirely can change the effect of a later head reading its output as a key or query as well as a value. Isolating **the path through two heads alone** takes more than reading a named activation from a model run. Several results have already been added together in the residual stream.

To address this, the authors run the original model and **record the attention pattern first, then hold it fixed**. They evaluate the model while changing only the outputs that the heads write.

1. **Zeroth-order paths.** The output computed by each head is saved separately, while zero is added to the actual residual stream. The final logits then contain only the direct path.
2. **Paths through first order.** In the next run, each head adds the value saved in the previous run. Since each head computed that value from embeddings, the logits now include the direct path and terms passing through one head. The outputs newly computed in the current run are again saved separately.
3. **Paths through second order.** Running the model again with the most recently saved outputs adds the terms where a later head reads a contribution from an earlier head. In a two-layer model, that covers the possible chains of two heads.

Comparing next-token prediction loss at each stage shows how much it falls when paths through two heads are included. In the paper’s figure, the direct path reduced loss by about 1.8 nats compared with a uniform prediction. Adding all the single-head terms reduced it by another 5.2 nats, and adding the paths where two heads pass values in succession reduced it by a further 0.3 nats. Nats are units of loss when the natural logarithm is used. This is what it means for **the additional contribution of second-order V-composition paths to be small** in this model.

![Table from the paper comparing loss improvements when the Direct Path, individual Attention Heads, and Virtual Attention Heads are added in succession](paper-figures/term-importance.svg "Additional loss reduction by path order")

The second-layer head can still find the earlier $B$. ==**The attention pattern already reflected K-composition and was held fixed before the experiment began.**== Throughout the experiment, the second-layer head kept looking at the position selected by the original model. The small loss difference therefore measures **the additional contribution of the path that goes through OV twice**. Measuring how much the earlier head helps the later head decide where to look requires an intervention on the same input that **changes the component written by the earlier head into the key path and recomputes the attention pattern**.

The authors also show a graph that separates the first-order terms by layer. With the direct path and the second-layer head terms already included, adding the first-layer terms improved loss by about 0.05 nats. With only the direct path in place, the first-layer terms improved it by about 1.3 nats. If we read **numbers that depend on what is already included** as a ranking of entire layers, we can easily mistake that small figure for evidence that the first layer’s contribution through K-composition is small too. When reading the experiment, I find it helpful to write down the two conditions being compared and what was held fixed.

***

## Where Does This Leave Us?

Let’s return to the question near the start of the paper. Seeing where a token attends in a small Transformer is one thing. Explaining why it attends there and how the result contributes to the prediction is a much bigger step.

In the zero-layer model, the current token’s embedding fed directly into the logits. The one-layer model added a path that reads an earlier token and changes the current prediction. In the minimal two-layer induction circuit, the first-layer head moves information about a preceding token, which changes **how the second-layer head decides which position to read**. That last difference is what has stayed with me most from the paper. On its own, the first head does something simple. It moves information about the immediately preceding token. When the second head reads that result through its key, the two heads can pick up a pattern in the input and continue it.

Of course, expanding every path this way is hard in a Transformer at full scale. The authors removed the MLPs and focused on small models with relatively few paths. The number of possible paths rises quickly as layers are added. Layer Normalization in actual models also has an input-dependent scale. Holding the attention pattern fixed still leaves that scale, complicating any comparison of all the paths with a single fixed linear expression. I think the strength of the paper is that it helps narrow down where to start when there is a particular pattern we want to explain.

### Beyond Attention-Only Models

The appendix points to something we can still examine once an MLP is present. The **values entering the MLP** come from multiplying the residual stream by its input matrix. If we expand the preceding attention paths and multiply by this input matrix as well, we can see which token information moved by which head contributes to a given neuron’s **pre-activation**. Once the input passes through GeLU, the MLP’s activation function, the output changes nonlinearly with the input. We therefore have to observe which inputs activate the neuron and check the direction in which its result is written back to the residual stream.

Assuming one concept per neuron is a stretch here. The authors also wrote that forming hypotheses across multiple inputs was particularly hard for MLPs. Later, the same researchers revisited the work and suggested that **the copying and matching they looked for in token-level matrices could be studied through relationships between feature directions**. Reading the two pieces together makes it easier to see why the 2021 paper began with tokens and eigenvalues. The researchers chose concrete quantities they could compute directly from the weights and used them to formulate hypotheses about circuits that they could check.

When I reviewed the Safety Head paper, I was interested in which head we could change to get a different response. Reading this paper gave me a more specific set of follow-up questions. Which position was the head reading? Which token’s score changed because of what it read? Did an earlier component help it find that position? Answering each question takes a separate experiment, but I can now say which part of the model’s computation each question is about.

At the beginning I wrote that I was unsure if I would make it through the whole review. To finish, I want to return to the two-token example $(A,B)$. The earlier $A$ is used to **find** the position where $B$ appeared, and the earlier $B$ is used to **raise** the logit of $B$ as a next-token candidate. When I look at another attention head, I want to start by checking those two things separately.

### References

1. [A Mathematical Framework for Transformer Circuits](https://transformer-circuits.pub/2021/framework/index.html)
2. [Companion problem set · Transformer Circuits Exercises](https://transformer-circuits.pub/2021/exercises/index.html)
3. [Follow-up study · in-context learning and induction heads](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html)
