---
title: '[Anthropic] A Mathematical Framework for Transformer Circuits'
card_image: Screenshot 2026-11-24 at 11.39.51 AM.png
category: Interpretability/XAI
keyword: Anthropic
date: 2026-09-25
topic: Paper Review
summary: 0층의 bigram부터 2층의 Induction Head까지, 내가 Transformer의 다음 토큰 예측을 가중치에서부터 따라가 본 리뷰.
draft: true
authors:
  - me
math: true
toc: true
---

"Interpretability"라는 분야는 아마 많은 사람들이 들어보지 못한 영역일 것이다.

새로운 블로그의 첫 글은 지금의 나에게 가장 큰 영향을 준 논문을 리뷰하는 글을 작성해보자고 생각했다. 

##### A Mathematical Framework for Transformer Circuits.

논문이라 부르기는 조금 애매한 칼럼과 비슷한 글인데, 중간중간 필요한 부분만 읽어도 Anthropic 연구진의 분석에 감탄을 했다. 그래서 언젠가 처음부터 끝까지 분석해서 리뷰하는 글을 쓰고 싶었는데, 이 포스팅이 그 글이 될 것 같다. 잘못된 표현일 수는 있지만, 일관성을 위해 Anthropic에서 공개한 이 글을 '논문'으로 간주하고 글을 작성하겠다.

> [!PAPER] [A Mathematical Framework for Transformer Circuits](https://transformer-circuits.pub/2021/framework/index.html)

Nelson Elhage, Neel Nanda, Catherine Olsson et al. · Anthropic · 2021년 12월 22일

## Openings.

이 논문이 처음 게재된 2021년 12월, 나는 대학교 새내기로 AI라고는 알파고밖에 들어본 적이 없으나, Anthropic에서는 Transformer 기반 언어 모델의 문제점을 해결하고자 연구하고 있었다.

당시에도 언어모델(GPT-3, LaMDA 등)의 규모와 표현력이 커지면서, 모델을 만든 사람조차 처음에는 예상하지 못했던 능력과 해로운 행동을 나중에 발견하는 경우가 있었다.

그래서 연구자들은 이를 해결하기 위해 모델이 왜 그런 출력을 냈는지 마치 소프트웨어 역공학(reverse-engineering) 처럼 내부 연산을 거꾸로 들여다보기 시작했고, 인공지능에서는 이를 **기계적 해석 가능성(Mechanistic Interpretability)** 이라고 부르기 시작했다.

이 연구는 처음 기계적 해석 가능성을 제안한 연구는 아니지만, Transformer이 만들어내는 결과의 패턴이나 구조를 찾아내고, 이를 기반으로 더 큰 모델을 이해하는데 활용하는 것을 목표로 한다.

여기서 잠깐! 이때, 한 번쯤 보면 좋을 자료들을 적어놓고 가겠다.

1. **GPT-3 : [2020, NeurIPS] Language Models are Few-Shot Learners** : GPT-3의 구체적인 하이퍼파라미터(Layer 수, Head 수)가 명시되어있다.
2. **[The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/)** : Transformer 구조를 시각적으로 가장 잘 설명한 자료로 유명하다.
3. **[LLM Visualization](https://bbycroft.net/llm)** : GPT 스타일의 모델 내부에서 행렬 연산이 어떻게 일어나는지 3D 인터랙티브 그래픽으로 볼 수 있는 시각화 도구이다.

그래서 결국 이 논문의 Main Insight는 이 문장으로 정리할 수 있다. ==**Induction Head처럼 여러 구성요소가 조합되어 하나의 계산을 수행하는 회로를 찾아낼 수 있다.**== 저자들은 작은 Attention-only Transformer에서 이를 보여주고, 같은 관점이 더 큰 모델을 분석하는 데에도 도움이 될 것이라 본다.

이때, Induction Head란, 문맥에서 이전에 나온 토큰의 패턴을 찾아, 이어진 토큰을 현재 위치에서 예측하는 Attention Head이다.

이 논문의 실험에 쓰이는 모델은 **Attention-only Transformer**다. 이 글에서는 이 모델에 층을 하나씩 더해볼 예정이다. 이는 일반적인 Transformer에서 MLP 층을 제외하고 Attention 층을 둔 단순화된 모델을 의미한다. 일반적인 Transformer이 아닌, Attention-only Transformer를 사용하는 이유는, MLP를 제거하여 모델 내부에서 수행되는 연산을 주로 선형 변환과 Attention pattern으로 분석할 수 있어, 입력 토큰에서부터 출력 logit까지의 계산을 명확하게 분해할 수 있기 때문이다.

## Summary of Results.

논문의 길이가 상당히 방대하기 때문에, 우선적으로 결과의 요약을 제시한다.

**Reverse Engineering Results**에서는 실험 결과 측면에서의 요약, 그리고 **Conceptual Take-Aways**에서는 개념적 측면에서의 요약을 제시한다.

### Reverse Engineering Results.

이 논문에서는 Transformer의 내부 흐름을 분석하기 위해 작은 Transformer를 분석해 얻은 결과를 다음과 같이 정리하였다.

1. **0-layer Transformer는 bigram을 따른다.**
Attention 층이 없는 모델은 현재 토큰만 보고 다음 토큰을 예측한다.
2. **1-layer Attention-only Transformer는 bigram과 skip-trigram의 조합으로 볼 수 있다.**
예를 들어 B 토큰 다음에 올 토큰 C를 예측하는 문제에서, 문맥에서 앞서 위치한 토큰 A를 참고한다는 것을 의미한다($A \ldots B \rightarrow C$).
3. **2-layer Attention-only Transformer는 Attention Head들을 조합해 복잡한 알고리즘을 구현한다.**
앞서 언급한 Induction Head는 앞서 나온 토큰 패턴을 찾아 뒤따랐던 토큰을 현재 위치에서 예측하는 방식으로 **in-context learning**(모델이 가중치를 바꾸지 않고, 입력에 주어진 예시를 참고해 답하는 것)을 수행한다.
4. **1-layer 와 2-layer 모델의 차이점은 in-context learning 방식의 질에 있다.**
1-layer 모델은 주로 학습된 skip-trigram 관계에 의존하나, 2-layer 모델은 Induction Head를 통해 문맥 안의 반복 패턴을 찾아 활용하는 더 복잡한 추론 과정을 사용할 수 있다.

### Conceptual Take-Aways.

이 파트는 본문을 읽기 전에 핵심 개념과 저자들의 Transformer 분석 관점을 미리 파악하도록 한 파트이다.

1. **Attention head는 독립적으로 계산해 결과를 Residual Stream에 더하는 연산으로 해석할 수 있다.**
Attention head는 계산 효율성을 위해 "concatenate and multiply"라는 공식으로 설명되었지만, 이는 수학적으로 동일하다.
2. **Residual Stream은 모델 구성 요소들이 정보를 주고받는 공간으로 해석할 수 있다.**
각 요소가 서로 다른 부분공간(subspace)을 각 읽고 쓰기 때문에, Residual Stream 자체보다 그 안의 정보 전달 경로를 분석하는 것이 유용할 수 있다.
3. **Transformer의 계산을 입력에서 출력까지 이어지는 경로(path)의 합으로 전개할 수 있다.**
Attention pattern을 고정하면 각 경로는 선형으로 다룰 수 있다. 자세한 수식은 본문에서 다룰 예정이다.
4. **Attention head의 계산은 크게 두 회로로 나눠볼 수 있다.**
    - **QK circuit**은 어떤 토큰에 얼마나 주의를 기울일지를 결정한다.
    - **OV circuit**은 주의를 기울인 토큰의 정보가 출력에 어떤 영향을 주는지 결정한다.
5. **여러 층의 Attention head는 서로 조합될 수 있고, 조합 방식에 따라 기능이 달라진다.**
논문은 이를 $Q$(query), $K$(key), $V$(value) 측면의 조합으로 나눠 설명한다.

***

==**그럼 지금부터 본문 파트 리뷰를 시작해보도록 하겠다.**==

끝까지 쓸 수 있을지 걱정되는데, 하나하나 소중하게 써보고싶다!

***

## Transformer Overview

2017년 "Attention Is All You Need"라는 논문으로 시작하게 된 Transformer의 역사는 현재까지도 영향을 주고 있다.

순환신경망(Recurrent Neural Network, RNN)의 한계를 극복한 Transformer 구조는 기술적으로 큰 발전을 가져왔지만, 무엇보다 중요한 것은 그 변화가 정확히 무엇을 의미하는지를 파악하는 것이다.

이 논문은 Transformer의 작동을 이해하기 위해 **기계적 해석 가능성**(Mechanistic Interpretability)의 관점에서 역공학을 시도한다. 그리고 이 절에서는 이 논문이 Transformer의 분석을 위해 사용할 하나의 관점을 서술한다.

핵심은 Transformer의 여러 구성요소가 Residual Stream이라는 것을 통해 정보를 주고받기 때문에, 그 흐름을 구성요소들 간의 통신 경로별로 나누어보면 모델의 작동을 더 쉽게 이해할 수 있다는 주장이다. 이 관점은 큰 모델의 일부 회로를 분석할 때에도 출발점이 된다.

### Model Simplifications

본 논문에서는 Transformer의 작동 원리를 분석하기 위해 의도적으로 Transformer의 구성을 단순하게 설정하고, 이를 'Toy-Transformer'로서 활용한다.

- 분석을 위해 MLP를 제거한다. ==**Attention-only Transformer**==에서 head의 작동을 먼저 추적한다.
- 이는 단순히 모델 크기를 줄인 것이 아니라, Attention 작동 방식을 집중적으로 분석하기 위한 선택이라 한다.
- 또 다른 이유는, 당시 연구진이 MLP-layer의 작동 원리를 충분히 이해하지 못했기 때문이다.
저자들은 이를 한계로 인정하며, Attention과 MLP가 함께 있는 실제 모델의 구성(회로)를 이해하는 일을 후속 과제로 남겼다.

아래에서 정리할 수식은 bias와 Layer Normalization 등을 생략한 형태다. 실제 실험 모델은 Residual Stream을 읽을 때 Layer Normalization을 사용하고, Query와 Key를 계산하기 직전에 sinusoidal positional embedding을 더한다. 수식의 단순화와 학습에 사용한 모델의 설정을 구분해두면, 나중에 위치를 찾아가는 Previous-token Head를 이해하기가 쉬워진다. [논문 부록 · Technical Details](https://transformer-circuits.pub/2021/framework/index.html#technical-details)

### High-Level Architecture

![Transformer의 High-Level Architecture](<high-level architecture.png>)

Transformer 자체의 단순화 이외에도 이 논문에서는 GPT를 비롯한 autoregressive 언어 모델에 초점을 맞춘다.

이 논문에서 다루는 Decoder-only 모델은 앞선 토큰들을 바탕으로 다음 토큰을 예측하는 autoregressive 언어 모델이다. Token embedding($x^{(0)} = W_E t$)으로 시작하여 **residual blocks**를 거친 뒤, 마지막 Residual Stream을 token unembedding($z = W_U x^{(L)}$)으로 읽는다. 이때 $t$는 입력 토큰의 one-hot 벡터이고 $L$은 층의 수다.

그리고 일반적인 **Residual block은 Attention과 MLP로 구성**된다. Attention과 MLP는 모두 Residual Stream으로부터 입력을 **읽고**, 자기 연산을 마친 결과를 다시 Residual Stream에 더함으로써 **기록**한다. 예를 들어 Attention을 지난 상태가 $x'$이면, 그 다음 MLP를 지난 상태는 $x' + m(x')$가 된다.

개념적으로는 다음과 같이 볼 수 있다.

$$
\text{next residual stream} = \text{current residual stream} + \text{output of layer}
$$

실제 Attention layer에서는 여러 Attention Head들이 병렬로 작동한다. 논문에서는 같은 층의 head들이 모두 같은 입력 $x^{(\ell)}$을 받아 각각의 출력을 Residual Stream에 더한다고 설명한다. 여기서 $H_\ell$은 해당 층의 head 집합이다.

$$
x^{(\ell+1)} = x^{(\ell)} + \sum_{h\in H_\ell} h(x^{(\ell)})
$$

구현에서는 각 head의 결과를 이어 붙인 뒤 하나의 출력 행렬을 곱하는 경우가 많다. 이 행렬을 head마다 쓰는 블록으로 나누어 보면, 각 head의 결과에 해당 블록을 곱해 전부 더한 것과 같다. 그래서 위처럼 써 두면 어느 head가 Residual Stream에 어떤 값을 더했는지 따로 따라갈 수 있다. [Attention Heads are Independent and Additive](https://transformer-circuits.pub/2021/framework/index.html#architecture-attn-independent)

Token unembedding은 마지막 residual stream를 토큰별 점수인 logits로 변환한다. 이 점수는 다음에 어떤 토큰이 나올지 예측하는 데 사용된다.

### Virtual Weights and the Residual Stream as a Communication Channel

여기서 잠깐! 앞에서 각 head의 결과를 Residual Stream에 더한다고 했다. 그러면 앞쪽 head가 써 둔 정보가 뒤쪽 head의 계산에 실제로 들어갔는지는 어떻게 알 수 있을까?

![Residual Stream의 읽기와 쓰기, 곱으로 드러나는 Virtual Weight](paper-figures/virtual-weights.svg "Residual Stream에서 두 레이어를 잇는 Virtual Weight · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#virtual-weights)

첫 번째 head가 결과 벡터 $u$를 출력 행렬 $W_O^{(1)}$로 변환해서 Residual Stream에 써 넣는다고 하자. 그 뒤에 있는 head는 이 Residual Stream을 입력 행렬 $W_I^{(2)}$로 읽는다. 전체 Residual Stream에는 임베딩과 다른 head의 결과도 같이 들어 있지만, 일단 $u$에서 출발한 성분만 꺼내 보면 다음과 같다.

$$
u \;\longmapsto\; W_O^{(1)}u \;\longmapsto\; W_I^{(2)}W_O^{(1)}u
$$

이때 $W_I^{(2)}W_O^{(1)}$이 **Virtual Weight**다. 각각의 head가 이미 갖고 있는 가중치를 곱해서 만든 값으로, 그 둘을 잇는 경로를 하나의 행렬로 볼 수 있다는 뜻이다. 두 head가 여러 층 떨어져 있어도 앞쪽 head가 더한 성분이 Residual Stream을 따라 전달되는 경로는 같은 방식으로 꺼내 볼 수 있다.

그리고 행렬을 곱했을 때 결과가 작게 나올 수도 있다. 첫 번째 head가 주로 써 넣는 방향을 두 번째 head가 거의 읽지 않는 경우다. 그 방향을 잘 읽는다면, 같은 Residual Stream에 누적되는 여러 값 중에서도 두 head가 서로 주고받는 부분을 찾을 수 있다. 이때 말하는 **부분공간**(subspace)은 모델이 읽거나 쓰는 벡터들의 방향으로 정의된다. 하나의 방향에는 여러 좌표가 함께 들어갈 수 있고, 여러 head가 겹치는 방향을 사용할 수도 있다.

여기서부터 Residual Stream을 보는 관점이 조금 달라진다. 한 위치의 Residual Stream을 꺼내 보면 앞쪽의 연산 결과가 전부 더해져 있다. **어떤 구성요소가 써 넣었고, 어떤 구성요소가 그 방향을 읽었는가**를 물으면 그중 한 경로를 골라낼 수 있다. 뒤에서 나오는 Q-, K-, V-Composition도 결국 두 번째 head가 이 정보를 어느 입력으로 읽는가에 관한 이야기다. [Virtual Weights](https://transformer-circuits.pub/2021/framework/index.html#virtual-weights)

#### Residual Stream의 좌표 하나를 보면 feature 하나가 보일까?

가령 Residual Stream의 17번째 좌표가 특정 문장에서 유독 크다고 하자. 그러면 이 좌표에 ‘사람 이름’ 같은 기능을 바로 붙여도 될까? 앞에서 정규화를 생략한 것처럼 생각하면, ==**Residual Stream의 좌표계를 회전하고 읽기·쓰기 행렬도 그에 맞춰 바꿔도 같은 연산을 표현할 수 있다.**== 두 head 사이의 연결을 나타내는 $W_IW_O$를 보면, 가운데 새 좌표계로 바꾸는 변환과 원래 좌표계로 되돌리는 변환이 상쇄된다. 우리가 확인할 수 있는 것은 어떤 방향에 쓰인 성분이 뒤쪽 head의 읽기에 들어갔는지다.

논문에서는 그래서 Residual Stream을 한정된 차원의 **통신 통로**로 본다. 앞쪽의 많은 head와 MLP가 다음 층에 전달할 정보를 같은 벡터에 쓴다. 서로 다른 feature가 겹치는 방향에 표현되는 **superposition**이 있으면, 한 좌표의 수치만 보고 그 좌표가 표현하는 내용을 확정하기가 더 어렵다. 저자들이 실제 임베딩과 unembedding의 방향을 PCA로 살펴봤을 때는, 공유하는 성분과 한쪽에 주로 쓰이는 성분이 모두 있었다. 이 관찰을 기억해두면 연결을 찾을 때 왜 **출력 행렬과 입력 행렬을 함께 보는지** 이해하기 쉽다. [Residual Stream과 Subspace](https://transformer-circuits.pub/2021/framework/index.html#residual-comms) · [Privileged Basis와 Bottleneck Activations](https://transformer-circuits.pub/2021/framework/index.html#activation-properties)

### Attention Heads as Information Movement

그러면 Attention Head가 실제로 옮기는 정보는 무엇일까? 이제부터 $i$는 **정보를 받는 현재 위치**(destination), $j$는 **정보를 읽어 오는 위치**(source)라고 하겠다. 또한 $x_i$는 지금 보고 있는 층에서 $i$번 위치의 Residual Stream이다.

![Attention Head가 토큰 A의 잔차 흐름에서 정보를 읽어 토큰 B의 잔차 흐름에 쓰는 도식](paper-figures/attention-information-movement.svg "Attention Head의 토큰 간 정보 이동 · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#architecture-attn-as-movement)

우선 Query와 Key의 내적으로 각 위치 쌍의 attention score를 계산한다. 미래 위치를 가린 뒤, 현재 위치 $i$에서 접근 가능한 후보들에 대해 softmax를 적용하면 Attention Pattern $A$를 얻는다. 층과 head의 표기는 잠시 생략했다.

$$
\begin{aligned}
s_{ij} &= \frac{(W_Q x_i)^\top (W_K x_j)}{\sqrt{d_{\mathrm{head}}}}
       = \frac{x_i^\top W_{QK}x_j}{\sqrt{d_{\mathrm{head}}}}, \\
W_{QK} &= W_Q^\top W_K, \\
A_{ij} &= \frac{\exp(s_{ij})}{\sum_{k\le i}\exp(s_{ik})},
\quad j\le i.
\end{aligned}
$$

이때 $A_{ij}$는 $i$번 위치가 $j$번 위치에 주는 attention weight다. $W_{QK}$를 쓰면 Query와 Key를 각각 구한 뒤 내적하는 과정을 하나의 행렬을 사이에 두고 두 Residual Stream을 비교하는 식으로 볼 수 있다. 이제 값(Value) 쪽을 보면, $j$번 위치에서 읽은 $W_Vx_j$들을 attention weight로 더한 뒤 $W_O$를 곱한다. $W_O$는 선형이므로 합 안으로 넣을 수 있다.

$$
\begin{aligned}
h(X)_i &= W_O\sum_{j\le i} A_{ij}W_Vx_j\\
       &= \sum_{j\le i} A_{ij}W_{OV}x_j,\\
W_{OV} &= W_OW_V.
\end{aligned}
$$

그러니까 $A$는 문맥의 **위치 사이**에서 정보를 옮긴다. $W_{OV}$는 각 위치의 Residual Stream에서 **어떤 성분을 읽어 어떤 방향으로 쓸지**를 정한다. 같은 source를 보더라도 서로 다른 head라면 가져오는 정보가 다를 수 있는 이유가 여기에 있다. 논문의 표기를 따라 여기서는 각각 **QK Circuit**과 **OV Circuit**이라 하겠다.

> [!NOTE] Attention Score, Attention Weight, Logit
> Attention score $s_{ij}$는 head가 source 후보를 비교하는 값이다. 그 값에 softmax를 적용한 $A_{ij}$는 이미 입력에 있는 토큰을 얼마나 참고할지를 정한다. 마지막 unembedding이 만드는 logit은 어휘에 있는 어떤 토큰을 **다음 토큰**으로 예측할지에 관한 점수다. 셋 다 숫자라서 헷갈리기 쉬운데, 각각 비교하는 대상이 다르다.

여기서 Attention Pattern을 고정해 놓으면, 위의 단순화한 식에서 $h(X)_i$는 $X$의 선형함수가 된다. 원래 모델에서는 $A$도 입력 $X$를 보고 계산한다. 뒤에서 logit이 어떻게 만들어졌는지 따라갈 때는 $A$를 이미 얻은 값으로 놓고, head가 왜 그 위치를 봤는지 알고 싶을 때는 $A$가 나오는 QK 식을 다시 열어 보면 된다. [Attention Heads as Information Movement](https://transformer-circuits.pub/2021/framework/index.html#architecture-attn-as-movement)

이 관점에서 $Q$, $K$, $V$는 내부 계산의 중간값이다. 예를 들어 각 Query를 가역 행렬 $R$로 바꾼 뒤 Key에는 $R^{-\top}$를 적용하면 두 벡터의 내적은 그대로다. 같은 기능을 하는 두 표현에서 Query의 특정 좌표값이 달라질 수 있다는 뜻이다. 논문에서 $W_Q^\top W_K$와 $W_OW_V$를 묶어서 보는 이유가 여기에 있다. **Attention map은 위치에 관한 증거**, **펼쳐 쓴 OV는 어떤 후보의 logit을 바꿀 수 있는지에 관한 증거**다. 두 가지 증거를 실제 입력에서 함께 확인해야 회로를 설명할 수 있다. [Observations about Attention Heads](https://transformer-circuits.pub/2021/framework/index.html#observations-about-attention-heads)

***

## Zero-Layer Transformers

이제부터는 층을 하나씩 추가해보자. 0-layer Transformer라니 처음에는 모델이라고 불러도 되나 싶지만, 여기서는 이 경우를 먼저 보면 뒤의 전개가 훨씬 수월하다.

위치 $i$의 입력 토큰이 $t_i$일 때, 그 토큰의 one-hot 벡터를 $e_{t_i}$로 쓰겠다. Attention Layer가 하나도 없으므로 모델은 이 벡터에 embedding과 unembedding만 차례로 적용한다.

$$
z_i=W_UW_E e_{t_i}.
$$

$W_UW_E$에서 토큰 $t_i$에 해당하는 **열 하나**를 꺼내면 그게 곧 $i$번 위치의 logit 벡터다. 같은 토큰을 입력하면 이전 문장이 어떻게 생겼든 같은 열을 꺼내게 된다. 가령 두 문장이 서로 다른 내용으로 시작했더라도 마지막 토큰이 둘 다 `New`라면, 이 모델은 동일한 다음 토큰 분포를 내놓는다. 학습할 때 이용할 수 있는 정보가 현재 토큰 하나뿐이므로, 이 행렬은 **bigram**, 즉 $p(t_{i+1}\mid t_i)$를 근사하는 데 쓰인다. 실제 확률은 열의 logit에 softmax를 적용해 구한다.

0-layer를 따로 살펴본 이유는 1층이나 2층에서도 이 항을 다시 만나기 때문이다. Token embedding은 각 층의 출력을 더하는 동안 Residual Stream을 따라 마지막까지 전달된다. 따라서 앞에서 단순화한 모델을 전개하면 $W_UW_E$가 계속 남는다. 논문에서는 이 경로를 **Direct Path**라고 부른다. [Zero-Layer Transformers](https://transformer-circuits.pub/2021/framework/index.html#zero-layer-transformers)

***

## One-Layer Attention-Only Transformers

### The Path Expansion Trick

이제 Attention Layer를 하나 추가하자. 위와 같이 $z_i$를 구하고 싶다면, 처음 임베딩에 각 head가 써 넣은 결과를 더한 다음 unembedding을 적용하면 된다. Unembedding은 선형이기 때문에 각각의 경로에 먼저 적용하고 더해도 결과가 같다.

![한 층의 Transformer 식에서 Direct Path와 각 Attention Head의 항을 분리한 원문 도식](paper-figures/one-layer-path-expansion.svg "1층 Transformer의 Direct Path와 각 head의 logit 기여 · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#onel-path-expansion)

$$
\begin{aligned}
z_i
&= W_U \left(W_Ee_{t_i}
     + \sum_h \sum_{j\le i} A^h_{ij} W_{OV}^h W_Ee_{t_j}\right)\\
&= W_UW_Ee_{t_i}
     + \sum_h \sum_{j\le i} A^h_{ij}\bigl(W_UW_{OV}^hW_E\bigr)e_{t_j}.
\end{aligned}
$$

앞 항은 현재 토큰이 Direct Path를 타고 만든 점수다. 뒤 항은 각 head가 문맥에서 읽은 토큰이 그 head를 타고 만든 점수다. 특정 후보 토큰 $C$에 대한 logit을 보고 있다면 $z_i$ 전체를 볼 필요도 없다. 이 식에서 $C$에 해당하는 성분을 읽고, 관심 있는 head와 source 위치의 항이 그 성분에 얼마를 더했는지 보면 된다.

이게 **Path Expansion**이다. 층 단위로 계산하던 식을, 입력에서 최종 logit까지 이어지는 경로 단위로 다시 적었다. 두 번째 층을 추가하면 head 두 개를 차례로 거치는 항이 생긴다. [The Path Expansion Trick](https://transformer-circuits.pub/2021/framework/index.html#onel-path-expansion)

### QK와 OV를 토큰 단위로 펼쳐보기

1-layer라 계산하기 좋은 점이 하나 더 있다. 첫 번째 층의 attention을 계산하기 직전 Residual Stream에는, 여기서 생략한 위치 정보와 정규화를 잠시 빼고 보면 토큰 임베딩만 있다. 그래서 QK와 OV에도 $W_E$와 $W_U$를 붙여 다음과 같이 쓸 수 있다. QK 비교의 공통 scale은 식에서 생략했다.

$$
C_{QK}^h = W_E^\top W_{QK}^h W_E, \qquad
C_{OV}^h = W_U W_{OV}^h W_E.
$$

어휘 크기를 $V$라고 하면 둘 다 $V\times V$ 행렬이다. 하지만 행과 열의 의미는 다르다.

| 행렬 | 행 | 열 | 한 칸의 의미 |
| --- | --- | --- | --- |
| $C_{QK}^h$ | 현재 토큰 | 문맥의 source 토큰 | 현재 토큰을 기준으로 그 source에 주는 attention score의 토큰 성분 |
| $C_{OV}^h$ | 다음 토큰 후보 | 문맥의 source 토큰 | source를 읽으면 후보의 logit에 더해질 값. 실제 기여를 구할 때는 attention weight를 곱한다. |

앞에서 쓴 $A \ldots B \rightarrow C$의 예로 돌아가보자.

1. 현재 토큰 $B$가 앞에 있는 $A$를 얼마나 참고할지 보려면 $C_{QK}^h$의 $(B,A)$ 항을 본다. 실제 weight는 다른 source 위치들의 점수와 함께 softmax를 거쳐 정해진다.
2. $A$를 참고했을 때 $C$의 logit이 어느 방향으로 움직이는지는 $C_{OV}^h$의 $(C,A)$ 항을 보면 된다.
3. 이 source 하나가 $C$의 logit에 더한 값은 두 번째 항에 실제 attention weight를 곱한 값이다. 예를 들어 weight가 $0.6$이고 OV 항이 $+2$라면, 이 경로의 기여는 $+1.2$ logit이다. 다른 경로의 결과까지 합쳐야 최종 예측을 알 수 있다.

여기서 한 번 구한 $C_{QK}^h$와 $C_{OV}^h$는 모델을 새로 실행하지 않아도 가중치로 계산할 수 있다. 그리고 어떤 문장 안에서 그 회로가 실제로 얼마나 작동했는지는 해당 문장의 Attention Pattern까지 살펴보면 된다. [Splitting Attention Head Terms into Circuits](https://transformer-circuits.pub/2021/framework/index.html#splitting-attention-head-terms-into-circuits)

### Interpretation as Skip-Trigrams

앞에 있는 구체적인 토큰이 다음 토큰 예측에 영향을 줄 수 있으니, 이제는 0-layer 때와는 달리 같은 `New`로 끝난 두 문장에서도 예측이 달라질 수 있다. 저자들은 이런 패턴을 **Skip-Trigram**이라 부른다. Source와 현재 토큰 사이에 다른 토큰이 끼어들 수 있고, 그 둘을 바탕으로 세 번째 토큰의 점수가 바뀐다.

논문에서는 Python 함수 선언과 관련된 예가 나온다. `def`가 앞에 있고 현재 위치가 `(`일 때 다음 토큰으로 `self`를 밀어주는 패턴이다. 어떤 head를 조사해서 QK 쪽에서는 `(`에서 문맥 앞쪽의 `def`를 찾고, OV 쪽에서는 `def`를 읽은 결과 `self`의 logit이 올라가는 것을 발견하면, 이 조합을 가중치 수준에서 설명할 수 있다. 실제 Python의 문법이나 해당 함수가 어떤 클래스에 속하는지까지 이해했다고 보기는 어렵지만, 어떤 조건에서 `self` 쪽으로 예측이 기우는지는 꽤 구체적으로 설명할 수 있다.

또 하나 재미있는 예가 **토큰화**(tokenization)다. 논문의 모델에서는 앞에 공백이 붙은 `" Ralph"`가 한 토큰으로 들어갈 수 있는데, 공백 없는 `"Ralph"`는 `"R"`과 `"alph"`로 나뉠 수 있다. 이때 현재 `"R"`에서 앞에 나온 `" Ralph"`를 찾아, OV 쪽에서 `"alph"`의 logit을 올리는 head가 있다. 한 층에서도 문맥에 앞서 등장한 정보를 이용한다는 점에서 초보적인 In-Context Learning의 예로 볼 수 있다. 이 회로는 학습 중 익힌 구체적인 조각의 관계를 활용한다. [원문 그림 · Copying과 토큰화 예시](https://transformer-circuits.pub/2021/framework/index.html#copying--primitive-in-context-learning)

여기서 같은 방식 때문에 생기는 문제도 있다. 한 head가 `keep … in mind`와 `keep … at bay`를 모두 지원한다고 해보자. `in`과 `at`이 모두 앞의 `keep`을 찾아가고, `keep`을 찾았을 때 OV가 `mind`와 `bay`를 둘 다 밀어준다면, 이 head만 놓고 볼 때 `keep … in bay`나 `keep … at mind`도 밀어줄 수 있다. QK와 OV가 source를 기준으로 분리되어 있어서 생기는 교차 조합이다. 다른 head나 Direct Path가 이 점수를 다시 바꿀 수 있으므로, 모델이 그 표현을 실제로 생성한다는 뜻까지는 아니다.

![Pixmap, Lloyd, keep에서 나타난 정상적인 Skip-Trigram과 교차 조합을 나란히 비교한 표](paper-figures/skip-trigram-bugs.svg "Skip-Trigram의 교차 조합 사례 · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#skip-trigram-bugs)

가중치를 펼쳐 본 덕분에 이런 실패를 구체적으로 물어볼 수 있게 된다. QK가 잘못된 source를 골랐는지, OV가 가져온 정보로 원치 않는 후보까지 밀어줬는지, 아니면 다른 경로가 수정해 주던 예측인지 각각 살펴볼 수 있다. [Interpretation as Skip-Trigrams](https://transformer-circuits.pub/2021/framework/index.html#interpretation-as-skip-trigrams) · [Skip-Trigram Bugs](https://transformer-circuits.pub/2021/framework/index.html#skip-trigram-bugs)

#### 토큰의 종류를 보는 Head, 위치를 보는 Head

지금까지는 어느 토큰인지에 초점을 맞췄다. 실제 one-layer 모델의 그림을 보면 현재 위치나 한 칸 이전 위치를 유독 많이 보는 head도 있다. 이런 패턴은 `def`나 `Ralph` 같은 내용이 달라져도 반복될 수 있다. 논문의 설정처럼 sinusoidal positional embedding이 Query와 Key로 전달되면, 위상이 일정하게 움직이는 성질을 이용해 특정 상대 위치에 높은 점수를 주는 행렬을 만들 수 있다. 이 설명은 위치에 따른 패턴이 어떻게 구현될 수 있는지 보여준다. 한 head가 실제로 그 연산을 썼는지 확인하려면 **입력 토큰을 바꿔도 같은 위치 관계를 따라가는지**를 보고, 해당 QK 가중치를 따로 분석해야 한다. 이때 **한 칸 전을 보는 head**가 뒤에서 Induction 회로의 첫 단계를 맡는다. [원문 그림 · Primarily Positional Attention Heads](https://transformer-circuits.pub/2021/framework/index.html#primarily-positional-attention-heads)

### 그러면 1-layer는 다 이해한 걸까?

어휘가 5만 개라면 펼친 행렬 하나가 $50{,}000\times50{,}000$, 즉 약 25억 칸이다. 원래의 head 차원이 64라면 이 행렬의 rank는 최대 64다. 아주 큰 표지만 그 안에 있는 변화는 훨씬 적은 수의 방향으로 설명할 가능성이 있다는 의미다.

#### SVD로 보면 무엇을 읽고 무엇을 쓰는지 보인다

$W_{OV}$에 SVD를 적용해서 $W_{OV}=U\Sigma V^\top$로 쓴다고 하자. $V^\top x_j$는 source 벡터에 어떤 방향의 성분이 있는지 읽는다. $\Sigma$는 성분별 크기를 조절하고, $U$가 이를 목적지의 Residual Stream에 쓰이는 방향으로 변환한다. **오른쪽 singular vector는 읽는 방향**, **왼쪽 singular vector는 쓰는 방향**이다. 주어진 방향으로 얼마나 잘 옮기는지를 singular value로 나타낼 수 있다.

위 그림은 OV가 Residual Stream 안에서 어떻게 작동하는지에 대한 것이다. 토큰까지 펼친 행렬에서는 예를 들어 한 head가 사람 이름을 `by` 뒤에서, 장소 이름을 `from` 뒤에서 복사하는 것처럼 항들이 묶여 보이기도 한다. 큰 표에서 먼저 볼 패턴을 찾는 데 도움이 된다. 큰 singular value는 특정 방향의 효과가 강하다는 뜻이다. **읽은 방향과 쓰는 방향이 같은지** 알려면 두 방향의 관계까지 봐야 한다. [원문 · OV의 읽기와 쓰기 부분공간](https://transformer-circuits.pub/2021/framework/index.html#observations-about-attention-heads) · [행렬 요약과 실제 예시](https://transformer-circuits.pub/2021/framework/index.html#summarizing-ovqk-matrices)

#### Copying Head를 찾는 세 가지 단서

저자들이 특히 관심을 가진 패턴은 **Copying**이다. 읽은 토큰과 같은 토큰의 logit을 높이는 head를 생각하면, 펼친 $C_{OV}$에서 입력과 출력 토큰이 같은 **대각선**이 먼저 눈에 들어온다. 예를 들어 `Paris`를 읽어 `Paris`의 점수가 오르는지, 비슷한 철자나 토큰화의 변형도 같이 오르는지 볼 수 있다.

1. **대각선 값.** 토큰 하나를 읽었을 때 자기 자신의 점수를 올리는 항을 직접 확인한다.
2. **토큰별 순위.** 그 토큰의 점수가 다른 후보들에 비해 얼마나 크게 오르는지 본다. 같은 철자라도 토큰화가 달라질 수 있으므로 상위 몇 개의 후보도 함께 본다.
3. **Eigenvalue 분포.** 어떤 토큰 조합 $v$에 대해 $C_{OV}v=\lambda v$이고 $\lambda$가 양의 실수라면, 그 조합이 logit 쪽에서 같은 방향으로 강화된다. 원문에서는 초기화 가중치와 비교해서, 학습된 모델의 여러 head가 양의 방향에 치우친다는 것을 보여준다. 한 모델에서는 12개 중 10개가 이 요약 지표에서 복사 성질을 보였다.

![Attention Head별 OV 고윳값의 양의 방향 편향을 나타낸 원문 히스토그램](paper-figures/copying-heads.svg "학습된 head별 OV 고윳값 요약 · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#copying-matrix)

이 세 단서는 같은 질문의 다른 부분을 보고 있다. 예를 들어 고유벡터가 서로 직교하지 않으면 양의 eigenvalue들이 있어도 어떤 개별 토큰의 대각선 값은 음수가 될 수 있다. ==**Eigenvalue는 회로 후보를 좁히고, 토큰별 점수와 실제 문맥은 그 후보가 어떻게 작동하는지를 보여준다.**== 이 기준은 뒤에서 Induction Head 후보를 찾을 때에도 그대로 등장한다. [원문 그림 · Eigenvalue 분포와 Copying 통계](https://transformer-circuits.pub/2021/framework/index.html#copying-matrix)

그래서 1-layer 분석에서 얻은 건 찾고 싶은 행동이 있을 때 **어느 행렬의 어느 항을 볼지** 알려주는 방법이다. 행렬에서 찾은 패턴이 특정 입력의 최종 예측에 얼마나 기여했는지까지 보려면, 그 문맥에서 여러 head가 만든 결과를 함께 계산해야 한다. [Summarizing OV/QK Matrices](https://transformer-circuits.pub/2021/framework/index.html#summarizing-ovqk-matrices)

***

## Two-Layer Attention-Only Transformers

### Three Kinds of Composition

층을 하나 더 넣으면 무엇이 달라질까? 앞쪽 head의 출력이 **뒤쪽 head의 입력에 들어간다**. 두 번째 층이 보는 Residual Stream $x_i^{(1)}$에는 현재 토큰의 임베딩과 첫 번째 층의 결과가 함께 들어 있다. 이제 첫 번째 층은 두 번째 층이 **어떤 위치를 읽는지**, 그 위치에서 **무슨 값을 가져오는지**에 영향을 줄 수 있다.

| 조합 | 뒤쪽 head가 앞쪽 출력을 읽는 곳 | 바뀌는 계산 |
| --- | --- | --- |
| Q-Composition | 현재 위치에서 만드는 Query | 지금 찾고 있는 정보가 무엇인지 |
| K-Composition | source 위치에서 만드는 Key | 어느 위치가 지금의 Query와 맞는지 |
| V-Composition | source 위치에서 만드는 Value | 그 위치에서 어떤 정보를 가져오는지 |

이때 앞쪽 head가 써 놓은 성분의 일부를 두 번째 층의 Query, Key 또는 Value가 읽는다. Key로 읽는 경우를 예로 들면, 앞에서 $W_I^{(2)}W_O^{(1)}$이라고 써 둔 Virtual Weight가 $W_K^{(2)}W_O^{(1)}$이 된다. [Three Kinds of Composition](https://transformer-circuits.pub/2021/framework/index.html#three-kinds-of-composition)

저자들은 먼저 해당 회로를 구성할 만한 head를 찾기 위해 **Composition Score**를 계산한다. K-Composition에서는 앞 head의 $W_{OV}^{(1)}$과 뒤 head의 $W_{QK}^{(2)}$를 곱한 뒤, 두 행렬의 크기로 나눠 비교한다. 여기서 $\lVert\cdot\rVert_F$는 Frobenius norm이다.

$$
\frac{\lVert W_{QK}^{(2)}W_{OV}^{(1)}\rVert_F}
     {\lVert W_{QK}^{(2)}\rVert_F\,\lVert W_{OV}^{(1)}\rVert_F}
$$

이 점수가 크면 앞쪽 head가 쓰는 성분을 뒤쪽 head의 Key 쪽이 읽어서 attention score에 보탤 수 있다는 단서다. 같은 크기의 무작위 행렬에서도 우연한 정렬이 생길 수 있어, 원문의 그림은 무작위 행렬로 계산한 기준과 비교한다. 실제 입력에서 그 통로가 쓰이는지는 Attention Pattern과 logit 효과를 함께 확인한다. 아래 Induction Head 절의 정정 설명까지 같이 보는 것이 좋다. [원문 그림 · 두 층 사이의 Composition 점수](https://transformer-circuits.pub/2021/framework/index.html#analyzing-a-two-layer-model)

### Path Expansion of Attention Scores

첫 번째 층이 어떤 위치 $j$에 더한 결과를 전부 합쳐 $u_j$라고 쓰자. 따라서 $x_j^{(1)}=x_j^{(0)}+u_j$다. 그러면 두 번째 층의 한 head에서, $i$와 $j$ 사이의 QK 내적을 다음처럼 풀 수 있다. 여기서는 가리기와 softmax를 하기 전의 점수이며 scale은 생략했다.

$$
\begin{aligned}
(x_i^{(0)}+u_i)^\top W_{QK}(x_j^{(0)}+u_j)
&= (x_i^{(0)})^\top W_{QK}x_j^{(0)} \\
&\quad + u_i^\top W_{QK}x_j^{(0)} \\
&\quad + (x_i^{(0)})^\top W_{QK}u_j \\
&\quad + u_i^\top W_{QK}u_j.
\end{aligned}
$$

두 번째 줄은 Query 쪽에서 앞층의 출력을 읽고, 세 번째 줄은 Key 쪽에서 앞층의 출력을 읽는 항이다. 마지막에는 양쪽이 모두 첫 번째 층의 결과인 항도 나온다. 이 중 **세 번째 줄**을 특히 기억해두면 좋다. Induction Head에서는 현재 토큰의 임베딩을 바탕으로 만든 Query가, 앞층이 source 위치에 옮겨 둔 정보를 Key에서 찾는 것이 중요하다. [Path Expansion of Attention Scores](https://transformer-circuits.pub/2021/framework/index.html#path-expansion-of-attention-scores-qk-circuit)

### Path Expansion of Logits와 Virtual Attention Heads

그럼 앞에서 보았던 logit 식은 어떻게 될까? 이번에는 이미 계산한 각 head의 Attention Pattern을 고정하고 전개해보자. 결과에는 Direct Path, 한 개의 head를 거치는 경로들, 그리고 첫 번째 층의 head $h_1$과 두 번째 층의 head $h_2$를 차례로 거치는 경로들이 생긴다. 마지막 경로에서 정보를 옮기는 행렬과 Residual Stream을 변환하는 행렬은 각각 다음과 같이 합성된다.

$$
A^{h_2\circ h_1}=A^{h_2}A^{h_1}, \qquad
W_{OV}^{h_2\circ h_1}=W_{OV}^{h_2}W_{OV}^{h_1}.
$$

예를 들어 두 head가 각각 바로 이전 위치를 읽는다면, 그 둘을 차례로 거친 경로에서는 두 칸 앞의 정보를 현재 위치까지 옮길 수 있다. 첫 head가 옮겨 놓은 것을 둘째 head가 **Value**로 읽기 때문이다. 논문에서는 이렇게 두 번의 정보 이동을 한 번으로 묶어 쓴 항에 **Virtual Attention Head**라는 이름을 붙인다.

여기서 Virtual Weight와 Virtual Attention Head를 처음 읽을 때 조금 헷갈릴 수 있다. Virtual Weight는 어느 입력으로 읽든 앞쪽 출력과 뒤쪽 입력을 잇는 행렬 곱을 말한다. Virtual Attention Head는 그중에서도 **V-Composition으로 이어진 정보 이동 전체**를 묶어 쓴 항이다. Q- 또는 K-Composition은 이미 계산해 놓은 $A$에 영향을 주기 때문에, logit 전개에서 이와 같은 별도의 OV 경로로 나타나지 않는다. [Virtual Attention Heads](https://transformer-circuits.pub/2021/framework/index.html#virtual-attention-heads)

***

## Induction Heads

### 첫 번째 A와 두 번째 A 사이에서 일어나는 일

이제 앞에서 이야기한 Induction Head를 볼 차례다. 입력으로 $[A][B]\ldots[A]$가 주어졌을 때, 마지막 $A$에서 다음 토큰으로 $B$를 예측한다고 해보자. 이전 $A$가 어디 있었는지 알면 그 뒤의 $B$를 참고할 수 있다. **이전 $A$를 찾는 계산과 그 뒤의 $B$를 읽어 오는 계산**을 어떻게 하나의 head에 연결할 수 있을까?

논문에서 다룬 최소 회로는 두 개의 head로 설명할 수 있다.

1. **첫 번째 층의 Previous-token Head.** 앞쪽 $B$의 위치에서 한 칸 이전의 $A$를 읽는다. 그리고 읽은 정보를 $B$ 위치의 Residual Stream에 더한다. 원래 그 위치에 있던 $B$의 임베딩 경로도 남아 있다.
2. **두 번째 층의 Induction Head에서 QK Circuit.** 현재 $A$를 바탕으로 Query를 만든다. 앞쪽 $B$ 위치의 Key를 만들 때는 첫 번째 head가 그 위치에 써 놓은 $A$의 정보를 읽는다. 그 결과 현재의 $A$와 앞쪽 $B$ 위치에 옮겨 둔 $A$ 정보가 맞아떨어지면, 현재 위치에서 앞쪽 $B$ 위치로 주는 attention score가 올라간다. 이 부분이 **K-Composition**이다.
3. **같은 Induction Head에서 OV Circuit.** 실제로 attention을 준 위치에는 $B$의 정보가 있다. 복사 성질을 가진 OV Circuit이 그 정보를 읽고, 최종적으로 다음 토큰 후보 $B$의 logit을 올린다.

내가 이 부분에서 먼저 확인하고 싶었던 것은 **어느 위치에 무엇이 있는지**였다. 첫 번째 층이 끝난 뒤, 이전 $B$의 위치에는 ‘이 위치의 토큰은 $B$다’에 해당하는 정보와 ‘바로 앞에 $A$가 나왔다’에 해당하는 정보가 같이 있다. 앞의 것은 OV에서 활용하고, 뒤의 것은 QK에서 활용한다. ==**같은 위치에서 한쪽은 찾기 위한 정보를, 다른 쪽은 예측에 쓸 정보를 읽는다.**== [원문 그림 · Position Shift와 Induction Head](https://transformer-circuits.pub/2021/framework/index.html#how-induction-heads-work)

![Potters와 Dursley 예시에서 Key, Query, attention으로 옮긴 정보와 logit 기여가 표시된 그림](paper-figures/induction-mechanism.svg "더 큰 모델에서 관찰한 Induction Head의 두 사례 · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#how-induction-heads-work)

> [!NOTE] 간단한 예시
> 입력으로 `[라][무] … [라]`가 주어졌다고 하자. 괄호 하나는 토큰 하나라고 가정한다. 마지막 `[라]`가 첫 번째 `[라]`에 attention을 주는 장면을 상상하기 쉽다. 실제로 이 회로에서는 첫 번째 head가 `[무]` 위치에 이전 토큰 `[라]`의 정보를 미리 써 둔다. 두 번째 head는 그 정보를 Key로 읽어 `[무]` 위치를 찾고, 그 위치에 있던 `[무]`의 점수를 올린다.

앞에서 봤던 1-layer 모델도 복사를 할 수 있었다. 이를 $[B]\ldots[A]\rightarrow[B]$라고 적어보면, 현재 $A$에서 앞의 $B$를 찾아가는 데에는 학습된 $A$와 $B$의 관계가 들어간다. 반면 2-layer의 이 회로에서는 **문맥 안에서 $A$ 뒤에 뭐가 왔는지**가 답의 후보를 정한다. 같은 현재 토큰 $A$에서도 입력을 $[A][D]\ldots[A]$로 바꾸면 이전 사례에 맞춰 $D$를 밀어줄 수 있다. 가중치를 업데이트하지 않고 입력 안의 사례를 활용한다는 의미에서, 저자들은 이를 In-Context Learning의 한 메커니즘으로 본다. [Induction Heads](https://transformer-circuits.pub/2021/framework/index.html#induction-heads) · [How Induction Heads Work](https://transformer-circuits.pub/2021/framework/index.html#how-induction-heads-work)

### 저자들은 이 설명을 어떻게 확인했을까?

시각화에서 뒤쪽 head가 자주 이전 토큰을 읽어 온다는 것만으로는, 실제로 위 방식으로 찾아갔는지를 판단하기 어렵다. 이 논문에서는 대략 다음 세 가지 관찰을 함께 본다.

1. **자연스러운 텍스트에서 어디를 보고 어떤 점수를 올리는지.** 해리 포터 첫 문단에 대한 시각화에서는 여러 head의 attention weight에 source 위치의 Value 벡터 크기를 곱했다. 어떤 위치를 많이 보더라도 옮기는 벡터의 크기가 작을 수 있기 때문이다. 저자들은 같은 문단의 몇 구간에서 Induction Head `1:8`이 주목한 위치와, 그 head가 실제 다음 토큰의 logit에 기여한 값도 따로 보여준다.
2. **무작위 토큰을 반복해도 같은 패턴이 나타나는지.** 어휘에서 균등하게 뽑은 토큰 시퀀스를 세 번 반복해 넣었다. 예를 들어 $[A][B][C][A][B][C][A][B][C]$라면, 두 번째 $A$ 위치에서 첫 번째 반복 구간의 $B$를 가리키는지 보는 식이다. 토큰 사이에 일반적인 언어 규칙이 없어도, 앞에 나온 순서를 참고해 다음 토큰을 복사하는 패턴을 관찰할 수 있었다. Attention 그림에서 반복 간격만큼 떨어져 보이는 띠를 보면 이 동작을 이해하기 쉽다.
3. **가중치에도 이 설명과 맞는 구조가 있는지.** 뒤쪽 head가 읽은 토큰의 점수를 올리는 OV 구조와, 앞쪽 head가 옮겨 놓은 이전 토큰의 정보를 현재 토큰과 맞춰보는 QK 구조가 함께 있어야 한다. 저자들은 두 행렬의 eigenvalue 요약 지표를 봤을 때, 지목한 Induction Head들이 두 성질 모두에서 강하게 나타남을 확인했다. 이 지표는 후보를 찾는 단서이고, 앞의 문맥 실험과 함께 봤을 때 어떤 회로인지 더 구체적으로 해석할 수 있다.

![가로축의 OV 복사 지표와 세로축의 K-composed QK 매칭 지표가 모두 높은 곳에 Induction Head가 모인 산점도](paper-figures/induction-qk-ov.svg "Induction Head의 OV와 QK 고윳값 지표 · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#checking-the-mechanistic-theory)

반복 입력은 원문에서 head와 토큰을 직접 선택해 볼 수 있다. 앞에서 나온 같은 토큰의 바로 다음 위치로 시선이 이어지는지 먼저 확인해 보면 좋다. 반복 구간 사이의 비스듬한 띠가 한 칸 밀려 나타나는 이유다. 원문 실험의 `<START>`에서 대기하는 head가 강한 attention weight를 보일 때도, 그 위치의 Value 크기를 곱하면 실제로 이동하는 벡터가 작은 경우를 구별할 수 있다. [원문 인터랙티브 그림 · 무작위 토큰 반복](https://transformer-circuits.pub/2021/framework/index.html#Paper1_AttentionMulti_333e578) · [원문 인터랙티브 그림 · 일반 텍스트](https://transformer-circuits.pub/2021/framework/index.html#Paper1_AttentionMulti_4749b2c)

한 가지 읽을 때 주의할 점이 있다. 원문에 있는 Q/K/V-Composition 그림은 행렬 곱의 Frobenius norm을 계산하는 과정에 오류가 있어서 저자들이 뒤에 정정했다. 수정된 그림에서도 Previous-token Head의 K-Composition은 중요하게 남았다. 추가로 두 Induction Head가 직전의 여러 토큰을 참고하는 다른 head와도 연결되는 것이 보인다. 위의 $[A][B]\ldots[A]$ 예시를 최소 회로로 잡아 두면, 수정된 그림에서 여기에 어떤 경로가 더 붙었는지 살펴볼 수 있다. [분석에 사용된 시각화](https://transformer-circuits.pub/2021/framework/index.html#analyzing-a-two-layer-model) · [저자 정정 및 수정된 그림](https://transformer-circuits.pub/2021/framework/index.html#comment-errata)

![Q-Composition, K-Composition, V-Composition을 정정 전과 후로 비교한 원문 그림](paper-figures/composition-erratum.svg "저자 정정 그림. 위쪽은 기존 결과, 아래쪽은 수정된 결과 · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#comment-errata)

***

## Term Importance Analysis

이쯤에서 나는 한 가지가 더 궁금했다. 가중치 수준에서 연결이 보인다고 해도, 그 경로가 실제로 모델 성능에 얼마만큼 중요한지는 어떻게 알까? 저자들이 본 2-layer 모델에서는 두 head가 차례로 **Value**를 읽어 연결되는 항이 눈에 띄게 많지는 않았다. 다만 그런 경로 하나하나가 작더라도, 모두 더하면 모델의 예측에 영향이 있을 수 있다.

보통의 head ablation에서는 특정 head의 출력을 0으로 바꿔볼 수 있다. 그런데 가령 앞쪽 head를 통째로 없애면, 그 출력을 뒤쪽 head가 Value로 읽는 효과 외에 Key나 Query로 읽는 효과도 달라질 수 있다. 게다가 **두 head를 거치는 경로만**은 모델을 실행했을 때 이름이 붙은 별도의 activation으로 바로 꺼낼 수 없다. Residual Stream에 이미 여러 결과가 더해져 있기 때문이다.

이 문제를 풀기 위해 저자들은 원래 모델을 실행해서 **Attention Pattern을 먼저 기록한 뒤 고정**한다. 그 상태에서 head가 써 넣는 출력만 바꾸면서 평가한다.

1. **0차 경로.** 각 head가 계산한 출력은 따로 저장하되, 실제 Residual Stream에는 0을 더한다. 그러면 최종 logit에는 Direct Path만 들어간다.
2. **1차까지의 경로.** 다음 실행에서는 head가 계산한 값을 즉시 더하는 대신, 직전 실행에서 저장해 둔 head의 값을 더한다. 직전 실행에서 각 head는 임베딩을 바탕으로 값을 계산했으므로, 지금 logit에는 Direct Path와 head 하나를 거친 항들이 들어간다. 현재 실행에서 새로 계산한 값은 다시 따로 저장한다.
3. **2차까지의 경로.** 다시 실행해 직전에 저장한 값을 사용하면, 이제 뒤쪽 head가 앞쪽 head의 기여를 읽은 항까지 logit에 들어간다. 2-layer에서는 여기까지가 가능한 두 head의 연쇄다.

각 단계에서 다음 토큰을 예측한 loss를 비교하면, head를 두 개 거치는 경로까지 추가했을 때 loss가 얼마나 줄었는지 볼 수 있다. 논문의 그림에서 Direct Path는 균등하게 예측할 때보다 loss를 약 1.8 nats 줄였다. 그 위에 head 하나를 거치는 항들을 전부 더했을 때는 5.2 nats, 두 head가 차례로 Value를 전달하는 경로까지 더했을 때는 0.3 nats가 추가로 줄었다. Nats는 자연로그를 사용한 loss의 단위다. 이 모델에서 **2차 V-Composition 경로의 추가 기여가 작았다**는 건 이 차이를 말한다.

![Direct Path, 개별 Attention Head, Virtual Attention Head 순으로 추가했을 때의 손실 개선을 비교한 원문 표](paper-figures/term-importance.svg "경로 차수에 따른 추가 손실 감소 · Elhage 외, 2021")

[원문 그림 보기](https://transformer-circuits.pub/2021/framework/index.html#term-importance-analysis)

두 번째 층의 head가 여전히 이전에 본 $B$를 잘 찾아간다. ==**실험을 시작하기 전에 K-Composition이 반영된 Attention Pattern을 이미 고정했다.**== 실험 내내 두 번째 층의 head는 원래 모델이 골랐던 위치를 보고 있었다. 그러므로 이 실험에서 loss 차이가 작다는 결과는 **OV를 두 번 거치는 경로의 추가 기여**에 관한 것이다. 앞쪽 head가 뒤쪽 head에게 어디를 봐야 하는지 알려준 효과를 측정하려면, 같은 입력에서 **그 head가 Key 경로에 써 넣은 성분을 바꾸고 Attention Pattern을 다시 계산**하는 개입이 필요하다. [원문 두 그래프 · Term Importance Analysis](https://transformer-circuits.pub/2021/framework/index.html#term-importance-analysis)

저자들은 1차 항을 층별로 나눈 그래프도 보여준다. 이 모델에서 Direct Path와 2층 head의 항이 이미 들어 있을 때 1층의 1차 항을 추가한 개선량은 약 0.05 nats였다. Direct Path만 들어 있을 때는 1층 항의 개선량이 약 1.3 nats였다. 이렇게 **무엇을 이미 포함했는지에 따라 달라지는 숫자**를 층 전체의 중요도 순위처럼 읽으면, 1층이 만들어 준 K-Composition까지 작다고 착각하기 쉽다. 실험을 읽을 때는 비교한 두 조건과 고정한 값을 같이 적어두는 것이 좋다.

***

## Where Does This Leave Us?

논문 초반에 나온 질문으로 다시 돌아가보자. 작은 Transformer에서 토큰이 어디에 attention하는지 보이는 것과, 왜 그 위치를 보며 읽은 결과가 예측에 어떻게 기여하는지 설명하는 것 사이에는 꽤 큰 차이가 있다.

0-layer에서는 현재 토큰의 임베딩이 바로 logit으로 연결됐다. 1-layer에서는 앞의 토큰을 읽어서 지금 예측을 바꾸는 경로가 새로 생겼다. 2-layer의 최소 Induction 회로에서는 첫 층의 head가 앞 토큰 정보를 옮겨 둔 덕분에, 두 번째 층의 head가 **어느 위치를 읽을지 결정하는 방식 자체**가 바뀌었다. 나는 이 마지막 차이가 이 논문에서 제일 오래 남는 부분이라고 생각한다. 첫 번째 head만 떼어 놓고 보면 바로 앞 토큰을 옮기는 단순한 일인데, 그 결과를 두 번째 head가 Key로 읽었을 때 입력 안에서 패턴을 찾아 이어가는 계산이 된다.

물론 실제 규모의 Transformer에서 같은 방식으로 모든 경로를 전개해서 확인하기는 어렵다. 여기서는 MLP를 제거했고, 가짓수가 적은 작은 모델을 중심으로 분석했다. 층이 많아지면 가능한 경로도 빠르게 늘어난다. 또 실제 모델의 Layer Normalization에는 입력에 따라 바뀌는 스케일이 있어, Attention Pattern만 고정했다고 단순화한 식처럼 모든 경로를 하나의 고정된 선형식으로 비교할 수는 없다. 이 논문의 장점은 어떤 패턴을 설명하고 싶을 때부터 출발점을 좁힐 수 있는 데에 있다고 본다. [Where Does This Leave Us?](https://transformer-circuits.pub/2021/framework/index.html#where-does-this-leave-us) · [Handling Layer Normalization](https://transformer-circuits.pub/2021/framework/index.html#handling-layer-normalization)

### Attention-only 밖으로 나가면

논문 부록에는 MLP가 들어왔을 때도 살펴볼 수 있는 지점이 나온다. **MLP에 들어가기 전의 값**은 Residual Stream에 입력 행렬을 곱해서 얻는다. 앞선 attention 경로를 전개하고 이 입력 행렬까지 곱하면, 어느 head가 옮긴 토큰의 정보가 어떤 neuron의 **pre-activation**에 기여했는지 볼 수 있다. MLP의 활성화 함수인 GeLU를 통과하면 입력 변화에 대한 출력 변화는 비선형이다. 그래서 실제로 어떤 입력에서 neuron이 활성화되는지 관찰하고, 그 결과가 어느 방향으로 다시 Residual Stream에 써지는지 확인해야 한다.

여기서는 ‘neuron 하나가 개념 하나를 표현할 것’이라고 가정하기가 어렵다. 원문 저자도 여러 입력에 대한 가설을 만들기까지가 MLP에서 특히 힘들었다고 적었다. 나중에 같은 연구진은 **토큰 단위 행렬에서 찾던 복사나 매칭을 feature 방향 사이의 관계로 옮겨 볼 수 있다**고 이 작업을 다시 설명했다. 두 글을 같이 읽으면 왜 2021년 글이 토큰과 eigenvalue부터 봤는지 이해하기 쉽다. 당시 가중치에서 바로 계산할 수 있는 구체적인 대상을 골라서, 먼저 확인해 볼 수 있는 회로 가설을 세운 것이다. [원문 부록 · MLP Layers](https://transformer-circuits.pub/2021/framework/index.html#mlp-layers) · [2025년 후속 해설 · Revisiting a Mathematical Framework with the Language of Features](https://transformer-circuits.pub/2025/july-update/index.html#math)

전에 Safety Head 논문을 리뷰할 때는 어떤 head를 바꿨더니 응답이 달라졌는가에 관심을 두었다. 이번 글을 읽고 보니 그 다음 질문이 조금 더 구체적으로 잡힌다. 그 head는 어느 위치를 읽고 있었을까? 읽어 온 결과는 어떤 토큰의 점수를 움직였을까? 앞쪽 구성요소가 그 위치를 찾아가는 데에 관여했을까? 답을 구하려면 따로 실험을 해야 하지만, 세 질문이 각각 모델의 어느 계산을 보고 있는지는 이제 설명할 수 있다. [이전에 쓴 Safety Head 리뷰](https://chipkkang9.github.io/posts/PaRev-On-the-Role-of-Attention-Heads-in-Large-Language-Models-Safety/)

처음에 끝까지 쓸 수 있을지 걱정된다고 적었는데, 마지막은 다시 $(A,B)$ 두 토큰의 예시로 돌아가보겠다. 앞에 나온 $A$는 $B$가 있던 위치를 **찾는 데** 쓰이고, 앞에 나온 $B$는 다음 토큰 후보 $B$의 logit을 **높이는 데** 쓰인다. 앞으로 다른 Attention Head를 볼 때에도 일단 이 둘부터 나눠서 확인해보고 싶다.

### 참고 자료

1. [A Mathematical Framework for Transformer Circuits 원문](https://transformer-circuits.pub/2021/framework/index.html)
2. [논문에 딸린 문제 세트 · Transformer Circuits Exercises](https://transformer-circuits.pub/2021/exercises/index.html)
3. [후속 연구 · In-Context Learning and Induction Heads](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html)
