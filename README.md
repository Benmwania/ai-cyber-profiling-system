# AI Cyber Profiling System

A comprehensive AI-powered system for cyber criminal profiling and investigation management.

## Features

- **AI-Powered Criminal Profiling**: Machine learning models for threat assessment
- **Evidence Analysis**: Digital evidence processing and analysis  
- **Role-Based Dashboard**: Custom interfaces for Investigators, Forensic Experts, Analysts, and Admins
- **Real-time Analytics**: Live dashboard with case statistics and AI performance
- **Workflow Management**: Complete case management from evidence collection to profile generation

## Tech Stack

### Backend
- Django & Django REST Framework
- JWT Authentication
- SQLite Database
- AI/ML Integration

### Frontend
- React with TypeScript
- Tailwind CSS
- Axios for API calls
- Role-based access control

## Setup

### Backend
```bash
cd ai-cyber-profiling-system
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver
