# Cognita

Cognita is a cognitive intelligence workspace for document-grounded AI, multimodal analysis, and personalized knowledge exploration. It combines a modern Next.js application with a Python RAG service so users can chat with their files, inspect knowledge graphs, analyze images, and build a long-running profile of their interests and thinking patterns.

The project is designed for personal research, knowledge management, and human-AI collaboration where answers stay connected to the documents, images, and context that produced them.

Cognita supports both Albanian and English workflows, including bilingual chat interactions and voice input/output in Albanian (`sq-AL`) and English (`en-US`).

This repository is the project portfolio version of Cognita. It is shared to present the project's concept, architecture, and selected implementation details, while private development work, sensitive assets, datasets, credentials, and internal deployment materials may be kept outside the public version.

## Features

- Retrieval-backed document chat with citations
- Albanian and English chat support for bilingual research workflows
- Python RAG pipeline for parsing, chunking, embeddings, FAISS retrieval, and reranking
- RAG evaluation support with Ragas and local retrieval evaluation scripts
- Support for PDF, DOCX, XLSX/XLS, CSV, PPTX, images, text, and common code files
- Speech-to-text voice input with recorded audio for Albanian and English
- Text-to-speech audio playback for assistant responses in Albanian and English
- Interactive knowledge graph views for documents, concepts, and relationships
- Cognitive Mirror profiles for interests, writing style, reasoning patterns, and decision style
- Forgotten Ideas recovery for resurfacing old notes, interests, and unfinished thoughts
- Continue-my-thought workflows that extend partial ideas using the user's existing context
- Multimodal image analysis, including optional specialist model-based detection workflows
- Experimental image detection using an integrated trained image-analysis model
- Authentication, protected workspace routes, and a local SQLite database
- Foundation for future personalized models based on the user's interests, domain, and data
- Windows-friendly development scripts for the Python ingestion service

## Image Analysis

Cognita includes a multimodal image analysis layer that can support both general image understanding and more specialized computer vision workflows.

The current public version includes an optional research-oriented detection workflow powered by an integrated trained image-analysis model. It can be configured through the Python RAG service and is intended for experimentation, research, and demonstration of domain-specific AI extensions.

Important: specialist detection features should be treated as experimental outputs and should be reviewed by qualified domain experts before being used in any high-stakes context.

The architecture is intentionally extensible. In the future, Cognita can support additional specialized models depending on the user's interests, such as models for academic diagrams, scientific figures, business documents, research images, or other domain-specific visual material.

## Voice and Language

Cognita is built to work in both Albanian and English. The chat interface includes a language toggle for voice workflows, allowing users to speak questions in Albanian or English and receive assistant responses as playable audio.

Voice support includes:

- speech-to-text transcription from microphone-recorded audio
- text-to-speech generation for assistant responses
- Albanian (`sq-AL`) and English (`en-US`) voice modes
- audio playback directly in the chat workspace

The voice API routes use Gemini-compatible audio generation and transcription settings through the application's AI provider configuration.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Application | Next.js 15, React 19 RC, TypeScript |
| Styling | Tailwind CSS, Framer Motion |
| API Layer | Next.js Route Handlers |
| Database | Prisma, SQLite |
| RAG Service | Python, Flask, FAISS |
| AI Providers | Anthropic and Gemini |
| Visualization | Three.js, React Three Fiber, Recharts |
| Validation | pytest, RAGAS, and retrieval evaluation scripts |

## Repository Structure

```text
app/            Next.js routes, layouts, API handlers, and workspace pages
components/     Shared UI, dashboard, graph, analysis, and marketing components
lib/            Auth, AI, RAG, parsing, and utility modules
prisma/         Prisma schema and local SQLite database configuration
python_rag/     Python ingestion, retrieval, evaluation, and model services
public/         Static assets
scripts/        Local setup and development helpers
```

## Prerequisites

- Node.js 20 or newer
- npm
- Python 3.12 or newer
- A Gemini API key for embeddings
- An Anthropic API key if using Anthropic chat models
- Optional OCR tools for scanned documents: Tesseract and Poppler
- Optional trained model assets for specialist image analysis workflows

## Getting Started

Clone the repository and install the Node dependencies:

```bash
npm ci
```

Create a Python virtual environment and install the RAG service dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Create your environment file:

```bash
cp .env.example .env
```

Update `.env` with your local database, authentication, RAG, and AI provider settings. At minimum, set secure values for authentication and provide the model provider keys needed by your chosen runtime.

Generate the Prisma client and initialize the database:

```bash
npm run db:generate
npm run db:push
```

## Running Locally

Start the Python RAG service:

```bash
npm run rag:python
```

In a second terminal, start the Next.js app:

```bash
npm run dev
```

Local URLs:

```text
Application: http://127.0.0.1:3000
RAG API:     http://127.0.0.1:8001
Health:      http://127.0.0.1:8001/health
```

A convenience script is also available for a full-stack local run:

```bash
bash run_full_stack.sh
```

## Demo Videos

- [Cognita Demo 1](public/demo/1.mp4)
- [Cognita Demo 2](public/demo/2.mp4)

## Configuration

The root `.env.example` contains the primary application settings:

- `DATABASE_URL` for Prisma and SQLite
- `JWT_SECRET` and session settings for authentication
- `RAG_RUNTIME` and `PYTHON_RAG_URL` for selecting the Python RAG service
- `GEMINI_API_KEY`, `EMBEDDING_PROVIDER`, and `EMBEDDING_MODEL` for embeddings
- `ANTHROPIC_API_KEY`, `LLM_PROVIDER`, and related model settings for chat responses
- `GEMINI_TTS_MODEL`, `GEMINI_TTS_FALLBACK_CHAIN`, and `GEMINI_TTS_VOICE` for text-to-speech audio
- `GEMINI_STT_MODEL` and `GEMINI_STT_FALLBACK_CHAIN` for speech-to-text transcription
- upload and extraction limits for large files

The Python service also includes `python_rag/.env.example` for service-specific overrides such as Flask host/port, chunking settings, evaluation source selection (`heuristic` or `ragas`), evaluation models, local vector-store paths, and optional specialist image model settings.

Do not commit real API keys, local databases, uploaded documents, vector stores, or model weights.

## Cognitive Mirror

Cognitive Mirror is Cognita's long-term personalization layer. It uses saved interests, chat history, uploaded documents, and thought events to summarize how a user tends to write, reason, decide, and explore.

It currently supports:

- dominant interest detection
- writing style and reasoning summaries
- decision style classification
- predictions about likely next research directions
- context-aware continuation of unfinished ideas
- a foundation for future personalized AI behavior and domain-specific models

This layer is also where Cognita can evolve beyond a static assistant. As a user's interests become clearer, future versions can adapt retrieval, recommendations, visual analysis, and model selection to the domains the user actually cares about.

## Forgotten Ideas

Forgotten Ideas builds on Cognitive Mirror by finding ideas that appeared briefly in chats, notes, or saved interests and bringing them back when they become relevant again.

The feature is intended for quiet recovery rather than noisy reminders. It helps users reconnect with promising thoughts, connect old notes to new documents, and continue research threads that would otherwise disappear into history.

## Available Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run db:generate
npm run db:push
npm run db:studio
npm run rag:python
npm run rag:test
npm run rag:evaluate
npm run rag:evaluate:formats
```

Environment-aware variants are also available for Windows development:

```bash
npm run dev:env
npm run build:env
npm run start:env
```

## Testing and Evaluation

Run the Python RAG test suite:

```bash
npm run rag:test
```

Run the included retrieval evaluation scripts:

```bash
npm run rag:evaluate
npm run rag:evaluate:formats
```

The Python RAG service includes optional Ragas-based evaluation through the `EVALUATION_SOURCE` setting in `python_rag/.env.example`.

Build the Next.js app before deployment:

```bash
npm run build
```

## Team

Cognita was developed by the Cognita Team:

- Krisalda Mihali
- Sara Resulaj
- Megi Xibraku

## License

Cognita is proprietary software. All rights are reserved by the Cognita Team.

This repository is provided as a project portfolio version of Cognita.

You may not copy, modify, distribute, host, deploy, or reuse this project without prior written permission. For licensing, collaboration, research use, or commercial inquiries, please contact the Cognita Team.

See [LICENSE](LICENSE) for details.
