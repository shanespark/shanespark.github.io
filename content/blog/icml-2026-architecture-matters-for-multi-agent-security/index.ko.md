---
title: '[ICML, 2026] Architecture Matters for Multi-Agent Security'
card_image: Architecture Mattrers for Multi-Agent Security.png
category: ''
keyword: ''
date: 2026-12-01
topic: Paper Review
summary: ''
draft: true
authors:
  - me
math: true
toc: true
---

Multi-Agent System(MAS)이란, 논문마다의 정의가 조금씩 다르지만 주로 ==**둘 이상의 LLM Agent가 서로 협력하거나 정보를 주고받으며 작업을 수행하는 시스템**==을 의미한다. 

대표적으로 [CAMEL-AI](https://www.camel-ai.org/)를 들 수 있고, CodeX, Claude에게 작업을 요청하면 Subagent를 호출하여 작은 작업들을 처리하는 것도 일종의 MAS라고 볼 수도 있다. 이 논문은 이 MAS에서 가질 수 있는 여러 Architecture가 보안에 있어 중요함을 평가를 통해 보이는 논문이다.

> [!PAPER] [Architecture Matters for Multi-Agent Security](<https://icml.cc/virtual/2026/poster/64792>)

Ben Hagag et al. · Carnegie Mellon University · 2026년 7월 9일

***

# 1. What Architecture means?

![](Figure%201.png "Architecture flips refusal behavior on the same task")

최근 AI 시스템은 여러 Agent가 계획, 실행, 도구 사용, 기억, 조정 등으로 역할을 나누어 길거나 복잡한 작업을 수행하도록 발전해왔다.

AI의 능력이 증가함에 따라 Agent를 보호하기 위한 보호기법도 함께 발전했지만, 개별 Agent는 안전하다 하더라도 Agent 간의 대화로 인해 작업을 수행하는 시스템이라는 특징 자체에서 오는 문제점이 바로 MAS에서의 risk이다.

이 지점이 논문에서 포착한 중심 문제의식인데, ==**시스템 자체의 보안성이 개별 요소의 합산이나 유지로 보장되지 않는다**==는 것이다. 개별 모델이 유해한 응답을 잘 거절하더라도, MAS에서 보다 작은 task로 파편화되어 배분되면 각 에이전트는 전체 목적을 모른 채 task를 수행할 수 있다는 것이다.

비록 최근 연구들에서는 MAS라는 시스템에 대한 관심도가 높아지고 있지만, 이 MAS에 대한 보안성을 보장하기 이전에 그 시스템의 보안성을 평가하는 도구가 미비한 실정임을 지적한다. 따라서 이 연구에서는 **역할 전문화(role specialization)**, **통신 구조(communication topology)**, **메모리 가시성(memory visibility)** 이라는 MAS만의 세 가지 속성(dimension)에 집중하여 다음과 같은 기여를 한다.

1. **표준화된 오용(misuse) 관련 벤치마크의 MAS 환경 적용**
2. **MAS 구조로부터 발생하는 보안성 효과를 실험적 특징화**
3. **보안과 성능 사이의 Tradeoff를 종합 측정**

***

# 2. MAS Security and Defense Evaluation of MAS

LLM 혹은 Single-Agent 시스템을 대상으로 발생하는 공격은 direct/indirect prompt injection, tool misuse, memory poisoning과 같은 형태로 발생하며 이를 평가하기 위한 benchmark나 기법들이 많이 연구되어왔다.

하지만, single-agent 환경이 multi-agent가 되며 시스템의 취약성이 서로 다른 차원에 있다고 이야기한다.

## 2.1 Multi-Agent Security
