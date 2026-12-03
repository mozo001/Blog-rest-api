# Blog & Account REST API

A production-ready RESTful backend built with **Django 6.1**, **Django REST Framework**, **SimpleJWT**, **PostgreSQL**, and **Docker**. It provides email-first user authentication with 6-digit OTP verification, strict 2-hour JWT session lifetimes, role-based user accounts, automatic unique slug generation for blog posts, like/dislike toggling, nested comments, N+1 query elimination, and interactive OpenAPI 3 documentation via **drf-spectacular**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Architecture](#project-architecture)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Environment Configuration](#environment-configuration)
  - [Running with Docker Compose (Recommended)](#running-with-docker-compose-recommended)
  - [Running Locally Without Docker](#running-locally-without-docker)
- [API Documentation](#api-documentation)
- [API Endpoints Reference](#api-endpoints-reference)
  - [Authentication & Account (`/api/account/`)](#authentication--account-apiaccount)
  - [Blog, Likes & Comments (`/api/blog/`)](#blog-likes--comments-apiblog)
- [Authentication & Security Design](#authentication--security-design)
- [Database & Query Optimization (N+1 Prevention)](#database--query-optimization-n1-prevention)
- [Useful Management Commands](#useful-management-commands)
- [Production Deployment Checklist](#production-deployment-checklist)

---

## Features

- **Custom Email User Model (`account.User`)**: Authenticates via `email` instead of `username`, supporting `USER`, `AUTHOR`, and `ADMIN` roles.
- **Email OTP Verification Flows**:
  - Account registration with 6-digit expiring OTP verification (`10-minute` TTL).
  - Passwordless email OTP login (`request-otp` + `verify-otp`).
  - Self-service password reset via email OTP.
  - Automatic invalidation of prior unused OTPs upon new code generation.
- **JWT Authentication (2-Hour Session Policy)**:
  - Stateless `Bearer` authentication via `djangorestframework-simplejwt`.
  - Both `access` and `refresh` tokens expire after **2 hours** (`ACCESS_TOKEN_LIFETIME = 2h`, `REFRESH_TOKEN_LIFETIME = 2h`) with refresh rotation disabled to enforce a strict 2-hour login window.
- **Blog Management (`blog.Blog`)**:
  - Automatic collision-safe unique `slug` generation on save (`my-post`, `my-post-1`, etc.).
  - Slug-based detail retrieval, update, and deletion (`/api/blog/blogs/<slug>/`).
  - Author-level write protection (`IsAuthorOrReadOnly`).
- **Reactions & Comments (`blog.Like`, `blog.Comment`)**:
  - Idempotent like/dislike upsert (`update_or_create`) preventing duplicate vote errors.
  - Authenticated commenting with automatic author attribution.
- **N+1 Query Elimination**:
  - Uses `select_related`, custom `Prefetch` querysets, and conditional SQL `annotate` aggregations (`Count` + `Q` with `distinct=True`) to keep query counts constant regardless of result size.
- **Interactive OpenAPI 3 Docs**:
  - Auto-generated schema, **Swagger UI**, and **ReDoc** powered by `drf-spectacular`.
- **Containerized PostgreSQL Stack**:
  - Multi-container `docker-compose.yml` running PostgreSQL 17 with persistent volume storage and health checks alongside the Django application.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Language** | Python 3.14 |
| **Web Framework** | Django 6.1 |
| **API Toolkit** | Django REST Framework |
| **Authentication** | `djangorestframework-simplejwt` (JWT Bearer) |
| **API Documentation** | `drf-spectacular` (OpenAPI 3 / Swagger UI / ReDoc) |
| **Database** | PostgreSQL 17 (`psycopg[binary]`) |
| **Email Transport** | Django 6.1 `MAILERS` (`smtp.EmailBackend`) |
| **Containerization** | Docker & Docker Compose v5 |

---

## Project Architecture

```text
blog-rest-api/
├── account/                    # Custom user model, OTP verification, and JWT auth endpoints
│   ├── migrations/
│   ├── admin.py
│   ├── models.py               # User, UserManager, EmailOTP
│   ├── serializers.py          # Registration, OTP verification, login, password reset
│   ├── urls.py                 # /api/account/* routes
│   └── views.py
├── blog/                       # Blog posts, slugs, reactions, and comments
│   ├── migrations/
│   ├── admin.py
│   ├── models.py               # Blog (with unique slug), Like, Comment
│   ├── permissions.py          # IsAuthorOrReadOnly object permission
│   ├── serializers.py          # BlogSerializer, LikeSerializer, CommentSerializer
│   ├── urls.py                 # /api/blog/* routes
│   └── views.py                # Optimized querysets (select_related / prefetch_related / annotate)
├── src/                        # Project configuration
│   ├── settings.py             # Environment-driven config, MAILERS, SIMPLE_JWT, SPECTACULAR_SETTINGS
│   ├── urls.py                 # Root URL routing + OpenAPI schema/docs endpoints
│   ├── asgi.py
│   └── wsgi.py
├── .dockerignore
├── .env                        # Local environment variables (excluded from Git)
├── docker-compose.yml          # PostgreSQL + Django multi-service orchestration
├── Dockerfile                  # Python 3.14-slim container build definition
├── manage.py
└── requirements.txt# Blog-rest-api
