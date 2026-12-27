from pathlib import Path
import json

import joblib
import librosa
import numpy as np
import torch

from transformers import AutoModel, Wav2Vec2FeatureExtractor


BASE_DIR = Path(__file__).resolve().parents[1]
MODEL_DIR = BASE_DIR / "models"

MERT_NAME = "m-a-p/MERT-v1-95M"
LAYERS = [3, 4, 5, 6, 7, 8]

device = (
    "mps" if torch.backends.mps.is_available()
    else "cpu"
)

with open(MODEL_DIR / "model_config.json", "r") as f:
    config = json.load(f)

if config["layers"] != LAYERS:
    raise ValueError("Model layer configuration does not match")

valence_model = joblib.load(MODEL_DIR / "valence_ridge.joblib")
arousal_model = joblib.load(MODEL_DIR / "arousal_ridge.joblib")

processor = Wav2Vec2FeatureExtractor.from_pretrained(
    MERT_NAME,
    trust_remote_code=True
)

mert = AutoModel.from_pretrained(
    MERT_NAME,
    trust_remote_code=True
).to(device).eval()

SR = processor.sampling_rate
captured = []


def hook(module, inp, out):
    output = out[0] if isinstance(out, tuple) else out
    captured.append(output.detach())


for layer in mert.encoder.layers:
    layer.register_forward_hook(hook)


def predict_audio(path):
    audio, _ = librosa.load(path, sr=SR, mono=True)

    if len(audio) < SR:
        raise ValueError("Audio must be at least 1 second long")

    max_length = 30 * SR

    if len(audio) > max_length:
        start = (len(audio) - max_length) // 2
        audio = audio[start:start + max_length]

    inputs = processor(
        audio,
        sampling_rate=SR,
        return_tensors="pt"
    )

    inputs = {
        key: value.to(device)
        for key, value in inputs.items()
    }

    captured.clear()

    with torch.no_grad():
        mert(**inputs)

    embeddings = torch.stack([
        captured[i].mean(dim=1).squeeze(0)
        for i in LAYERS
    ]).cpu().numpy()

    features = embeddings.reshape(1, -1)

    valence = float(valence_model.predict(features)[0])
    arousal = float(arousal_model.predict(features)[0])

    return {
        "valence": float(np.clip(valence, 0, 1)),
        "arousal": float(np.clip(arousal, 0, 1)),
        "device": device
    }
