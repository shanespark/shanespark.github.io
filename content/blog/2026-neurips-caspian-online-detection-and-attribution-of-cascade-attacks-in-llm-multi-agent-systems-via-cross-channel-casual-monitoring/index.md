---
title: '[NeurIPS, 2026] CASPIAN: Online Detection and Attribution of Cascade Attacks in LLM Multi-Agent Systems via Cross-Channel Casual Monitoring'
card_image: CASPIAN.png
category: ''
keyword: Kavana Venkatesh et al.
date: 2026-11-30
topic: Paper Review
summary: ''
draft: true
authors:
  - me
math: true
toc: true
---

> [!PAPER] [CASPIAN: Online Detection and Attribution of Cascade Attacks in LLM Multi-Agent Systems via Cross-Channel Casual Monitoring](<https://openreview.net/pdf/9de5114cec4309cc310c56e26e854a88f1687957.pdf>)

## 한 줄 요약

LLM 기반 Multi-Agent System에서 발생하는 Cascade Attack을 실시간 탐지하고 분석하는 프레임워크 CASPIAN을 제안하며, 이는 에이전트 간 통신, 메모리, 도구 사용, 실행 정보를 포함한 다중 채널에서 발생하는 통신을 모니터링하여 시스템 수준의 이상 징후를 조기에 포착한다.

***

# 1. Introduction

LLM Agent 개념이 등장하면서 에이전트들이 협업하는 Multi-Agent System으로 발전하여 여러 영역에서 활용되고 있다.

하지만 보안적 측면에서 보자면, Single-Agent System은 isolated hallucination이나 prompt injection 공격에 취약한 반면, MAS는 ==**Cascade Attack(연쇄 공격)**==에 취약하다.

> [!NOTE] 🤔 What is the Cascade Attack?
> 하나의 Agent에 주입된 공격이 다른 Agent들과 발화 turn을 가로질러 전파, 증폭 및 자기 강화되는 것을 의미하는 공격으로, **Abrupt Cascades**(**급격한 연쇄 공격**)과 **Gradual Cascades**(**점진적 연쇄 공격**)이 있다.
>
> - **Abrupt Cascades**
>     - 강력한 증폭(amplification)과 동기화가 단일 상호작용 턴 내에서 즉각적인 시스템 전반의 결합을 생성
> - **Gradual Cascades**
>     - 지속적 메모리 재사용, tool artifact 전파 및 slow semantic drift를 통해 국소적으로 무해한 영향이 여러 턴에 걸쳐 축적

기존 방어 기법들 중, Semantic guardrail, LLM 기반 판정 방법([LlamaFirewall](https://www.semanticscholar.org/paper/LlamaFirewall%3A-An-open-source-guardrail-system-for-Chennabasappa-Nikolaidis/07734909a75edc13eb838d9f83b52dcc1ea06e64), [JailGuard](https://www.semanticscholar.org/paper/JailGuard%3A-A-Universal-Detection-Framework-for-on-Zhang-Zhang/03dbfd3c517c8d834fbbc57be09502c84b5ba9ce), [PromptArmor](https://www.semanticscholar.org/paper/PromptArmor%3A-Simple-yet-Effective-Prompt-Injection-Shi-Zhu/560fc5db493c20f788c7d0a80e0e3a5c1ca1b200) 등)은 주로 발화 순서별 메시지 내용을 살펴보고, Graph 기반 방법들([G-Safeguard](https://www.semanticscholar.org/paper/PromptArmor%3A-Simple-yet-Effective-Prompt-Injection-Shi-Zhu/560fc5db493c20f788c7d0a80e0e3a5c1ca1b200), [Blindguard](https://www.semanticscholar.org/paper/BlindGuard%3A-Safeguarding-LLM-based-Multi-Agent-Miao-Liu/f583a040e8324257a993935122c7f1e274bdb20a) 등)은 대체로 communication graph에 집중한다. 이들은 external units(memory, tools, and execution interactions)를 아우르는 공격 전파와 시간에 따른 누적을 포착하기 어렵고, 기존 attribution 방식은 사후 분석에 치우쳐 실시간 대응에 제한이 있다.

따라서, 본 논문의 핵심 관점은 Cascade의 시작이 단순한 이상 메시지가 아닌, ==**시스템 내 영향 전파 구조가 바뀌는 현상**==이라고 본다. 이를 **(1) 영향력 증가(amplification)**, **(2) 전파 방식 간 결합 강화(synchronization)**, **(3) 여러 채널로의 확산(cross-channel propagation)**, **(4) 여러 turn에 걸친 지속성(persistence)**이라는 신호로 설명한다.

<figure><img src="Overview%20of%20CASPIAN.png" alt=""><figcaption>Fig 1. Overview of CASPIAN</figcaption></figure>

논문에서 제안하는 CASPIAN은, 위와 같은 동적인 인과 구조를 online으로 추정하고, spectral 신호를 모니터링하여 Abrupt Cascade와 Gradual Cascade를 탐지한다. 이후에는 저장된 영향 정보를 이용해 cascade의 origin, bridge, amplifier와 주요 전파 경로를 추정한다.

***

# 2. Background

### 

### 2.1 Cascade Failures in LLM-MAS
