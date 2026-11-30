---
title: "[Anthropic, 2021] A Mathematical Framework for Transformer Circuits (English)"
category: Interpretability/XAI
keyword: Mechanistic Interpretability
date: 2026-11-30
topic: Paper Review
summary: "A paper review that traces next-token logits through zero-, one-, and two-layer transformers, from bigrams to induction heads."
draft: true
authors: [me]
math: true
toc: true
---

When I reviewed a paper on safety heads, I left myself a follow-up question. If turning off a head changes a model's behavior, what would it take to explain the computation that head had been doing? I mentioned Anthropic's 2021 article in that review and said I would come back to it. [My earlier review on safety heads](https://chipkkang9.github.io/posts/PaRev-On-the-Role-of-Attention-Heads-in-Large-Language-Models-Safety/)

A model sees the tokens $A\,B$ and, somewhere later in the prompt, sees $A$ again. Suppose it raises the score for $B$ as the next token. Can we follow that increase from the earlier tokens all the way to the output? In a small transformer, there is enough structure to work through each step.

> [!PAPER] [A Mathematical Framework for Transformer Circuits](<https://transformer-circuits.pub/2021/framework/index.html>)

Nelson Elhage et al. · Anthropic · December 22, 2021

## 1. Why Start with Attention-Only Transformers?

The paper studies decoder-only language models with up to two attention layers. The main experiments remove the MLP blocks so the authors can follow the connections between attention heads. With such small models, adding a layer gives us a manageable way to ask which new computations become possible. The equations in this review leave out biases, position terms, and layer normalization for readability. The trained models use layer normalization and add positional information on the query and key sides. [Model Simplifications](https://transformer-circuits.pub/2021/framework/index.html#model-simplifications) · [Technical Details](https://transformer-circuits.pub/2021/framework/index.html#technical-details)

> [!NOTE] What changes as we add a layer?
> - **Zero layers.** The model learns next-token statistics conditioned on the current token, a bigram model.
> - **One layer.** Heads can read an earlier token to adjust the prediction, which gives the model skip-trigrams.
> - **Two layers.** A later head can use information written by an earlier head. This is enough to build an induction circuit.

## 2. The Residual Stream

Let $e_{t_i}$ be the one-hot vector for the token at position $i$. The embedding gives us the initial residual state $x_i^{(0)}=W_Ee_{t_i}$. Each head $h$ at layer $\ell$ reads the current state and produces an output $o_i^{(\ell,h)}$. The layer adds those outputs to the state it received.

$$
x_i^{(\ell+1)}
=x_i^{(\ell)}+\sum_{h\in H_\ell}o_i^{(\ell,h)}.
$$

Here $H_\ell$ is the set of heads in layer $\ell$. After $L$ layers, the unembedding maps the residual state to vocabulary logits $z_i=W_Ux_i^{(L)}$, the scores before they are converted to next-token probabilities. The familiar implementation that concatenates the head outputs and applies one output projection gives the same result as applying each head's block of that projection and then adding the results.

This gives us a way to express a connection between heads. If an earlier head writes through $W_O^{(1)}$ and a later head reads through $W_I^{(2)}$, the product $W_I^{(2)}W_O^{(1)}$ maps the first head's output into the second head's input. The paper calls this a **virtual weight**. I found it helpful to look for these products when following a feature across layers. [Virtual Weights](https://transformer-circuits.pub/2021/framework/index.html#virtual-weights)

## 3. Two Computations Inside an Attention Head

Suppose the head is predicting from position $i$ and may read from positions $j$ in its prefix. Using column vectors, the query-key dot product is $x_i^\top W_Q^\top W_K x_j$. Scaling, causal masking, and softmax turn these scores into the attention weights $A_{ij}$. This is the **QK circuit**, which determines where the head looks.

The **OV circuit** determines what comes back from those positions. Each source position contributes its projected residual vector, weighted by the attention it receives.

$$
o_i=\sum_{j\le i} A_{ij}\, W_O W_V x_j.
$$

An attention heatmap shows where the weights are large. To find out which token score went up, we also need to follow the information through $W_OW_V$ and the unembedding. Once we record the attention weights for an input and hold them fixed, the paths that carry information to the logits become linear in the input vectors under these simplifications. The actual attention weights still change with the prompt. [QK and OV Circuits](https://transformer-circuits.pub/2021/framework/index.html#splitting-attention-head-terms-into-circuits)

## 4. Zero and One Layer

A zero-layer model cannot move information across positions. At position $i$, the logits are simply $W_U W_Ee_{t_i}$. Each column of $W_UW_E$ gives the scores for the next token conditioned on a particular current token. That is the model's learned bigram table. [Zero-Layer Transformers](https://transformer-circuits.pub/2021/framework/index.html#zero-layer-transformers)

With one layer, the direct path remains. Each attention head contributes a term for every attended position. Writing $W_{OV}^{h}=W_O^{h}W_V^{h}$ gives

$$
\begin{aligned}
z_i &= W_U W_E e_{t_i} \\
&\quad + \sum_h \sum_{j\le i} A_{ij}^{h}\, W_U W_{OV}^{h} W_E e_{t_j}.
\end{aligned}
$$

For example, consider $A\ldots B\rightarrow C$. The model is at $B$, and a head's QK circuit gives weight to an earlier $A$. Reading that $A$ can increase the score of $C$ through the OV circuit. The pattern uses three tokens and can skip intervening positions, which is why the paper calls it a **skip-trigram**.

The weight products give us two things to inspect. $W_E^\top W_Q^\top W_KW_E$ gives token-pair QK scores in the simplified model. $W_UW_{OV}W_E$ gives logit effects for an attended token. The first table still has to be evaluated in a sequence, since each source position competes with the rest of the prefix in the attention softmax. [One-Layer Path Expansion](https://transformer-circuits.pub/2021/framework/index.html#onel-path-expansion) · [Interpretation as Skip-Trigrams](https://transformer-circuits.pub/2021/framework/index.html#interpretation-as-skip-trigrams)

## 5. How Two Heads Form an Induction Circuit

Adding a second layer makes it possible for one head to use what another head has written. The distinction between Q, K, and V matters here.

| Composition | What the earlier head changes |
| --- | --- |
| Q-composition | The query at the destination, which changes what the later head looks for. |
| K-composition | The key at a possible source position, which changes whether that position matches. |
| V-composition | The value at a source position, which changes what information the later head carries back. |

Now go back to $A\,B\ldots A\rightarrow B$. There are two useful things about the earlier $B$ position. Its token is $B$, and the token immediately before it was $A$. The circuit uses those facts at different stages.

1. A **previous-token head** in the first layer reads the earlier $A$ from the $B$ position. It writes information about $A$ into the residual stream at that $B$ position.
2. An **induction head** in the second layer builds its query from the current $A$. The key at the earlier $B$ position now contains information about the $A$ that preceded it, so the query can match there. The first head is influencing what the second head reads through its key projection. This is K-composition.
3. The induction head's **OV circuit** reads the earlier $B$ position and contributes to the logit for $B$ at the current position.

What made this click for me was looking at the earlier $B$ position. The information about $A$ helps the second head find it. The information about $B$ helps predict the continuation. The authors showed this pattern on repeated random token sequences as well as natural text. The head can use a relationship it encountered in the current prompt while the model's weights stay fixed. This is one example of **in-context learning**. [Three Kinds of Composition](https://transformer-circuits.pub/2021/framework/index.html#three-kinds-of-composition) · [Induction Heads](https://transformer-circuits.pub/2021/framework/index.html#induction-heads)

## 6. What I Took Away from the Paper

Unpacking the one-layer model gives us tables with a concrete interpretation. Those tables are still large enough that a researcher has to decide which entries or heads are worth following. In the two-layer model that the paper analyzes in detail, the authors also freeze the attention patterns and measure how much higher-order V-composition terms add. The second-order terms have a small marginal effect on loss in that model. The mechanism that lets the induction head find the right position depends on the attention scores, where the K-composition terms appear. [Term Importance Analysis](https://transformer-circuits.pub/2021/framework/index.html#term-importance-analysis)

The original question about safety heads now feels more specific. If an ablation changes a response, I would like to know which position the head was reading, which logits its output moved, and whether an earlier component helped it find that position. Each of those questions gives me something concrete to inspect in the model.

The detailed results here come from small attention-only models. A larger model adds MLPs and many more possible interactions between components, so tracing the paths that matter is a separate empirical problem. I would start with the follow-up paper to see which forms of in-context learning the authors can connect to induction heads in larger models. [Where Does This Leave Us?](https://transformer-circuits.pub/2021/framework/index.html#where-does-this-leave-us) · [In-Context Learning and Induction Heads](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html)
