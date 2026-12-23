from typing import Optional
from fastapi import APIRouter
from backend.reader import read_csv_rows, read_json


def make_router(folder: str) -> APIRouter:
    router = APIRouter(prefix=f"/{folder}", tags=[folder])

    @router.get("/json/{name}")
    def get_json(name: str):
        return {"source": f"outputs/{folder}/{name}.json", "data": read_json(folder, name)}

    @router.get("/{name}")
    def get_csv(name: str, institution: Optional[str] = None):
        return {"source": f"outputs/{folder}/{name}.csv",
                "rows": read_csv_rows(folder, name, institution)}

    return router