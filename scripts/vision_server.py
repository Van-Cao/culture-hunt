"""Local or hosted FastAPI inference server for the Independence Palace YOLO model."""
from contextlib import asynccontextmanager
import hmac
import os
from pathlib import Path
import sys

from fastapi import FastAPI, File, Header, HTTPException, UploadFile
import torch

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from palace_predictor import PalacePredictor  # noqa: E402

ROOT = SCRIPTS_DIR.parent
MAX_IMAGE_BYTES = 5 * 1024 * 1024
_predictor: PalacePredictor | None = None


def get_predictor() -> PalacePredictor:
    """Return the loaded PalacePredictor singleton, initializing it once on demand."""
    global _predictor
    if _predictor is None:
        torch.set_num_threads(int(os.environ.get("YOLO_NUM_THREADS", "4")))
        config_path = Path(os.environ.get("PALACE_VISION_CONFIG", str(ROOT / "content/palace/vision-model.json")))
        device = os.environ.get("YOLO_DEVICE") or None
        _predictor = PalacePredictor(config_path, device=device)
    return _predictor


def verify_api_key(x_api_key: str | None) -> None:
    """Enforce x-api-key authentication when YOLO_API_KEY is configured."""
    expected = os.environ.get("YOLO_API_KEY", "").strip()
    if not expected:
        return
    if not x_api_key or not hmac.compare_digest(x_api_key, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    get_predictor()
    yield


app = FastAPI(title="Culture Hunt Palace Vision API", lifespan=lifespan)


@app.get("/health")
def health():
    predictor = get_predictor()
    return {"ok": True, "model": "palace-v5", "device": str(predictor.device)}


@app.post("/predict/palace")
async def predict_palace(
    file: UploadFile = File(...),
    x_api_key: str | None = Header(default=None),
):
    verify_api_key(x_api_key)
    data = await file.read(MAX_IMAGE_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Empty image upload")
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 5MB")
    try:
        return get_predictor().predict(data)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


if __name__ == "__main__":
    import uvicorn

    host = os.environ.get("YOLO_HOST", "127.0.0.1")
    port = int(os.environ.get("YOLO_PORT", "8000"))
    uvicorn.run(app, host=host, port=port)
