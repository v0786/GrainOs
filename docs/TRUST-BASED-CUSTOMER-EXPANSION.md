# GrainOS — Trust-Based Customer Expansion Policy

Owner direction: 2026-12-25. Use this document as a business RAG source and future implementation requirement.

## Core rule
Demand first, procurement second. Establish trust with three successful shipments to each individual family before proactively approaching that family for remaining household ration requirements. Exclude rice and dal from the additional-category survey; existing orders continue normally.

## Lifecycle
1. First shipment: establish quality.
2. Second shipment: demonstrate reliability.
3. Third shipment: establish repeat trust.
4. After three successful shipments: unlock voluntary expansion survey and approach family.
5. Aggregate additional requirements by society, negotiate supplier quotations, confirm prices and customer orders, secure payment assurance, then procure and deliver.

A successful shipment is delivered, payment settled, and without unresolved quality or quantity complaints. Track independently per family; do not double-count shipments. Pause expansion outreach while complaints remain unresolved.

## Expansion categories
Flour (atta, maida, besan, rava), oils (groundnut, sunflower, mustard, soybean), whole and ground spices (jeera, dhaniya, haldi, mirchi), sugar, salt, jaggery, millets (jowar, bajra, nachni), breakfast essentials (poha, sabudana, oats), dry fruits. Avoid duplicate requests for already supplied categories. No rice or dal in expansion survey.

## Procurement controls
No speculative inventory. Respect society minimum of 25 families or an approved minimum viable quantity; verify supplier reliability, quality, applicable compliance, positive contribution margin and payment assurance before purchasing. Preserve existing seven-day order cycle and order-lock rules; remedy defective, damaged or incorrect supplies.

## Future software and RAG requirements
Track per-family successful shipment count, eligibility, consent, survey responses, category adoption, aggregated demand, supplier quotations, order confirmation, payment and delivery. Trigger eligible outreach via WhatsApp/admin dashboard only with appropriate consent and opt-out controls; deduplicate outreach. Measure repeat orders, average order value, retention and contribution margin. RAG responses must distinguish collected interest from confirmed orders and verified facts from projections.

## Owner-approved exception: reactive expansion (2026-12-25)
The three-shipment gate restricts proactive outreach, not voluntary customer requests. Accept unsolicited additional-product requirements from day one, including rice or dal if not currently supplied; their exclusion applies only to the proactive expansion survey. Requirement submission is nonbinding and is not an order or availability promise.

Maintain catalogue statuses Available, On demand (subject to verification), and Coming soon (interest only). Provide a Request Other Products option capturing product, brand, quantity, quality preference, expected price and frequency. Aggregate demand by society; retain insufficient or unverified demand in a pending pool. For viable quantities, verify supplier, quality, compliance, logistics and positive contribution margin, quote final prices, obtain confirmed orders and payment assurance, then permit controlled trial procurement. Evaluate repeat successful trials before permanent category launch. No speculative inventory or premature commitments.

Demand Intelligence Engine (future software): rank unavailable requested products, count interested families, aggregate quantities, estimate recurring demand separately from confirmed orders, track supplier quotes, expected contribution margins, pending requirements and expansion opportunities. Support request status and customer notifications with consent. Do not bypass procurement controls or the proactive three-shipment gate. This policy is documentation only; no automation is operational.

## Scope
Documentation only. Preserve existing P00–P09 roadmap and task IDs. No application implementation or claim that automation is operational. Trust before expansion; profitability before scale.
