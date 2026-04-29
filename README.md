# 📄 paper.chat

**paper.chat** is an AI-powered web application that allows you to chat with your documents and research papers. It uses Retrieval-Augmented Generation (RAG) to provide accurate answers based on the content of the files you upload or the papers you load directly from ArXiv.

## ✨ Features

- **Upload Documents:** Drag and drop your own files to chat with them. Supported formats: `.pdf`, `.txt`, `.md`, `.csv`.
- **Search ArXiv:** Search millions of research papers by topic or title and load them directly into the app.
- **RAG-Powered Chat:** Ask questions and get answers based ONLY on the loaded document.
- **Source Transparency:** View the exact source chunks retrieved from the document that were used to generate the answer.
- **Local Embeddings:** Uses local HuggingFace embeddings (`sentence-transformers/all-MiniLM-L6-v2`) for privacy and speed.
- **Fast Inference:** Uses Groq's high-speed inference for the LLM.

## 🏗️ Architecture

```mermaid
graph TD
    User([User])
    UI[Frontend Interface]
    Backend[Flask API]
    VectorStore[(FAISS Vector DB)]
    LLM[Groq LLM]
    Embed[HuggingFace Embeddings]
    ArXiv[ArXiv API]

    %% Data Loading Flow
    User -->|Uploads Document| UI
    User -->|Searches ArXiv| UI
    UI -->|/api/upload| Backend
    UI -->|/api/arxiv/load| Backend
    Backend -->|Fetch Paper| ArXiv
    Backend -->|Text Chunking| Backend
    Backend -->|Generate Embeddings| Embed
    Embed -->|Store Vectors| VectorStore

    %% Chat/RAG Flow
    User -->|Asks Question| UI
    UI -->|/api/chat| Backend
    Backend -->|Embed Query| Embed
    Embed -->|Search Similar| VectorStore
    VectorStore -->|Return Top K Chunks| Backend
    Backend -->|Prompt Context + Query| LLM
    LLM -->|Generated Answer| Backend
    Backend -->|Response & Chunks| UI
```

## 🚀 Getting Started

### Prerequisites

- Python 3.10+
- `uv` package manager (recommended)
- Groq API Key

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd genai
   ```

2. **Set up environment variables:**
   Create a `.env` file in the root directory and add your API keys:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   ```
   *(Note: HuggingFace embeddings run locally, so an HF token is not required.)*

3. **Run the application:**
   Use `uv` to run the Flask application:
   ```bash
   uv run python run.py
   ```

4. **Access the web app:**
   Open your browser and navigate to `http://127.0.0.1:5000/`.

## 🛠️ Technology Stack

- **Backend:** Flask, Python
- **RAG Orchestration:** LangChain
- **Vector Database:** FAISS
- **Embeddings:** `langchain-huggingface` (`sentence-transformers/all-MiniLM-L6-v2`)
- **LLM:** Groq (`openai/gpt-oss-120b`)
- **Frontend:** Vanilla HTML, CSS, JavaScript

## 📁 Project Structure

- `app/` - Main application package
  - `routes/` - API endpoints for upload, chat, and ArXiv search
  - `services/` - Core logic for RAG, vector store, and ArXiv API integration
  - `static/` - Frontend assets (CSS, JS)
  - `templates/` - HTML templates
- `run.py` - Application entry point
- `pyproject.toml` - Dependencies and project metadata
