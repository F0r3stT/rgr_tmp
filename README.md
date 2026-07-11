Fire Safety Management System

A full-stack web application for managing fire safety monitoring, alerting, and incident tracking. Built as a hands-on project to practice production-style development: from database design and API implementation to deployment, monitoring, and automated UI testing.

Overview

The system tracks fire safety sensor/device status, generates and displays real-time alerts, and provides a dashboard for monitoring the state of a facility. It was designed to reflect real-world monitoring workflows, with an emphasis on reliable alerting and observability.

Tech Stack

Frontend


React


Backend


Node.js / Express


Database


PostgreSQL


Testing


Selenium (JavaScript) — automated UI tests covering core flows (login, alert generation/display)


Monitoring


Grafana dashboards and alerting rules for tracking system health and metrics


Infrastructure


Deployed on a remote Linux server


Features


1. Real-time notification system — generates and displays fire safety alerts, including a randomized test-alert feature for validating the alerting pipeline end-to-end
2. Monitoring dashboards — Grafana-based visibility into system and container health
3. User authentication — login flow covered by automated UI tests
4. PostgreSQL-backed data layer — persistent storage for devices, alerts, and incident data
5. Automated testing — Selenium-based test suite for critical user flows
6. Architecture documentation — system design docs adapted to the fire safety domain


                                    └─────────────┘

Getting Started

Prerequisites


Node.js (v16+ recommended)
PostgreSQL
npm or yarn


Installation

bash# Clone the repository
git clone https://github.com/F0r3stT/fire-safety-project.git
cd fire-safety-project

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install

Environment Setup

Create a .env file in the server directory with your database and app configuration:

envDATABASE_URL=postgres://user:password@localhost:5432/fire_safety_db
PORT=5000

Running Locally

bash# Start the backend
cd server
npm start

# In a separate terminal, start the frontend
cd client
npm start

The app will be available at http://localhost:3000.

Testing

Automated UI tests are written with Selenium (JavaScript) and cover login and alert generation/display flows.

bashcd tests
npm install
npm run test

Deployment

The application is deployed on a remote Linux server, with the frontend configured to communicate with the backend via a dedicated API URL and PostgreSQL running with its own authenticated user/role setup.

Roadmap


 Expand automated test coverage to additional flows
 Add role-based access control
 CI/CD pipeline for automated deployment
