"""Search DB and FAISS metadata for W-9 penalty-related text."""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

from python_rag.config import database_path, VECTOR_STORE_PATH


def main() -> None:
    db = database_path()
    conn = sqlite3.connect(db)
    conn.row_factory = sqlite3.Row

    docs = conn.execute(
        """
        SELECT id, title, status, summary, sourcePath
        FROM Document
        WHERE lower(title) LIKE '%w-9%'
           OR lower(title) LIKE '%w9%'
           OR lower(title) LIKE '%form w%'
        ORDER BY createdAt DESC
        """
    ).fetchall()

    print("=== W-9 DOCUMENTS ===")
    if not docs:
        print("(none found by title — listing docs with 'penalty' or 'withholding' in title)")
        docs = conn.execute(
            """
            SELECT id, title, status, summary, sourcePath
            FROM Document
            WHERE lower(title) LIKE '%penalty%'
               OR lower(title) LIKE '%withholding%'
               OR lower(title) LIKE '%irs%'
            ORDER BY createdAt DESC
            LIMIT 20
            """
        ).fetchall()

    for d in docs:
        row = dict(d)
        cnt = conn.execute(
            'SELECT COUNT(*) AS c FROM Chunk WHERE documentId = ?', (row["id"],)
        ).fetchone()["c"]
        print(f"- {row['title']} | status={row['status']} | chunks={cnt} | id={row['id']}")

    patterns = [
        "criminal penalty",
        "fines and/or imprisonment",
        "falsifying information",
        "criminal penalty for falsifying",
        "500",
        "willful neglect",
    ]

    print("\n=== CHUNK TEXT SEARCH (all documents) ===")
    for pat in patterns:
        rows = conn.execute(
            """
            SELECT c.id, c.documentId, c.ordinal, d.title, c.content
            FROM Chunk c
            JOIN Document d ON d.id = c.documentId
            WHERE lower(c.content) LIKE ?
            ORDER BY d.title, c.ordinal
            """,
            (f"%{pat.lower()}%",),
        ).fetchall()
        print(f"\n--- '{pat}' -> {len(rows)} hit(s) ---")
        for r in rows[:8]:
            text = " ".join(r["content"].split())
            print(f"  [{r['title']}] chunk {r['ordinal'] + 1}")
            print(f"  {text[:500]}")
            if len(text) > 500:
                print("  ...")

    metadata_path = VECTOR_STORE_PATH / "metadata.json"
    print(f"\n=== FAISS METADATA ({metadata_path}) ===")
    if metadata_path.exists():
        metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        print(f"total vectors in metadata: {len(metadata)}")
        for pat in ["criminal penalty", "fines and/or imprisonment"]:
            hits = [
                m
                for m in metadata
                if pat.lower() in (m.get("content") or "").lower()
            ]
            print(f"  '{pat}' in metadata: {len(hits)} chunk(s)")
            for m in hits[:3]:
                title = m.get("documentTitle", "?")
                content = " ".join((m.get("content") or "").split())[:400]
                print(f"    - {title}: {content}")
    else:
        print("metadata.json not found")

    conn.close()
    print(f"\nDB: {db}")


if __name__ == "__main__":
    main()
