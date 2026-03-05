# EventFlow – Event-Driven Microservices Platform

## 📌 Overview

EventFlow is a microservices-based event processing system built to simulate real-world scalable backend architecture using an API Gateway and Kafka for asynchronous communication.

The system demonstrates how distributed applications handle high traffic using decoupled services, centralized routing, and event-driven processing.

This project focuses on backend system design, scalability, and service communication patterns.

---

## 🚩 Problem Statement

Traditional architectures rely heavily on synchronous REST calls between services. As systems scale, this can lead to:

- Tight coupling between services
- Increased latency from chained API calls
- Reduced fault tolerance
- Performance bottlenecks under load

EventFlow addresses these challenges using an API Gateway and Kafka-based event streaming.

---

## 🏗️ Architecture

### Core Components

- API Gateway
- Event Producer Service
- Event Consumer Service
- Analytics / Storage Service
- Kafka Broker
- PostgreSQL
- Redis

### 🔄 Request Flow

1. Client sends request to API Gateway
2. Gateway authenticates (JWT), validates request, and rate-limits traffic
3. Event Producer publishes event to Kafka topic
4. Consumer Service processes event asynchronously
5. Data is stored in PostgreSQL
6. Analytics APIs return aggregated insights over REST and gRPC

Heavy processing is handled asynchronously to keep APIs responsive.

```text
Client
  |
  v
API Gateway (Express)
  |  \----> Analytics Service (gRPC + REST)
  |
  v
Producer Service (Express)
  |
  v
Kafka Topic (events.raw)
  |
  v
Consumer Service
  |
  v
PostgreSQL
```

---

## ✨ Key Features

### 1️⃣ Custom API Gateway

- Centralized routing
- JWT-based authentication
- Request validation
- Rate limiting (Redis)
- Structured logging

Prevents direct exposure of internal services and simplifies client interaction.

### 2️⃣ Kafka-Based Asynchronous Communication

- Producer publishes events to Kafka topics
- Consumers subscribe and process events independently
- Enables loose coupling between services
- Supports high-throughput event ingestion

### 3️⃣ Event-Driven Processing

- Heavy operations are queued
- Consumers process events in the background
- APIs remain responsive under load

### 4️⃣ Scalable Microservice Design

Each service has a single responsibility:

- **Gateway** → Routing & Security
- **Producer** → Event Publishing
- **Consumer** → Event Processing + Persistence
- **Analytics** → Data Aggregation & Query (REST + gRPC)

Services can scale independently.

---

## 🛠️ Tech Stack

- Node.js
- Express
- Apache Kafka
- PostgreSQL
- Redis (Rate Limiting)
- JWT Authentication
- gRPC (`@grpc/grpc-js`)
- Docker (Containerization)

---

## ⚙️ Environment Variables

> As requested, environment configuration is documented here (no `.env.example` file).

| Variable | Description | Default used in code/compose |
|---|---|---|
| `PORT` | HTTP port of each service | Gateway `3000`, Producer `3001`, Analytics `3003` |
| `GRPC_PORT` | gRPC port for analytics service | `50051` |
| `PRODUCER_URL` | Gateway target URL for producer service | `http://producer-service:3001` |
| `KAFKA_BROKERS` | Kafka bootstrap brokers | `kafka:9092` |
| `KAFKA_TOPIC` | Topic for raw events | `events.raw` |
| `KAFKA_GROUP_ID` | Consumer group id | `eventflow-consumers` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://eventflow:eventflow@postgres:5432/eventflow` |
| `REDIS_URL` | Redis connection URL | `redis://redis:6379` |
| `JWT_SECRET` | Secret for JWT sign/verify | `super-secret-for-dev` (compose) |
| `GRPC_ANALYTICS_HOST` | Gateway gRPC host for analytics service | `analytics-service:50051` |
| `LOG_LEVEL` | Logging verbosity | `info` |

---

## 🚀 Integration / Local Setup

### 1) Start all services

```bash
docker compose up --build
```

### 2) Generate a demo JWT token

```bash
curl -s -X POST http://localhost:3000/auth/token \
  -H 'Content-Type: application/json' \
  -d '{"userId":"resume-demo-user"}'
```

Copy the `token` from the response.

### 3) Publish an event through the gateway

```bash
curl -s -X POST http://localhost:3000/events \
  -H "Authorization: Bearer <TOKEN>" \
  -H 'Content-Type: application/json' \
  -d '{
    "eventType":"order_created",
    "source":"checkout-service",
    "payload":{"orderId":"ORD-1001","amount":2499,"currency":"INR"}
  }'
```

### 4) Fetch analytics summary

```bash
curl -s http://localhost:3000/analytics/summary \
  -H "Authorization: Bearer <TOKEN>"
```

---

## 🎯 Design Decisions

### Why API Gateway?

To centralize:

- Authentication
- Routing
- Logging
- Rate limiting

This mirrors production-grade backend systems.

### Why Kafka Instead of Direct REST?

Kafka enables:

- Asynchronous communication
- Service decoupling
- High throughput processing
- Independent service failure handling

### Why Event-Driven Architecture?

Event-driven systems:

- Scale more efficiently
- Improve responsiveness
- Increase fault tolerance
- Reduce synchronous bottlenecks

---

## 📚 Learning Outcomes

Through this project:

- Explored microservice communication patterns
- Implemented event streaming with Kafka
- Built a custom API Gateway
- Designed loosely coupled backend systems
- Applied scalable backend architecture principles

---

## 💼 Resume-Ready Bullets

- Designed and implemented an API Gateway (Express) with JWT auth, schema validation, Redis rate limiting, and centralized logging to secure and streamline microservice access.
- Built an event-driven pipeline using Kafka producers/consumers to decouple services and support asynchronous processing under load.
- Implemented background event processing with PostgreSQL persistence and analytics aggregation APIs via gRPC and REST.
- Containerized a multi-service architecture with Docker Compose, enabling local orchestration of Gateway, producer/consumer, Kafka, Redis, and PostgreSQL.

---

## 🚀 Future Improvements

- Add monitoring using Prometheus & Grafana
- Implement circuit breaker pattern
- Add retry mechanism and dead-letter queues
- Introduce distributed tracing
- Perform load testing and benchmarking

---

## 🧠 Conclusion

EventFlow is a backend architecture project designed to simulate scalable, event-driven systems using modern microservice patterns.

The focus of this project is system design, service decoupling, and asynchronous processing — not just API development.
