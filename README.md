# Brain Fog Detection and Academic Performance Analyzer

## 1. Project Overview

The **Brain Fog Detection and Academic Performance Analyzer** is a web-based application designed to identify possible brain fog levels among students and analyze their impact on academic performance.

The system collects student survey data, processes the information, applies machine learning techniques, and presents the results through an interactive dashboard. It helps analyze factors such as sleep, stress, study habits, and academic performance.

## 2. Problem Statement

Brain fog can affect students' concentration, memory, attention, and learning abilities. These difficulties may influence their academic performance, but students may not always recognize the factors contributing to them.

There is a need for a system that can analyze student lifestyle and survey data, estimate brain fog levels, and examine their relationship with academic performance.

## 3. Proposed Solution

This project provides a web-based platform that uses machine learning and data analytics to analyze student information.

Students' survey data can be uploaded through CSV files or collected from the available dataset. The backend processes and validates the data, stores student records in PostgreSQL, and performs analysis. The frontend displays brain fog screening results, academic performance trends, charts, and model comparisons through an interactive dashboard.

## 4. Project Objectives

- To identify possible brain fog levels among students.
- To analyze factors that may contribute to brain fog.
- To examine the relationship between brain fog and academic performance.
- To apply machine learning techniques for brain fog level prediction.
- To present the analysis through an interactive dashboard.
- To support awareness of student learning and lifestyle patterns.

## 5. System Architecture

The system architecture illustrates how the frontend, backend, database, and data sources interact with each other.

![System Architecture](images/system-architecture.png)

### Architecture Explanation

**1. Data Sources**

The application uses  survey responses collected through Google Forms and exported as CSV files.

**2. Frontend – React and Vite**

The frontend provides the student dashboard, CSV upload functionality, charts, analytics, brain fog screening results, and model comparison.

**3. Backend – Python and FastAPI**

The backend handles API requests, data validation, preprocessing, machine learning analysis, and academic performance analysis.

**4. Database – PostgreSQL**

PostgreSQL stores the student survey records used by the application for further processing and analysis.

**5. Machine Learning and Data Analysis**

The processed data is used for brain fog level analysis and academic performance analysis. Machine learning models are used to estimate brain fog levels when sufficient labelled data is available.

**6. Output**

The dashboard presents screening results, academic performance trends, charts, and analytical insights.

## 6. Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| Machine Learning | Scikit-learn |
| Data Processing | Pandas, NumPy |
| Data Visualization | Matplotlib, Seaborn |
| Containerization | Docker, Docker Compose |
| Programming Languages | Python, JavaScript |

## 7. Dataset Description

The project uses two sources of data:

### Kaggle Dataset

- Dataset: Student Academic Performance Dataset.
- Source: Kaggle.
- Contributor: aryancodes12fyds.
- License: CC0.
- Used for academic performance analysis and dashboard visualizations.
- The dataset contains synthetic student academic and lifestyle records.

**Note:** The Kaggle dataset does not contain clinically verified brain fog labels. Therefore, it is used for academic and lifestyle analysis, not as labelled ground truth for brain fog model accuracy.

### Google Forms Survey Dataset

- Survey responses are collected through Google Forms.
- Responses are exported in CSV format.
- The CSV file can be uploaded to the application.
- The dataset can include fields such as sleep hours, stress level, study hours, social media usage, academic performance, and brain fog labels.

For machine learning evaluation, labelled data should contain a `Brain Fog Level` column with Low, Medium, or High values, or a `Brain Fog Score` using the project's 0–4 scale.

## 8. Key Features

- Interactive student dashboard.
- Kaggle dataset loading.
- CSV dataset upload.
- Student survey record management.
- Data validation and preprocessing.
- Brain fog level screening.
- Academic performance analysis.
- Data visualization through charts.
- Machine learning model comparison.
- Storage of student records in PostgreSQL.

## 9. Project Screenshots

###  Dashboard
![ Dashboard](images/dashboard.png)

### Academic Performance Analysis1
![Academic Performance Analysis1](images/academic-analysis1.png)

### Academic Performance Analysis
![Academic Performance Analysis](images/academic-analysis.png)

### Machine Learning Model Comparison
![Model Comparison](images/model-comparison.png)

## 10. Machine Learning and Analysis

The project uses machine learning techniques to analyze student survey data and estimate brain fog levels.

The target brain fog categories are:

- Low
- Medium
- High

The analysis focuses on identifying patterns in student lifestyle and academic data and understanding how these factors relate to brain fog screening results and academic performance.

Model accuracy is displayed only when there are at least 30 labelled records covering at least two brain fog levels. The Kaggle dataset is excluded from model accuracy evaluation because it does not contain verified brain fog labels.

## 11. Project Workflow

1. Collect student data from the available dataset or Google Forms.
2. Upload the CSV file through the dashboard.
3. Validate and preprocess the uploaded data.
4. Store student records in PostgreSQL.
5. Perform machine learning and academic performance analysis.
6. Display screening results, charts, and analytical insights.
7. Compare model performance when sufficient labelled data is available.

## 12. Installation and Execution

### Prerequisites

- Python
- Node.js and npm
- Docker Desktop
- PostgreSQL (if running the database separately)

### Steps to Run the Project

**Step 1: Clone the Repository**

```bash
git clone <your-github-repository-url>
cd <your-project-folder>
```

**Step 2: Start the Backend and Database**

```bash
docker compose up --build
```

The backend API will be available at:

```text
http://localhost:8010
```

**Step 3: Start the Frontend**

Open another terminal in the project directory and run:

```bash
npm install
npm.cmd run dev
```

Open the Vite URL displayed in the terminal to access the dashboard.

## 13. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks API status |
| GET | `/api/students` | Retrieves student records |
| POST | `/api/students/upload` | Uploads a CSV dataset |
| POST | `/api/students/seed-kaggle` | Loads the Kaggle dataset |
| DELETE | `/api/students` | Deletes student records |

## 14. Project Outcomes

- Developed a web-based platform for student brain fog screening and academic performance analysis.
- Integrated frontend, backend, and database components.
- Enabled CSV dataset uploading and student record management.
- Presented student data through interactive charts and visualizations.
- Applied machine learning techniques to estimate brain fog levels using labelled survey data.
- Provided insights into student lifestyle factors and academic performance patterns.

## 15. Limitations

- Brain fog screening results are estimates and are not medical diagnoses.
- Model evaluation depends on the availability and quality of labelled survey data.
- The Kaggle dataset does not provide verified brain fog labels.
- Results may vary depending on the size and quality of the uploaded dataset.

## 16. Future Enhancements

- Improve prediction performance with larger labelled datasets.
- Include additional student lifestyle and learning-related factors.
- Enhance dashboard visualizations.
- Expand academic performance analysis.
- Improve the screening and reporting capabilities.

## 17. Academic Documentation

The project presentation and report are available in the repository:

- `Major Project_PPT_B3.pptx`
- `Major Project_Report_B3.pdf`
- `Project _SDG.pdf`

## 18. Conclusion

The Brain Fog Detection and Academic Performance Analyzer provides a platform for analyzing student survey data, estimating possible brain fog levels, and studying their relationship with academic performance. By integrating machine learning, data analytics, and an interactive dashboard, the project aims to support better awareness of student learning and lifestyle patterns.
