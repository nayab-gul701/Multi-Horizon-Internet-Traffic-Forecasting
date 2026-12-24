from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.reader import OUTPUTS_DIR, list_exports
from backend.routes_generic import make_router
from backend import routes_models

app = FastAPI(title="Internet Traffic Forecasting API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "outputs_found": OUTPUTS_DIR.is_dir()}


@app.get("/catalog")
def catalog():
    return list_exports()


app.include_router(routes_models.router)  # must come before the generic /models/{name}
for folder in ("eda", "preprocessing", "analysis", "drift", "capacity", "models"):
    app.include_router(make_router(folder))

# Serve the built React app (production)
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        file = (DIST / path).resolve()
        if file.is_relative_to(DIST) and file.is_file():
            return FileResponse(file)
        return FileResponse(DIST / "index.html")
