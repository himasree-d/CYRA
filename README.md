# CYRA — Real-Time Cognitive State Driven Adaptive Music System

CYRA is a research-driven adaptive music system that explores how music relates to human cognitive and emotional states. It combines self-reported emotional check-ins, audio-based valence and arousal prediction, goal-oriented music selection, and post-listening reflection.

The system goes beyond conventional music recommendation by considering the listener's current state, their desired cognitive goal, and their feedback after listening.

## Project Overview

**CYRA** investigates the following question:

*Can an intelligent system understand how music influences a person's cognitive state, recognise how the person reflects on that state, and adapt musical interventions accordingly?*

The project integrates machine learning, music information retrieval, cognitive-state modelling, and adaptive decision-making.

## Key Features

- **Emotional Check-in:** Record the listener's current pleasantness (valence) and energy (arousal).
- **Goal-Based Music Selection:** Select music based on the listener's desired state and cognitive goal.
- **Audio Analysis:** Estimate music valence and arousal using MERT embeddings and trained Ridge regression models.
- **Selective Adaptation:** Evaluate whether changing the music is appropriate or whether the system should abstain.
- **Music Library:** Analyse and save music entries.
- **Reflection and Journal:** Record post-listening feedback and track changes across sessions.
- **Research Dashboard:** Present experimental findings and research evidence from the project.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Machine Learning | PyTorch, Hugging Face Transformers, Scikit-learn |
| Audio Processing | Librosa |
| Data Processing | NumPy, Pandas, SciPy |
| Database | SQLite |
| Music Analysis | MERT-v1-95M embeddings |

## Repository Structure

```text
CYRA/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── api/
│   │   ├── types/
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── audio_predictor.py
│   │   ├── adaptation_engine.py
│   │   ├── research_loader.py
│   │   └── database.py
│   ├── models/
│   │   ├── valence_ridge.joblib
│   │   ├── arousal_ridge.joblib
│   │   └── model_config.json
│   └── requirements.txt
│
├── notebooks/
│   ├── Task1_DEAM_PMEmo_MERT.ipynb
│   ├── Task2_HKU956.ipynb
│   ├── Task3A_OSF_cognition.ipynb
│   └── Task4_selective_adaptation.ipynb
│
├── results/
│   ├── task1_deam_pmemo/
│   ├── task2_hku956/
│   ├── task3a_osf/
│   └── task4_selective_adaptation/
│
├── docs/
├── .gitignore
└── README.md
```

## Getting Started

### 1. Prerequisites

Install the following before running CYRA:

- Python 3.11 recommended
- Node.js and npm
- Git

Check your installations:

```bash
python3 --version
node --version
npm --version
```

### 2. Clone the Repository

```bash
git clone https://github.com/himasree-d/CYRA.git
cd CYRA
```

### 3. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python3 -m venv .venv
```

Activate it on macOS/Linux:

```bash
source .venv/bin/activate
```

On Windows:

```bash
.venv\Scripts\activate
```

Install the Python dependencies:

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

**Note:** The audio prediction component uses the MERT-v1-95M model from Hugging Face. Its pretrained model files are downloaded when the predictor is initialised for the first time. This requires an internet connection and additional disk space.

The trained Ridge model files are already included in `backend/models/`.

### 4. Start the Backend Server

From inside the `backend` directory, run:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend will be available at:

- API: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

The SQLite database is created automatically when the backend starts.

Keep this terminal running.

### 5. Set Up the Frontend

Open a **new terminal window**.

Navigate to the frontend directory:

```bash
cd CYRA/frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the application in your browser:

http://localhost:5173

The Vite development server forwards `/api` and `/research-assets` requests to the backend at `127.0.0.1:8000`.

## Running CYRA

For normal local development, both servers must be running:

| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://127.0.0.1:8000 |
| API Documentation | http://127.0.0.1:8000/docs |

Start the backend first, followed by the frontend.

## Machine Learning Models

CYRA uses MERT-v1-95M to extract audio representations.

The selected hidden-layer representations are passed through trained Ridge regression models to estimate:

- Valence — pleasantness associated with the music.
- Arousal — energy or activation associated with the music.

The model files are stored in:

```text
backend/models/
```

- `valence_ridge.joblib`
- `arousal_ridge.joblib`
- `model_config.json`

The MERT pretrained model is fetched from Hugging Face when needed.

## Research Components

The research notebooks are organised around four major experimental tasks:

| Task | Research Focus |
|---|---|
| Task 1 | Cross-dataset music valence and arousal modelling using DEAM and PMEmo |
| Task 2 | Listener-aware modelling and calibration using HKU956 |
| Task 3A | Investigating the relationship between music and sustained attention using public OSF studies |
| Task 4 | Selective adaptation, decision margins, and abstention |

The notebooks and corresponding experimental results are available in the `notebooks/` and `results/` directories.

## Important Notes and Limitations

- The first audio-analysis request may take longer because the pretrained MERT model needs to be downloaded.
- Audio inference requires the Python dependencies and model files to be available.
- The research dashboard's current loader expects certain research files in a flat archive directory. The task-wise `results/` organisation may require a path-mapping update for all archived research data and figures to load correctly.
- Raw research datasets and cached experimental embeddings are not included in this repository.
- This project is a research prototype and should not be treated as a clinical diagnostic or therapeutic tool.

## Contributors

**Project Team**

- [Himasree Dintakurthy](https://github.com/himasree-d)
- [Ishani Singh](https://github.com/I-S2506)
- [Tanvi Ganesh Borkar](https://github.com/t-an-droid)
- [Yashika Gupta](https://github.com/yashikagupta-ai)

**Project Supervisors**

- Dr. Nidhi Goyal
- Dr. Sunder Bukya

**Institution:** Mahindra University

---

## License

Add an appropriate license before permitting reuse or redistribution of this project.
