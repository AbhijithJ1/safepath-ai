# SafePath AI - Scam Awareness Assistant (MVP)

## 📌 Architecture Overview
SafePath AI is a **3-tier web application** designed for simplicity and effectiveness.

1.  **Frontend (Presentation Layer)**:
    -   Built with **HTML/CSS/Vanilla JavaScript**.
    -   Host: User's Browser.
    -   Role: Collects user input (message, scenario) and displays AI analysis results.

2.  **Backend (Application Layer)**:
    -   Built with **Python FastAPI**.
    -   Exposure: REST API (`POST /analyze`).
    -   Role: Orchestrates the analysis request, securely manages API keys, and formats the response.

3.  **AI Services (Intelligence Layer)**:
    -   **Azure AI Language (Text Analytics)**: Extracts key phrases to identify the core topics of the potential scam.
    -   **Azure OpenAI (GPT Model)**: Acts as the reasoning engine. It takes the message + key phrases + user context and generates a risk assessment (Low/Medium/High) along with explanations and advice.

## 🚀 How to Run Locally

### Prerequisites
-   Python 3.9+
-   Visual Studio Code

### Step 1: Backend Setup
1.  Open the `SafepathAI/backend` folder in your terminal.
2.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
3.  Configure API Keys:
    -   Open `.env` file.
    -   Replace placeholder values with your actual **Azure OpenAI** and **Azure AI Language** keys and endpoints.

### Step 2: Start the Backend
Run the following command in the `backend` terminal:
```bash
uvicorn main:app --reload
```
*You should see output saying the app is running at `http://127.0.0.1:8000`.*

### Step 3: Start the Frontend
1.  Open `SafepathAI/frontend/index.html` in your browser (Double click the file or use VS Code "Live Server").
2.  Paste a message, select your profile, and click **Analyze Risk**.

## 💡 Notes for Pitch
-   "We purposely avoided complex frameworks to focus on the power of Microsoft Azure AI."
-   "Security is built-in by processing data statelessly—we don't store user messages."
-   "The dual-AI approach (Language Service + OpenAI) ensures we catch specific keywords while providing human-like reasoning."
