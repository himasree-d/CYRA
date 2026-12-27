# CYRA
### Real-Time Cognitive State Driven Adaptive Music System

**An AI-driven research project exploring music emotion, listener personalisation, cognitive attention and selective music adaptation.**

CYRA investigates how music can be analysed in relation to human emotional and cognitive states, how individual listener differences influence emotional responses, and how an adaptive system can make more selective music choices.

Rather than treating music recommendation as a simple preference-matching problem, CYRA explores a research-driven approach that considers:

- The emotional characteristics perceived in music.
- The emotions experienced by individual listeners.
- The relationship between music and attentional state.
- The selection of music according to an intended emotional goal.
- The decision of when the system should adapt and when it should abstain.

The project combines machine learning, music information retrieval, cognitive-state research, listener modelling and selective decision-making.

---

## 1. Research Motivation

Conventional music recommendation systems primarily focus on user preferences, listening history and similarity between songs.

However, the emotional characteristics of a song and the emotional experience of a listener are not necessarily the same. A song perceived as energetic may not produce the same response in every individual.

CYRA explores this distinction through a sequence of research experiments.

**Central research question:**

*Can AI understand how music relates to a person's cognitive state, recognise how the person reflects on that state, and adapt musical interventions accordingly?*

The research is organised into four main tasks, with an additional offline adaptation experiment within Task 2.

## 2. Research Objectives

1. Investigate whether pretrained music representations can predict perceived musical valence and arousal across different datasets.
2. Examine how listener-specific characteristics influence felt emotional responses to music.
3. Investigate associations between music conditions and attentional states during sustained-attention tasks.
4. Evaluate whether music can be selected according to specific emotional goals.
5. Develop a selective adaptation approach that can abstain when the available prediction evidence is insufficient.

## 3. System Overview

CYRA connects the research findings to an interactive application that demonstrates the proposed adaptive music workflow.

The application combines emotional check-ins, goal-oriented music selection, music analysis, listener reflection and session tracking.

### Application Features

- **Emotional Check-in:** Allows users to record their current emotional state using valence and arousal dimensions.
- **Goal-Based Selection:** Supports music selection according to an intended goal, such as calming, energising or uplifting.
- **Audio Analysis:** Estimates musical valence and arousal using pretrained MERT representations and trained regression models.
- **Selective Adaptation:** Uses prediction margins to decide whether adaptation should occur or whether the system should abstain.
- **Music Library:** Provides a space for managing and analysing music entries.
- **Reflection and Journal:** Allows users to record their post-listening experience and review sessions.
- **Research Dashboard:** Presents experimental findings and research-related information.

The application is a research prototype demonstrating the project workflow. Its interface should not be interpreted as evidence of clinically validated cognitive-state monitoring.

## 4. Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Machine Learning | PyTorch, Hugging Face Transformers, Scikit-learn |
| Audio Processing | Librosa |
| Data Processing | NumPy, Pandas, SciPy |
| Database | SQLite |
| Music Representation | MERT-v1-95M |
| Regression Models | Ridge Regression |

## 5. Research Methodology and Experimental Tasks

### Task 1 — Cross-Dataset Music Emotion Prediction

**Notebook:** `Task1_DEAM_PMEmo_MERT.ipynb`

**Research question:** Can pretrained music representations predict perceived musical valence and arousal when evaluated on a different dataset from the training dataset?

**Datasets:**
- DEAM: Database for Emotion Analysis using Music.
- PMEmo: A dataset containing music emotion annotations.

**Methodology:**

1. Extract pretrained audio representations using frozen MERT-v1-95M.
2. Use selected hidden layers (layers 3–8).
3. Apply mean pooling to obtain song-level representations.
4. Train Ridge regression models for valence and arousal.
5. Evaluate cross-dataset generalisation in both directions.
6. Compare against within-dataset and handcrafted-feature baselines.

**Main Results**

| Train → Test | Valence Pearson r | Arousal Pearson r |
|---|---:|---:|
| DEAM → PMEmo | 0.687 | 0.772 |
| PMEmo → DEAM | 0.610 | 0.713 |

**Interpretation:**

The results show that MERT representations transfer across the two datasets. Arousal prediction produced stronger cross-dataset correlations than valence prediction in both directions.

This provides evidence that pretrained music representations capture useful information about the perceived emotional characteristics of music, although performance depends on the dataset and prediction target.

### Task 2 — Listener-Felt Emotion and Personalisation

**Notebook:** `Task2_HKU956.ipynb`

**Research question:** Can listener-specific information improve the prediction of emotional responses experienced by individuals while listening to music?

**Dataset:** HKU956.

**Methodology:**

The experiment investigates the relationship between audio characteristics and listener-felt emotional ratings.

The analysis considers:

- Audio-only prediction.
- Listener-specific rating offsets.
- Personality-related information.
- Physiological features.
- Few-shot calibration for previously unseen listeners.

**Main Results**

| Model Setting | Valence r | Arousal r |
|---|---:|---:|
| Known listeners — audio only | 0.218 | 0.585 |
| Known listeners — audio + listener offset | 0.368 | 0.647 |
| New listeners — 20-rating calibration | 0.373 | 0.649 |

**Interpretation:**

Listener-specific offsets improved prediction for known listeners.

For new listeners, few-shot calibration using 20 ratings improved pooled correlations for both valence and arousal.

However, improved pooled prediction does not necessarily establish that the model has learned stable personalised song rankings. Personality and physiological features did not establish reliable additional predictive benefit in the tested setup.

### Task 3A — Music and Attentional State

**Notebook:** `Task3A_OSF_cognition.ipynb`

**Research question:** Is listening to music associated with changes in attentional state during sustained-attention tasks?

**Data sources:** Public OSF sustained-attention studies.

The analysis investigates music and silence conditions using self-reported thought probes and behavioural outcomes.

**Methodology:**

- Analyse music and silence conditions.
- Examine mind-wandering and task-focus.
- Investigate mood and arousal.
- Analyse reaction time, reaction-time variability and errors.
- Apply participant-level paired comparisons.
- Use random-effects meta-analysis across four study samples.
- Apply Holm correction for multiple comparisons.

**Pooled Results**

| Outcome | Hedges' g | Holm-adjusted p |
|---|---:|---:|
| Mind-wandering | -0.283 | <0.001 |
| Task-focus | 0.166 | 0.004 |
| Reaction time | -0.021 | 0.934 |
| RT variability | -0.107 | 0.102 |
| Errors | -0.049 | 0.934 |

**Interpretation:**

The pooled analysis indicates lower mind-wandering and higher self-reported task-focus under music conditions in the analysed studies.

However, reaction time, reaction-time variability and errors did not show reliable pooled improvements after correction.

These findings indicate an association with self-reported attentional state rather than proof that music causes improvements in sustained-attention performance.

### Task 3B — Offline Personalised Music Adaptation

**Implementation:** Section 9 of `Task2_HKU956.ipynb`.

**Research question:** Can an audio-based selection policy choose a suitable song from a candidate set according to an intended emotional goal?

This experiment evaluates offline candidate selection using existing listener ratings.

For each listener, the system considers six candidate songs and selects one according to its predicted goal score.

**Three selection goals:**

| Goal | Selection Objective |
|---|---|
| Energize | Maximise arousal |
| Calm | Minimise arousal |
| Uplift | Maximise valence |

The selected song is evaluated against the average candidate-set rating and the best possible candidate (oracle).

**Main Results**

For the audio-only selection setting with 28 listeners, the fraction of oracle gain achieved was:

| Goal | Fraction of Oracle Gain |
|---|---:|
| Calm | 63.5% |
| Energize | 59.9% |
| Uplift | 16.7% |

**Interpretation:**

The offline selection policy achieved a larger fraction of the available oracle gain for calming and energising than for uplifting.

Personal ratings did not consistently improve these selection gains.

This experiment evaluates candidate selection using existing ratings; it does not establish the effectiveness of a live music intervention.

### Task 4 — Selective Adaptation and Abstention

**Notebook:** `Task4_selective_adaptation.ipynb`

**Research question:** Can the system avoid making a music adaptation decision when the prediction evidence is insufficient?

Task 4 extends the adaptation research by introducing a selective policy.

Instead of always selecting a song, the system evaluates a prediction margin against a threshold.

- If the margin passes the threshold, the system adapts.
- If the margin does not pass the threshold, the system abstains and uses a no-intervention fallback.

**Primary Results (ρ = 0.75, n = 30)**

| Goal | Coverage | Rating-Defined Harm | Gain |
|---|---:|---:|---:|
| Energize | 67.1% | 9.63% | 2.067 |
| Calm | 71.8% | 7.63% | 2.527 |
| Uplift | 67.9% | 24.58% | 0.610 |

**Interpretation:**

The selective policy demonstrates a trade-off between adaptation coverage and rating-defined risk.

Calming and energising produced stronger results than uplifting in this experiment.

The uplift goal remains more challenging, indicating that further work is needed to improve prediction and selection for that objective.

**Important:** The term harm in this experiment refers to a candidate-rating outcome. It does not represent clinical, psychological or personal harm. The calibration procedure is approximate and should not be interpreted as an exact finite-sample guarantee.

## 6. Overall Research Findings

Across the experiments, CYRA investigates several complementary aspects of music and human response.

1. **Music representation:** MERT-based embeddings demonstrate useful cross-dataset predictive correlations for perceived musical emotion.
2. **Listener differences:** Listener-specific information and few-shot calibration improve pooled predictions of felt emotion.
3. **Attention:** Music conditions are associated with lower mind-wandering and higher self-reported task-focus in the analysed studies, while behavioural performance results are less consistent.
4. **Goal-oriented selection:** Offline music selection performs differently across calming, energising and uplifting goals.
5. **Selective adaptation:** Introducing abstention provides a way to avoid adapting in cases where the prediction margin is insufficient.

Together, these experiments motivate a more cautious and listener-aware approach to adaptive music systems.

## 7. Repository Structure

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

## 8. Running the Application Locally

### Prerequisites

- Python 3.11 recommended.
- Node.js and npm.
- Git.
- Internet connection for downloading pretrained model files when required.

Check the installations:

```bash
python3 --version
node --version
npm --version
```

### Step 1 — Clone the Repository

```bash
git clone https://github.com/himasree-d/CYRA.git
cd CYRA
```

### Step 2 — Set Up the Backend

```bash
cd backend
python3 -m venv .venv
```

Activate the virtual environment.

**macOS/Linux:**

```bash
source .venv/bin/activate
```

**Windows:**

```bash
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### Step 3 — Start the Backend

From inside the `backend` directory:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend is available at:

- API: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

Keep this terminal running.

### Step 4 — Set Up the Frontend

Open another terminal window.

From the repository root:

```bash
cd CYRA/frontend
npm install
```

Start the frontend:

```bash
npm run dev
```

Open:

http://localhost:5173

### Step 5 — Run CYRA

Both servers must remain running.

| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://127.0.0.1:8000 |
| API Documentation | http://127.0.0.1:8000/docs |

The Vite development server is configured to forward API and research asset requests to the local backend.

## 9. Machine Learning Models

CYRA uses MERT-v1-95M to extract pretrained music representations.

The project includes trained Ridge regression models:

```text
backend/models/
├── valence_ridge.joblib
├── arousal_ridge.joblib
└── model_config.json
```

The MERT pretrained model is downloaded from Hugging Face when needed.

Model source:

https://huggingface.co/m-a-p/MERT-v1-95M

## 10. Datasets and Research Resources

| Dataset / Resource | Research Application |
|---|---|
| DEAM | Perceived music emotion |
| PMEmo | Perceived music emotion |
| HKU956 | Listener-felt emotion |
| OSF 8u6bm | Sustained-attention research |
| OSF n9w5m | Sustained-attention research |
| Jamendo | Music/audio source referenced in the research |

**Dataset references:**

- DEAM: https://cvml.unige.ch/databases/DEAM/
- PMEmo: https://github.com/HuiZhangDB/PMEmo
- HKU956: https://doi.org/10.25442/hku.21080821
- OSF 8u6bm: https://osf.io/8u6bm/
- OSF n9w5m: https://osf.io/n9w5m/
- MERT: https://huggingface.co/m-a-p/MERT-v1-95M

The original datasets and complete source audio collections are not all included in this repository. Some research experiments require separate dataset access and additional setup.

## 11. Results and Experimental Outputs

The `results/` directory contains task-wise experimental outputs, including CSV tables, JSON summaries and research figures.

These include:

- Cross-dataset regression results.
- Model comparison and classification results.
- Listener calibration and personalisation results.
- Physiological and listener-feature analyses.
- OSF study-level and pooled effects.
- Offline adaptation summaries.
- Selective adaptation and robustness analyses.
- Statistical hypothesis tests and negative controls.

The notebooks document the experimental procedures, while the result files preserve the outputs used for analysis and interpretation.

Numerical results reported in this README should be interpreted alongside their corresponding notebooks and experimental conditions.

## 12. Limitations and Future Work

### Current Limitations

- The experiments are predominantly offline analyses.
- Listener samples are relatively small in some experiments.
- Emotional ratings are subjective and can vary across listeners and contexts.
- Dataset differences may affect cross-dataset generalisation.
- Task 3A uses observational and secondary research data and cannot establish causality.
- The application does not demonstrate validated real-time EEG or physiological cognitive-state monitoring.
- Selective adaptation results are based on rating-defined outcomes, not clinical safety measurements.
- The research dashboard's data loader may require path adjustments to access all task-wise result files in the reorganised repository.

### Future Directions

- Conduct prospective user studies with repeated listening sessions.
- Improve personalisation using more listener feedback.
- Explore broader music collections and additional emotional goals.
- Improve uplifting music selection.
- Validate the selective adaptation policy using independent data.
- Improve the integration of experimental results with the application.
- Investigate more comprehensive cognitive-state measurements.

## 13. Contributors

### Project Team

- [Himasree Dintakurthy](https://github.com/himasree-d)
- [Ishani Singh](https://github.com/I-S2506)
- [Tanvi Ganesh Borkar](https://github.com/t-an-droid)
- [Yashika Gupta](https://github.com/yashikagupta-ai)

### Project Supervisors

- Dr. Nidhi Goyal
- Dr. Sunder Bukya

**Institution:** Mahindra University

## 14. Acknowledgements

We acknowledge the researchers and institutions who made the datasets, pretrained models and research resources used in this project publicly available.

## 15. License

No open-source license has currently been specified for this repository. Please contact the project contributors regarding reuse or redistribution.
