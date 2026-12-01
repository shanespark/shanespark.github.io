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

# 1. Why Multi-Agent and its Security?

최근 AI 시스템은 여러 Agent가 계획, 실행, 도구 사용, 기억, 조정 등으로 역할을 나누어 길거나 복잡한 작업을 수행하도록 발전해왔다.

AI의 능력이 증가함에 따라, Agent를 보호하기 위한 보호기법도 함께 발전했지만, 개별 Agent는 안전하다 하더라도
