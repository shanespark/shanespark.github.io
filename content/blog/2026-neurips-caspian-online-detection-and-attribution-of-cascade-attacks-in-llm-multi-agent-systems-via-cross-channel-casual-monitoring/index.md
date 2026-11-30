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

하지만 보안적 측면에서 보자면, Single-Agent System은 isolated hallucination이나 prompt injection 공격에 취약한 반면, MAS는 Cascade Attack(연쇄 공격)에 취약하다.

> [!NOTE] 🤔 What is the Cascade Attack?
> 하나의 Agent에 주입된 공격이 다른 Agent들과 발화 turn을 가로질러 전파, 증폭 및 자기 강화되는 것을 의미하는 공격으로, **Abrupt Cascades**(**급격한 연쇄 공격**)과 **Gradual Cascades**(**점진적 연쇄 공격**)이 있다.
>
> - **Abrupt Cascades**
>     - 강력한 증폭(amplification)과 동기화가 단일 상호작용 턴 내에서 즉각적인 시스템 전반의 결합을 생성
> - **Gradual Cascades**
>     - 지속적 메모리 재사용, tool artifact 전파 및 slow semantic drift를 통해 국소적으로 무해한 영향이 여러 턴에 걸쳐 축적
