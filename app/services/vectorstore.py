"""FAISS vectorstore management — build, retrieve, clear."""

import os
import tempfile

from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_community.document_loaders import PyPDFLoader, TextLoader, CSVLoader, ArxivLoader

# ── Shared state (single-user) ────────────────────────────────────────────────
_store = {
    "vectors": None,
    "source_name": None,
}

_embeddings = None

# Map file extensions to their LangChain loaders
_LOADERS = {
    ".pdf": PyPDFLoader,
    ".txt": TextLoader,
    ".md":  TextLoader,
    ".csv": CSVLoader,
}


def _get_embeddings():
    global _embeddings
    if _embeddings is None:
        _embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2",
        )
    return _embeddings


def _split_and_embed(docs):
    """Split documents and build FAISS index."""
    if not docs:
        raise ValueError("No content found in document.")
    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    chunks = splitter.split_documents(docs)
    if not chunks:
        raise ValueError("Document splitting produced no chunks.")
    _store["vectors"] = FAISS.from_documents(chunks, _get_embeddings())


def build_from_file(file_storage):
    """Accept a werkzeug FileStorage, save to temp, load, embed."""
    filename = file_storage.filename or ""
    ext = ("." + filename.rsplit(".", 1)[-1].lower()) if "." in filename else ""
    loader_cls = _LOADERS.get(ext)
    if loader_cls is None:
        raise ValueError(f"Unsupported file type: {ext}")

    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        file_storage.save(tmp)
        tmp_path = tmp.name

    try:
        docs = loader_cls(tmp_path).load()
        _split_and_embed(docs)
        _store["source_name"] = filename
    finally:
        os.unlink(tmp_path)


def build_from_arxiv(arxiv_id, title):
    """Download an ArXiv paper by ID and embed it."""
    docs = ArxivLoader(query=arxiv_id, load_max_docs=1).load()
    _split_and_embed(docs)
    short = title[:55] + ("..." if len(title) > 55 else "")
    _store["source_name"] = short


def get_retriever(k=4):
    """Return a FAISS retriever or None."""
    if _store["vectors"] is None:
        return None
    return _store["vectors"].as_retriever(search_kwargs={"k": k})


def get_source_name():
    return _store["source_name"]


def is_loaded():
    return _store["vectors"] is not None


def clear():
    _store["vectors"] = None
    _store["source_name"] = None
