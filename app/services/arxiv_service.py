"""ArXiv search wrapper."""

import arxiv


def search(query, max_results=5):
    """Search ArXiv and return a serialisable list of results."""
    client = arxiv.Client()
    results = list(client.results(
        arxiv.Search(query=query, max_results=max_results, sort_by=arxiv.SortCriterion.Relevance)
    ))
    return [
        {
            "id": r.entry_id.split("/")[-1],
            "title": r.title,
            "date": r.published.strftime("%Y-%m-%d"),
            "authors": ", ".join(a.name for a in r.authors[:3]),
            "summary": r.summary[:250] + "...",
        }
        for r in results
    ]
