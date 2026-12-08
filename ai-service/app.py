"""PerStyle AI visual similarity service.

Uses EfficientNet-B0 for image feature extraction and FAISS for nearest-neighbour
ranking, matching the fixed FYP technology specification.
"""
from io import BytesIO
from typing import List

import faiss
import numpy as np
import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel
from PIL import Image
from torchvision.models import EfficientNet_B0_Weights, efficientnet_b0

app = FastAPI(title="PerStyle EfficientNet + FAISS service")
weights = EfficientNet_B0_Weights.DEFAULT
model = efficientnet_b0(weights=weights)
model.classifier = torch.nn.Identity()
model.eval()
transform = weights.transforms()
metadata: dict[str, dict] = {}   # item_id -> {id, source, name, key, faiss_id}
by_faiss_id: dict[int, str] = {}  # faiss_id -> item_id
next_faiss_id = 1
index = faiss.IndexIDMap(faiss.IndexFlatIP(1280))

class IndexedItem(BaseModel):
    id: str
    source: str  # wardrobe or marketplace
    image_url: str
    name: str

def feature(raw: bytes) -> np.ndarray:
    try:
        image = Image.open(BytesIO(raw)).convert("RGB")
    except Exception as error:
        raise HTTPException(400, "The uploaded file is not a readable image.") from error
    tensor = transform(image).unsqueeze(0)
    with torch.no_grad():
        output = model(tensor).numpy().astype("float32")
    faiss.normalize_L2(output)
    return output

@app.get("/health")
def health():
    return {"status": "ok", "model": "EfficientNet-B0", "index_size": index.ntotal}

@app.get("/indexed")
def indexed():
    """item_id -> image key, so the web server only uploads images that are new or changed."""
    return {"items": {item_id: meta["key"] for item_id, meta in metadata.items()}}

@app.post("/index/{item_id}")
async def add_to_index(item_id: str, source: str, name: str, key: str = "", image: UploadFile = File(...)):
    global next_faiss_id
    if image.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(400, "Only JPEG, PNG and WEBP images are supported.")
    vector = feature(await image.read())
    if item_id in metadata:
        faiss_id = metadata[item_id]["faiss_id"]
        index.remove_ids(np.array([faiss_id], dtype="int64"))
    else:
        faiss_id = next_faiss_id
        next_faiss_id += 1
    index.add_with_ids(vector, np.array([faiss_id], dtype="int64"))
    metadata[item_id] = {"id": item_id, "source": source, "name": name, "key": key, "faiss_id": faiss_id}
    by_faiss_id[faiss_id] = item_id
    return {"id": item_id, "indexed": True}

@app.post("/search")
async def search(image: UploadFile = File(...), limit: int = 10):
    if index.ntotal == 0:
        return {"matches": []}
    query = feature(await image.read())
    scores, ids = index.search(query, min(max(limit, 1), 100, index.ntotal))
    matches: List[dict] = []
    for score, faiss_id in zip(scores[0], ids[0]):
        item_id = by_faiss_id.get(int(faiss_id))
        if item_id:
            meta = metadata[item_id]
            matches.append({"id": item_id, "source": meta["source"], "name": meta["name"], "similarity": round(max(float(score), 0.0) * 100, 2)})
    return {"matches": matches}
