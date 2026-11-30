---
title: "[Anthropic, 2021] A Mathematical Framework for Transformer Circuits"
category: Interpretability/XAI
keyword: Mechanistic Interpretability
date: 2026-11-30
topic: Paper Review
summary: >-
  0층의 bigram부터 2층의 induction head까지,
  다음 토큰의 점수가 어디에서 왔는지 거꾸로 따라가 본다.
draft: true
authors: [me]
math: true
toc: true
---

지난번 Safety Head 논문을 리뷰하면서 궁금한 점이 하나 생겼다. 어떤 attention head를 껐을 때 모델의 응답이 달라지는 건 확인할 수 있다. 그렇다면 그 head가 **실제로 어떤 계산을 하고 있었는지**는 어떻게 알 수 있을까? 그때 읽어보겠다고 적어둔 Anthropic의 글을 이번에 정리해보려고 한다. [이전 Safety Head 리뷰](https://chipkkang9.github.io/posts/PaRev-On-the-Role-of-Attention-Heads-in-Large-Language-Models-Safety/)

이 글이 공개된 2021년 12월, 나는 대학 새내기였고 AI라고 하면 알파고 정도만 알고 있었다. 나중에 필요한 부분만 찾아 읽다가, attention head를 행렬 몇 개로 풀어서 다음 토큰의 점수까지 추적한다는 발상이 기억에 남았다. 처음부터 다시 읽으면서 오래 붙잡았던 예시는 의외로 짧았다. **앞에 A, B가 나온 뒤 A가 다시 등장하면, 모델은 어떻게 B의 점수를 높일까?**

> [!PAPER] [A Mathematical Framework for Transformer Circuits](<https://transformer-circuits.pub/2021/framework/index.html>)

Nelson Elhage et al. · Anthropic · 2021년 12월 22일

## 1. Openings. 왜 Attention-only Transformer인가?

저자들은 다음 토큰을 예측하는 decoder-only Transformer에서 MLP를 빼고, attention 층을 0개부터 2개까지 둔다. 이렇게 하면 층을 하나 더할 때 새로 가능해지는 계산을 비교하기 쉽다. 본문의 설명용 식은 bias, 위치 항, layer normalization을 생략해 적었다. 실제 학습 모델은 layer normalization을 사용하고 Q와 K를 계산할 때 위치 정보도 더한다. [Model Simplifications](https://transformer-circuits.pub/2021/framework/index.html#model-simplifications) · [Technical Details](https://transformer-circuits.pub/2021/framework/index.html#technical-details)

> [!NOTE] 층을 하나씩 늘려보면
> - **0층**은 현재 토큰에서 다음 토큰의 점수를 계산한다. 학습하는 관계는 bigram이다.
> - **1층**은 앞에 나온 토큰을 읽어 점수를 더할 수 있다. 논문은 이 관계를 skip-trigram으로 설명한다.
> - **2층**은 첫 번째 head가 써 놓은 정보를 두 번째 head가 다시 읽을 수 있다. 이 조합으로 induction head의 동작을 설명한다.

## 2. Residual Stream. Head는 어디에 결과를 써 두나?

먼저 $i$번째 토큰의 residual stream을 따라가 보자. 토큰을 나타내는 one-hot 벡터 $e_{t_i}$에 embedding 행렬 $W_E$를 곱하면 첫 상태 $x_i^{(0)}$가 된다. $\ell$층의 각 head는 그때의 residual stream을 읽어 자신이 쓸 결과 $o_i^{(\ell,h)}$를 계산한다. 같은 층의 결과를 모두 더하면 다음 상태가 된다.

$$
x_i^{(\ell+1)}
= x_i^{(\ell)} + \sum_{h\in H_\ell} o_i^{(\ell,h)}.
$$

마지막에는 unembedding $W_U$를 곱해 어휘 전체의 logit $z_i = W_U x_i^{(L)}$를 얻는다. Logit은 다음 토큰의 확률로 바꾸기 전 점수다. 이때 $H_\ell$은 해당 층의 head 집합이고, $L$은 attention 층 수다. 구현에서 head별 결과를 이어 붙여 하나의 출력 행렬을 곱하는 것도, 그 행렬을 head별 블록으로 나눠 계산한 다음 더하는 것과 같다.

여기서 한 가지가 재미있다. 앞쪽 head가 $W_O^{(1)}$을 통해 residual stream에 쓴 정보는 뒤쪽 head가 자신의 입력 행렬 $W_I^{(2)}$로 읽을 수 있다. 두 행렬을 곱한 $W_I^{(2)}W_O^{(1)}$을 보면 앞 head의 출력을 뒤 head가 어떻게 읽는지 추적할 수 있다. 논문에서는 이처럼 residual stream을 거쳐 생기는 연결을 **virtual weight**라고 부른다. 뒤 head가 Q, K, V 중 어느 쪽으로 읽는지가 중요해지는데, 2층에서 이 차이가 드러난다. [Virtual Weights](https://transformer-circuits.pub/2021/framework/index.html#virtual-weights)

## 3. QK와 OV. 어디를 읽고, 무엇을 가져오나?

논문에서 가장 오래 기억에 남은 부분이다. 보통 attention을 설명할 때 Q, K, V 벡터부터 떠올리게 된다. 여기서는 한 head의 계산을 따라가면서 **어느 위치를 읽는가**, **그 위치에서 읽은 내용이 출력에 어떤 영향을 주는가**를 따로 묻는다.

- **QK circuit**은 조회 위치 $i$와 읽을 후보 위치 $j$의 점수를 계산한다. 열벡터 표기에서 query와 key의 내적은 $x_i^\top W_Q^\top W_K x_j$다. 스케일과 causal mask를 적용해 가능한 위치의 점수를 softmax하면 attention 가중치 $A_{ij}$가 된다.
- **OV circuit**은 위치 $j$에서 읽은 벡터를 $W_OW_Vx_j$로 변환해 위치 $i$의 residual stream에 더할 내용을 정한다. head의 출력은 이 결과를 $A_{ij}$로 가중해 합한 값이다.

$$
o_i = \sum_{j\le i} A_{ij}\, W_O W_V x_j.
$$

예를 들어 attention 그림에서 어떤 토큰에 진한 칸이 보인다면, 그 위치의 가중치가 크다는 뜻이다. 어떤 토큰의 **다음 토큰 점수**를 올렸는지까지 알고 싶으면 OV를 지나 unembedding에 도달한 결과를 봐야 한다. $A$를 실제 입력에서 구해 고정하면 위 식을 선형 결합으로 펼칠 수 있다. $A$ 자체는 입력에 따라 달라지는 값이다. [QK와 OV 분리](https://transformer-circuits.pub/2021/framework/index.html#splitting-attention-head-terms-into-circuits)

## 4. Zero and One Layer. Bigram에서 Skip-Trigram으로

0층에서는 토큰 사이에 정보를 옮길 attention이 없다. 위치 $i$에서의 logit은 $W_U W_E e_{t_i}$다. 같은 토큰이 현재 위치에 들어오면 그 앞에 무슨 문장이 있었든 같은 점수 벡터가 나온다. 그래서 $W_U W_E$의 각 열을 보면 해당 입력 토큰 다음에 모델이 어떤 토큰에 높은 점수를 주는지 읽을 수 있다. [Zero-Layer Transformers](https://transformer-circuits.pub/2021/framework/index.html#zero-layer-transformers)

1층의 logit은 이 직접 경로에 각 head를 거친 경로를 더한 값이다. $W_{OV}^{h} = W_O^{h}W_V^{h}$로 놓으면 다음처럼 쓸 수 있다.

$$
\begin{aligned}
z_i &= W_U W_E e_{t_i} \\
&\quad + \sum_h \sum_{j\le i} A_{ij}^{h}\, W_U W_{OV}^{h} W_E e_{t_j}.
\end{aligned}
$$

오른쪽 첫 항은 현재 토큰이 직접 주는 점수다. 둘째 항에는 각 head가 어느 위치를 읽었는지와, 그 위치의 토큰이 어떤 logit에 얼마나 기여했는지가 들어 있다. 여기서 $A \ldots B \rightarrow C$를 생각해보자. 현재 토큰 $B$에서 QK 회로가 앞에 있던 $A$에 높은 attention 가중치를 주고, $A$를 읽은 OV 회로가 다음 토큰 후보 $C$의 logit을 높일 수 있다. 이때 그 사이에 다른 토큰이 있어도 된다. 이게 논문에서 말하는 **skip-trigram**이다.

논문에서 특히 좋았던 점은 이 관계를 가중치에서 직접 찾아볼 수 있다는 것이다. 위의 단순화된 표기에서 $W_E^\top W_Q^\top W_K W_E$를 펼치면 입력 토큰 쌍의 QK 점수표를, $W_UW_{OV}W_E$를 펼치면 읽어온 토큰과 출력 후보 사이의 OV 점수표를 얻는다. 실제 입력에서 attention을 얼마나 주는지는 같은 행의 다른 위치들과 함께 softmax를 해봐야 알 수 있다. [Path Expansion](https://transformer-circuits.pub/2021/framework/index.html#onel-path-expansion) · [Interpretation as Skip-Trigrams](https://transformer-circuits.pub/2021/framework/index.html#interpretation-as-skip-trigrams)

## 5. Two Layers. Induction Head가 B를 찾아오는 방법

이제 첫 번째 head의 출력이 두 번째 head의 입력에 들어간다. 두 번째 head가 그 정보를 어디에서 읽느냐에 따라 역할이 달라진다.

| 조합 | 앞선 head의 정보가 영향을 주는 곳 |
| --- | --- |
| Q-composition | 현재 위치의 query. 어떤 정보를 찾으려는지 달라진다. |
| K-composition | 읽을 후보 위치의 key. 어떤 위치가 검색에 걸리는지 달라진다. |
| V-composition | 읽은 위치의 value. 가져오는 내용이 달라진다. |

처음 질문으로 돌아가 보자. 모델이 이미 $A\,B$를 본 뒤, 현재 위치에서 $A$를 한 번 더 봤다. 여기서 두 번째 head가 읽어야 할 위치는 앞쪽의 $B$다. 앞의 $A$는 $B$를 찾는 단서가 된다. 가장 단순한 회로에서는 아래 순서로 그 단서를 만든다.

1. **첫 번째 층의 previous-token head**가 앞쪽 $B$ 위치에서 바로 이전 $A$를 읽고, 그 정보를 $B$ 위치의 residual stream에 써 둔다.
2. **두 번째 층의 induction head**가 현재 $A$로 query를 만든다. 앞쪽 $B$ 위치의 key에는 직전 토큰이 $A$였다는 정보가 들어 있으므로, 현재의 query와 잘 맞는다. 이 연결이 K-composition이다.
3. 두 번째 head의 **OV 회로**는 그렇게 찾아낸 $B$ 위치의 정보를 읽어, 다음 토큰 후보 $B$의 logit을 높인다.

나는 이 대목을 읽을 때 $B$ 위치에 붙은 두 정보를 따로 생각하니 이해가 됐다. **key를 만드는 쪽에서는 직전 토큰이 $A$였다는 정보가 검색에 쓰이고, OV 쪽에서는 그 자리의 토큰 $B$가 예측에 쓰인다.** 논문은 자연어 예시 외에 무작위로 뽑은 토큰열을 반복한 입력에서도 이런 동작을 확인했다. 이미 학습된 가중치를 그대로 둔 채 지금 입력에서 본 관계를 예측에 활용한다는 점에서, 이 회로는 **in-context learning**의 한 예시다. [Three Kinds of Composition](https://transformer-circuits.pub/2021/framework/index.html#three-kinds-of-composition) · [How Induction Heads Work](https://transformer-circuits.pub/2021/framework/index.html#how-induction-heads-work)

## 6. Where Does This Leave Us?

한 층짜리 모델의 가중치를 어휘 수준의 표로 풀었다고 해도, 표 전체가 사람이 한눈에 설명할 수 있을 만큼 작아지는 건 아니다. 두 층짜리 모델에서는 attention 패턴을 고정하고 경로의 일부를 빼 봤을 때, 저자들이 집중 분석한 모델의 2차 V-composition 항은 손실에 미치는 추가 효과가 작았다. 그 실험은 이미 정해진 attention으로 **무엇을 옮겼는지**를 따져본 결과다. Induction head가 **어디를 읽게 됐는지**를 설명하는 K-composition은 attention 점수의 전개에서 드러난다. [Term Importance Analysis](https://transformer-circuits.pub/2021/framework/index.html#term-importance-analysis)

이 리뷰를 다 쓰고 나니, 처음 Safety Head 논문을 읽으며 했던 질문이 조금 더 구체적으로 바뀌었다. 어떤 head를 끄면 응답이 달라졌다는 결과를 볼 때, 그 head가 주로 읽는 위치와 출력 logit에 남기는 방향을 각각 알고 싶어졌다. 여기에 더해, 앞선 층의 어떤 출력이 그 head의 검색을 가능하게 했는지도 보고 싶다. 이 논문에서 다룬 작은 모델은 그런 질문을 수식으로 적어볼 수 있는 출발점이었다.

실험의 범위는 MLP가 없는 소형 모델이다. MLP가 섞인 큰 모델에서도 어떤 회로가 비슷하게 작동하는지, induction head가 실제로 어떤 종류의 in-context learning에 기여하는지는 다음에 읽어볼 문제로 남겨두려고 한다. [논문의 한계와 다음 질문](https://transformer-circuits.pub/2021/framework/index.html#where-does-this-leave-us) · [2022년 후속 연구](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html)
