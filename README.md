# Brain Fog Detection and Academic Performance Analyzer

This project uses a React dashboard, FastAPI backend, and PostgreSQL database to store student survey records and analyse brain-fog screening patterns alongside academic performance.

## Start the application

1. Start PostgreSQL and the FastAPI API: `docker compose up --build` (the API is available at `http://localhost:8010`)
2. In another terminal, start the UI: `npm.cmd run dev`
3. Open the displayed Vite URL and choose **Load Kaggle Dataset** or upload a compatible CSV.

The included Kaggle dataset is `Student Academic Performance Dataset` by aryancodes12fyds (CC0). It contains synthetic student academic/lifestyle records. It does not contain clinical brain-fog labels, so the backend labels these records as _screening estimates_. For a research submission, collect consented survey responses for concentration difficulty, memory issues, and mental fatigue.

## Use your own dataset

Yes. Export your Google Form responses as a UTF-8 CSV and upload it from the home page. The importer accepts flexible column names such as `Sleep Hours`, `Stress Level`, `Study Hours`, `Social Media Usage`, and `Academic Performance`.

For valid ML evaluation, include one of these columns in every survey row:

- `Brain Fog Level` with values `Low`, `Medium`, or `High` (recommended)
- `Brain Fog Score` on the project’s 0-4 scale

The app stores your responses in PostgreSQL. It requires at least 30 labelled records covering at least two brain-fog levels before it displays model accuracy. Kaggle rows remain available for charts and academic-performance analysis but are deliberately excluded from model accuracy.

## Backend API

- `GET /api/health` - API health check
- `GET /api/students` - persistent student records
- `POST /api/students/upload` - store a survey CSV
- `POST /api/students/seed-kaggle` - import the bundled Kaggle dataset
- `DELETE /api/students` - clear stored records
