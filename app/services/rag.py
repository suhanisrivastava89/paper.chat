"""RAG chain — ask a question against the loaded vectorstore."""

import time

from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough

from app.config import GROQ_API_KEY
from app.services.vectorstore import get_retriever

_llm = None

PROMPT = ChatPromptTemplate.from_template("""
You are a helpful document assistant. Answer based ONLY on the provided context.
Be concise and clear. If the answer isn't in the context, say so.
<context>{context}</context>
Question: {input}
""")


def _get_llm():
    global _llm
    if _llm is None:
        _llm = ChatGroq(groq_api_key=GROQ_API_KEY, model_name="openai/gpt-oss-120b")
    return _llm


def _format_docs(docs):
    return "\n\n".join(d.page_content for d in docs)


def ask(question):
    """Run RAG chain. Returns dict with answer, elapsed, chunks."""
    retriever = get_retriever(k=4)
    if retriever is None:
        raise ValueError("No document loaded.")

    chain = (
        {"context": retriever | _format_docs, "input": RunnablePassthrough()}
        | PROMPT
        | _get_llm()
        | StrOutputParser()
    )

    start = time.perf_counter()
    answer = chain.invoke(question)
    elapsed = round(time.perf_counter() - start, 1)

    # Fetch source chunks for display
    source_docs = retriever.invoke(question)
    chunks = [doc.page_content[:400] for doc in source_docs]

    return {"answer": answer, "elapsed": elapsed, "chunks": chunks}
