import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from . import config, db, llm, scholar
from .routers import auth, experiment, explore, gaps, mentors, novelty, writer, payments

log = logging.getLogger("research-mentor")


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init()
    if not config.GEMINI_API_KEY:
        log.warning("GEMINI_API_KEY is not set: AI features will return an error.")
    if not config.OPENALEX_API_KEY:
        log.warning("OPENALEX_API_KEY is not set: paper search will hit OpenAlex's tiny keyless daily limit.")
    yield


app = FastAPI(title="Research Mentor AI", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])
for r in (auth, explore, novelty, gaps, experiment, writer, mentors, payments):
    app.include_router(r.router)


@app.exception_handler(llm.LLMError)
async def llm_error(_: Request, e: llm.LLMError):
    return JSONResponse({"detail": str(e)}, status_code=502)


@app.exception_handler(scholar.ScholarError)
async def scholar_error(_: Request, e: scholar.ScholarError):
    return JSONResponse({"detail": str(e)}, status_code=502)


@app.get("/api/health")
def health():
    return {"ok": True, "llm_configured": bool(config.GEMINI_API_KEY), "openalex_key_configured": bool(config.OPENALEX_API_KEY), "model": config.MODEL, "fast_model": config.FAST_MODEL}

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://research-mentor-ai-phi.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)